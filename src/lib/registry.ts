import type { Agent } from './contracts'

const agentPresets = [
  { id: 'finance-ops', name: 'Finance Operations', description: 'Reviews invoices and flags discrepancies for resolution.', tools: ['invoice.lookup', 'invoice.flag'] },
  { id: 'customer-support', name: 'Customer Support', description: 'Retrieves support tickets and escalates priority cases.', tools: ['ticket.lookup', 'ticket.escalate'] },
  { id: 'security-ops', name: 'Security Operations', description: 'Reviews incident records and records synthetic containment decisions.', tools: ['incident.lookup', 'incident.contain'] },
  { id: 'commerce-ops', name: 'Commerce Operations', description: 'Checks inventory levels and submits synthetic refund reviews.', tools: ['inventory.lookup', 'refund.review'] },
  { id: 'procurement-ops', name: 'Procurement Operations', description: 'Reviews suppliers and drafts synthetic purchase orders.', tools: ['supplier.lookup', 'purchase.draft'] },
  { id: 'compliance-ops', name: 'Compliance Operations', description: 'Retrieves policy summaries and builds redacted evidence packets.', tools: ['policy.lookup', 'evidence.export'] },
] as const satisfies readonly Agent[]

export const agents: readonly Agent[] = agentPresets

export const mcpServers = [
  { id: 'commerce', name: 'Commerce Operations', trust: 'synthetic' },
  { id: 'enterprise', name: 'Enterprise Operations', trust: 'synthetic' },
] as const

export type ServerId = typeof mcpServers[number]['id']

type ToolDefinition = {
  name: string
  serverId: ServerId
  description: string
  risk: 'read' | 'sensitive' | 'restricted'
  defaultId: string
  recordType: string
  outcome: string
}

const toolDefinitions: readonly ToolDefinition[] = [
  { name: 'invoice.lookup', serverId: 'enterprise', description: 'Retrieve a synthetic invoice.', risk: 'read', defaultId: 'INV-1042', recordType: 'invoice', outcome: 'Invoice reviewed · USD 2,460 outstanding' },
  { name: 'invoice.flag', serverId: 'enterprise', description: 'Flag a synthetic invoice for review.', risk: 'sensitive', defaultId: 'INV-1042', recordType: 'invoice', outcome: 'Review flag created' },
  { name: 'ticket.lookup', serverId: 'enterprise', description: 'Retrieve a synthetic support ticket.', risk: 'read', defaultId: 'TKT-218', recordType: 'ticket', outcome: 'Ticket open · Standard priority' },
  { name: 'ticket.escalate', serverId: 'enterprise', description: 'Escalate a synthetic support ticket.', risk: 'sensitive', defaultId: 'TKT-218', recordType: 'ticket', outcome: 'Escalation recorded' },
  { name: 'incident.lookup', serverId: 'enterprise', description: 'Retrieve a synthetic incident.', risk: 'read', defaultId: 'INC-031', recordType: 'incident', outcome: 'Incident under review · Medium severity' },
  { name: 'incident.contain', serverId: 'enterprise', description: 'Record containment for a synthetic incident.', risk: 'sensitive', defaultId: 'INC-031', recordType: 'incident', outcome: 'Containment decision recorded' },
  { name: 'inventory.lookup', serverId: 'commerce', description: 'Retrieve synthetic inventory levels.', risk: 'read', defaultId: 'SKU-442', recordType: 'inventory item', outcome: '172 units available · Warehouse 03' },
  { name: 'refund.review', serverId: 'commerce', description: 'Request review of a synthetic refund.', risk: 'sensitive', defaultId: 'ORD-226', recordType: 'order', outcome: 'Refund review drafted' },
  { name: 'supplier.lookup', serverId: 'commerce', description: 'Retrieve a synthetic supplier record.', risk: 'read', defaultId: 'SUP-079', recordType: 'supplier', outcome: 'Supplier active · Review due in 90 days' },
  { name: 'purchase.draft', serverId: 'commerce', description: 'Draft a synthetic purchase order.', risk: 'sensitive', defaultId: 'PO-112', recordType: 'purchase order', outcome: 'Purchase order drafted' },
  { name: 'policy.lookup', serverId: 'enterprise', description: 'Retrieve a synthetic policy summary.', risk: 'read', defaultId: 'POL-008', recordType: 'policy', outcome: 'Retain approval evidence for 90 days' },
  { name: 'evidence.export', serverId: 'enterprise', description: 'Build a redacted synthetic evidence packet.', risk: 'sensitive', defaultId: 'EVD-015', recordType: 'evidence packet', outcome: 'Redacted packet prepared' },
  { name: 'payment.release', serverId: 'enterprise', description: 'Restricted fixture for evaluating default-deny policy.', risk: 'restricted', defaultId: 'PAY-072', recordType: 'payment', outcome: 'Operation denied' },
]

export const tools = toolDefinitions.map(tool => ({
  ...tool,
  id: tool.name,
  operation: tool.risk === 'read' ? 'read' : 'write',
  timeoutMs: 1500,
}))
