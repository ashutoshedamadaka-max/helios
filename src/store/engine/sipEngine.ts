import type { Mandate, Portfolio, User, Order, LedgerEntry } from '../../types'

interface SipResult {
  newOrders: Order[]
  updatedMandates: Mandate[]
  ledgerEntries: LedgerEntry[]
  creditDelta: number
}

export function processSips(
  mandates: Mandate[],
  currentDay: number,
  portfolios: Portfolio[],
  user: User
): SipResult {
  const newOrders: Order[] = []
  const ledgerEntries: LedgerEntry[] = []
  const updatedMandates: Mandate[] = []
  let creditDelta = 0

  for (const mandate of mandates) {
    if (mandate.status !== 'active') {
      updatedMandates.push(mandate)
      continue
    }

    const isDueDay = currentDay > 0 && currentDay % 30 === mandate.sip.dayOfMonth % 30
    if (!isDueDay) {
      updatedMandates.push(mandate)
      continue
    }

    const sipAmount = mandate.sip.amount
    const portfolio = portfolios.find((p) => p.id === mandate.sip.portfolioId)
    if (!portfolio) {
      updatedMandates.push(mandate)
      continue
    }

    // Insufficient credits → bounce
    if (user.credits + creditDelta < sipAmount) {
      const bounceEntry: LedgerEntry = {
        id: crypto.randomUUID(),
        at: currentDay,
        type: 'sip_debit',
        amount: 0,
        description: `SIP BOUNCED — ${portfolio.name} (insufficient credits)`,
        runningBalance: user.credits + creditDelta,
      }
      ledgerEntries.push(bounceEntry)

      // Create a bounce-flagged order stub (no real debit)
      newOrders.push({
        id: crypto.randomUUID(),
        userId: user.id,
        portfolioId: portfolio.id,
        fundId: portfolio.allocation[0].fundId,
        kind: 'sip',
        amount: sipAmount,
        createdAt: currentDay,
        stage: 'initiated',
        legs: {},
        flag: 'sip_bounce',
      })

      updatedMandates.push({ ...mandate, status: 'failed' })
      continue
    }

    // Happy path: fan out per-fund SIP orders
    let allocated = 0
    portfolio.allocation.forEach(({ fundId, weight }, idx) => {
      const isLast = idx === portfolio.allocation.length - 1
      const orderAmount = isLast
        ? Math.round((sipAmount - allocated) * 100) / 100
        : Math.round(sipAmount * weight * 100) / 100
      allocated += orderAmount

      newOrders.push({
        id: crypto.randomUUID(),
        userId: user.id,
        portfolioId: portfolio.id,
        fundId,
        kind: 'sip',
        amount: orderAmount,
        createdAt: currentDay,
        stage: 'initiated',
        legs: {},
      })
    })

    creditDelta -= sipAmount
    const newBalance = user.credits + creditDelta
    ledgerEntries.push({
      id: crypto.randomUUID(),
      at: currentDay,
      type: 'sip_debit',
      amount: sipAmount,
      description: `SIP debit — ${portfolio.name}`,
      runningBalance: newBalance,
    })

    updatedMandates.push({
      ...mandate,
      sip: { ...mandate.sip, nextRun: currentDay + 30 },
    })
  }

  return { newOrders, updatedMandates, ledgerEntries, creditDelta }
}
