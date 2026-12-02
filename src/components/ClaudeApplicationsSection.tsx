import { useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import type { ClaudeApplication } from '../types'
import { useClaudeApplications } from '../hooks/useClaudeApplications'
import { StatusBadge } from './StatusBadge'

function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** Resolve a published resume path (e.g. "resumes/….pdf") against the app base. */
function resumeHref(resumeUrl: string) {
  if (resumeUrl.startsWith('http://') || resumeUrl.startsWith('https://')) {
    return resumeUrl
  }
  return `${import.meta.env.BASE_URL}${resumeUrl.replace(/^\//, '')}`
}

const resumeLinkClass =
  'mt-0.5 block text-xs font-medium text-sky-700 hover:underline'

/**
 * "View PDF" link for a synced resume. Published resume files are stored as
 * base64 text (".pdf.b64") because the GitHub API route used to publish them
 * can't store binary PDFs — those are fetched, decoded, and opened as a PDF
 * blob. Plain ".pdf" paths and absolute URLs keep the direct-link behavior.
 */
function ResumeLink({ resumeUrl }: { resumeUrl: string }) {
  const [loading, setLoading] = useState(false)
  const href = resumeHref(resumeUrl)

  if (!resumeUrl.endsWith('.b64')) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={resumeLinkClass}
      >
        View PDF
      </a>
    )
  }

  const handleClick = async (event: ReactMouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    if (loading) return
    setLoading(true)
    // Open the tab synchronously so popup blockers don't stop it, then point
    // it at the decoded PDF once the fetch finishes.
    const tab = window.open('', '_blank')
    try {
      const res = await fetch(href)
      if (!res.ok) throw new Error(`Failed to fetch resume: ${res.status}`)
      const base64 = (await res.text()).replace(/\s/g, '')
      const binary = atob(base64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i)
      }
      const blobUrl = URL.createObjectURL(
        new Blob([bytes], { type: 'application/pdf' }),
      )
      if (tab) {
        tab.location.href = blobUrl
      } else {
        window.open(blobUrl, '_blank', 'noreferrer')
      }
    } catch {
      // Leave the page as-is; the label reverts below.
      if (tab) tab.close()
    } finally {
      setLoading(false)
    }
  }

  return (
    <a
      href={href}
      onClick={handleClick}
      className={resumeLinkClass}
      aria-disabled={loading}
    >
      {loading ? 'Loading…' : 'View PDF'}
    </a>
  )
}

function RoleCell({ app }: { app: ClaudeApplication }) {
  const label = (
    <>
      {app.role}
      {app.jobId ? (
        <span className="mt-0.5 block text-xs text-zinc-400">{app.jobId}</span>
      ) : null}
    </>
  )
  if (!app.link) return <>{label}</>
  return (
    <a
      href={app.link}
      target="_blank"
      rel="noreferrer"
      className="font-medium text-sky-700 hover:underline"
    >
      {label}
    </a>
  )
}

/**
 * Read-only panel of the applications Muse submitted in its daily run,
 * synced from the public `muse-applications.json` at the site root. Renders
 * nothing while the file loads, or if it is missing/unreadable.
 */
export function ClaudeApplicationsSection() {
  const data = useClaudeApplications()

  if (!data) return null

  const rows = [...data.applications].sort((a, b) =>
    b.dateApplied.localeCompare(a.dateApplied),
  )

  return (
    <section aria-label="Applied by Muse" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
          Applied by Muse
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Synced from Muse's daily application run · Updated{' '}
          {formatDate(data.updatedAt)} · {rows.length}{' '}
          {rows.length === 1 ? 'application' : 'applications'}
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
          No applications have been synced yet.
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
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Resume used</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((app, index) => (
                <tr
                  key={`${app.company}-${app.role}-${app.dateApplied}-${index}`}
                  className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50"
                >
                  <td className="px-4 py-3 font-medium text-zinc-900">
                    {app.company}
                  </td>
                  <td className="px-4 py-3 text-zinc-700">
                    <RoleCell app={app} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {app.location ?? '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {app.pay ?? '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {formatDate(app.dateApplied)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="min-w-44 px-4 py-3 text-zinc-700">
                    {app.resumeLabel}
                    {app.resumeUrl ? (
                      <ResumeLink resumeUrl={app.resumeUrl} />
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
