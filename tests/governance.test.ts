import assert from 'node:assert/strict'
import test from 'node:test'
import { BudgetLedger } from '../src/lib/budget'
import { runScenario } from '../src/lib/governance'
import { discoverTools, invokeTool } from '../src/lib/mcp'
import { evaluatePolicy } from '../src/lib/policy'
import { agents } from '../src/lib/registry'

test('the MCP SDK discovers and invokes registered tools', async () => {
  const discovery = await discoverTools('enterprise')
  assert.ok(discovery.tools.some(tool => tool.name === 'invoice.lookup'))
  const result = await invokeTool('invoice.lookup', { id: 'INV-001' })
  assert.equal(result.id, 'INV-001')
  assert.equal(result.synthetic, true)
  await assert.rejects(invokeTool('payment.release', {}), /not invocable/)
})

test('policy defaults to denial and explicit denial overrides an allowlisted tool', () => {
  const request = { agentId: 'finance-ops', tool: 'invoice.lookup', args: { id: 'INV-001' } }
  const permitted = evaluatePolicy(request, 'trace-1', agents)
  assert.equal(permitted.decision, 'allow')
  assert.equal(permitted.correlationId, 'trace-1')
  assert.ok(permitted.matchedConditions.includes('tool.allowlisted'))
  assert.equal(evaluatePolicy(request, 'trace-2', agents, [request.tool]).ruleId, 'explicit-deny')
  assert.equal(evaluatePolicy({ ...request, tool: 'ticket.lookup' }, 'trace-3', agents).decision, 'deny')
  assert.equal(evaluatePolicy({ ...request, agentId: 'unregistered' }, 'trace-4', agents).decision, 'deny')
  assert.equal(evaluatePolicy({ ...request, args: { extra: true } }, 'trace-5', agents).ruleId, 'invalid-arguments')
})

test('budget accounts for both reserved and settled cents', () => {
  const budget = new BudgetLedger(3)
  const reservation = budget.reserve(2)
  assert.ok(reservation)
  assert.equal(budget.reserve(2), undefined)
  assert.throws(() => budget.reconcile(reservation, 3))
  budget.reconcile(reservation, 1)
  assert.deepEqual(budget.snapshot(), {
    limitCents: 3,
    spentCents: 1,
    reservedCents: 0,
    remainingCents: 2,
  })
  assert.throws(() => budget.reconcile(reservation, 1))
})

test('authorized execution emits an MCP trace, policy and budget blocks avoid dispatch', async () => {
  const allowed = await runScenario('authorized', 'finance-ops')
  assert.equal(allowed.status, 'success')
  assert.equal(allowed.costCents, 1)
  assert.ok(allowed.traces.some(trace => trace.stage === 'mcp'))
  for (const scenario of ['unauthorized', 'budget'] as const) {
    const blocked = await runScenario(scenario, 'finance-ops')
    assert.equal(blocked.status, 'denied')
    assert.equal(blocked.costCents, 0)
    assert.equal(blocked.traces.some(trace => trace.stage === 'mcp'), false)
  }
})

test('provider fallback and circuit recovery report their actual outcomes', async () => {
  const fallback = await runScenario('fallback', 'finance-ops')
  assert.equal(fallback.status, 'success')
  assert.equal((fallback.output as { provider: string }).provider, 'sandbox-secondary')
  const breaker = await runScenario('breaker', 'finance-ops')
  assert.deepEqual((breaker.output as { transitions: string[] }).transitions, ['closed', 'open', 'half-open', 'closed'])
})

test('evaluation runs policy, argument, approval and budget fixtures', async () => {
  const result = await runScenario('evaluate', 'finance-ops')
  assert.equal(result.status, 'success')
  assert.equal((result.output as { passed: number }).passed, 8)
})
