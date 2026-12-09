import type { Agent, DemoResult, Scenario } from './contracts'
import type { mcpServers, tools, ServerId } from './registry'

type DemoRequest = {
  scenario: Scenario
  agentId: string
  approvalId?: string
  approval?: 'approve' | 'reject'
  rejectionReason?: string
}

type ClientOptions = {
  timeoutMs?: number
  headers?: HeadersInit
}

export class AgentControlError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'AgentControlError'
  }
}

export class AgentControlClient {
  private readonly baseUrl: URL
  private readonly timeoutMs: number
  private readonly headers: Headers
  private sessionCookie: string | undefined

  constructor(baseUrl: string, options: ClientOptions = {}) {
    this.baseUrl = new URL(baseUrl)
    this.timeoutMs = options.timeoutMs ?? 5000
    this.headers = new Headers(options.headers)
  }

  run(request: DemoRequest): Promise<DemoResult> {
    return this.request<DemoResult>('/api/demo', request)
  }

  decide(agentId: string, approvalId: string, approval: 'approve' | 'reject', rejectionReason?: string) {
    return this.run({ scenario: 'sensitive', agentId, approvalId, approval, rejectionReason })
  }

  registry() {
    return this.request<{ agents: Agent[]; tools: typeof tools; servers: typeof mcpServers }>('/api/registry')
  }

  discover(serverId: ServerId) {
    return this.request<{ tools: Array<{ name: string; description?: string }> }>(
      `/api/registry?serverId=${encodeURIComponent(serverId)}`,
    )
  }

  health() {
    return this.request<{ service: string; status: string; mode: string }>('/api/health')
  }

  private async request<Result>(path: string, body?: DemoRequest): Promise<Result> {
    const headers = new Headers(this.headers)
    if (body) headers.set('Content-Type', 'application/json')
    if (body && this.sessionCookie) headers.set('Cookie', this.sessionCookie)

    const signal = AbortSignal.timeout(this.timeoutMs)
    let response: Response
    try {
      response = await fetch(new URL(path, this.baseUrl), {
        method: body ? 'POST' : 'GET',
        body: body && JSON.stringify(body),
        credentials: 'same-origin',
        redirect: 'error',
        headers,
        signal,
      })
    } catch (error) {
      if (signal.aborted) throw new AgentControlError('AgentControl request timed out', 408)
      throw error
    }

    if (body) {
      for (const cookie of response.headers.getSetCookie?.() ?? []) {
        const pair = cookie.split(';', 1)[0]
        if (/^agentcontrol-demo=[a-f0-9-]{36}$/i.test(pair)) this.sessionCookie = pair
      }
    }

    const data: unknown = await response.json().catch(() => undefined)
    if (!response.ok || data === undefined) {
      const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : 'AgentControl returned an unexpected response'
      throw new AgentControlError(message, response.status)
    }

    return data as Result
  }
}
