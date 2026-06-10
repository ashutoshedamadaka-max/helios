import type { Exception } from '../types'

interface Props {
  creditsInFlight: number
  atRisk: number
  openBreaks: number
  reconMatchPct: number
  sipBounceRate: number
  exceptions: Exception[]
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex-1">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-semibold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

export function KpiStrip({ creditsInFlight, atRisk, openBreaks, reconMatchPct, sipBounceRate }: Props) {
  const fmt = (n: number) =>
    '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n)

  return (
    <div className="flex gap-3 flex-wrap">
      <Kpi label="Credits in Flight" value={fmt(creditsInFlight)} sub="pending settlement" />
      <Kpi label="₹ at Risk" value={fmt(atRisk)} sub="high-severity only" />
      <Kpi
        label="Open Breaks"
        value={String(openBreaks)}
        sub={openBreaks > 0 ? 'requires attention' : 'all clear'}
      />
      <Kpi
        label="Recon Match"
        value={`${reconMatchPct.toFixed(0)}%`}
        sub="reconciled / settled"
      />
      <Kpi
        label="SIP Bounce Rate"
        value={`${sipBounceRate.toFixed(0)}%`}
        sub="of mandates"
      />
    </div>
  )
}
