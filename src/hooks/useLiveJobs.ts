import { useEffect, useMemo, useState } from 'react'
import type { LiveJob } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function stringArray(value: unknown): string[] {
  if (typeof value === 'string') return value ? [value] : []
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is string => typeof item === 'string' && item.length > 0,
  )
}

/** Normalize a source date string to an ISO date (YYYY-MM-DD), '' if unusable. */
function toIsoDate(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  // Jobicy's pubDate looks like "2026-11-30 14:23:45" — make it ISO-shaped
  // before parsing so every browser treats it the same way.
  const parsed = Date.parse(value.replace(' ', 'T'))
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString().slice(0, 10)
  }
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : ''
}

/**
 * RemoteOK: GET https://remoteok.com/api returns an array whose first
 * element is a metadata object (legal notice / last-updated stamp), not a
 * job — rows without a position/company/url are dropped, which skips it.
 */
function parseRemoteOk(value: unknown): LiveJob[] {
  if (!Array.isArray(value)) return []
  const jobs: LiveJob[] = []
  for (const entry of value) {
    if (!isRecord(entry)) continue
    const company = optionalString(entry.company)
    const role = optionalString(entry.position)
    const url = optionalString(entry.url)
    if (!company || !role || !url) continue
    const rawId = entry.id
    jobs.push({
      id: `remoteok-${
        typeof rawId === 'string' || typeof rawId === 'number'
          ? String(rawId)
          : url
      }`,
      company,
      role,
      url,
      location: optionalString(entry.location),
      source: 'RemoteOK',
      datePosted: toIsoDate(entry.date),
      tags: stringArray(entry.tags),
    })
  }
  return jobs
}

/** Jobicy: GET https://jobicy.com/api/v2/remote-jobs returns { jobs: [...] }. */
function parseJobicy(value: unknown): LiveJob[] {
  if (!isRecord(value) || !Array.isArray(value.jobs)) return []
  const jobs: LiveJob[] = []
  for (const entry of value.jobs) {
    if (!isRecord(entry)) continue
    const company = optionalString(entry.companyName)
    const role = optionalString(entry.jobTitle)
    const url = optionalString(entry.url)
    if (!company || !role || !url) continue
    const rawId = entry.id
    jobs.push({
      id: `jobicy-${
        typeof rawId === 'string' || typeof rawId === 'number'
          ? String(rawId)
          : url
      }`,
      company,
      role,
      url,
      location: optionalString(entry.jobGeo),
      source: 'Jobicy',
      datePosted: toIsoDate(entry.pubDate),
      tags: [
        ...stringArray(entry.jobIndustry),
        ...stringArray(entry.jobType),
      ],
    })
  }
  return jobs
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Request to ${url} failed with ${response.status}`)
  }
  return response.json()
}

/** Generic role words that carry no matching signal on their own. */
const STOPWORDS = new Set([
  'engineer',
  'developer',
  'senior',
  'junior',
  'lead',
  'remote',
])

interface MatchSpec {
  /** Full target phrases, lowercased (e.g. "iam engineer"). */
  phrases: string[]
  /** Individual match terms: phrase words of length >= 3, minus stopwords. */
  terms: string[]
  /**
   * Terms distinctive enough to match a job on their own: words of
   * length >= 4, plus short all-caps acronyms from the original text
   * (e.g. "iam" from "IAM engineer").
   */
  distinctive: Set<string>
}

function buildMatchSpec(targetRoles: string): MatchSpec {
  const rawPhrases = targetRoles
    .split(',')
    .map((phrase) => phrase.trim())
    .filter(Boolean)
  const terms = new Set<string>()
  const distinctive = new Set<string>()
  for (const rawPhrase of rawPhrases) {
    for (const rawWord of rawPhrase.split(/[^a-zA-Z0-9]+/)) {
      if (!rawWord) continue
      const word = rawWord.toLowerCase()
      // An all-caps word (IAM, QA, SRE) is an acronym — distinctive even
      // when short, and even when the stopword/length filters drop it
      // from the general term list.
      if (/^[A-Z]{2,}$/.test(rawWord)) distinctive.add(word)
      if (word.length < 3 || STOPWORDS.has(word)) continue
      terms.add(word)
      if (word.length >= 4) distinctive.add(word)
    }
  }
  return {
    phrases: rawPhrases.map((phrase) => phrase.toLowerCase()),
    terms: [...terms],
    distinctive,
  }
}

/**
 * Whether `text` contains `term`. Short terms (acronyms like "iam") must
 * match on a word boundary so "iam" does not hit "william"; longer terms
 * use a plain substring check.
 */
function containsTerm(text: string, term: string): boolean {
  if (term.length > 3) return text.includes(term)
  return new RegExp(`(^|[^a-z0-9])${term}([^a-z0-9]|$)`).test(text)
}

function scoreJob(
  job: LiveJob,
  spec: MatchSpec,
): { matched: boolean; score: number } {
  const text = `${job.role} ${job.company} ${job.tags.join(' ')}`.toLowerCase()
  let score = 0
  let phraseHit = false
  for (const phrase of spec.phrases) {
    if (text.includes(phrase)) {
      phraseHit = true
      score += 2
    }
  }
  let distinctiveHit = false
  for (const term of spec.terms) {
    if (containsTerm(text, term)) {
      score += 1
      if (spec.distinctive.has(term)) distinctiveHit = true
    }
  }
  // Acronyms too short to be general terms (e.g. "qa") can still match.
  for (const term of spec.distinctive) {
    if (!spec.terms.includes(term) && containsTerm(text, term)) {
      distinctiveHit = true
      score += 1
    }
  }
  return { matched: phraseHit || distinctiveHit, score }
}

/**
 * Fetches live remote jobs from two public, key-less, CORS-open boards
 * (RemoteOK and Jobicy) and matches them against the signed-in user's own
 * profile target roles. Either source failing leaves the other one's jobs
 * usable; `error` is set only when both fail.
 *
 * Returns the matched jobs (best score first, then newest, capped at 30),
 * the 15 most recent jobs overall (the fallback list the section shows
 * when nothing matches), and the match/total counts.
 */
export function useLiveJobs(targetRoles: string) {
  const [allJobs, setAllJobs] = useState<LiveJob[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const results = await Promise.allSettled([
        fetchJson('https://remoteok.com/api').then(parseRemoteOk),
        fetchJson('https://jobicy.com/api/v2/remote-jobs?count=100').then(
          parseJobicy,
        ),
      ])
      if (cancelled) return
      const combined: LiveJob[] = []
      let anySucceeded = false
      for (const result of results) {
        if (result.status === 'fulfilled') {
          anySucceeded = true
          combined.push(...result.value)
        }
      }
      // The same posting can appear on both boards — keep the first copy.
      const seen = new Set<string>()
      setAllJobs(
        combined.filter((job) => {
          if (seen.has(job.url)) return false
          seen.add(job.url)
          return true
        }),
      )
      if (!anySucceeded) {
        setError(
          'Live jobs could not be loaded right now — please try again later.',
        )
      }
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const { jobs, matchedCount, latestJobs } = useMemo(() => {
    const byDateDesc = (a: LiveJob, b: LiveJob) =>
      b.datePosted.localeCompare(a.datePosted)
    const latest = [...allJobs].sort(byDateDesc).slice(0, 15)
    const spec = buildMatchSpec(targetRoles)
    if (spec.phrases.length === 0) {
      return { jobs: [] as LiveJob[], matchedCount: 0, latestJobs: latest }
    }
    const matched = allJobs
      .map((job) => ({ job, ...scoreJob(job, spec) }))
      .filter((entry) => entry.matched)
      .sort((a, b) => b.score - a.score || byDateDesc(a.job, b.job))
      .slice(0, 30)
      .map((entry) => entry.job)
    return { jobs: matched, matchedCount: matched.length, latestJobs: latest }
  }, [allJobs, targetRoles])

  return { jobs, latestJobs, loading, error, matchedCount, totalCount: allJobs.length }
}
