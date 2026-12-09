type CircuitState = 'closed' | 'open' | 'half-open'

export class CircuitBreaker {
  private failures = 0
  private retryAt = 0
  private probing = false
  private generation = 0
  private current: CircuitState = 'closed'

  constructor(
    private readonly threshold: number,
    private readonly cooldownMs: number,
    private readonly clock: () => number = Date.now,
  ) {
    if (![threshold, cooldownMs].every(value => Number.isSafeInteger(value) && value > 0)) {
      throw new Error('Circuit breaker configuration must use positive integers.')
    }
  }

  get state(): CircuitState {
    return this.current
  }

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.current === 'open') {
      if (this.clock() < this.retryAt) throw new ProviderFailure('circuit_open')
      this.current = 'half-open'
    }
    if (this.current === 'half-open') {
      if (this.probing) throw new ProviderFailure('circuit_open')
      this.probing = true
    }
    const isProbe = this.current === 'half-open'
    const generation = this.generation
    try {
      const result = await task()
      if (generation === this.generation) {
        this.failures = 0
        this.current = 'closed'
      }
      return result
    } catch (error) {
      if (generation === this.generation) {
        this.failures += 1
        if (isProbe || this.failures >= this.threshold) {
          this.generation += 1
          this.current = 'open'
          this.retryAt = this.clock() + this.cooldownMs
        }
      }
      throw error
    } finally {
      if (isProbe) this.probing = false
    }
  }
}

type FailureCode = 'timeout' | 'unavailable' | 'circuit_open'
export class ProviderFailure extends Error {
  constructor(readonly code: FailureCode) {
    super(code)
  }
}

type ModelOutput = { text: string; usage: { inputTokens: number; outputTokens: number; synthetic: true } }
export type Provider = {
  id: string
  model: string
  generate: (prompt: string, signal: AbortSignal) => Promise<ModelOutput>
}

export function sandboxProvider(id: string, mode: 'healthy' | 'timeout' | 'unavailable'): Provider {
  return {
    id,
    model: 'sandbox-summary-v1',
    async generate(prompt, signal) {
      if (mode === 'timeout') {
        await new Promise<void>((_, reject) => {
          signal.addEventListener('abort', () => reject(new ProviderFailure('timeout')), { once: true })
        })
      }
      if (mode === 'unavailable') throw new ProviderFailure('unavailable')
      const output = `Synthetic operations summary: ${prompt}`
      const count = (text: string) => text.trim().split(/\s+/).filter(Boolean).length
      return { text: output, usage: { inputTokens: count(prompt), outputTokens: count(output), synthetic: true } }
    },
  }
}

export async function executeProvider(provider: Provider, prompt: string, timeoutMs: number) {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new ProviderFailure('timeout'))
    }, timeoutMs)
  })
  try {
    return await Promise.race([provider.generate(prompt, controller.signal), deadline])
  } finally {
    clearTimeout(timer)
  }
}

export async function routeProvider(
  providers: readonly Provider[],
  allowedModels: readonly string[],
  prompt: string,
  onAttempt: (event: string) => void,
) {
  const attempts: { provider: string; model: string; outcome: string }[] = []
  for (const provider of providers) {
    if (!allowedModels.includes(provider.model)) continue
    onAttempt(`Routing to ${provider.id} (${provider.model})`)
    try {
      const result = await executeProvider(provider, prompt, 30)
      attempts.push({ provider: provider.id, model: provider.model, outcome: 'success' })
      return { ...result, provider: provider.id, model: provider.model, attempts }
    } catch (error) {
      if (!(error instanceof ProviderFailure)) throw error
      attempts.push({ provider: provider.id, model: provider.model, outcome: error.code })
      onAttempt(`${provider.id}: ${error.code}`)
    }
  }
  throw new ProviderFailure('unavailable')
}
