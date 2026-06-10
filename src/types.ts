export type Stage =
  | 'initiated'
  | 'debited'
  | 'placed'
  | 'accepted'
  | 'nav_applied'
  | 'allotted'
  | 'reflected'
  | 'reconciled'

export type BreakType =
  | 'order_failed'
  | 'nav_slip'
  | 'partial_allotment'
  | 'allotment_pending'
  | 'amount_mismatch'
  | 'sip_bounce'
  | 'duplicate_debit'

export interface Leg {
  amount?: number
  units?: number
  ref?: string
  at?: number
}

export interface User {
  id: string
  name: string
  tier: 'standard' | 'premier' | 'private'
  credits: number
}

export interface Fund {
  id: string
  name: string
  category: 'equity' | 'debt' | 'hybrid' | 'liquid'
  nav: number
  navDate: number
}

export interface Portfolio {
  id: string
  name: string
  risk: 'conservative' | 'balanced' | 'aggressive'
  allocation: { fundId: string; weight: number }[]
}

export interface Order {
  id: string
  userId: string
  portfolioId: string
  fundId: string
  kind: 'lumpsum' | 'sip' | 'redeem'
  amount: number
  createdAt: number
  stage: Stage
  navApplied?: number
  navDate?: number
  units?: number
  folio?: string
  settlementDate?: number
  legs: { debit?: Leg; exchange?: Leg; allotment?: Leg }
  flag?: BreakType
}

export interface Mandate {
  id: string
  userId: string
  rail: 'NACH' | 'UPI_AUTOPAY'
  status: 'pending' | 'active' | 'failed' | 'expired'
  maxAmount: number
  sip: { portfolioId: string; amount: number; dayOfMonth: number; nextRun: number }
  registeredAt?: number
  expiresAt?: number
}

export interface Exception {
  orderId: string
  type: BreakType
  exposure: number
  severity: 'low' | 'medium' | 'high'
  ageDays: number
  rootCause: string
  suggestedAction: string
  status: 'open' | 'investigating' | 'resolved'
}

export interface LedgerEntry {
  id: string
  at: number
  type: 'load' | 'invest' | 'sip_debit' | 'refund'
  amount: number
  description: string
  orderId?: string
  runningBalance: number
}
