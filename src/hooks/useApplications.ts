import { useEffect, useRef, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { DEFAULT_RESUME_LABEL, type Application } from '../types'
import { seedApplications } from '../data/seedApplications'

/** localStorage key used by the pre-Firebase version of this app. */
const LEGACY_STORAGE_KEY = 'job-hunt-dashboard:applications:v1'

/** Resume labels for seed rows, used to backfill migrated local data. */
const seedResumeById = new Map(seedApplications.map((a) => [a.id, a.resume]))

function toFirestoreData(app: Application): DocumentData {
  const data: DocumentData = {
    company: app.company,
    role: app.role,
    location: app.location,
    pay: app.pay,
    dateApplied: app.dateApplied,
    status: app.status,
    jobId: app.jobId,
    link: app.link,
    // The form always supplies a resume label (the user's own profile
    // file name, the owner's standard name, or '—'); never substitute
    // the owner's file name for another user's application.
    resume: app.resume || '—',
  }
  // Firestore rejects `undefined`, so only include notes when present.
  if (app.notes !== undefined) data.notes = app.notes
  return data
}

function fromFirestoreData(id: string, data: DocumentData): Application {
  return {
    id,
    company: String(data.company ?? ''),
    role: String(data.role ?? ''),
    location: String(data.location ?? ''),
    pay: String(data.pay ?? ''),
    dateApplied: String(data.dateApplied ?? ''),
    status: data.status as Application['status'],
    jobId: String(data.jobId ?? ''),
    link: String(data.link ?? ''),
    // Documents written before the resume field existed fall back to the
    // standard resume file name.
    resume: String(data.resume ?? DEFAULT_RESUME_LABEL),
    ...(data.notes !== undefined ? { notes: String(data.notes) } : {}),
  }
}

/**
 * Normalise one entry from the old localStorage format. Entries written
 * before the `resume` field existed get the label backfilled from the
 * seed data (matched by id), or the standard file name as a fallback.
 */
function normalizeLegacyApplication(raw: unknown): Application | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || typeof r.company !== 'string') return null
  const resume =
    typeof r.resume === 'string' && r.resume
      ? r.resume
      : (seedResumeById.get(r.id) ?? DEFAULT_RESUME_LABEL)
  return {
    id: r.id,
    company: r.company,
    role: String(r.role ?? ''),
    location: String(r.location ?? ''),
    pay: String(r.pay ?? ''),
    dateApplied: String(r.dateApplied ?? ''),
    status: r.status as Application['status'],
    jobId: String(r.jobId ?? ''),
    link: String(r.link ?? ''),
    resume,
    ...(typeof r.notes === 'string' ? { notes: r.notes } : {}),
  }
}

function readLegacyLocalApplications(): Application[] | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const apps = parsed
      .map(normalizeLegacyApplication)
      .filter((a): a is Application => a !== null)
    return apps.length > 0 ? apps : null
  } catch {
    return null
  }
}

/**
 * Applications for one signed-in user, stored in Firestore at
 * `users/{uid}/applications` and kept live with a snapshot listener.
 *
 * One-time migration: the first time a user signs in and their Firestore
 * collection is still empty, any applications left in localStorage by
 * the old (pre-login) version are imported into their account and the
 * local copy is removed. A brand-new user with no local data simply
 * starts with an empty dashboard — the seed data is never forced in.
 */
export function useApplications(uid: string) {
  const [applications, setApplications] = useState<Application[]>([])
  // Dashboard only mounts for a signed-in user, which already implies
  // Firebase is configured; the !db branch is purely defensive.
  const [loading, setLoading] = useState(Boolean(db))
  const [error, setError] = useState<string | null>(
    db ? null : 'Firebase is not configured, so applications cannot load.',
  )
  const migrationStarted = useRef(false)

  useEffect(() => {
    if (!db) return
    const colRef = collection(db, 'users', uid, 'applications')

    const migrateLegacyDataIfNeeded = async () => {
      if (migrationStarted.current) return
      migrationStarted.current = true
      try {
        const existing = await getDocs(colRef)
        if (!existing.empty) return
        const legacy = readLegacyLocalApplications()
        if (!legacy) return
        const batch = writeBatch(db!)
        for (const app of legacy) {
          batch.set(doc(colRef, app.id), toFirestoreData(app))
        }
        await batch.commit()
        // Import succeeded — remove the local copy so it is never
        // imported twice (e.g. after the user deletes everything).
        try {
          localStorage.removeItem(LEGACY_STORAGE_KEY)
        } catch {
          // Non-fatal: storage may be unavailable in some browsers.
        }
      } catch {
        // Migration is best-effort; the live subscription below still
        // runs and surfaces any real Firestore problem.
      }
    }

    void migrateLegacyDataIfNeeded()

    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        setApplications(
          snapshot.docs.map((d) => fromFirestoreData(d.id, d.data())),
        )
        setLoading(false)
      },
      (err) => {
        setError(
          `Could not load your applications: ${err.message}. Check your connection and Firestore rules.`,
        )
        setLoading(false)
      },
    )
    return unsubscribe
  }, [uid])

  const reportWriteError = (err: unknown) => {
    setError(
      err instanceof Error
        ? `Could not save that change: ${err.message}`
        : 'Could not save that change.',
    )
  }

  const addApplication = async (app: Application) => {
    if (!db) return
    try {
      await setDoc(
        doc(db, 'users', uid, 'applications', app.id),
        toFirestoreData(app),
      )
    } catch (err) {
      reportWriteError(err)
    }
  }

  const updateStatus = async (id: string, status: Application['status']) => {
    if (!db) return
    try {
      await updateDoc(doc(db, 'users', uid, 'applications', id), { status })
    } catch (err) {
      reportWriteError(err)
    }
  }

  const removeApplication = async (id: string) => {
    if (!db) return
    try {
      await deleteDoc(doc(db, 'users', uid, 'applications', id))
    } catch (err) {
      reportWriteError(err)
    }
  }

  return { applications, loading, error, addApplication, updateStatus, removeApplication }
}
