import { create } from 'zustand'
import type { User, Fund, Portfolio, Order, Mandate, LedgerEntry } from '../types'
import { seedUser, seedFunds, seedPortfolios } from './seedData'
import { advanceOrderStage } from './engine/advanceDay'
import { processSips } from './engine/sipEngine'

interface BreakBudget {
  order_failed: boolean
  nav_slip: boolean
  allotment_pending: boolean
}

interface HeliosState {
  user: User
  funds: Fund[]
  portfolios: Portfolio[]
  orders: Order[]
  mandates: Mandate[]
  ledger: LedgerEntry[]
  currentDay: number
  exceptionStatuses: Record<string, 'open' | 'investigating' | 'resolved'>
  breakBudget: BreakBudget

  reset: () => void
  loadCredits: (amount: number) => void
  invest: (portfolioId: string, amount: number) => void
  setupSIP: (portfolioId: string, amount: number, dayOfMonth: number, rail: 'NACH' | 'UPI_AUTOPAY') => void
  advanceDay: () => void
  advanceNDays: (n: number) => void
  updateExceptionStatus: (orderId: string, status: 'investigating' | 'resolved') => void
}

function initialState() {
  return {
    user: seedUser(),
    funds: seedFunds(),
    portfolios: seedPortfolios(),
    orders: [] as Order[],
    mandates: [] as Mandate[],
    ledger: [] as LedgerEntry[],
    currentDay: 0,
    exceptionStatuses: {} as Record<string, 'open' | 'investigating' | 'resolved'>,
    breakBudget: { order_failed: false, nav_slip: false, allotment_pending: false },
  }
}

export const useStore = create<HeliosState>((set, get) => ({
  ...initialState(),

  reset: () => set(initialState()),

  loadCredits: (amount) => {
    set((state) => {
      const newBalance = state.user.credits + amount
      const entry: LedgerEntry = {
        id: crypto.randomUUID(),
        at: state.currentDay,
        type: 'load',
        amount,
        description: 'Credits loaded',
        runningBalance: newBalance,
      }
      return {
        user: { ...state.user, credits: newBalance },
        ledger: [...state.ledger, entry],
      }
    })
  },

  invest: (portfolioId, amount) => {
    const state = get()
    const portfolio = state.portfolios.find((p) => p.id === portfolioId)
    if (!portfolio) return
    if (amount > state.user.credits) return

    const newBalance = state.user.credits - amount
    const newOrders: Order[] = []
    let allocated = 0

    portfolio.allocation.forEach(({ fundId, weight }, idx) => {
      const isLast = idx === portfolio.allocation.length - 1
      const orderAmount = isLast
        ? Math.round((amount - allocated) * 100) / 100
        : Math.round(amount * weight * 100) / 100
      allocated += orderAmount

      newOrders.push({
        id: crypto.randomUUID(),
        userId: state.user.id,
        portfolioId,
        fundId,
        kind: 'lumpsum',
        amount: orderAmount,
        createdAt: state.currentDay,
        stage: 'initiated',
        legs: {},
      })
    })

    const ledgerEntry: LedgerEntry = {
      id: crypto.randomUUID(),
      at: state.currentDay,
      type: 'invest',
      amount,
      description: `Invested in ${portfolio.name}`,
      runningBalance: newBalance,
    }

    set((s) => ({
      user: { ...s.user, credits: newBalance },
      orders: [...s.orders, ...newOrders],
      ledger: [...s.ledger, ledgerEntry],
      breakBudget: { order_failed: false, nav_slip: false, allotment_pending: false },
    }))
  },

  setupSIP: (portfolioId, amount, dayOfMonth, rail) => {
    const state = get()
    const mandate: Mandate = {
      id: crypto.randomUUID(),
      userId: state.user.id,
      rail,
      status: 'active',
      maxAmount: amount,
      sip: {
        portfolioId,
        amount,
        dayOfMonth,
        nextRun: state.currentDay + dayOfMonth,
      },
      registeredAt: state.currentDay,
    }
    set((s) => ({ mandates: [...s.mandates, mandate] }))
  },

  advanceDay: () => {
    set((state) => {
      const newDay = state.currentDay + 1

      // --- Fire due SIPs first ---
      const sipResult = processSips(state.mandates, newDay, state.portfolios, state.user)
      const userAfterSip: User = {
        ...state.user,
        credits: state.user.credits + sipResult.creditDelta,
      }

      // --- Break injection ---
      const budget = { ...state.breakBudget }
      const inFlightClean = [...state.orders, ...sipResult.newOrders].filter(
        (o) => o.stage !== 'reconciled' && !o.flag
      )

      const debitedOrders = inFlightClean.filter((o) => o.stage === 'debited')
      const acceptedOrders = inFlightClean.filter((o) => o.stage === 'accepted')
      const navAppliedOrders = inFlightClean.filter((o) => o.stage === 'nav_applied')

      const breakTargets: Record<string, 'order_failed' | 'nav_slip' | 'allotment_pending'> = {}

      if (!budget.order_failed && debitedOrders.length >= 2) {
        breakTargets[debitedOrders[debitedOrders.length - 1].id] = 'order_failed'
        budget.order_failed = true
      }
      if (!budget.nav_slip && acceptedOrders.length >= 2) {
        breakTargets[acceptedOrders[acceptedOrders.length - 1].id] = 'nav_slip'
        budget.nav_slip = true
      }
      if (!budget.allotment_pending && navAppliedOrders.length >= 2) {
        breakTargets[navAppliedOrders[navAppliedOrders.length - 1].id] = 'allotment_pending'
        budget.allotment_pending = true
      }

      // --- Advance all orders ---
      const allOrders = [...state.orders, ...sipResult.newOrders]
      const newOrders = allOrders.map((order) => {
        if (order.stage === 'reconciled') return order
        if (order.flag === 'order_failed' || order.flag === 'allotment_pending') return order
        if (order.flag === 'sip_bounce') return order

        if (order.stage === 'reflected') {
          const { debit, exchange, allotment } = order.legs
          if (
            debit && exchange && allotment &&
            Math.abs((debit.amount ?? 0) - (exchange.amount ?? 0)) < 0.01
          ) {
            return { ...order, stage: 'reconciled' as const }
          }
          return order
        }

        const inject = breakTargets[order.id]
        return advanceOrderStage(order, newDay, state.funds, inject)
      })

      return {
        currentDay: newDay,
        user: userAfterSip,
        orders: newOrders,
        mandates: sipResult.updatedMandates,
        ledger: [...state.ledger, ...sipResult.ledgerEntries],
        breakBudget: budget,
      }
    })
  },

  advanceNDays: (n) => {
    for (let i = 0; i < n; i++) {
      get().advanceDay()
    }
  },

  updateExceptionStatus: (orderId, status) => {
    set((state) => ({
      exceptionStatuses: { ...state.exceptionStatuses, [orderId]: status },
    }))
  },
}))
