import type { Order, User, Exception, BreakType } from '../../types'

const rootCauseText: Record<BreakType, string> = {
  order_failed:
    'Wallet was debited but the order was not forwarded to the exchange. Money is in limbo.',
  nav_slip:
    "Order arrived after the 3:00 PM NAV cutoff. Units will be allotted at the next business day's NAV.",
  partial_allotment:
    'The RTA allotted fewer units than expected. Possible partial fill at the fund level.',
  allotment_pending:
    'Settlement date has passed (T+1) but no allotment record has been received from the RTA.',
  amount_mismatch:
    'The wallet debit amount does not match the exchange order confirmation amount.',
  sip_bounce:
    'Insufficient wallet credits on the SIP execution date. The mandate is active but the debit failed.',
  duplicate_debit:
    'Two debit entries found for the same order reference. Client may have been charged twice.',
}

const suggestedActionText: Record<BreakType, string> = {
  order_failed:
    'Escalate to exchange ops team immediately. Verify order status on BSE platform and re-submit or refund.',
  nav_slip:
    "Notify client of NAV date change. No action required unless client wishes to cancel.",
  partial_allotment:
    'Contact RTA to confirm final allotment. Refund the balance amount or carry forward.',
  allotment_pending:
    'Raise a support ticket with the RTA. If no response in 24h, escalate to fund house.',
  amount_mismatch:
    'Reconcile against bank statement. Initiate refund for the excess debit or collect the shortfall.',
  sip_bounce:
    'Notify client to add credits. Retry the SIP installment or pause the mandate.',
  duplicate_debit:
    'Immediately refund the duplicate debit. Audit the payment rail for double-trigger events.',
}

function severityRank(s: 'low' | 'medium' | 'high'): number {
  return s === 'high' ? 3 : s === 'medium' ? 2 : 1
}

function computeSeverity(
  amount: number,
  type: BreakType,
  tier: User['tier'],
  ageDays: number
): 'low' | 'medium' | 'high' {
  const highRiskTypes: BreakType[] = ['order_failed', 'duplicate_debit', 'amount_mismatch']
  if (highRiskTypes.includes(type) && (amount >= 200000 || tier === 'private')) return 'high'
  if (highRiskTypes.includes(type) || ageDays >= 3) return 'medium'
  return 'low'
}

export function deriveExceptions(
  orders: Order[],
  user: User,
  currentDay: number,
  statusMap: Record<string, 'open' | 'investigating' | 'resolved'>
): Exception[] {
  const exceptions: Exception[] = []

  for (const order of orders) {
    if (order.stage === 'reconciled') continue

    const age = currentDay - order.createdAt

    // order_failed: stuck in debited/placed with debit leg present but no exchange leg
    if (
      order.flag === 'order_failed' ||
      ((order.stage === 'debited' || order.stage === 'placed') &&
        order.legs.debit &&
        !order.legs.exchange &&
        age > 1)
    ) {
      exceptions.push({
        orderId: order.id,
        type: 'order_failed',
        exposure: order.amount,
        severity: computeSeverity(order.amount, 'order_failed', user.tier, age),
        ageDays: age,
        rootCause: rootCauseText.order_failed,
        suggestedAction: suggestedActionText.order_failed,
        status: statusMap[order.id] ?? 'open',
      })
      continue
    }

    // nav_slip
    if (order.flag === 'nav_slip') {
      exceptions.push({
        orderId: order.id,
        type: 'nav_slip',
        exposure: order.amount,
        severity: computeSeverity(order.amount, 'nav_slip', user.tier, age),
        ageDays: age,
        rootCause: rootCauseText.nav_slip,
        suggestedAction: suggestedActionText.nav_slip,
        status: statusMap[order.id] ?? 'open',
      })
    }

    // allotment_pending
    if (
      order.flag === 'allotment_pending' ||
      (order.settlementDate !== undefined &&
        currentDay > order.settlementDate &&
        !order.legs.allotment &&
        order.stage !== 'initiated' &&
        order.stage !== 'debited')
    ) {
      exceptions.push({
        orderId: order.id,
        type: 'allotment_pending',
        exposure: order.amount,
        severity: computeSeverity(order.amount, 'allotment_pending', user.tier, age),
        ageDays: age,
        rootCause: rootCauseText.allotment_pending,
        suggestedAction: suggestedActionText.allotment_pending,
        status: statusMap[order.id] ?? 'open',
      })
    }

    // amount_mismatch
    if (order.flag === 'amount_mismatch') {
      exceptions.push({
        orderId: order.id,
        type: 'amount_mismatch',
        exposure: order.amount,
        severity: computeSeverity(order.amount, 'amount_mismatch', user.tier, age),
        ageDays: age,
        rootCause: rootCauseText.amount_mismatch,
        suggestedAction: suggestedActionText.amount_mismatch,
        status: statusMap[order.id] ?? 'open',
      })
    }

    // sip_bounce
    if (order.flag === 'sip_bounce') {
      exceptions.push({
        orderId: order.id,
        type: 'sip_bounce',
        exposure: order.amount,
        severity: computeSeverity(order.amount, 'sip_bounce', user.tier, age),
        ageDays: age,
        rootCause: rootCauseText.sip_bounce,
        suggestedAction: suggestedActionText.sip_bounce,
        status: statusMap[order.id] ?? 'open',
      })
    }

    // duplicate_debit
    if (order.flag === 'duplicate_debit') {
      exceptions.push({
        orderId: order.id,
        type: 'duplicate_debit',
        exposure: order.amount,
        severity: computeSeverity(order.amount, 'duplicate_debit', user.tier, age),
        ageDays: age,
        rootCause: rootCauseText.duplicate_debit,
        suggestedAction: suggestedActionText.duplicate_debit,
        status: statusMap[order.id] ?? 'open',
      })
    }
  }

  return exceptions.sort((a, b) => severityRank(b.severity) - severityRank(a.severity))
}
