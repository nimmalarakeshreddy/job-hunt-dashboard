import type { LatestJob } from '../types'
import { useLatestJobs } from '../hooks/useLatestJobs'
import { StatusBadge } from './StatusBadge'

function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const ISSUE_BASE =
  'https://github.com/nimmalarakeshreddy/job-hunt-dashboard/issues/new'

/**
 * Prefilled GitHub issue asking Muse to apply to this job. Muse watches
 * the repo for "Apply request:" issues and picks them up in its daily run.
 */
function applyHref(job: LatestJob) {
  const title = `Apply request: ${job.company} — ${job.role}`
  const body = [
    `Job link: ${job.link ?? '—'}`,
    `Job ID: ${job.jobId ?? '—'}`,
    `Location: ${job.location ?? '—'}`,
    `Pay: ${job.pay ?? '—'}`,
    '',
    'Muse: please apply to this job for Rakesh with a tailored resume.',
  ].join('\n')
  return `${ISSUE_BASE}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
}

function RoleCell({ job }: { job: LatestJob }) {
  const label = (
    <>
      {job.role}
      {job.jobId ? (
        <span className="mt-0.5 block text-xs text-zinc-400">{job.jobId}</span>
      ) : null}
    </>
  )
  if (!job.link) return <>{label}</>
  return (
    <a
      href={job.link}
      target="_blank"
      rel="noreferrer"
      className="font-medium text-sky-700 hover:underline"
    >
      {label}
    </a>
  )
}

/** Sort group: Available first, then Needs attention, then Applied. */
function statusRank(job: LatestJob) {
  if (job.status === 'Available') return 0
  if (job.status === 'Needs attention') return 1
  if (job.status === 'Applied') return 3
  return 2
}

/**
 * Fresh job postings from Muse's daily fetch, synced from the public
 * `muse-jobs.json` at the site root. Renders nothing while the file loads,
 * or if it is missing/unreadable.
 */
export function LatestJobsSection() {
  const data = useLatestJobs()

  if (!data) return null

  const rows = [...data.jobs].sort((a, b) => {
    const rank = statusRank(a) - statusRank(b)
    if (rank !== 0) return rank
    return b.datePosted.localeCompare(a.datePosted)
  })

  return (
    <section aria-label="Latest jobs" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
          Latest Jobs — last 24 hours
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Auto-apply is ON — Muse fetches new jobs and applies every day at
          9:00 AM CT · Updated {formatDate(data.updatedAt)} · {rows.length}{' '}
          {rows.length === 1 ? 'job' : 'jobs'}
        </p>
        <p className="mt-1 text-sm text-zinc-500">
          Tap Apply on any job and Muse will pick it up and apply with your
          tailored resume — Applied jobs are already done.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
          No new jobs have been synced yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Pay</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((job, index) => (
                <tr
                  key={`${job.company}-${job.role}-${job.datePosted}-${index}`}
                  className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50"
                >
                  <td className="px-4 py-3 font-medium text-zinc-900">
                    {job.company}
                  </td>
                  <td className="px-4 py-3 text-zinc-700">
                    <RoleCell job={job} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {job.location ?? '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {job.pay ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={job.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {job.status !== 'Applied' ? (
                      <a
                        href={applyHref(job)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-700"
                      >
                        Apply with Muse
                      </a>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
