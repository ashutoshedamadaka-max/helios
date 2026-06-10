import { useStore } from '../store/useStore'
import { SkipForward, Play, RotateCcw } from 'lucide-react'

export function TimeControl() {
  const { currentDay, advanceDay, advanceNDays, reset } = useStore()

  return (
    <div className="fixed bottom-0 left-56 right-0 bg-[#12141e] border-t border-gray-800 px-6 py-3 flex items-center gap-3 z-40">
      <span className="text-sm text-gray-500 mr-1">
        Day <span className="text-white font-bold">{currentDay}</span>
      </span>

      <button
        onClick={advanceDay}
        className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-500 text-white text-sm px-4 py-2 rounded-lg font-medium transition-colors"
      >
        <Play className="w-3.5 h-3.5" />
        Advance 1 Day
      </button>

      <button
        onClick={() => advanceNDays(5)}
        className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded-lg font-medium transition-colors border border-gray-700"
      >
        <SkipForward className="w-3.5 h-3.5" />
        +5 Days
      </button>

      <button
        onClick={() => advanceNDays(30)}
        className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded-lg font-medium transition-colors border border-gray-700"
      >
        <SkipForward className="w-3.5 h-3.5" />
        +30 Days
      </button>

      <button
        onClick={reset}
        className="flex items-center gap-1.5 text-gray-500 hover:text-gray-300 text-sm px-3 py-2 rounded-lg transition-colors ml-auto"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset
      </button>
    </div>
  )
}
