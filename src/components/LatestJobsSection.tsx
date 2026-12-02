import { useMemo, useState } from 'react'
import type { LatestJob, QueueItem } from '../types'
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
 * Owner only — friends never see this (their Apply adds to their own queue).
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

/** Sort group (owner view): Available first, then Needs attention, then Applied. */
function statusRank(job: LatestJob) {
  if (job.status === 'Available') return 0
  if (job.status === 'Needs attention') return 1
  if (job.status === 'Applied') return 3
  return 2
}

interface LatestJobsSectionProps {
  isOwner: boolean
  /** The signed-in user's own To Apply Queue items (for pre-marking jobs). */
  queueItems: QueueItem[]
  /** Adds an item to the signed-in user's own queue (useQueue's addItem). */
  onAddQueueItem: (item: QueueItem) => void
}

const disabledButtonClass =
  'inline-flex cursor-not-allowed items-center rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-500'

/**
 * Fresh job postings from Muse's daily fetch, synced from the public
 * `muse-jobs.json` at the site root. Visible to every signed-in user, but
 * the feed's per-job status reflects Rakesh's applications, so it is only
 * shown to him: he sees the status badges and an "Apply with Muse" button
 * (a prefilled GitHub issue). Everyone else sees the same postings as a
 * plain list, and their Apply button adds the job to their own To Apply
 * Queue instead. Renders nothing while the file loads, or if it is
 * missing/unreadable.
 */
export function LatestJobsSection({
  isOwner,
  queueItems,
  onAddQueueItem,
}: LatestJobsSectionProps) {
  const data = useLatestJobs()
  const [query, setQuery] = useState('')
  // Job URLs this user added from this section during this session.
  const [addedUrls, setAddedUrls] = useState<ReadonlySet<string>>(new Set())

  // URLs already in the user's own queue (from Firestore), matched by jobUrl.
  const queuedUrls = useMemo(
    () => new Set(queueItems.map((item) => item.jobUrl)),
    [queueItems],
  )

  if (!data) return null

  const q = query.trim().toLowerCase()
  const rows = data.jobs
    .filter((job) => {
      if (!q) return true
      return [job.company, job.role, job.location ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
    .sort((a, b) => {
      if (isOwner) {
        const rank = statusRank(a) - statusRank(b)
        if (rank !== 0) return rank
      }
      return b.datePosted.localeCompare(a.datePosted)
    })

  const handleAddToQueue = (job: LatestJob) => {
    if (!job.link) return
    onAddQueueItem({
      id: `queue-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      company: job.company,
      role: job.role,
      jobUrl: job.link,
      ...(job.location ? { location: job.location } : {}),
      ...(job.pay ? { pay: job.pay } : {}),
      status: 'Queued',
      createdAt: new Date().toISOString(),
    })
    setAddedUrls((prev) => new Set(prev).add(job.link as string))
  }

  const friendAction = (job: LatestJob) => {
    if (!job.link) return null
    if (addedUrls.has(job.link)) {
      return (
        <button type="button" disabled className={disabledButtonClass}>
          Added ✓
        </button>
      )
    }
    if (queuedUrls.has(job.link)) {
      return (
        <button type="button" disabled className={disabledButtonClass}>
          In your queue
        </button>
      )
    }
    return (
      <button
        type="button"
        onClick={() => handleAddToQueue(job)}
        className="inline-flex items-center rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-700"
      >
        Apply
      </button>
    )
  }

  return (
    <section aria-label="Latest jobs" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
            Latest Jobs — last 24 hours
          </h2>
          {isOwner ? (
            <>
              <p className="mt-1 text-sm text-zinc-500">
                Auto-apply is ON — Muse fetches new jobs and applies every
                day at 9:00 AM CT · Updated {formatDate(data.updatedAt)} ·{' '}
                {data.jobs.length} {data.jobs.length === 1 ? 'job' : 'jobs'}
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Tap Apply on any job and Muse will pick it up and apply with
                your tailored resume — Applied jobs are already done.
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-zinc-500">
                Fresh jobs from the last 24 hours · Updated{' '}
                {formatDate(data.updatedAt)} · {data.jobs.length}{' '}
                {data.jobs.length === 1 ? 'job' : 'jobs'}
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Tap Apply to add a job to your To Apply Queue — then copy your
                queue to your own Muse to apply for you.
              </p>
            </>
          )}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by company, role, or location…"
          aria-label="Filter latest jobs"
          className="w-full shrink-0 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none sm:w-72"
        />
      </div>

      {data.jobs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
          No new jobs have been synced yet.
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
          No jobs match your filter.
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
                {isOwner ? (
                  <th className="px-4 py-3 font-medium">Status</th>
                ) : (
                  <th className="px-4 py-3 font-medium">Date</th>
                )}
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
                  {isOwner ? (
                    <td className="px-4 py-3">
                      <StatusBadge status={job.status} />
                    </td>
                  ) : (
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                      {formatDate(job.datePosted)}
                    </td>
                  )}
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {isOwner
                      ? job.status !== 'Applied'
                        ? (
                            <a
                              href={applyHref(job)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-700"
                            >
                              Apply with Muse
                            </a>
                          )
                        : null
                      : friendAction(job)}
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
