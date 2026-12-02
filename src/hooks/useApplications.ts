import { useEffect, useState } from 'react'
import type { Application } from '../types'
import { seedApplications } from '../data/seedApplications'

const STORAGE_KEY = 'job-hunt-dashboard:applications:v1'

function loadInitial(): Application[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Application[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Corrupt or unavailable storage — fall back to the seed data.
  }
  return seedApplications
}

/**
 * Applications state, persisted to localStorage.
 * First visit loads the seed data (Rakesh's real applications from
 * Dec 1–2, 2026); every later change is saved and restored.
 */
export function useApplications() {
  const [applications, setApplications] = useState<Application[]>(loadInitial)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(applications))
    } catch {
      // Storage full or unavailable — the in-memory list still works.
    }
  }, [applications])

  const addApplication = (app: Application) =>
    setApplications((prev) => [app, ...prev])

  const updateStatus = (id: string, status: Application['status']) =>
    setApplications((prev) =>
      prev.map((app) => (app.id === id ? { ...app, status } : app)),
    )

  const removeApplication = (id: string) =>
    setApplications((prev) => prev.filter((app) => app.id !== id))

  const resetToSeed = () => setApplications(seedApplications)

  return { applications, addApplication, updateStatus, removeApplication, resetToSeed }
}
