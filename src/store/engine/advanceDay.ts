import type { Order, Fund } from '../../types'

export function advanceOrderStage(
  order: Order,
  currentDay: number,
  funds: Fund[],
  injectBreak?: 'order_failed' | 'nav_slip' | 'allotment_pending'
): Order {
  const next: Order = { ...order, legs: { ...order.legs } }

  switch (order.stage) {
    case 'initiated':
      next.stage = 'debited'
      next.legs = {
        ...next.legs,
        debit: { amount: order.amount, ref: `wal_${order.id.slice(0, 8)}`, at: currentDay },
      }
      break

    case 'debited':
      // order_failed: money in limbo — stop advancing
      if (injectBreak === 'order_failed') {
        next.flag = 'order_failed'
        return next
      }
      next.stage = 'placed'
      next.legs = {
        ...next.legs,
        exchange: { amount: order.amount, ref: `exc_${order.id.slice(0, 8)}`, at: currentDay },
      }
      break

    case 'placed':
      next.stage = 'accepted'
      break

    case 'accepted': {
      next.stage = 'nav_applied'
      const fund = funds.find((f) => f.id === order.fundId)!
      // nav_slip: apply slightly different NAV (next-day simulation)
      next.navApplied = injectBreak === 'nav_slip' ? fund.nav * 1.002 : fund.nav
      next.navDate = currentDay
      if (injectBreak === 'nav_slip') next.flag = 'nav_slip'
      break
    }

    case 'nav_applied': {
      next.stage = 'allotted'
      next.units = Math.round((order.amount / next.navApplied!) * 1000) / 1000
      next.folio = `FOL${order.userId.toUpperCase()}${order.fundId.toUpperCase()}`
      // allotment_pending: set settlementDate in the past but don't add allotment leg
      if (injectBreak === 'allotment_pending') {
        next.settlementDate = currentDay - 2
        next.flag = 'allotment_pending'
        return next
      }
      next.settlementDate = (order.navDate ?? currentDay) + 1
      next.legs = {
        ...next.legs,
        allotment: { units: next.units, ref: `rta_${order.id.slice(0, 8)}`, at: currentDay },
      }
      break
    }

    case 'allotted':
      next.stage = 'reflected'
      break

    // 'reflected' → reconciliation handled in Phase 4 / store
    default:
      break
  }

  return next
}
