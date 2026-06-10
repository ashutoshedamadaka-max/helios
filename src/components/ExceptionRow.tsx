import type { Exception } from '../types'

const severityClasses = {
  high: 'bg-red-100 text-red-700 border border-red-200',
  medium: 'bg-amber-100 text-amber-700 border border-amber-200',
  low: 'bg-green-100 text-green-700 border border-green-200',
}

const statusClasses = {
  open: 'text-gray-500',
  investigating: 'text-blue-600',
  resolved: 'text-green-600',
}

const typeLabels: Record<string, string> = {
  order_failed: 'Order Failed',
  nav_slip: 'NAV Slip',
  partial_allotment: 'Partial Allotment',
  allotment_pending: 'Allotment Pending',
  amount_mismatch: 'Amount Mismatch',
  sip_bounce: 'SIP Bounce',
  duplicate_debit: 'Duplicate Debit',
}

interface Props {
  exception: Exception
  onClick: () => void
}

export function ExceptionRow({ exception: ex, onClick }: Props) {
  const fmt = (n: number) =>
    '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n)

  return (
    <tr
      onClick={onClick}
      className="hover:bg-gray-50 cursor-pointer transition-colors border-b border-gray-100"
    >
      <td className="px-4 py-3 text-xs font-mono text-gray-500">
        {ex.orderId.slice(0, 12)}…
      </td>
      <td className="px-4 py-3 text-sm font-medium text-gray-800">
        {typeLabels[ex.type] ?? ex.type}
      </td>
      <td className="px-4 py-3 text-sm text-gray-700 font-medium">{fmt(ex.exposure)}</td>
      <td className="px-4 py-3 text-sm text-gray-500">{ex.ageDays}d</td>
      <td className="px-4 py-3">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${severityClasses[ex.severity]}`}>
          {ex.severity}
        </span>
      </td>
      <td className="px-4 py-3 text-sm capitalize">
        <span className={statusClasses[ex.status]}>{ex.status}</span>
      </td>
    </tr>
  )
}
