import { useState } from 'react'
import { PlusCircle } from 'lucide-react'
import { useStore } from '../store/useStore'
import { formatINR } from '../utils/format'

export function WalletCard() {
  const { user, ledger, loadCredits } = useStore()
  const [input, setInput] = useState('')
  const [open, setOpen] = useState(false)

  function handleLoad() {
    const amount = parseFloat(input.replace(/,/g, ''))
    if (!isNaN(amount) && amount > 0) {
      loadCredits(amount)
      setInput('')
      setOpen(false)
    }
  }

  const recent = [...ledger].reverse().slice(0, 5)

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide">Wallet Balance</p>
          <p className="text-3xl font-semibold text-gray-900 mt-1">{formatINR(user.credits)}</p>
        </div>
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-sm px-3 py-2 rounded-lg transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          Add Credits
        </button>
      </div>

      {open && (
        <div className="flex gap-2 mb-4">
          <input
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
            placeholder="e.g. 1000000"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLoad()}
            autoFocus
          />
          <button
            onClick={handleLoad}
            className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-teal-700 transition-colors"
          >
            Load
          </button>
          <button
            onClick={() => setOpen(false)}
            className="text-gray-500 px-3 py-2 text-sm hover:text-gray-700"
          >
            Cancel
          </button>
        </div>
      )}

      {recent.length > 0 && (
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Recent Activity</p>
          <ul className="space-y-1.5">
            {recent.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between text-sm">
                <span className="text-gray-700">{entry.description}</span>
                <span className={entry.type === 'load' ? 'text-teal-600 font-medium' : 'text-gray-500'}>
                  {entry.type === 'load' ? '+' : '−'}{formatINR(entry.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
