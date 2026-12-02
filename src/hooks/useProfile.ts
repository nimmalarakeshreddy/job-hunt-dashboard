import { useEffect, useState } from 'react'
import {
  doc,
  onSnapshot,
  setDoc,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { ProfileFormData, StoredResume, UserProfile } from '../types'

/**
 * Largest resume PDF we will store. Firestore documents are capped at
 * 1 MiB and base64 encoding inflates the file by ~4/3, so a 700 KB PDF
 * (≈ 933 KB encoded, plus a little field overhead) still fits safely.
 */
export const MAX_RESUME_SIZE_BYTES = 700 * 1024

function fromFirestoreProfile(data: DocumentData): UserProfile {
  return {
    fullName: String(data.fullName ?? ''),
    phone: String(data.phone ?? ''),
    city: String(data.city ?? ''),
    state: String(data.state ?? ''),
    linkedin: String(data.linkedin ?? ''),
    targetRoles: String(data.targetRoles ?? ''),
    yearsExperience: String(data.yearsExperience ?? ''),
    workAuthorized: data.workAuthorized === true,
    needsSponsorship: data.needsSponsorship === true,
    resumeFileName:
      typeof data.resumeFileName === 'string' ? data.resumeFileName : null,
    resumeUploadedAt:
      typeof data.resumeUploadedAt === 'string' ? data.resumeUploadedAt : null,
    updatedAt: String(data.updatedAt ?? ''),
  }
}

function fromFirestoreResume(data: DocumentData): StoredResume {
  return {
    fileName: String(data.fileName ?? ''),
    base64: String(data.base64 ?? ''),
    uploadedAt: String(data.uploadedAt ?? ''),
  }
}

/** Read a file as base64 (without the data-URL prefix). */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error('Could not read that file. Please try again.'))
        return
      }
      const comma = result.indexOf(',')
      resolve(comma >= 0 ? result.slice(comma + 1) : result)
    }
    reader.onerror = () =>
      reject(new Error('Could not read that file. Please try again.'))
    reader.readAsDataURL(file)
  })
}

/**
 * One signed-in user's profile (`users/{uid}/profile/main`) and resume
 * (`users/{uid}/profile/resume`), kept live with snapshot listeners.
 *
 * `saveProfile` writes the profile fields and, when a new resume file is
 * supplied, validates it (PDF, ≤ 700 KB) and stores it base64-encoded in
 * the resume document. It throws an Error with a user-friendly message on
 * validation or write failure so the form can show it.
 */
export function useProfile(uid: string) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [resume, setResume] = useState<StoredResume | null>(null)
  // Dashboard only mounts for a signed-in user, which already implies
  // Firebase is configured; the !db branch is purely defensive.
  const [loading, setLoading] = useState(Boolean(db))
  const [error, setError] = useState<string | null>(
    db ? null : 'Firebase is not configured, so your profile cannot load.',
  )

  useEffect(() => {
    if (!db) return
    const unsubscribeProfile = onSnapshot(
      doc(db, 'users', uid, 'profile', 'main'),
      (snapshot) => {
        setProfile(
          snapshot.exists() ? fromFirestoreProfile(snapshot.data()) : null,
        )
        setLoading(false)
      },
      (err) => {
        setError(`Could not load your profile: ${err.message}`)
        setLoading(false)
      },
    )
    const unsubscribeResume = onSnapshot(
      doc(db, 'users', uid, 'profile', 'resume'),
      (snapshot) => {
        setResume(
          snapshot.exists() ? fromFirestoreResume(snapshot.data()) : null,
        )
      },
      () => {
        // The resume is optional — a listener hiccup here should not
        // block the profile itself.
      },
    )
    return () => {
      unsubscribeProfile()
      unsubscribeResume()
    }
  }, [uid])

  const saveProfile = async (fields: ProfileFormData, file: File | null) => {
    if (!db) {
      throw new Error(
        'Firebase is not configured, so your profile cannot be saved.',
      )
    }

    let resumeFileName = profile?.resumeFileName ?? null
    let resumeUploadedAt = profile?.resumeUploadedAt ?? null

    if (file) {
      const looksPdf =
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf')
      if (!looksPdf) {
        throw new Error('Your resume must be a PDF file.')
      }
      if (file.size > MAX_RESUME_SIZE_BYTES) {
        throw new Error(
          `That PDF is ${Math.round(file.size / 1024)} KB — resumes are limited to 700 KB because of the database's 1 MB document limit. Please upload a smaller PDF.`,
        )
      }
      const base64 = await fileToBase64(file)
      const uploadedAt = new Date().toISOString()
      const resumeData: DocumentData = {
        fileName: file.name,
        base64,
        uploadedAt,
      }
      await setDoc(doc(db, 'users', uid, 'profile', 'resume'), resumeData)
      resumeFileName = file.name
      resumeUploadedAt = uploadedAt
    }

    const profileData: DocumentData = {
      fullName: fields.fullName,
      phone: fields.phone,
      city: fields.city,
      state: fields.state,
      linkedin: fields.linkedin,
      targetRoles: fields.targetRoles,
      yearsExperience: fields.yearsExperience,
      workAuthorized: fields.workAuthorized,
      needsSponsorship: fields.needsSponsorship,
      resumeFileName,
      resumeUploadedAt,
      updatedAt: new Date().toISOString(),
    }
    await setDoc(doc(db, 'users', uid, 'profile', 'main'), profileData)
  }

  return { profile, resume, loading, error, saveProfile }
}
