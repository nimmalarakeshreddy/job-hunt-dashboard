import { useMemo, useState } from 'react'
import { AddApplicationForm } from './components/AddApplicationForm'
import { ApplicationTable } from './components/ApplicationTable'
import { StatCard } from './components/StatCard'
import { StatusFilter } from './components/StatusFilter'
import { useApplications } from './hooks/useApplications'
import type { ApplicationStatus } from './types'

function startOfWeek(date: Date) {
  const d = new Date(date)
  const day = d.getDay() // 0 = Sunday
  d.setDate(d.getDate() - day)
  d.setHours(0, 0, 0, 0)
  return d
}

export default function App() {
  const { applications, addApplication, updateStatus, removeApplication, resetToSeed } =
    useApplications()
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
        return [app.company, app.role, app.location, app.jobId, app.pay]
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
      .sort((a, b) => b.dateApplied.localeCompare(a.dateApplied))
  }, [applications, statusFilter, query])

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Job Hunt Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Rakesh Reddy Nimmala — tracking every application, response and
            follow-up in one place. Seeded with real applications from
            Dec 1–2, 2026; new entries are stored in your browser.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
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

        <AddApplicationForm onAdd={addApplication} />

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

          <ApplicationTable
            applications={visible}
            onStatusChange={updateStatus}
            onDelete={removeApplication}
          />

          <p className="text-xs text-zinc-400">
            {visible.length} of {applications.length} applications shown. Status
            changes and deletions are saved in your browser. Data: 32
            applications submitted Dec 1–2, 2026, plus 3 blocked and 3 that
            were never submitted.
            <button
              type="button"
              onClick={resetToSeed}
              className="ml-2 font-medium text-zinc-500 underline hover:text-zinc-700"
            >
              Reset to seed data
            </button>
          </p>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-zinc-400 sm:px-6">
          Built with React 18, TypeScript, Vite and Tailwind CSS. Data is
          stored locally in your browser — nothing leaves your device.
        </div>
      </footer>
    </div>
  )
}
