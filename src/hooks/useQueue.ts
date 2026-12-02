import { useEffect, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { QueueItem, QueueStatus } from '../types'

function toFirestoreData(item: QueueItem): DocumentData {
  const data: DocumentData = {
    company: item.company,
    role: item.role,
    jobUrl: item.jobUrl,
    status: item.status,
    createdAt: item.createdAt,
  }
  // Firestore rejects `undefined`, so only include optional fields when present.
  if (item.location !== undefined) data.location = item.location
  if (item.pay !== undefined) data.pay = item.pay
  if (item.notes !== undefined) data.notes = item.notes
  return data
}

function fromFirestoreData(id: string, data: DocumentData): QueueItem {
  return {
    id,
    company: String(data.company ?? ''),
    role: String(data.role ?? ''),
    jobUrl: String(data.jobUrl ?? ''),
    status: data.status as QueueStatus,
    createdAt: String(data.createdAt ?? ''),
    ...(data.location !== undefined ? { location: String(data.location) } : {}),
    ...(data.pay !== undefined ? { pay: String(data.pay) } : {}),
    ...(data.notes !== undefined ? { notes: String(data.notes) } : {}),
  }
}

/**
 * The To Apply Queue for one signed-in user, stored in Firestore at
 * `users/{uid}/queue` and kept live with a snapshot listener — the same
 * pattern as useApplications. The queue starts empty for every user;
 * there is no seed data.
 */
export function useQueue(uid: string) {
  const [items, setItems] = useState<QueueItem[]>([])
  // Dashboard only mounts for a signed-in user, which already implies
  // Firebase is configured; the !db branch is purely defensive.
  const [loading, setLoading] = useState(Boolean(db))
  const [error, setError] = useState<string | null>(
    db ? null : 'Firebase is not configured, so your queue cannot load.',
  )

  useEffect(() => {
    if (!db) return
    const colRef = collection(db, 'users', uid, 'queue')

    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const loaded = snapshot.docs.map((d) => fromFirestoreData(d.id, d.data()))
        // Newest first.
        loaded.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        setItems(loaded)
        setLoading(false)
      },
      (err) => {
        setError(
          `Could not load your queue: ${err.message}. Check your connection and Firestore rules.`,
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

  const addItem = async (item: QueueItem) => {
    if (!db) return
    try {
      await setDoc(doc(db, 'users', uid, 'queue', item.id), toFirestoreData(item))
    } catch (err) {
      reportWriteError(err)
    }
  }

  const updateStatus = async (id: string, status: QueueStatus) => {
    if (!db) return
    try {
      await updateDoc(doc(db, 'users', uid, 'queue', id), { status })
    } catch (err) {
      reportWriteError(err)
    }
  }

  const removeItem = async (id: string) => {
    if (!db) return
    try {
      await deleteDoc(doc(db, 'users', uid, 'queue', id))
    } catch (err) {
      reportWriteError(err)
    }
  }

  return { items, loading, error, addItem, updateStatus, removeItem }
}
