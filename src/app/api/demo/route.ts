import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { approvalTtlSeconds, consumeApproval, issueApproval } from '../../../lib/approvals'
import { scenarios } from '../../../lib/contracts'
import { runScenario } from '../../../lib/governance'
import { agents } from '../../../lib/registry'

export const runtime = 'nodejs'

const sessionCookie = 'agentcontrol-demo'
const schema = z.object({
  scenario: z.enum(scenarios),
  agentId: z.string().max(80),
  approvalId: z.string().uuid().optional(),
  rejectionReason: z.string().trim().min(1).max(240).optional(),
  approval: z.enum(['approve', 'reject']).optional(),
}).strict()

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status })
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host') ?? request.nextUrl.host
  const forwardedProtocol = request.headers.get('x-forwarded-proto')
  const protocol = forwardedProtocol === 'https' || forwardedProtocol === 'http'
    ? `${forwardedProtocol}:`
    : request.nextUrl.protocol
  if (origin && origin !== `${protocol}//${host}`) {
    return fail(403, 'Cross-origin demo requests are unavailable.')
  }
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return fail(400, 'Send an application/json request.')
  }

  const data = schema.safeParse(await request.json().catch(() => undefined))
  if (!data.success) return fail(400, 'Invalid demo request.')

  const { scenario, agentId, approvalId, approval, rejectionReason } = data.data
  if (!agents.some(agent => agent.id === agentId)) return fail(400, 'Unknown agent.')

  const existingSession = z.string().uuid().safeParse(request.cookies.get(sessionCookie)?.value)
  const session = existingSession.success ? existingSession.data : undefined

  if (rejectionReason && approval !== 'reject') return fail(400, 'A rejection reason requires a rejection decision.')

  if (approval || approvalId) {
    if (scenario !== 'sensitive' || !approval || !approvalId) {
      return fail(400, 'A valid sensitive operation and decision are required.')
    }
    if (!session || !consumeApproval(approvalId, session, agentId)) {
      return fail(409, 'Approval unavailable. Request a new approval to continue.')
    }
  } else if (scenario === 'reject') {
    return fail(400, 'Request a sensitive operation before making an approval decision.')
  }

  const reason = approval === 'reject' ? rejectionReason ?? 'Rejected by the sandbox reviewer.' : undefined
  const result = await runScenario(scenario, agentId, approval, reason)
  if (result.status !== 'pending') return NextResponse.json(result)

  const nextSession = session ?? randomUUID()
  const id = issueApproval(nextSession, agentId)
  if (!id) return fail(429, 'The approval queue is full. Try again shortly.')

  const response = NextResponse.json({ ...result, approvalId: id })
  response.cookies.set(sessionCookie, nextSession, {
    httpOnly: true,
    sameSite: 'strict',
    secure: protocol === 'https:',
    path: '/api/demo',
    maxAge: approvalTtlSeconds,
  })
  return response
}
