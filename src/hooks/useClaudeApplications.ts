import { useEffect, useState } from 'react'
import type { ClaudeApplication, ClaudeApplicationsFile } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/**
 * Validate and normalize one row of `muse-applications.json`. Rows without
 * the essential fields (company, role, dateApplied, resumeLabel) are dropped
 * rather than rendered half-broken.
 */
function parseRow(value: unknown): ClaudeApplication | null {
  if (!isRecord(value)) return null
  const company = optionalString(value.company)
  const role = optionalString(value.role)
  const dateApplied = optionalString(value.dateApplied)
  const resumeLabel = optionalString(value.resumeLabel)
  if (!company || !role || !dateApplied || !resumeLabel) return null
  return {
    company,
    role,
    dateApplied,
    resumeLabel,
    location: optionalString(value.location),
    pay: optionalString(value.pay),
    status: optionalString(value.status) ?? 'Applied',
    jobId: optionalString(value.jobId),
    link: optionalString(value.link),
    resumeUrl:
      value.resumeUrl === null
        ? null
        : optionalString(value.resumeUrl) ?? undefined,
  }
}

function parseFile(value: unknown): ClaudeApplicationsFile | null {
  if (!isRecord(value)) return null
  const updatedAt = optionalString(value.updatedAt)
  if (!updatedAt || !Array.isArray(value.applications)) return null
  const applications = value.applications
    .map(parseRow)
    .filter((row): row is ClaudeApplication => row !== null)
  return { updatedAt, applications }
}

/**
 * Loads the public `muse-applications.json` that Muse republishes to the
 * site root after each daily application run. Returns null while loading,
 * and stays null when the file is missing or unreadable — the "Applied by
 * Muse" section then renders nothing and the rest of the dashboard is
 * unaffected.
 */
export function useClaudeApplications(): ClaudeApplicationsFile | null {
  const [data, setData] = useState<ClaudeApplicationsFile | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const response = await fetch(
          `${import.meta.env.BASE_URL}muse-applications.json`,
        )
        if (!response.ok) return
        const parsed = parseFile(await response.json())
        if (!cancelled && parsed) setData(parsed)
      } catch {
        // Missing or unreadable sync file — the section stays hidden.
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return data
}
