import type { QueueItem, QueueStatus } from '../types'
import { StatusBadge } from './StatusBadge'

interface QueueListProps {
  items: QueueItem[]
  onStatusChange: (id: string, status: QueueStatus) => void
  onDelete: (id: string) => void
}

function formatDate(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function QueueList({ items, onStatusChange, onDelete }: QueueListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
        Your queue is empty. Find a job you like, paste its link in the form
        above, and it will wait here until Muse applies for you.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
      <table className="w-full min-w-[880px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
            <th className="px-4 py-3 font-medium">Company</th>
            <th className="px-4 py-3 font-medium">Role</th>
            <th className="px-4 py-3 font-medium">Location</th>
            <th className="px-4 py-3 font-medium">Pay</th>
            <th className="px-4 py-3 font-medium">Added</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50">
              <td className="px-4 py-3 font-medium text-zinc-900">{item.company}</td>
              <td className="px-4 py-3 text-zinc-700">
                <a
                  href={item.jobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-sky-700 hover:underline"
                >
                  {item.role}
                </a>
                {item.notes ? (
                  <span className="mt-0.5 block text-xs text-zinc-400">{item.notes}</span>
                ) : null}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                {item.location ?? '—'}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                {item.pay ?? '—'}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                {formatDate(item.createdAt)}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={item.status} />
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                {item.status !== 'Applied' ? (
                  <button
                    type="button"
                    onClick={() => onStatusChange(item.id, 'Applied')}
                    aria-label={`Mark ${item.role} at ${item.company} as applied`}
                    className="rounded-md px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                  >
                    Mark applied
                  </button>
                ) : null}
                {item.status !== 'Skipped' ? (
                  <button
                    type="button"
                    onClick={() => onStatusChange(item.id, 'Skipped')}
                    aria-label={`Skip ${item.role} at ${item.company}`}
                    className="rounded-md px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
                  >
                    Skip
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label={`Delete ${item.role} at ${item.company} from the queue`}
                  className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
