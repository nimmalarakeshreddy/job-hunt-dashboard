import { useMemo, useState } from 'react'
import type { User } from 'firebase/auth'
import { AddApplicationForm } from './components/AddApplicationForm'
import { ApplicationTable } from './components/ApplicationTable'
import { ClaudeApplicationsSection } from './components/ClaudeApplicationsSection'
import { ClaudeStatsStrip } from './components/ClaudeStatsStrip'
import { LatestJobsSection } from './components/LatestJobsSection'
import { LiveJobsSection } from './components/LiveJobsSection'
import { LoginScreen } from './components/LoginScreen'
import { ProfileSetup } from './components/ProfileSetup'
import { QueueSection } from './components/QueueSection'
import { StatCard } from './components/StatCard'
import { StatusFilter } from './components/StatusFilter'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/auth'
import { isOwnerEmail } from './lib/owner'
import { useApplications } from './hooks/useApplications'
import { useProfile } from './hooks/useProfile'
import { useQueue } from './hooks/useQueue'
import type { ApplicationStatus } from './types'

function startOfWeek(date: Date) {
  const d = new Date(date)
  const day = d.getDay() // 0 = Sunday
  d.setDate(d.getDate() - day)
  d.setHours(0, 0, 0, 0)
  return d
}

export default function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  )
}

/** Gate: loading → login screen (signed out) → dashboard (signed in). */
function Root() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500">
        Loading…
      </div>
    )
  }

  if (!user) return <LoginScreen />

  // Key by uid so switching accounts remounts with a clean state.
  return <Dashboard key={user.uid} user={user} />
}

function Dashboard({ user }: { user: User }) {
  const { applications, loading, error, addApplication, updateStatus, removeApplication } =
    useApplications(user.uid)
  const {
    items: queueItems,
    loading: queueLoading,
    error: queueError,
    addItem: addQueueItem,
    updateStatus: updateQueueStatus,
    removeItem: removeQueueItem,
  } = useQueue(user.uid)
  // The user's own profile — the Add Application form defaults its
  // "Resume used" field to the resume file name stored here.
  const { profile } = useProfile(user.uid)
  const { signOut } = useAuth()
  // The stats strip and the Applied by Muse section are fed by public
  // JSON files containing Rakesh's personal application data — they render
  // only on his own account, never for other signed-in users. The Latest
  // Jobs feed is public postings, so it renders for everyone; the section
  // itself hides Rakesh's per-job application status from other users.
  const isOwner = isOwnerEmail(user.email)
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'All'>('All')
  const [query, setQuery] = useState('')

  const stats = useMemo(() => {
    const applied = applications.filter((a) => a.status === 'Applied')
    const weekStart = startOfWeek(new Date())
    const thisWeek = applied.filter(
      (a) => new Date(`${a.dateApplied}T12:00:00`) >= weekStart,
    ).length
    const responses = applications.filter(
      (a) => a.status === 'Interview' || a.status === 'Offer',
    ).length
    const responseRate =
      applied.length === 0 ? 0 : Math.round((responses / applied.length) * 100)
    return {
      total: applied.length,
      thisWeek,
      responses,
      responseRate,
    }
  }, [applications])

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const app of applications) {
      map[app.status] = (map[app.status] ?? 0) + 1
    }
    return map
  }, [applications])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return applications
      .filter((app) => (statusFilter === 'All' ? true : app.status === statusFilter))
      .filter((app) => {
        if (!q) return true
        return [app.company, app.role, app.location, app.jobId, app.pay, app.resume]
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
      .sort((a, b) => b.dateApplied.localeCompare(a.dateApplied))
  }, [applications, statusFilter, query])

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-3 px-4 py-6 sm:px-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Job Hunt Dashboard
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Track every application, the resume you sent with it, every
              response and follow-up — all in one place.
            </p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="max-w-56 truncate text-zinc-600" title={user.email ?? ''}>
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {error ? (
          <p
            className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <ProfileSetup uid={user.uid} isOwner={isOwner} />

        {isOwner ? <ClaudeStatsStrip /> : null}

        <LatestJobsSection
          isOwner={isOwner}
          queueItems={queueItems}
          onAddQueueItem={addQueueItem}
        />

        <LiveJobsSection
          targetRoles={profile?.targetRoles ?? ''}
          queueItems={queueItems}
          onAddQueueItem={addQueueItem}
        />

        <section
          aria-label="Application stats"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          <StatCard
            label="Total applications"
            value={String(stats.total)}
            hint="Submitted on employer portals"
          />
          <StatCard
            label="Applied this week"
            value={String(stats.thisWeek)}
            hint="Sunday through today"
          />
          <StatCard
            label="Responses / interviews"
            value={String(stats.responses)}
            hint="Status changed to Interview or Offer"
          />
          <StatCard
            label="Response rate"
            value={`${stats.responseRate}%`}
            hint="Responses ÷ total applications"
          />
        </section>

        <AddApplicationForm
          onAdd={addApplication}
          profileResumeFileName={profile?.resumeFileName ?? null}
          isOwner={isOwner}
        />

        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <StatusFilter
              active={statusFilter}
              counts={counts}
              onChange={setStatusFilter}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, role, location, job ID…"
              aria-label="Search applications"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none sm:w-72"
            />
          </div>

          {loading ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
              Loading your applications…
            </div>
          ) : (
            <ApplicationTable
              applications={visible}
              onStatusChange={updateStatus}
              onDelete={removeApplication}
            />
          )}

          <p className="text-xs text-zinc-400">
            {visible.length} of {applications.length} applications shown. Status
            changes and deletions are saved to your account automatically.
          </p>
        </section>

        {isOwner ? <ClaudeApplicationsSection /> : null}

        <QueueSection
          items={queueItems}
          loading={queueLoading}
          error={queueError}
          onAdd={addQueueItem}
          onStatusChange={updateQueueStatus}
          onDelete={removeQueueItem}
        />
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-zinc-400 sm:px-6">
          Built with React, TypeScript, Vite, Tailwind CSS and Firebase. Your
          applications live in your own account — only you can see them, and
          they sync across your devices.
        </div>
      </footer>
    </div>
  )
}
