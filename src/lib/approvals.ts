import { randomUUID } from 'node:crypto'

export const approvalTtlSeconds = 300
const maxPending = 1024
const pending = new Map<string, { session: string; agentId: string; expires: number }>()

export function issueApproval(session: string, agentId: string, now = Date.now()) {
  for (const [id, request] of pending) {
    if (request.expires <= now) pending.delete(id)
  }
  if (pending.size >= maxPending) return undefined

  const id = randomUUID()
  pending.set(id, { session, agentId, expires: now + approvalTtlSeconds * 1000 })
  return id
}

export function consumeApproval(id: string, session: string, agentId: string, now = Date.now()) {
  const request = pending.get(id)
  if (!request || request.session !== session || request.agentId !== agentId) return false

  pending.delete(id)
  return request.expires > now
}
