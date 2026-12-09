import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { createSyntheticServer } from '../src/lib/mcp'

async function main() {
  const serverId = process.argv[2]
  if (serverId !== 'commerce' && serverId !== 'enterprise') {
    throw new Error('Select the commerce or enterprise MCP server')
  }
  await createSyntheticServer(serverId).connect(new StdioServerTransport())
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
