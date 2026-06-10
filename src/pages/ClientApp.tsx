import { useState, useMemo } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'
import {
  PlusCircle, TrendingUp, TrendingDown, AlertCircle,
  RefreshCw, X, ChevronDown,
} from 'lucide-react'
import type { ClientView } from '../App'
import { useStore } from '../store/useStore'
import { deriveHoldings } from '../store/selectors'
import { computeXirr } from '../store/engine/xirr'
import type { Cashflow } from '../store/engine/xirr'
import { formatINR, formatUnits } from '../utils/format'
import { AllocationDonut } from '../components/AllocationDonut'
import { OrderTimeline } from '../components/OrderTimeline'

interface Props { view: ClientView }

// ─── shared helpers ──────────────────────────────────────────────────────────

const DONUT_COLORS = ['#14b8a6', '#0891b2', '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b']

const riskBadge: Record<string, string> = {
  conservative: 'bg-green-500/15 text-green-400',
  balanced: 'bg-amber-500/15 text-amber-400',
  aggressive: 'bg-red-500/15 text-red-400',
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-[#12141e] border border-gray-800 rounded-2xl ${className}`}>
      {children}
    </div>
  )
}

function KpiCard({
  label, value, sub, positive,
}: {
  label: string; value: string; sub?: string; positive?: boolean
}) {
  return (
    <Card className="p-5 flex-1">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-semibold text-white">{value}</p>
      {sub && (
        <p className={`text-xs mt-1 flex items-center gap-1 ${
          positive === undefined ? 'text-gray-500' :
          positive ? 'text-green-400' : 'text-red-400'
        }`}>
          {positive !== undefined && (
            positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />
          )}
          {sub}
        </p>
      )}
    </Card>
  )
}

// ─── Dashboard view ───────────────────────────────────────────────────────────

function DashboardView() {
  const { user, funds, orders, ledger, currentDay, loadCredits } = useStore()
  const [loadInput, setLoadInput] = useState('')
  const [showLoad, setShowLoad] = useState(false)

  const holdings = deriveHoldings(orders, funds)
  const totalValue = holdings.reduce((s, h) => s + h.currentValue, 0)
  const totalInvested = holdings.reduce((s, h) => s + h.investedAmount, 0)
  const pnl = totalValue - totalInvested
  const pnlPct = totalInvested > 0 ? (pnl / totalInvested) * 100 : 0

  const cashflows = useMemo<Cashflow[]>(() => {
    const out = ledger
      .filter(e => e.type === 'invest' || e.type === 'sip_debit')
      .map(e => ({ amount: -e.amount, day: e.at }))
    if (totalValue > 0) out.push({ amount: totalValue, day: currentDay })
    return out
  }, [ledger, totalValue, currentDay])

  const xirr = computeXirr(cashflows)

  const chartData = useMemo(() => {
    const pts = [{ day: 0, balance: 0, invested: 0 }]
    let inv = 0
    for (const e of ledger) {
      if (e.type === 'invest' || e.type === 'sip_debit') inv += e.amount
      pts.push({ day: e.at, balance: e.runningBalance, invested: inv })
    }
    if (pts[pts.length - 1].day !== currentDay) {
      pts.push({ day: currentDay, balance: user.credits, invested: inv })
    }
    return pts
  }, [ledger, user.credits, currentDay])

  const inFlight = orders.filter(
    o => o.stage !== 'reconciled' && o.stage !== 'reflected' && !o.flag
  ).length

  function handleLoad() {
    const n = parseFloat(loadInput.replace(/,/g, ''))
    if (!isNaN(n) && n > 0) { loadCredits(n); setLoadInput(''); setShowLoad(false) }
  }

  const recentActivity = [...ledger].reverse().slice(0, 6)

  return (
    <div className="p-6 space-y-5">
      {/* KPI row */}
      <div className="flex gap-4">
        <KpiCard label="Wallet Balance" value={formatINR(user.credits)} />
        <KpiCard
          label="Portfolio Value"
          value={totalValue > 0 ? formatINR(totalValue) : '—'}
          sub={totalValue > 0 ? `${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%` : undefined}
          positive={pnlPct >= 0}
        />
        <KpiCard
          label="Total Invested"
          value={totalInvested > 0 ? formatINR(totalInvested) : '—'}
        />
        <KpiCard
          label="XIRR"
          value={xirr !== null ? `${(xirr * 100).toFixed(1)}%` : '—'}
          sub={xirr !== null ? 'annualised return' : 'invest to compute'}
          positive={xirr !== null ? xirr >= 0 : undefined}
        />
      </div>

      {/* Main area */}
      <div className="grid grid-cols-3 gap-5">
        {/* Chart — left 2/3 */}
        <Card className="col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Wallet Balance</h3>
              <p className="text-xs text-gray-500 mt-0.5">Credits over time</p>
            </div>
            {inFlight > 0 && (
              <span className="text-xs bg-teal-500/15 text-teal-400 px-2 py-0.5 rounded-full">
                {inFlight} orders in flight
              </span>
            )}
          </div>

          {chartData.length > 1 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="tealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: '#9ca3af' }}
                  formatter={(v: unknown) => [formatINR(v as number), 'Balance']}
                  labelFormatter={(l) => `Day ${l}`}
                />
                <Area
                  type="monotone" dataKey="balance" stroke="#14b8a6" strokeWidth={2}
                  fill="url(#tealGrad)" dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-gray-600 text-sm">
              Load credits to see your balance history
            </div>
          )}
        </Card>

        {/* Right panel */}
        <div className="flex flex-col gap-5">
          {/* Quick actions */}
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Quick Actions</h3>

            {showLoad ? (
              <div className="space-y-2">
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-teal-500"
                  placeholder="Amount e.g. 1000000"
                  value={loadInput}
                  onChange={e => setLoadInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleLoad()}
                  autoFocus
                />
                <div className="flex gap-2">
                  <button onClick={handleLoad} className="flex-1 bg-teal-600 hover:bg-teal-500 text-white text-sm py-2 rounded-lg transition-colors">
                    Load
                  </button>
                  <button onClick={() => setShowLoad(false)} className="text-gray-500 px-3">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowLoad(true)}
                className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 text-white text-sm py-2.5 rounded-lg font-medium transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                Load Credits
              </button>
            )}

            {/* Preset amounts */}
            <div className="grid grid-cols-3 gap-2 mt-3">
              {[500000, 1000000, 2000000].map(amt => (
                <button
                  key={amt}
                  onClick={() => loadCredits(amt)}
                  className="bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs py-1.5 rounded-lg transition-colors"
                >
                  {amt >= 100000 ? `₹${amt / 100000}L` : `₹${amt / 1000}k`}
                </button>
              ))}
            </div>
          </Card>

          {/* Portfolio allocation mini */}
          {holdings.length > 0 && (
            <Card className="p-5 flex-1">
              <h3 className="text-sm font-semibold text-white mb-3">Allocation</h3>
              <div className="flex justify-center mb-3">
                <PieChart width={100} height={100}>
                  <Pie data={holdings.map(h => ({ name: h.fundName, value: h.currentValue }))}
                    cx={50} cy={50} innerRadius={28} outerRadius={48} dataKey="value" strokeWidth={0}>
                    {holdings.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />)}
                  </Pie>
                </PieChart>
              </div>
              <div className="space-y-1.5">
                {holdings.map((h, i) => (
                  <div key={h.fundId} className="flex items-center gap-2 text-xs">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                    <span className="text-gray-400 truncate flex-1">{h.fundName.split(' ').slice(0, 2).join(' ')}</span>
                    <span className="text-gray-300 font-medium">{((h.currentValue / totalValue) * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Recent activity */}
      {recentActivity.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Recent Activity</h3>
          <div className="space-y-2">
            {recentActivity.map(entry => (
              <div key={entry.id} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0">
                <div>
                  <p className="text-sm text-gray-200">{entry.description}</p>
                  <p className="text-xs text-gray-500">Day {entry.at}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-medium ${entry.type === 'load' ? 'text-green-400' : 'text-gray-300'}`}>
                    {entry.type === 'load' ? '+' : '−'}{formatINR(entry.amount)}
                  </p>
                  <p className="text-xs text-gray-500">Bal: {formatINR(entry.runningBalance)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

// ─── Portfolio view ───────────────────────────────────────────────────────────

interface InvestModal { portfolioId: string; step: 'input' | 'confirm'; amount: string }
interface SipModal { portfolioId: string; amount: string; dayOfMonth: string; rail: 'NACH' | 'UPI_AUTOPAY' }

function PortfolioView() {
  const { funds, portfolios, orders, user, invest } = useStore()
  const [investModal, setInvestModal] = useState<InvestModal | null>(null)
  const [sipModal, setSipModal] = useState<SipModal | null>(null)
  const { setupSIP } = useStore()

  function handleInvest() {
    if (!investModal) return
    const amt = parseFloat(investModal.amount.replace(/,/g, ''))
    if (!isNaN(amt) && amt > 0 && amt <= user.credits) {
      invest(investModal.portfolioId, amt)
      setInvestModal(null)
    }
  }

  function handleSip() {
    if (!sipModal) return
    const amt = parseFloat(sipModal.amount.replace(/,/g, ''))
    const day = parseInt(sipModal.dayOfMonth)
    if (!isNaN(amt) && amt > 0 && !isNaN(day) && day >= 1 && day <= 28) {
      setupSIP(sipModal.portfolioId, amt, day, sipModal.rail)
      setSipModal(null)
    }
  }

  return (
    <div className="p-6 space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-white">Curated Portfolios</h3>
        <p className="text-sm text-gray-500 mt-0.5">Integrated Portfolio Approach — each investment fans out across funds</p>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {portfolios.map(portfolio => {
          const allocWithNames = portfolio.allocation.map(a => ({
            ...a,
            name: funds.find(f => f.id === a.fundId)?.name ?? a.fundId,
          }))
          const portfolioOrders = orders.filter(o => o.portfolioId === portfolio.id)
          const inFlight = portfolioOrders.filter(o => o.stage !== 'reconciled' && o.stage !== 'reflected').length

          return (
            <Card key={portfolio.id} className="p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-white">{portfolio.name}</h4>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium mt-1 inline-block ${riskBadge[portfolio.risk]}`}>
                    {portfolio.risk.charAt(0).toUpperCase() + portfolio.risk.slice(1)}
                  </span>
                </div>
                <AllocationDonut allocation={allocWithNames} size={80} />
              </div>

              <ul className="space-y-1.5">
                {allocWithNames.map(a => (
                  <li key={a.fundId} className="flex justify-between text-xs">
                    <span className="text-gray-400 truncate max-w-[160px]">{a.name}</span>
                    <span className="text-gray-300 font-medium">{Math.round(a.weight * 100)}%</span>
                  </li>
                ))}
              </ul>

              {inFlight > 0 && (
                <p className="text-xs text-teal-400 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" /> {inFlight} orders in flight
                </p>
              )}

              <div className="flex gap-2 mt-auto">
                <button
                  onClick={() => setInvestModal({ portfolioId: portfolio.id, step: 'input', amount: '' })}
                  className="flex-1 bg-teal-600 hover:bg-teal-500 text-white text-sm py-2 rounded-lg font-medium transition-colors"
                >
                  Invest
                </button>
                <button
                  onClick={() => setSipModal({ portfolioId: portfolio.id, amount: '', dayOfMonth: '5', rail: 'NACH' })}
                  className="flex-1 border border-gray-700 text-gray-300 hover:bg-gray-800 text-sm py-2 rounded-lg font-medium transition-colors"
                >
                  SIP
                </button>
              </div>
            </Card>
          )
        })}
      </div>

      {/* In-flight orders per portfolio */}
      {orders.filter(o => o.stage !== 'reconciled').length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Order Tracking</h3>
          <div className="space-y-4">
            {orders.filter(o => o.stage !== 'reconciled').slice(0, 8).map(order => {
              const fund = funds.find(f => f.id === order.fundId)
              return (
                <div key={order.id} className="flex items-start gap-4 p-3 bg-gray-800/40 rounded-xl">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-gray-200 truncate">{fund?.name}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                        order.kind === 'sip' ? 'bg-purple-500/15 text-purple-400' : 'bg-teal-500/15 text-teal-400'
                      }`}>{order.kind}</span>
                      {order.flag && (
                        <span className="text-xs px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />{order.flag.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">{formatINR(order.amount)} · Day {order.createdAt}</p>
                  </div>
                  <div className="w-40 shrink-0">
                    <OrderTimeline stage={order.stage} flag={order.flag} compact />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* Invest modal */}
      {investModal && (() => {
        const portfolio = portfolios.find(p => p.id === investModal.portfolioId)!
        const amount = parseFloat(investModal.amount.replace(/,/g, '')) || 0
        const fanOut = portfolio.allocation.map(a => ({
          name: funds.find(f => f.id === a.fundId)?.name ?? a.fundId,
          amount: Math.round(amount * a.weight * 100) / 100,
        }))

        return (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <Card className="w-96 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">Invest in {portfolio.name}</h3>
                <button onClick={() => setInvestModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
              </div>

              {investModal.step === 'input' ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">Amount (₹)</label>
                    <input
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-teal-500"
                      placeholder="e.g. 500000"
                      value={investModal.amount}
                      onChange={e => setInvestModal({ ...investModal, amount: e.target.value })}
                      autoFocus
                    />
                    <p className="text-xs text-gray-500 mt-1">Available: {formatINR(user.credits)}</p>
                  </div>
                  <div className="flex gap-2">
                    {[100000, 250000, 500000].map(a => (
                      <button key={a} onClick={() => setInvestModal({ ...investModal, amount: String(a) })}
                        className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs py-1.5 rounded-lg">
                        {formatINR(a)}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => amount > 0 && setInvestModal({ ...investModal, step: 'confirm' })}
                    className="w-full bg-teal-600 hover:bg-teal-500 text-white py-2.5 rounded-lg text-sm font-medium transition-colors"
                  >
                    Preview
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-gray-800/60 rounded-xl p-4 space-y-2">
                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Fan-out preview</p>
                    {fanOut.map((f, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="text-gray-300">{f.name}</span>
                        <span className="text-white font-medium">{formatINR(f.amount)}</span>
                      </div>
                    ))}
                    <div className="border-t border-gray-700 pt-2 flex justify-between text-sm font-semibold">
                      <span className="text-gray-400">Total</span>
                      <span className="text-teal-400">{formatINR(amount)}</span>
                    </div>
                  </div>
                  {amount > user.credits && (
                    <p className="text-xs text-red-400 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Insufficient credits
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button onClick={() => setInvestModal({ ...investModal, step: 'input' })}
                      className="flex-1 border border-gray-700 text-gray-300 py-2.5 rounded-lg text-sm transition-colors hover:bg-gray-800">
                      Back
                    </button>
                    <button
                      onClick={handleInvest}
                      disabled={amount > user.credits || amount <= 0}
                      className="flex-1 bg-teal-600 hover:bg-teal-500 disabled:opacity-40 disabled:cursor-not-allowed text-white py-2.5 rounded-lg text-sm font-medium transition-colors"
                    >
                      Confirm Invest
                    </button>
                  </div>
                </div>
              )}
            </Card>
          </div>
        )
      })()}

      {/* SIP modal */}
      {sipModal && (() => {
        const portfolio = portfolios.find(p => p.id === sipModal.portfolioId)!
        return (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <Card className="w-80 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">Set Up SIP</h3>
                <button onClick={() => setSipModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
              </div>
              <p className="text-xs text-gray-500 mb-4">{portfolio.name}</p>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Monthly Amount (₹)</label>
                  <input
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-teal-500"
                    placeholder="e.g. 25000"
                    value={sipModal.amount}
                    onChange={e => setSipModal({ ...sipModal, amount: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Day of Month (1–28)</label>
                  <input
                    type="number" min={1} max={28}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-teal-500"
                    value={sipModal.dayOfMonth}
                    onChange={e => setSipModal({ ...sipModal, dayOfMonth: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Debit Rail</label>
                  <div className="flex gap-2">
                    {(['NACH', 'UPI_AUTOPAY'] as const).map(r => (
                      <button
                        key={r}
                        onClick={() => setSipModal({ ...sipModal, rail: r })}
                        className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-colors ${
                          sipModal.rail === r
                            ? 'border-teal-500 bg-teal-500/15 text-teal-400'
                            : 'border-gray-700 text-gray-400 hover:bg-gray-800'
                        }`}
                      >
                        {r === 'UPI_AUTOPAY' ? 'UPI Autopay' : r}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  onClick={handleSip}
                  className="w-full bg-teal-600 hover:bg-teal-500 text-white py-2.5 rounded-lg text-sm font-medium transition-colors mt-1"
                >
                  Start SIP
                </button>
              </div>
            </Card>
          </div>
        )
      })()}
    </div>
  )
}

// ─── SIPs view ────────────────────────────────────────────────────────────────

function SipsView() {
  const { mandates, portfolios, currentDay } = useStore()
  const [expanded, setExpanded] = useState<string | null>(null)

  const statusColor: Record<string, string> = {
    active: 'bg-green-500/15 text-green-400',
    pending: 'bg-amber-500/15 text-amber-400',
    failed: 'bg-red-500/15 text-red-400',
    expired: 'bg-gray-500/15 text-gray-400',
  }

  if (mandates.length === 0) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[300px] text-center">
        <RefreshCw className="w-10 h-10 text-gray-700 mb-3" />
        <p className="text-gray-400 font-medium">No SIPs set up yet</p>
        <p className="text-gray-600 text-sm mt-1">Go to Portfolio and click "SIP" on any portfolio to get started.</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-4">
      <h3 className="text-lg font-semibold text-white">Active Mandates</h3>
      {mandates.map(mandate => {
        const portfolio = portfolios.find(p => p.id === mandate.sip.portfolioId)
        const daysToNext = mandate.sip.nextRun - currentDay
        const isOpen = expanded === mandate.id

        return (
          <Card key={mandate.id} className="overflow-hidden">
            <button
              className="w-full flex items-center gap-4 p-5 text-left hover:bg-gray-800/30 transition-colors"
              onClick={() => setExpanded(isOpen ? null : mandate.id)}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-white">{portfolio?.name ?? mandate.sip.portfolioId}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor[mandate.status]}`}>
                    {mandate.status}
                  </span>
                </div>
                <p className="text-sm text-gray-400">
                  {formatINR(mandate.sip.amount)}/month via {mandate.rail === 'UPI_AUTOPAY' ? 'UPI Autopay' : mandate.rail}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-gray-500">Next debit</p>
                <p className={`text-sm font-medium ${daysToNext <= 0 ? 'text-amber-400' : 'text-gray-300'}`}>
                  {daysToNext <= 0 ? 'Due' : `Day ${mandate.sip.nextRun}`}
                </p>
              </div>
              <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
              <div className="border-t border-gray-800 px-5 py-4 grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Rail</p>
                  <p className="text-gray-300">{mandate.rail === 'UPI_AUTOPAY' ? 'UPI Autopay' : mandate.rail}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Day of Month</p>
                  <p className="text-gray-300">{mandate.sip.dayOfMonth}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Max Amount</p>
                  <p className="text-gray-300">{formatINR(mandate.maxAmount)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Registered Day</p>
                  <p className="text-gray-300">Day {mandate.registeredAt ?? 0}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Next Run</p>
                  <p className="text-gray-300">Day {mandate.sip.nextRun}</p>
                </div>
              </div>
            )}
          </Card>
        )
      })}
    </div>
  )
}

// ─── Report view ──────────────────────────────────────────────────────────────

function ReportView() {
  const { funds, orders, ledger, currentDay } = useStore()
  const holdings = deriveHoldings(orders, funds)
  const totalValue = holdings.reduce((s, h) => s + h.currentValue, 0)
  const totalInvested = holdings.reduce((s, h) => s + h.investedAmount, 0)
  const pnl = totalValue - totalInvested

  const cashflows = useMemo<Cashflow[]>(() => {
    const out = ledger
      .filter(e => e.type === 'invest' || e.type === 'sip_debit')
      .map(e => ({ amount: -e.amount, day: e.at }))
    if (totalValue > 0) out.push({ amount: totalValue, day: currentDay })
    return out
  }, [ledger, totalValue, currentDay])

  const xirr = computeXirr(cashflows)

  const inFlightOrders = orders.filter(
    o => o.stage !== 'reflected' && o.stage !== 'reconciled' && !o.flag
  )

  const pieData = holdings.map(h => ({ name: h.fundName, value: h.currentValue }))

  return (
    <div className="p-6 space-y-5">
      {/* Summary KPIs */}
      <div className="flex gap-4">
        <KpiCard label="Total Portfolio Value" value={totalValue > 0 ? formatINR(totalValue) : '—'} />
        <KpiCard label="Total Invested" value={totalInvested > 0 ? formatINR(totalInvested) : '—'} />
        <KpiCard
          label="Unrealised P&L"
          value={totalInvested > 0 ? `${pnl >= 0 ? '+' : ''}${formatINR(pnl)}` : '—'}
          positive={pnl >= 0}
        />
        <KpiCard
          label="XIRR"
          value={xirr !== null ? `${(xirr * 100).toFixed(2)}%` : '—'}
          sub={xirr !== null ? 'annualised' : 'invest to compute'}
          positive={xirr !== null ? xirr >= 0 : undefined}
        />
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Holdings */}
        <Card className="col-span-2 p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Holdings</h3>
          {holdings.length === 0 && inFlightOrders.length === 0 ? (
            <p className="text-gray-500 text-sm">No holdings yet. Invest and advance days to settle.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                  <th className="pb-2 text-left font-medium">Fund</th>
                  <th className="pb-2 text-right font-medium">Units</th>
                  <th className="pb-2 text-right font-medium">Value</th>
                  <th className="pb-2 text-right font-medium">Invested</th>
                  <th className="pb-2 text-right font-medium">P&L</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map(h => {
                  const gain = h.currentValue - h.investedAmount
                  const gainPct = (gain / h.investedAmount) * 100
                  return (
                    <tr key={h.fundId} className="border-b border-gray-800/50">
                      <td className="py-2.5 text-gray-200">{h.fundName}</td>
                      <td className="py-2.5 text-right text-gray-400 font-mono text-xs">{formatUnits(h.units)}</td>
                      <td className="py-2.5 text-right text-gray-200 font-medium">{formatINR(h.currentValue)}</td>
                      <td className="py-2.5 text-right text-gray-400">{formatINR(h.investedAmount)}</td>
                      <td className={`py-2.5 text-right font-medium ${gain >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {gain >= 0 ? '+' : ''}{gainPct.toFixed(2)}%
                      </td>
                    </tr>
                  )
                })}
                {inFlightOrders.slice(0, 4).map(o => {
                  const fund = funds.find(f => f.id === o.fundId)
                  return (
                    <tr key={o.id} className="border-b border-gray-800/50 opacity-60">
                      <td className="py-2.5">
                        <span className="text-gray-400">{fund?.name}</span>
                        <span className="ml-2 text-xs bg-amber-500/15 text-amber-400 px-1.5 py-0.5 rounded">
                          pending allotment — not yet valued
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-gray-600">—</td>
                      <td className="py-2.5 text-right text-gray-600">—</td>
                      <td className="py-2.5 text-right text-gray-500">{formatINR(o.amount)}</td>
                      <td className="py-2.5 text-right text-gray-600">—</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </Card>

        {/* Allocation */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Allocation</h3>
          {pieData.length > 0 ? (
            <>
              <div className="flex justify-center mb-4">
                <PieChart width={130} height={130}>
                  <Pie data={pieData} cx={65} cy={65} innerRadius={38} outerRadius={60} dataKey="value" strokeWidth={0}>
                    {pieData.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />)}
                  </Pie>
                </PieChart>
              </div>
              <div className="space-y-2">
                {holdings.map((h, i) => (
                  <div key={h.fundId} className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                    <span className="text-gray-400 truncate flex-1">{h.fundName.split(' ').slice(0, 2).join(' ')}</span>
                    <span className="text-gray-300">{formatINR(h.currentValue)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-600 text-xs text-center mt-8">No settled holdings yet</p>
          )}
        </Card>
      </div>

      {/* Transaction history */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Transaction History</h3>
        {ledger.length === 0 ? (
          <p className="text-gray-500 text-sm">No transactions yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="pb-2 text-left font-medium">Day</th>
                <th className="pb-2 text-left font-medium">Type</th>
                <th className="pb-2 text-left font-medium">Description</th>
                <th className="pb-2 text-right font-medium">Amount</th>
                <th className="pb-2 text-right font-medium">Balance</th>
              </tr>
            </thead>
            <tbody>
              {[...ledger].reverse().map(entry => (
                <tr key={entry.id} className="border-b border-gray-800/50">
                  <td className="py-2 text-gray-500">{entry.at}</td>
                  <td className="py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      entry.type === 'load' ? 'bg-green-500/15 text-green-400' :
                      entry.type === 'sip_debit' ? 'bg-purple-500/15 text-purple-400' :
                      'bg-gray-700 text-gray-400'
                    }`}>{entry.type}</span>
                  </td>
                  <td className="py-2 text-gray-300">{entry.description}</td>
                  <td className={`py-2 text-right font-medium ${entry.type === 'load' ? 'text-green-400' : 'text-gray-300'}`}>
                    {entry.type === 'load' ? '+' : '−'}{formatINR(entry.amount)}
                  </td>
                  <td className="py-2 text-right text-gray-400">{formatINR(entry.runningBalance)}</td>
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

export default function ClientApp({ view }: Props) {
  switch (view) {
    case 'dashboard': return <DashboardView />
    case 'portfolio': return <PortfolioView />
    case 'sips':      return <SipsView />
    case 'report':    return <ReportView />
  }
}
