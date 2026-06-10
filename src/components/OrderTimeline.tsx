import { CheckCircle, Circle, Clock } from 'lucide-react'
import type { Stage } from '../types'

const STAGE_LABELS: Record<Stage, string> = {
  initiated: 'Order Created',
  debited: 'Credits Debited',
  placed: 'Placed at Exchange',
  accepted: 'Exchange Accepted',
  nav_applied: 'NAV Applied',
  allotted: 'Units Allotted',
  reflected: 'In Holdings',
  reconciled: 'Reconciled',
}

const STAGE_ORDER: Stage[] = [
  'initiated', 'debited', 'placed', 'accepted',
  'nav_applied', 'allotted', 'reflected', 'reconciled',
]

interface Props {
  stage: Stage
  flag?: string
  compact?: boolean
}

export function OrderTimeline({ stage, flag, compact = false }: Props) {
  const currentIdx = STAGE_ORDER.indexOf(stage)

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        {STAGE_ORDER.map((s, i) => (
          <div
            key={s}
            className={`h-1.5 rounded-full flex-1 ${
              i < currentIdx ? 'bg-teal-500' :
              i === currentIdx ? (flag ? 'bg-red-400' : 'bg-teal-300') :
              'bg-gray-200'
            }`}
          />
        ))}
      </div>
    )
  }

  return (
    <ol className="space-y-2">
      {STAGE_ORDER.map((s, i) => {
        const done = i < currentIdx
        const active = i === currentIdx
        const isFlagged = active && !!flag

        return (
          <li key={s} className="flex items-center gap-3 text-sm">
            <span className="shrink-0">
              {done ? (
                <CheckCircle className="w-4 h-4 text-teal-500" />
              ) : active ? (
                isFlagged ? (
                  <Clock className="w-4 h-4 text-red-500" />
                ) : (
                  <Clock className="w-4 h-4 text-teal-400 animate-pulse" />
                )
              ) : (
                <Circle className="w-4 h-4 text-gray-300" />
              )}
            </span>
            <span
              className={
                done ? 'text-gray-700' :
                active ? (isFlagged ? 'text-red-600 font-medium' : 'text-teal-700 font-medium') :
                'text-gray-400'
              }
            >
              {STAGE_LABELS[s]}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
