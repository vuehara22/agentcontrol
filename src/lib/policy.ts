import type { Agent } from './contracts'

import { tools } from './registry'

export function getTool(name: string) {
  return tools.find(tool => tool.name === name)
}

export type Operation = { agentId: string; tool: string; args: Record<string, unknown> }

export type PolicyDecision = {
  decision: 'allow' | 'deny' | 'require_approval'
  policyId: string
  ruleId: string
  reason: string
  matchedConditions: string[]
  requiredApproval: { role: string; risk: 'high' } | null
  timestamp: string
  correlationId: string
}

export function evaluatePolicy(
  operation: Operation,
  correlationId: string,
  agents: readonly Agent[],
  deniedTools: readonly string[] = [],
): PolicyDecision {
  const base = {
    policyId: 'sandbox-tool-access',
    timestamp: new Date().toISOString(),
    correlationId,
    requiredApproval: null,
  }
  const deny = (ruleId: string, reason: string, matchedConditions: string[]): PolicyDecision => ({
    ...base, decision: 'deny', ruleId, reason, matchedConditions,
  })

  const agent = agents.find(({ id }) => id === operation.agentId)
  if (!agent) return deny('unknown-agent', 'Agent is not registered.', ['agent.unknown'])
  if (deniedTools.includes(operation.tool)) {
    return deny('explicit-deny', 'An explicit deny rule covers this tool.', ['tool.explicitly_denied'])
  }
  const tool = getTool(operation.tool)
  if (!tool || tool.risk === 'restricted' || !agent.tools.includes(operation.tool)) {
    return deny('default-deny', 'Tool is outside this agent’s allowlist.', ['tool.not_allowed'])
  }

  const { id, ...rest } = operation.args
  if (Object.keys(rest).length || (id !== undefined && (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id)))) {
    return deny('invalid-arguments', 'Tool arguments failed validation.', ['arguments.invalid'])
  }

  const matchedConditions = ['agent.registered', 'tool.allowlisted', 'arguments.valid', `server.${tool.serverId}`, `risk.${tool.risk}`]
  if (tool.risk === 'sensitive') {
    return {
      ...base,
      decision: 'require_approval',
      ruleId: 'human-review',
      reason: 'A sandbox reviewer must authorize this operation.',
      matchedConditions,
      requiredApproval: { role: 'sandbox-reviewer', risk: 'high' },
    }
  }
  return { ...base, decision: 'allow', ruleId: 'read-access', reason: 'The agent is allowed to read this sandbox record.', matchedConditions }
}
