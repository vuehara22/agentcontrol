import assert from 'node:assert/strict'
import test from 'node:test'
import { NextRequest } from 'next/server'
import { POST } from '../src/app/api/demo/route'
import { approvalTtlSeconds, consumeApproval, issueApproval } from '../src/lib/approvals'

function request(body: unknown, headers: Record<string, string> = {}) {
  return POST(new NextRequest('https://example.test/api/demo', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  }))
}

const sensitive = { scenario: 'sensitive', agentId: 'finance-ops' }

test('the API rejects foreign origins, unknown fields and unmatched decisions', async () => {
  assert.equal((await request(sensitive, { origin: 'https://foreign.test' })).status, 403)
  assert.equal((await request({ ...sensitive, tool: 'invoice.lookup' })).status, 400)
  assert.equal((await request({ ...sensitive, approval: 'approve' })).status, 400)
})

test('approval is bound to its session and agent and can only be used once', async () => {
  const pending = await request(sensitive, { origin: 'https://example.test' })
  assert.equal(pending.status, 200)
  const { approvalId, status } = await pending.json()
  assert.equal(status, 'pending')
  assert.ok(approvalId)
  const cookie = pending.headers.get('set-cookie')
  assert.ok(cookie)
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /Secure/i)
  assert.match(cookie, /SameSite=strict/i)

  const decision = { ...sensitive, approvalId, approval: 'approve' }
  const session = { cookie: cookie.split(';', 1)[0] }
  assert.equal((await request(decision)).status, 409)
  assert.equal((await request({ ...decision, agentId: 'customer-support' }, session)).status, 409)

  const concurrent = await Promise.all([request(decision, session), request(decision, session)])
  assert.deepEqual(concurrent.map(response => response.status).sort(), [200, 409])
  const resolved = await concurrent.find(response => response.status === 200)!.json()
  assert.equal(resolved.status, 'success')
  assert.ok(resolved.traces.some((trace: { stage: string }) => trace.stage === 'mcp'))
})

test('rejection consumes the approval without invoking the tool', async () => {
  const pending = await request(sensitive)
  const cookie = pending.headers.get('set-cookie')
  assert.ok(cookie)
  const { approvalId } = await pending.json()
  const decision = { ...sensitive, approvalId, approval: 'reject' }
  const session = { cookie: cookie.split(';', 1)[0] }
  const result = await request(decision, session)
  assert.equal(result.status, 200)
  const body = await result.json()
  assert.equal(body.status, 'rejected')
  assert.equal(body.traces.some((trace: { stage: string }) => trace.stage === 'mcp'), false)
  assert.equal((await request(decision, session)).status, 409)
})

test('an expired approval fails closed', () => {
  const issuedAt = Date.now()
  const id = issueApproval('session-a', 'finance-ops', issuedAt)
  assert.ok(id)
  assert.equal(consumeApproval(id, 'session-a', 'finance-ops', issuedAt + approvalTtlSeconds * 1000), false)
})
