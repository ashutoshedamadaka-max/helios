export interface Cashflow {
  amount: number  // negative = outflow, positive = inflow
  day: number     // day-index
}

export function computeXirr(cashflows: Cashflow[]): number | null {
  if (cashflows.length < 2) return null

  // All outflows or all inflows → undefined
  const hasPositive = cashflows.some((c) => c.amount > 0)
  const hasNegative = cashflows.some((c) => c.amount < 0)
  if (!hasPositive || !hasNegative) return null

  const minDay = Math.min(...cashflows.map((c) => c.day))
  const t = cashflows.map((c) => (c.day - minDay) / 365)

  function npv(rate: number): number {
    return cashflows.reduce((sum, cf, i) => sum + cf.amount / Math.pow(1 + rate, t[i]), 0)
  }

  function dnpv(rate: number): number {
    return cashflows.reduce(
      (sum, cf, i) => sum + (-t[i] * cf.amount) / Math.pow(1 + rate, t[i] + 1),
      0
    )
  }

  let rate = 0.1
  for (let iter = 0; iter < 100; iter++) {
    const f = npv(rate)
    const df = dnpv(rate)
    if (Math.abs(df) < 1e-12) return null
    const newRate = rate - f / df
    if (Math.abs(newRate - rate) < 1e-7) return newRate
    rate = newRate
    if (rate <= -1) return null
  }

  return null
}
