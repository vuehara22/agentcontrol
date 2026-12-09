import assert from 'node:assert/strict'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

async function probe(server: 'commerce' | 'enterprise', tool: string) {
  const client = new Client({ name: 'agentcontrol-smoke', version: '0.1.0' })
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ['--import', 'tsx', 'examples/mcp-server.ts', server],
  })

  try {
    await client.connect(transport, { timeout: 3000 })
    const { tools } = await client.listTools()
    assert.ok(tools.some(entry => entry.name === tool))
    const result = await client.callTool({ name: tool, arguments: {} })
    assert.equal(result.isError, undefined)
    const output = result.structuredContent
    assert.ok(output && typeof output === 'object' && 'synthetic' in output)
    assert.equal(output.synthetic, true)
    if (server === 'enterprise') {
      const restricted = await client.callTool({ name: 'payment.release', arguments: {} })
      assert.equal(restricted.isError, true)
    }
    console.log(`${server}: discovered ${tools.length} tools and invoked ${tool}`)
  } finally {
    await client.close()
  }
}

async function main() {
  await probe('commerce', 'inventory.lookup')
  await probe('enterprise', 'invoice.lookup')
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
