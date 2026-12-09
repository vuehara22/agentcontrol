import { AgentControlClient } from '../src/lib/sdk'

const integrations = {
  'commerce-agent': { name: 'CommerceOS AI', agentId: 'commerce-ops' },
  'finance-agent': { name: 'LedgerGuard AI', agentId: 'finance-ops' },
  'procurement-agent': { name: 'SupplyFlow AI', agentId: 'procurement-ops' },
  'compliance-agent': { name: 'ComplianceIQ', agentId: 'compliance-ops' },
} as const

async function main() {
  const integration = Object.entries(integrations).find(([key]) => key === process.argv[2])?.[1]
  if (!integration) {
    throw new Error(`Select one of ${Object.keys(integrations).join(', ')}`)
  }

  const client = new AgentControlClient(process.env.AGENTCONTROL_URL ?? 'http://localhost:3000')
  const { agentId, name } = integration
  const read = await client.run({ scenario: 'authorized', agentId })
  const pending = await client.run({ scenario: 'sensitive', agentId })

  if (read.status !== 'success' || pending.status !== 'pending' || !pending.approvalId) {
    throw new Error('The synthetic integration could not complete its read and request approval')
  }

  // The example intentionally simulates a human selecting Approve.
  const approved = await client.decide(agentId, pending.approvalId, 'approve')
  if (approved.status !== 'success') throw new Error(approved.reason)
  console.log(JSON.stringify({ integration: name, read, approved }, null, 2))
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
