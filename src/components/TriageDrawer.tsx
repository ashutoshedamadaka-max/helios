import { X, Bot } from 'lucide-react'
import type { Exception, Order } from '../types'
import { useStore } from '../store/useStore'
import { formatINR } from '../utils/format'

const typeLabels: Record<string, string> = {
  order_failed:      'Order Failed',
  nav_slip:          'NAV Slip',
  partial_allotment: 'Partial Allotment',
  allotment_pending: 'Allotment Pending',
  amount_mismatch:   'Amount Mismatch',
  sip_bounce:        'SIP Bounce',
  duplicate_debit:   'Duplicate Debit',
}

function LegCard({
  label,
  leg,
}: {
  label: string
  leg?: { amount?: number; units?: number; ref?: string; at?: number }
}) {
  if (!leg) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3">
        <p className="text-[10px] font-semibold text-red-400 uppercase tracking-wide">{label}</p>
        <p className="text-sm text-red-400 mt-1 font-medium">MISSING</p>
      </div>
    )
  }
  return (
    <div className="bg-gray-800/60 border border-gray-700 rounded-xl p-3">
      <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">{label}</p>
      {leg.amount !== undefined && (
        <p className="text-sm text-white font-medium mt-1">{formatINR(leg.amount)}</p>
      )}
      {leg.units !== undefined && (
        <p className="text-sm text-white font-medium mt-1">{leg.units.toFixed(3)} units</p>
      )}
      {leg.ref && <p className="text-xs text-gray-500 mt-0.5 font-mono">{leg.ref}</p>}
      {leg.at !== undefined && <p className="text-xs text-gray-600">Day {leg.at}</p>}
    </div>
  )
}

interface Props {
  exception: Exception
  order: Order | undefined
  onClose: () => void
}

export function TriageDrawer({ exception: ex, order, onClose }: Props) {
  const { updateExceptionStatus } = useStore()

  return (
    <div className="fixed inset-y-0 right-0 w-96 bg-[#12141e] border-l border-gray-800 z-50 flex flex-col shadow-2xl">
      {/* Purple header — AI triage only */}
      <div className="bg-purple-500/10 border-b border-purple-500/20 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-purple-400" />
          <span className="text-sm font-semibold text-purple-400">AI Triage</span>
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Title */}
        <div>
          <p className="text-xs text-gray-600 font-mono">{ex.orderId}</p>
          <h3 className="text-lg font-semibold text-white mt-1">
            {typeLabels[ex.type] ?? ex.type}
          </h3>
          <div className="flex gap-2 mt-2">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${
              ex.severity === 'high'   ? 'bg-red-500/15 text-red-400 border-red-500/20' :
              ex.severity === 'medium' ? 'bg-amber-500/15 text-amber-400 border-amber-500/20' :
              'bg-green-500/15 text-green-400 border-green-500/20'
            }`}>
              {ex.severity} severity
            </span>
            <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full border border-gray-700">
              {ex.ageDays}d old
            </span>
          </div>
        </div>

        {/* Root Cause — purple accent */}
        <div className="bg-purple-500/10 rounded-xl p-4 border border-purple-500/20">
          <p className="text-[10px] font-semibold text-purple-400 uppercase tracking-wide mb-1.5">
            Root Cause
          </p>
          <p className="text-sm text-gray-300 leading-relaxed">{ex.rootCause}</p>
        </div>

        {/* Suggested Action */}
        <div className="bg-blue-500/10 rounded-xl p-4 border border-blue-500/20">
          <p className="text-[10px] font-semibold text-blue-400 uppercase tracking-wide mb-1.5">
            Suggested Action
          </p>
          <p className="text-sm text-gray-300 leading-relaxed">{ex.suggestedAction}</p>
        </div>

        {/* 3-way leg match */}
        <div>
          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-2.5">
            3-Way Reconciliation
          </p>
          <div className="space-y-2">
            <LegCard label="Debit (Wallet)" leg={order?.legs.debit} />
            <LegCard label="Exchange Confirmation" leg={order?.legs.exchange} />
            <LegCard label="Allotment (RTA)" leg={order?.legs.allotment} />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="border-t border-gray-800 p-4 flex gap-2">
        {ex.status === 'open' && (
          <button
            onClick={() => updateExceptionStatus(ex.orderId, 'investigating')}
            className="flex-1 border border-blue-500/50 text-blue-400 hover:bg-blue-500/10 text-sm py-2.5 rounded-xl font-medium transition-colors"
          >
            Investigating
          </button>
        )}
        {ex.status !== 'resolved' && (
          <button
            onClick={() => updateExceptionStatus(ex.orderId, 'resolved')}
            className="flex-1 bg-teal-600 hover:bg-teal-500 text-white text-sm py-2.5 rounded-xl font-medium transition-colors"
          >
            Mark Resolved
          </button>
        )}
        {ex.status === 'resolved' && (
          <p className="flex-1 text-center text-sm text-green-400 font-medium py-2.5">
            ✓ Resolved
          </p>
        )}
      </div>
    </div>
  )
}
