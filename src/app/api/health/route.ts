export function GET() {
  return Response.json({ service: 'agentcontrol', status: 'ok', mode: 'synthetic' })
}
