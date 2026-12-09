import { type NextRequest } from 'next/server'
import { discoverTools } from '../../../lib/mcp'
import { agents, mcpServers, tools } from '../../../lib/registry'

export async function GET(request: NextRequest) {
  const serverId = request.nextUrl.searchParams.get('serverId')
  if (serverId === null) return Response.json({ agents, tools, servers: mcpServers })

  const server = mcpServers.find(entry => entry.id === serverId)
  if (!server) return Response.json({ error: 'Unknown MCP server.' }, { status: 404 })

  try {
    return Response.json(await discoverTools(server.id))
  } catch {
    return Response.json({ error: 'MCP discovery failed.' }, { status: 502 })
  }
}
