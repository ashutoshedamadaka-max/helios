import { useState } from 'react'
import { ChevronDown, ChevronRight, CheckSquare, Square, BookOpen } from 'lucide-react'

const STEPS = [
  'Load ₹10L credits',
  'Pick Balanced Growth, invest ₹5L lumpsum — watch fan-out',
  'Advance ~6 days — orders settle, units appear in holdings',
  'Set up ₹25k/month SIP (day 5, NACH)',
  'Fast-forward 30 days: SIP runs clean',
  'Drain credits below ₹25k; advance 30 days — SIP bounces',
  'Flip to Ops › Exception Queue — bounce + order_failed visible',
  'Open Report — XIRR, allocation, provenance labels',
]

export function DemoScript() {
  const [open, setOpen] = useState(false)
  const [checked, setChecked] = useState<boolean[]>(STEPS.map(() => false))

  function toggle(i: number) {
    setChecked(prev => prev.map((v, j) => (j === i ? !v : v)))
  }

  const done = checked.filter(Boolean).length

  return (
    <div className="fixed bottom-14 right-4 z-30 w-72">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between bg-[#12141e] border border-gray-700 shadow-lg rounded-xl px-4 py-2.5 text-sm font-medium text-gray-300 hover:bg-gray-800 transition-colors"
      >
        <span className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-teal-400" />
          Demo Script
          <span className="text-xs text-gray-500">({done}/{STEPS.length})</span>
        </span>
        {open ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
      </button>

      {open && (
        <div className="mt-1 bg-[#12141e] border border-gray-700 shadow-xl rounded-xl overflow-hidden">
          <ol className="divide-y divide-gray-800">
            {STEPS.map((step, i) => (
              <li
                key={i}
                onClick={() => toggle(i)}
                className="flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-gray-800/50 transition-colors"
              >
                <span className="mt-0.5 shrink-0 text-teal-500">
                  {checked[i]
                    ? <CheckSquare className="w-4 h-4" />
                    : <Square className="w-4 h-4 text-gray-600" />
                  }
                </span>
                <span className={`text-xs leading-relaxed ${checked[i] ? 'text-gray-600 line-through' : 'text-gray-400'}`}>
                  <span className="text-gray-600 mr-1">{i + 1}.</span>
                  {step}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
