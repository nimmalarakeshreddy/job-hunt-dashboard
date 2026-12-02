import { useEffect, useState } from 'react'
import type { LatestJob, LatestJobStatus, LatestJobsFile } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

const KNOWN_STATUSES: LatestJobStatus[] = [
  'Applied',
  'Available',
  'Needs attention',
]

function parseStatus(value: unknown): LatestJobStatus {
  const status = optionalString(value)
  return KNOWN_STATUSES.includes(status as LatestJobStatus)
    ? (status as LatestJobStatus)
    : 'Available'
}

/**
 * Validate and normalize one row of `muse-jobs.json`. Rows without the
 * essential fields (company, role, datePosted) are dropped rather than
 * rendered half-broken; pay/jobId/link may be null and become undefined.
 */
function parseRow(value: unknown): LatestJob | null {
  if (!isRecord(value)) return null
  const company = optionalString(value.company)
  const role = optionalString(value.role)
  const datePosted = optionalString(value.datePosted)
  if (!company || !role || !datePosted) return null
  return {
    company,
    role,
    datePosted,
    status: parseStatus(value.status),
    location: optionalString(value.location),
    pay: optionalString(value.pay),
    jobId: optionalString(value.jobId),
    link: optionalString(value.link),
  }
}

function parseFile(value: unknown): LatestJobsFile | null {
  if (!isRecord(value)) return null
  const updatedAt = optionalString(value.updatedAt)
  if (!updatedAt || !Array.isArray(value.jobs)) return null
  const jobs = value.jobs
    .map(parseRow)
    .filter((row): row is LatestJob => row !== null)
  return { updatedAt, jobs }
}

/**
 * Loads the public `muse-jobs.json` that Muse republishes to the site root
 * after each daily job fetch. Returns null while loading, and stays null when
 * the file is missing or unreadable — the "Latest Jobs" section then renders
 * nothing and the rest of the dashboard is unaffected.
 */
export function useLatestJobs(): LatestJobsFile | null {
  const [data, setData] = useState<LatestJobsFile | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const response = await fetch(
          `${import.meta.env.BASE_URL}muse-jobs.json`,
        )
        if (!response.ok) return
        const parsed = parseFile(await response.json())
        if (!cancelled && parsed) setData(parsed)
      } catch {
        // Missing or unreadable jobs file — the section stays hidden.
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return data
}
