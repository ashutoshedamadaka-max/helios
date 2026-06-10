import { AllocationDonut } from './AllocationDonut'
import { formatINR } from '../utils/format'
import type { Portfolio, Fund } from '../types'

const riskColors = {
  conservative: 'bg-green-100 text-green-700',
  balanced: 'bg-amber-100 text-amber-700',
  aggressive: 'bg-red-100 text-red-700',
}

interface Props {
  portfolio: Portfolio
  funds: Fund[]
  onInvest: (portfolioId: string) => void
  onSetupSip: (portfolioId: string) => void
}

export function PortfolioCard({ portfolio, funds, onInvest, onSetupSip }: Props) {
  const allocWithNames = portfolio.allocation.map((a) => ({
    ...a,
    name: funds.find((f) => f.id === a.fundId)?.name ?? a.fundId,
  }))

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">{portfolio.name}</h3>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium mt-1 inline-block ${riskColors[portfolio.risk]}`}>
            {portfolio.risk.charAt(0).toUpperCase() + portfolio.risk.slice(1)}
          </span>
        </div>
        <AllocationDonut allocation={allocWithNames} size={90} />
      </div>

      <ul className="space-y-1">
        {allocWithNames.map((a) => (
          <li key={a.fundId} className="flex justify-between text-xs text-gray-600">
            <span className="truncate max-w-[160px]">{a.name}</span>
            <span className="font-medium">{Math.round(a.weight * 100)}%</span>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-2 text-xs text-gray-500 border-t pt-3">
        {portfolio.allocation.map((a) => {
          const fund = funds.find((f) => f.id === a.fundId)
          return fund ? (
            <span key={a.fundId} className="bg-gray-50 px-2 py-0.5 rounded">
              NAV {formatINR(fund.nav)}
            </span>
          ) : null
        })}
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => onInvest(portfolio.id)}
          className="flex-1 bg-teal-600 hover:bg-teal-700 text-white text-sm py-2 rounded-lg font-medium transition-colors"
        >
          Invest Lumpsum
        </button>
        <button
          onClick={() => onSetupSip(portfolio.id)}
          className="flex-1 border border-teal-600 text-teal-700 hover:bg-teal-50 text-sm py-2 rounded-lg font-medium transition-colors"
        >
          Start SIP
        </button>
      </div>
    </div>
  )
}
