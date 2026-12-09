import { randomUUID } from 'node:crypto'

export class BudgetLedger {
  private spentCents = 0
  private reservedCents = 0
  private reservations = new Map<string, number>()

  constructor(readonly limitCents: number) {
    this.validate(limitCents)
  }

  snapshot() {
    return {
      limitCents: this.limitCents,
      spentCents: this.spentCents,
      reservedCents: this.reservedCents,
      remainingCents: this.limitCents - this.spentCents - this.reservedCents,
    }
  }

  reserve(cents: number): string | undefined {
    this.validate(cents)
    if (cents > this.snapshot().remainingCents) return
    const reservation = randomUUID()
    this.reservedCents += cents
    this.reservations.set(reservation, cents)
    return reservation
  }

  reconcile(reservation: string, actualCents: number) {
    this.validate(actualCents)
    const reserved = this.reservations.get(reservation)
    if (reserved === undefined) throw new Error('Unknown budget reservation.')
    if (actualCents > reserved) throw new Error('Usage exceeds the budget reservation.')
    this.spentCents += actualCents
    this.reservedCents -= reserved
    this.reservations.delete(reservation)
  }

  private validate(cents: number) {
    if (!Number.isSafeInteger(cents) || cents < 0) throw new Error('Expected a nonnegative integer number of cents.')
  }
}
