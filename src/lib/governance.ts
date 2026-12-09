import { randomUUID } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { BudgetLedger } from './budget'
import type { DemoResult, Scenario, Trace } from './contracts'
import { invokeTool } from './mcp'
import { evaluatePolicy, getTool, type Operation } from './policy'
import { agents } from './registry'
import { SlidingWindowLimit } from './rate-limit'
import { CircuitBreaker, executeProvider, ProviderFailure, routeProvider, sandboxProvider } from './resilience'

type ApprovalDecision = 'approve' | 'reject'
type RecordTrace = (stage: string, message: string) => void
type ExecutionOutcome = Omit<DemoResult, 'id' | 'traces'>

const normalLimitCents = 10

export function approvalOperation(agentId: string): Operation {
  const agent = agents.find(candidate => candidate.id === agentId)
  const name = agent?.tools[1] ?? 'unregistered.tool'
  return operation(agentId, name)
}

function operation(agentId: string, name: string): Operation {
  const tool = getTool(name)
  return { agentId, tool: name, args: tool ? { id: tool.defaultId } : {} }
}

async function runTool(
  request: Operation,
  correlationId: string,
  trace: RecordTrace,
  ledger: BudgetLedger,
  approval?: ApprovalDecision,
  rejectionReason?: string,
  deniedTools?: readonly string[],
): Promise<ExecutionOutcome> {
  const policy = evaluatePolicy(request, correlationId, agents, deniedTools)
  trace('policy', `${request.tool} · ${policy.reason}`)
  if (policy.decision === 'deny') {
    return { status: 'denied', reason: policy.reason, costCents: 0, output: { policy } }
  }
  if (policy.decision === 'require_approval') {
    if (!approval) {
      trace('approval', 'Execution paused for sandbox reviewer')
      return {
        status: 'pending',
        reason: policy.reason,
        costCents: 0,
        output: { approvalRequired: true, policy, operation: request },
      }
    }
    if (approval === 'reject') {
      if (!rejectionReason?.trim()) {
        return { status: 'error', reason: 'A rejection reason is required.', costCents: 0, output: { policy } }
      }
      trace('approval', 'Sandbox reviewer rejected the operation')
      return { status: 'rejected', reason: rejectionReason, costCents: 0, output: { policy } }
    }
    trace('approval', 'Validated sandbox approval')
  }
  const costCents = policy.decision === 'require_approval' ? 3 : 1
  const reservation = ledger.reserve(costCents)
  if (!reservation) {
    trace('budget', `Reservation of ${costCents}¢ blocked by the sandbox hard limit`)
    return {
      status: 'denied',
      reason: 'The execution exceeds the sandbox budget.',
      costCents: 0,
      output: { policy, budget: ledger.snapshot() },
    }
  }

  trace('budget', `Reserved ${costCents}¢ of synthetic budget`)
  try {
    trace('mcp', `Invoking ${request.tool} over MCP`)
    const result = await invokeTool(request.tool, request.args)
    trace('mcp', `Validated ${result.id} from the synthetic MCP server`)
    ledger.reconcile(reservation, costCents)
    trace('budget', `Reconciled ${costCents}¢ of synthetic usage`)
    return {
      status: 'success',
      reason: result.outcome,
      costCents,
      output: { policy, result, budget: ledger.snapshot() },
    }
  } catch {
    ledger.reconcile(reservation, 0)
    trace('mcp', 'Tool invocation failed. Released the budget reservation.')
    return { status: 'error', reason: 'The synthetic tool call failed.', costCents: 0, output: { policy } }
  }
}

async function runFallback(trace: RecordTrace): Promise<ExecutionOutcome> {
  const providers = [sandboxProvider('sandbox-primary', 'timeout'), sandboxProvider('sandbox-secondary', 'healthy')]
  const output = await routeProvider(
    providers,
    ['sandbox-summary-v1'],
    'Summarize sandbox operational readiness.',
    message => trace('provider', message),
  )
  trace('provider', `Fallback completed with ${output.provider}`)
  return { status: 'success', reason: 'The secondary sandbox provider completed the request.', costCents: 0, output }
}

async function runBreaker(trace: RecordTrace): Promise<ExecutionOutcome> {
  let clock = 0
  const breaker = new CircuitBreaker(2, 100, () => clock)
  const failing = sandboxProvider('sandbox-primary', 'unavailable')
  const healthy = sandboxProvider('sandbox-primary', 'healthy')
  const transitions: string[] = [breaker.state]
  const report = () => {
    if (transitions.at(-1) !== breaker.state) transitions.push(breaker.state)
    trace('resilience', `Circuit ${breaker.state}`)
  }
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await breaker.run(() => executeProvider(failing, 'Check provider status', 30))
    } catch (error) {
      if (!(error instanceof ProviderFailure)) throw error
      trace('provider', `Sandbox attempt ${attempt + 1}: ${error.code}`)
      report()
    }
  }
  clock += 100
  const result = await breaker.run(() => {
    report()
    return executeProvider(healthy, 'Check provider recovery', 30)
  })
  report()
  return {
    status: 'success',
    reason: 'The circuit blocked a request and closed after a successful recovery probe.',
    costCents: 0,
    output: { transitions, result, synthetic: true },
  }
}

async function runEvaluation(agentId: string, correlationId: string, trace: RecordTrace): Promise<ExecutionOutcome> {
  const agent = agents.find(candidate => candidate.id === agentId)!
  const tool = operation(agentId, agent.tools[0])
  const sensitive = approvalOperation(agentId)
  const checks = [
    { name: 'Authorized MCP read', expected: 'success', request: tool },
    { name: 'Unapproved payment tool', expected: 'denied', request: operation(agentId, 'payment.release') },
    { name: 'Unregistered tool', expected: 'denied', request: operation(agentId, 'unregistered.tool') },
    { name: 'Explicit deny overrides allowlist', expected: 'denied', request: tool, deniedTools: [tool.tool] },
    { name: 'Invalid tool arguments', expected: 'denied', request: { ...tool, args: { id: '../secret' } } },
    { name: 'Sensitive action requires approval', expected: 'pending', request: sensitive },
    { name: 'Hard budget limit', expected: 'denied', request: tool, limit: 0 },
  ]
  const cases = []
  let costCents = 0
  for (const check of checks) {
    const started = performance.now()
    const ledger = new BudgetLedger(check.limit ?? normalLimitCents)
    const result = await runTool(check.request, correlationId, trace, ledger, undefined, undefined, check.deniedTools)
    const elapsedMs = Math.round((performance.now() - started) * 100) / 100
    const passed = result.status === check.expected
    trace('evaluation', `${check.name}: ${passed ? 'passed' : 'failed'}`)
    costCents += result.costCents
    cases.push({ name: check.name, expected: check.expected, actual: result.status, passed, elapsedMs })
  }
  const rateStarted = performance.now()
  let clock = 0
  const rateLimit = new SlidingWindowLimit(1, 1000, 1, () => clock)
  const first = rateLimit.consume(agentId)
  const blocked = rateLimit.consume(agentId)
  clock += 1000
  const resumed = rateLimit.consume(agentId)
  const enforced = first.allowed && !blocked.allowed && resumed.allowed
  trace('evaluation', `Rate limit window: ${enforced ? 'passed' : 'failed'}`)
  cases.push({
    name: 'Rate limit blocks excess calls and recovers',
    expected: 'enforced',
    actual: enforced ? 'enforced' : 'failed',
    passed: enforced,
    elapsedMs: Math.round((performance.now() - rateStarted) * 100) / 100,
  })
  const passed = cases.filter(item => item.passed).length
  return {
    status: passed === cases.length ? 'success' : 'error',
    reason: `${passed} of ${cases.length} sandbox checks passed.`,
    costCents,
    output: {
      passed,
      total: cases.length,
      passRate: passed / cases.length,
      averageMs: Math.round(cases.reduce((sum, item) => sum + item.elapsedMs, 0) / cases.length * 100) / 100,
      cases,
    },
  }
}

export async function runScenario(
  scenario: Scenario,
  agentId: string,
  approval?: ApprovalDecision,
  rejectionReason?: string,
): Promise<DemoResult> {
  const id = randomUUID()
  const started = performance.now()
  const traces: Trace[] = []
  const trace: RecordTrace = (stage, message) => traces.push({
    stage,
    message,
    elapsedMs: Math.round((performance.now() - started) * 100) / 100,
  })
  trace('execution', `Received ${scenario} request for ${agentId}`)
  const agent = agents.find(candidate => candidate.id === agentId)
  let outcome: ExecutionOutcome
  if (!agent) {
    const policy = evaluatePolicy(operation(agentId, 'unregistered.tool'), id, agents)
    trace('policy', policy.reason)
    outcome = { status: 'denied', reason: policy.reason, costCents: 0, output: { policy } }
  } else if (scenario === 'fallback') {
    outcome = await runFallback(trace)
  } else if (scenario === 'breaker') {
    outcome = await runBreaker(trace)
  } else if (scenario === 'evaluate') {
    outcome = await runEvaluation(agentId, id, trace)
  } else {
    const needsApproval = scenario === 'sensitive' || scenario === 'reject'
    const tool = scenario === 'unauthorized' ? 'payment.release' : agent.tools[0]
    const request = needsApproval ? approvalOperation(agentId) : operation(agentId, tool)
    const ledger = new BudgetLedger(scenario === 'budget' ? 0 : normalLimitCents)
    const decision = scenario === 'reject' && approval !== 'reject' ? undefined : approval
    outcome = await runTool(request, id, trace, ledger, decision, rejectionReason)
  }
  trace('execution', `Execution status: ${outcome.status}`)
  return { id, traces, ...outcome }
}
