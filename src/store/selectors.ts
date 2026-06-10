import type { Order, Fund } from '../types'

export interface Holding {
  fundId: string
  fundName: string
  units: number
  investedAmount: number
  currentValue: number
}

export function deriveHoldings(orders: Order[], funds: Fund[]): Holding[] {
  const map: Record<string, Holding> = {}

  for (const order of orders) {
    if (order.stage !== 'reflected' && order.stage !== 'reconciled') continue
    const fund = funds.find((f) => f.id === order.fundId)
    if (!fund) continue

    if (!map[order.fundId]) {
      map[order.fundId] = {
        fundId: fund.id,
        fundName: fund.name,
        units: 0,
        investedAmount: 0,
        currentValue: 0,
      }
    }
    map[order.fundId].units += order.units ?? 0
    map[order.fundId].investedAmount += order.amount
  }

  // Recompute currentValue using latest NAV
  for (const holding of Object.values(map)) {
    const fund = funds.find((f) => f.id === holding.fundId)!
    holding.currentValue = Math.round(holding.units * fund.nav * 100) / 100
  }

  return Object.values(map)
}
