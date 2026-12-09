export const scenarios = ['authorized', 'unauthorized', 'sensitive', 'reject', 'fallback', 'breaker', 'budget', 'evaluate'] as const
export type Scenario = typeof scenarios[number]
export type Trace = { stage: string; message: string; elapsedMs: number }
export type DemoResult = {
  id: string
  status: 'success' | 'pending' | 'denied' | 'rejected' | 'error'
  reason: string
  costCents: number
  traces: Trace[]
  output?: unknown
  approvalId?: string
}
export type Agent = { id: string; name: string; description: string; tools: readonly string[] }
