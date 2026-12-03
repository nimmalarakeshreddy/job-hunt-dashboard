import { useMemo, useState } from 'react'
import type { LiveJob, QueueItem } from '../types'
import { useLiveJobs } from '../hooks/useLiveJobs'

function formatDate(iso: string) {
  if (!iso) return '—'
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

interface LiveJobsSectionProps {
  /** The signed-in user's own profile target roles (free text). */
  targetRoles: string
  /** The signed-in user's own To Apply Queue items (for pre-marking jobs). */
  queueItems: QueueItem[]
  /** Adds an item to the signed-in user's own queue (useQueue's addItem). */
  onAddQueueItem: (item: QueueItem) => void
}

const disabledButtonClass =
  'inline-flex cursor-not-allowed items-center rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-500'

/**
 * Live remote jobs matched to the signed-in user's OWN profile target
 * roles, fetched in the browser from the public RemoteOK and Jobicy APIs
 * (see useLiveJobs). Every account gets this section — unlike the Latest
 * Jobs feed above it, which carries Rakesh's staffing-portal postings,
 * these results are personal: a friend targeting IAM roles sees IAM jobs.
 * Apply adds the job to the user's own To Apply Queue, exactly like the
 * friend view of Latest Jobs. When nothing matches the target roles, the
 * section falls back to the most recent remote jobs overall so it never
 * renders empty for a user who has set target roles.
 */
export function LiveJobsSection({
  targetRoles,
  queueItems,
  onAddQueueItem,
}: LiveJobsSectionProps) {
  const { jobs, latestJobs, loading, error, matchedCount, totalCount } =
    useLiveJobs(targetRoles)
  // Job URLs this user added from this section during this session.
  const [addedUrls, setAddedUrls] = useState<ReadonlySet<string>>(new Set())

  // URLs already in the user's own queue (from Firestore), matched by jobUrl.
  const queuedUrls = useMemo(
    () => new Set(queueItems.map((item) => item.jobUrl)),
    [queueItems],
  )

  const hasTargets = targetRoles.trim().length > 0
  const showFallback = hasTargets && !loading && !error && matchedCount === 0 && totalCount > 0
  const rows = showFallback ? latestJobs : jobs

  const handleAddToQueue = (job: LiveJob) => {
    onAddQueueItem({
      id: `queue-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      company: job.company,
      role: job.role,
      jobUrl: job.url,
      ...(job.location ? { location: job.location } : {}),
      notes: `Source: ${job.source}`,
      status: 'Queued',
      createdAt: new Date().toISOString(),
    })
    setAddedUrls((prev) => new Set(prev).add(job.url))
  }

  const action = (job: LiveJob) => {
    if (addedUrls.has(job.url)) {
      return (
        <button type="button" disabled className={disabledButtonClass}>
          Added ✓
        </button>
      )
    }
    if (queuedUrls.has(job.url)) {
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
    <section aria-label="Jobs matching your target roles" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
          Jobs matching your target roles
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          {hasTargets ? (
            <>
              Live remote roles from RemoteOK and Jobicy, matched to:{' '}
              {targetRoles} · {matchedCount}{' '}
              {matchedCount === 1 ? 'match' : 'matches'}
            </>
          ) : (
            'Live remote roles from RemoteOK and Jobicy.'
          )}
        </p>
        <p className="mt-1 text-sm text-zinc-500">
          Tap Apply to add a job to your To Apply Queue — then copy your
          queue to your own Muse to apply for you.
        </p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
          Loading live jobs…
        </div>
      ) : error ? (
        <p
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          role="alert"
        >
          {error}
        </p>
      ) : !hasTargets ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
          Add your target roles in your profile to see matching jobs.
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
          No live jobs are available right now — please check back later.
        </div>
      ) : (
        <>
          {showFallback ? (
            <p className="text-sm text-zinc-500">
              No exact matches for &lsquo;{targetRoles}&rsquo; right now —
              showing the latest remote jobs instead.
            </p>
          ) : null}
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((job) => (
                  <tr
                    key={job.id}
                    className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50"
                  >
                    <td className="px-4 py-3 font-medium text-zinc-900">
                      {job.company}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-sky-700 hover:underline"
                      >
                        {job.role}
                      </a>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                      {job.location ?? '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                      {job.source}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                      {formatDate(job.datePosted)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      {action(job)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="text-xs text-zinc-400">
        Remote roles from public job boards — always check the posting for
        work-authorization details.
      </p>
    </section>
  )
}
