import { useMemo } from 'react'
import { useClaudeApplications } from '../hooks/useClaudeApplications'
import { StatCard } from './StatCard'

function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** Local (not UTC) ISO date string for a Date, e.g. "2026-12-02". */
function toLocalISODate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * Headline numbers from the public `muse-applications.json` sync feed —
 * the same data as the "Applied by Muse" section, summarized as big stat
 * cards at the top of the dashboard. Renders nothing while the file loads,
 * or if it is missing/unreadable.
 */
export function ClaudeStatsStrip() {
  const data = useClaudeApplications()

  const stats = useMemo(() => {
    if (!data) return null
    const todayISO = toLocalISODate(new Date())
    const weekStart = new Date()
    weekStart.setDate(weekStart.getDate() - 6)
    const weekStartISO = toLocalISODate(weekStart)

    const applied = data.applications.filter((a) => a.status === 'Applied')
    return {
      appliedTillDate: applied.length,
      appliedToday: applied.filter((a) => a.dateApplied === todayISO).length,
      appliedThisWeek: applied.filter(
        (a) => a.dateApplied >= weekStartISO && a.dateApplied <= todayISO,
      ).length,
      needsYou: data.applications.filter((a) => a.status === 'Blocked')
        .length,
      totalTracked: data.applications.length,
    }
  }, [data])

  if (!data || !stats) return null

  return (
    <section aria-label="Muse application totals" className="space-y-2">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label="Applied till date"
          value={String(stats.appliedTillDate)}
          hint="Submitted by Muse"
          highlighted
        />
        <StatCard
          label="Applied today"
          value={String(stats.appliedToday)}
          hint="So far today"
        />
        <StatCard
          label="Applied this week"
          value={String(stats.appliedThisWeek)}
          hint="Last 7 days"
        />
        <StatCard
          label="Needs you"
          value={String(stats.needsYou)}
          hint="Blocked — action needed"
        />
        <StatCard
          label="Total tracked"
          value={String(stats.totalTracked)}
          hint="All synced applications"
        />
      </div>
      <p className="text-xs text-zinc-400">
        From Muse's application runs · Updated {formatDate(data.updatedAt)}
      </p>
    </section>
  )
}
