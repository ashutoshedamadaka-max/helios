import { useState } from 'react'
import { AlertTriangle, ShieldCheck } from 'lucide-react'
import type { OpsView } from '../App'
import { useStore } from '../store/useStore'
import { deriveExceptions } from '../store/engine/deriveExceptions'
import type { Exception, Order } from '../types'
import { formatINR } from '../utils/format'
import { TriageDrawer } from '../components/TriageDrawer'
import { OrderTimeline } from '../components/OrderTimeline'

interface Props { view: OpsView }

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-[#12141e] border border-gray-800 rounded-2xl ${className}`}>
      {children}
    </div>
  )
}

const severityClasses = {
  high:   'bg-red-500/15 text-red-400 border border-red-500/20',
  medium: 'bg-amber-500/15 text-amber-400 border border-amber-500/20',
  low:    'bg-green-500/15 text-green-400 border border-green-500/20',
}

const statusClasses = {
  open:         'text-gray-500',
  investigating:'text-blue-400',
  resolved:     'text-green-400',
}

const typeLabels: Record<string, string> = {
  order_failed:       'Order Failed',
  nav_slip:           'NAV Slip',
  partial_allotment:  'Partial Allotment',
  allotment_pending:  'Allotment Pending',
  amount_mismatch:    'Amount Mismatch',
  sip_bounce:         'SIP Bounce',
  duplicate_debit:    'Duplicate Debit',
}

const stageBadge: Record<string, string> = {
  initiated:   'bg-gray-700 text-gray-400',
  debited:     'bg-blue-500/15 text-blue-400',
  placed:      'bg-indigo-500/15 text-indigo-400',
  accepted:    'bg-violet-500/15 text-violet-400',
  nav_applied: 'bg-purple-500/15 text-purple-400',
  allotted:    'bg-teal-500/15 text-teal-400',
  reflected:   'bg-green-500/15 text-green-400',
  reconciled:  'bg-green-600/20 text-green-300',
}

// ─── Exceptions view ──────────────────────────────────────────────────────────

function ExceptionsView() {
  const { orders, user, currentDay, exceptionStatuses, mandates } = useStore()
  const exceptions = deriveExceptions(orders, user, currentDay, exceptionStatuses)

  const [selected, setSelected] = useState<Exception | null>(null)

  const openExceptions = exceptions.filter(e => e.status !== 'resolved')
  const atRisk = exceptions.filter(e => e.severity === 'high').reduce((s, e) => s + e.exposure, 0)
  const creditsInFlight = orders
    .filter(o => !['reflected', 'reconciled'].includes(o.stage) && !o.flag)
    .reduce((s, o) => s + o.amount, 0)
  const reconMatchPct = orders.length > 0
    ? (orders.filter(o => o.stage === 'reconciled').length / orders.length) * 100
    : 100
  const bouncedMandates = mandates.filter(m => m.status === 'failed').length
  const sipBounceRate = mandates.length > 0 ? (bouncedMandates / mandates.length) * 100 : 0

  const selectedOrder: Order | undefined = selected
    ? orders.find(o => o.id === selected.orderId)
    : undefined

  return (
    <div className="p-6 space-y-5">
      {/* KPI strip */}
      <div className="flex gap-3">
        {[
          { label: 'Credits in Flight', value: formatINR(creditsInFlight), sub: 'pending settlement' },
          { label: '₹ at Risk', value: formatINR(atRisk), sub: 'high-severity only', warn: atRisk > 0 },
          { label: 'Open Breaks', value: String(openExceptions.length), sub: openExceptions.length > 0 ? 'requires attention' : 'all clear', warn: openExceptions.length > 0 },
          { label: 'Recon Match', value: `${reconMatchPct.toFixed(0)}%`, sub: 'reconciled of all orders' },
          { label: 'SIP Bounce Rate', value: `${sipBounceRate.toFixed(0)}%`, sub: 'of mandates', warn: sipBounceRate > 0 },
        ].map(({ label, value, sub, warn }) => (
          <Card key={label} className="flex-1 p-4">
            <p className="text-[11px] text-gray-500 uppercase tracking-wide mb-1">{label}</p>
            <p className={`text-xl font-semibold ${warn ? 'text-red-400' : 'text-white'}`}>{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
          </Card>
        ))}
      </div>

      {/* Exception queue */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Exception Queue
          </h3>
          {openExceptions.length === 0 && (
            <span className="text-xs text-green-400 flex items-center gap-1">
              <ShieldCheck className="w-4 h-4" /> All clear
            </span>
          )}
        </div>

        {exceptions.length === 0 ? (
          <div className="text-center py-10 text-gray-600">
            <ShieldCheck className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm">No exceptions — advance days to see breaks appear</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="pb-2 text-left font-medium">Order ID</th>
                <th className="pb-2 text-left font-medium">Type</th>
                <th className="pb-2 text-right font-medium">Exposure</th>
                <th className="pb-2 text-right font-medium">Age</th>
                <th className="pb-2 text-center font-medium">Severity</th>
                <th className="pb-2 text-center font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {exceptions.map(ex => (
                <tr
                  key={ex.orderId}
                  onClick={() => setSelected(ex)}
                  className="border-b border-gray-800/50 hover:bg-gray-800/30 cursor-pointer transition-colors"
                >
                  <td className="py-3 text-xs font-mono text-gray-500">{ex.orderId.slice(0, 12)}…</td>
                  <td className="py-3 text-gray-200 font-medium">{typeLabels[ex.type] ?? ex.type}</td>
                  <td className="py-3 text-right text-gray-300 font-medium">{formatINR(ex.exposure)}</td>
                  <td className="py-3 text-right text-gray-500">{ex.ageDays}d</td>
                  <td className="py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${severityClasses[ex.severity]}`}>
                      {ex.severity}
                    </span>
                  </td>
                  <td className="py-3 text-center">
                    <span className={`text-xs capitalize ${statusClasses[ex.status]}`}>{ex.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {selected && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setSelected(null)} />
          <TriageDrawer
            exception={selected}
            order={selectedOrder}
            onClose={() => setSelected(null)}
          />
        </>
      )}
    </div>
  )
}

// ─── Orders view ──────────────────────────────────────────────────────────────

function OrdersView() {
  const { orders, funds, portfolios, currentDay } = useStore()
  const sorted = [...orders].sort((a, b) => b.createdAt - a.createdAt)

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">All Orders</h3>
        <span className="text-sm text-gray-500">{orders.length} total</span>
      </div>

      <Card className="p-5">
        {orders.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">No orders yet. Invest to create orders.</p>
        ) : (
          <div className="space-y-3">
            {sorted.map(order => {
              const fund = funds.find(f => f.id === order.fundId)
              const portfolio = portfolios.find(p => p.id === order.portfolioId)
              const age = currentDay - order.createdAt

              return (
                <div key={order.id} className="p-4 bg-gray-800/30 rounded-xl border border-gray-800/60">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-gray-200">{fund?.name}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                          order.kind === 'sip' ? 'bg-purple-500/15 text-purple-400' : 'bg-teal-500/15 text-teal-400'
                        }`}>{order.kind}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${stageBadge[order.stage] ?? 'bg-gray-700 text-gray-400'}`}>
                          {order.stage}
                        </span>
                        {order.flag && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-red-500/15 text-red-400">
                            ⚠ {order.flag.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {portfolio?.name} · {formatINR(order.amount)} · Day {order.createdAt} · age {age}d
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {order.units !== undefined && (
                        <p className="text-sm text-gray-300 font-medium">{order.units.toFixed(3)} units</p>
                      )}
                      {order.navApplied !== undefined && (
                        <p className="text-xs text-gray-500">NAV {order.navApplied.toFixed(2)}</p>
                      )}
                    </div>
                  </div>
                  <OrderTimeline stage={order.stage} flag={order.flag} compact />
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}

// ─── Ledger view ──────────────────────────────────────────────────────────────

function LedgerView() {
  const { ledger } = useStore()
  const sorted = [...ledger].reverse()

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Wallet Ledger</h3>
        <span className="text-sm text-gray-500">{ledger.length} entries</span>
      </div>

      <Card className="p-5">
        {ledger.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">No ledger entries yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="pb-2 text-left font-medium">Day</th>
                <th className="pb-2 text-left font-medium">Type</th>
                <th className="pb-2 text-left font-medium">Description</th>
                <th className="pb-2 text-right font-medium">Amount</th>
                <th className="pb-2 text-right font-medium">Balance</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(entry => (
                <tr key={entry.id} className="border-b border-gray-800/50">
                  <td className="py-2.5 text-gray-500 tabular-nums">{entry.at}</td>
                  <td className="py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      entry.type === 'load'     ? 'bg-green-500/15 text-green-400' :
                      entry.type === 'sip_debit'? 'bg-purple-500/15 text-purple-400' :
                      entry.type === 'refund'   ? 'bg-blue-500/15 text-blue-400' :
                      'bg-gray-700 text-gray-400'
                    }`}>
                      {entry.type}
                    </span>
                  </td>
                  <td className="py-2.5 text-gray-300">{entry.description}</td>
                  <td className={`py-2.5 text-right font-medium tabular-nums ${
                    entry.type === 'load' ? 'text-green-400' : 'text-gray-300'
                  }`}>
                    {entry.type === 'load' ? '+' : '−'}{formatINR(entry.amount)}
                  </td>
                  <td className="py-2.5 text-right text-gray-400 tabular-nums">{formatINR(entry.runningBalance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function OpsConsole({ view }: Props) {
  switch (view) {
    case 'exceptions': return <ExceptionsView />
    case 'orders':     return <OrdersView />
    case 'ledger':     return <LedgerView />
  }
}
