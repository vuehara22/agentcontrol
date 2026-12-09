import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { z } from 'zod'
import { mcpServers, tools, type ServerId } from './registry'

const recordId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/)
const toolInput = z.object({ id: recordId.optional() }).strict()
const toolOutput = z.object({
  id: recordId,
  recordType: z.string(),
  outcome: z.string(),
  synthetic: z.literal(true),
}).strict()

export type SyntheticToolOutput = z.infer<typeof toolOutput>

export function createSyntheticServer(serverId: ServerId): McpServer {
  const definition = mcpServers.find(server => server.id === serverId)
  if (!definition) throw new Error('MCP server is not registered')

  const server = new McpServer({ name: definition.id, version: '0.1.0' })
  for (const tool of tools.filter(entry => entry.serverId === serverId)) {
    server.registerTool(tool.name, {
      description: tool.description,
      inputSchema: toolInput,
      outputSchema: toolOutput,
    }, ({ id }) => {
      if (tool.risk === 'restricted') {
        return { isError: true, content: [{ type: 'text', text: 'Restricted synthetic operation' }] }
      }
      const structuredContent = {
        id: id ?? tool.defaultId,
        recordType: tool.recordType,
        outcome: tool.outcome,
        synthetic: true as const,
      }
      return {
        structuredContent,
        content: [{ type: 'text', text: JSON.stringify(structuredContent) }],
      }
    })
  }
  return server
}

async function withMcpClient<Result>(
  serverId: ServerId,
  operation: (client: Client) => Promise<Result>,
): Promise<Result> {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
  const server = createSyntheticServer(serverId)
  const client = new Client({ name: 'agentcontrol-gateway', version: '0.1.0' })
  try {
    await server.connect(serverTransport)
    await client.connect(clientTransport, { timeout: 1500 })
    return await operation(client)
  } finally {
    await Promise.allSettled([client.close(), server.close()])
  }
}

export function discoverTools(serverId: ServerId) {
  return withMcpClient(serverId, client => client.listTools(undefined, { timeout: 1500 }))
}

export async function invokeTool(name: string, args: Record<string, unknown>): Promise<SyntheticToolOutput> {
  const tool = tools.find(entry => entry.name === name)
  if (!tool || tool.risk === 'restricted') throw new Error('MCP tool is not invocable')

  const input = toolInput.parse(args)
  const result = await withMcpClient(tool.serverId, client => client.callTool(
    { name: tool.name, arguments: input },
    undefined,
    { timeout: tool.timeoutMs },
  ))
  if (result.isError) throw new Error('MCP tool returned an error')
  return toolOutput.parse(result.structuredContent)
}
