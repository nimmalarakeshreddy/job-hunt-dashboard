import type { Application, ApplicationStatus } from '../types'
import { STATUSES } from '../types'
import { StatusBadge } from './StatusBadge'

interface ApplicationTableProps {
  applications: Application[]
  onStatusChange: (id: string, status: ApplicationStatus) => void
  onDelete: (id: string) => void
}

function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function ApplicationTable({ applications, onStatusChange, onDelete }: ApplicationTableProps) {
  if (applications.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
        No applications match this filter yet. Add one with the form above,
        or clear the search.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
      <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
            <th className="px-4 py-3 font-medium">Company</th>
            <th className="px-4 py-3 font-medium">Role</th>
            <th className="px-4 py-3 font-medium">Location</th>
            <th className="px-4 py-3 font-medium">Pay</th>
            <th className="px-4 py-3 font-medium">Date</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Job ID / Link</th>
            <th className="px-4 py-3 font-medium">Resume used</th>
            <th className="px-4 py-3 font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => (
            <tr key={app.id} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50">
              <td className="px-4 py-3 font-medium text-zinc-900">{app.company}</td>
              <td className="px-4 py-3 text-zinc-700">
                {app.role}
                {app.notes ? (
                  <span className="mt-0.5 block text-xs text-zinc-400">{app.notes}</span>
                ) : null}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-zinc-700">{app.location}</td>
              <td className="whitespace-nowrap px-4 py-3 text-zinc-700">{app.pay}</td>
              <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                {formatDate(app.dateApplied)}
              </td>
              <td className="px-4 py-3">
                <select
                  value={app.status}
                  onChange={(e) =>
                    onStatusChange(app.id, e.target.value as ApplicationStatus)
                  }
                  aria-label={`Status for ${app.role} at ${app.company}`}
                  className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-zinc-700"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <span className="ml-2 hidden sm:inline">
                  <StatusBadge status={app.status} />
                </span>
              </td>
              <td className="px-4 py-3">
                <a
                  href={app.link}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-sky-700 hover:underline"
                >
                  {app.jobId}
                </a>
              </td>
              <td className="min-w-44 px-4 py-3 text-zinc-700">{app.resume}</td>
              <td className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onDelete(app.id)}
                  aria-label={`Delete ${app.role} at ${app.company}`}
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
