export type RateDecision = { allowed: true; remaining: number } | { allowed: false; retryAfterMs: number }

export class SlidingWindowLimit {
  private readonly windows = new Map<string, number[]>()

  constructor(
    private readonly capacity: number,
    private readonly intervalMs: number,
    private readonly maxKeys: number,
    private readonly clock: () => number = Date.now,
  ) {
    if (![capacity, intervalMs, maxKeys].every(value => Number.isSafeInteger(value) && value > 0)) {
      throw new Error('Rate limit configuration must use positive integers.')
    }
  }

  consume(key: string): RateDecision {
    const current = this.clock()
    const cutoff = current - this.intervalMs
    if (!this.windows.has(key) && this.windows.size >= this.maxKeys) {
      for (const [existing, times] of this.windows) {
        if (times.at(-1)! <= cutoff) this.windows.delete(existing)
      }
      if (this.windows.size >= this.maxKeys) return { allowed: false, retryAfterMs: this.intervalMs }
    }

    const times = (this.windows.get(key) ?? []).filter(time => time > cutoff)
    if (times.length >= this.capacity) {
      return { allowed: false, retryAfterMs: times[0] + this.intervalMs - current }
    }

    times.push(current)
    this.windows.set(key, times)
    return { allowed: true, remaining: this.capacity - times.length }
  }
}
