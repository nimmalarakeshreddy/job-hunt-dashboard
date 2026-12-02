import type { ApplicationStatus } from '../types'
import { STATUSES } from '../types'

interface StatusFilterProps {
  active: ApplicationStatus | 'All'
  counts: Record<string, number>
  onChange: (status: ApplicationStatus | 'All') => void
}

export function StatusFilter({ active, counts, onChange }: StatusFilterProps) {
  const options: Array<ApplicationStatus | 'All'> = ['All', ...STATUSES]
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
      {options.map((status) => {
        const count = status === 'All'
          ? Object.values(counts).reduce((sum, n) => sum + n, 0)
          : (counts[status] ?? 0)
        const selected = active === status
        return (
          <button
            key={status}
            type="button"
            onClick={() => onChange(status)}
            aria-pressed={selected}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              selected
                ? 'border-zinc-900 bg-zinc-900 text-white'
                : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400'
            }`}
          >
            {status}
            <span className={`ml-1.5 text-xs ${selected ? 'text-zinc-300' : 'text-zinc-400'}`}>
              {count}
            </span>
          </button>
        )
      })}
    </div>
  )
}
