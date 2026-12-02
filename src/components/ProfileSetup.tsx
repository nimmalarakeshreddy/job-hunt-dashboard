import { useState } from 'react'
import { MAX_RESUME_SIZE_BYTES, useProfile } from '../hooks/useProfile'
import type { ProfileFormData, StoredResume, UserProfile } from '../types'

const inputClass =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none'

function formatDate(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** Decode the stored base64 resume and download it as a PDF file. */
function downloadResume(resume: StoredResume) {
  try {
    const binary = atob(resume.base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    const url = URL.createObjectURL(
      new Blob([bytes], { type: 'application/pdf' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = resume.fileName || 'resume.pdf'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  } catch {
    // Stored data is written by this app, so decoding should not fail;
    // if it ever does, leave the page untouched.
  }
}

function workAuthSummary(profile: UserProfile) {
  if (!profile.workAuthorized) {
    return 'Not currently authorized to work in the US'
  }
  return profile.needsSponsorship
    ? 'Authorized to work in the US · Will need sponsorship'
    : 'Authorized to work in the US · No sponsorship needed'
}

/**
 * Per-user profile area at the top of the dashboard. A user with no
 * profile yet sees the setup form; a user with one sees a compact
 * summary card with an Edit button. Everything is stored under the
 * user's own Firestore account (`users/{uid}/profile/…`).
 */
export function ProfileSetup({
  uid,
  isOwner,
}: {
  uid: string
  /** Owner accounts get Rakesh's name prefilled as a form default (never auto-saved). */
  isOwner: boolean
}) {
  const { profile, resume, loading, error, saveProfile } = useProfile(uid)
  const [editing, setEditing] = useState(false)

  if (loading) {
    return (
      <section
        aria-label="Your profile"
        className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-zinc-500"
      >
        Loading your profile…
      </section>
    )
  }

  return (
    <>
      {error ? (
        <p
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {profile && !editing ? (
        <ProfileSummary
          profile={profile}
          resume={resume}
          onEdit={() => setEditing(true)}
        />
      ) : (
        <ProfileForm
          key={profile ? 'edit' : 'setup'}
          initial={profile}
          isOwner={isOwner}
          onCancel={profile ? () => setEditing(false) : undefined}
          onSave={async (fields, file) => {
            await saveProfile(fields, file)
            setEditing(false)
          }}
        />
      )}
    </>
  )
}

function ProfileSummary({
  profile,
  resume,
  onEdit,
}: {
  profile: UserProfile
  resume: StoredResume | null
  onEdit: () => void
}) {
  const location = [profile.city, profile.state].filter(Boolean).join(', ')
  const details: Array<[string, string]> = [
    ['Target roles', profile.targetRoles || '—'],
    ['Experience', profile.yearsExperience || '—'],
    ['Location', location || '—'],
    ['Phone', profile.phone || '—'],
    ['Work authorization', workAuthSummary(profile)],
  ]

  return (
    <section
      aria-label="Your profile"
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">My Profile</h2>
          <p className="mt-0.5 text-lg font-medium text-zinc-900">
            {profile.fullName}
          </p>
          {profile.linkedin ? (
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-sky-700 hover:underline"
            >
              {profile.linkedin}
            </a>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
        >
          Edit
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {details.map(([label, value]) => (
          <div key={label} className="flex gap-2">
            <dt className="shrink-0 font-medium text-zinc-500">{label}:</dt>
            <dd className="text-zinc-800">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 text-sm">
        {profile.resumeFileName ? (
          <>
            <span className="text-zinc-700">
              <span className="font-medium text-zinc-500">Resume:</span>{' '}
              {profile.resumeFileName}
              {profile.resumeUploadedAt
                ? ` · uploaded ${formatDate(profile.resumeUploadedAt)}`
                : ''}
            </span>
            {resume ? (
              <button
                type="button"
                onClick={() => downloadResume(resume)}
                className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-700"
              >
                Download my resume
              </button>
            ) : null}
          </>
        ) : (
          <span className="text-zinc-500">
            No resume uploaded yet — click Edit to add your PDF resume.
          </span>
        )}
      </div>
    </section>
  )
}

function ProfileForm({
  initial,
  isOwner,
  onSave,
  onCancel,
}: {
  initial: UserProfile | null
  isOwner: boolean
  onSave: (fields: ProfileFormData, file: File | null) => Promise<void>
  onCancel?: () => void
}) {
  const [fullName, setFullName] = useState(
    initial?.fullName ?? (isOwner ? 'Rakesh Reddy Nimmala' : ''),
  )
  const [phone, setPhone] = useState(initial?.phone ?? '')
  const [city, setCity] = useState(initial?.city ?? '')
  const [state, setState] = useState(initial?.state ?? '')
  const [linkedin, setLinkedin] = useState(initial?.linkedin ?? '')
  const [targetRoles, setTargetRoles] = useState(initial?.targetRoles ?? '')
  const [yearsExperience, setYearsExperience] = useState(
    initial?.yearsExperience ?? '',
  )
  const [workAuthorized, setWorkAuthorized] = useState(
    initial ? (initial.workAuthorized ? 'yes' : 'no') : '',
  )
  const [needsSponsorship, setNeedsSponsorship] = useState(
    initial ? (initial.needsSponsorship ? 'yes' : 'no') : '',
  )
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleFileChange = (chosen: File | null) => {
    setFile(chosen)
    if (!chosen) {
      setFileError('')
      return
    }
    const looksPdf =
      chosen.type === 'application/pdf' ||
      chosen.name.toLowerCase().endsWith('.pdf')
    if (!looksPdf) {
      setFileError('Your resume must be a PDF file.')
    } else if (chosen.size > MAX_RESUME_SIZE_BYTES) {
      setFileError(
        `That PDF is ${Math.round(chosen.size / 1024)} KB — resumes are limited to 700 KB because of the database's 1 MB document limit. Please choose a smaller PDF.`,
      )
    } else {
      setFileError('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fullName.trim()) {
      setError('Your full name is required.')
      return
    }
    if (!workAuthorized || !needsSponsorship) {
      setError(
        'Please answer both work-authorization questions so applications can be filled in correctly.',
      )
      return
    }
    if (fileError) {
      setError(fileError)
      return
    }
    setError('')
    setSaving(true)
    try {
      await onSave(
        {
          fullName: fullName.trim(),
          phone: phone.trim(),
          city: city.trim(),
          state: state.trim(),
          linkedin: linkedin.trim(),
          targetRoles: targetRoles.trim(),
          yearsExperience: yearsExperience.trim(),
          workAuthorized: workAuthorized === 'yes',
          needsSponsorship: needsSponsorship === 'yes',
        },
        file,
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your profile. Please try again.',
      )
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
    >
      <h2 className="text-base font-semibold text-zinc-900">
        {initial ? 'Edit your profile' : 'Set up your profile'}
      </h2>
      <p className="mt-0.5 text-sm text-zinc-500">
        {initial
          ? 'Update your details or replace your resume. Changes are saved to your account only.'
          : 'Welcome! Add your details and your own resume (PDF). Everything is stored privately in your account — only you can see it — and it is what gets used for your applications.'}
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-sm font-medium text-zinc-700">
          Full name *
          <input
            className={`${inputClass} mt-1`}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Jane Smith"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Phone
          <input
            className={`${inputClass} mt-1`}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 (555) 123-4567"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          LinkedIn URL
          <input
            type="url"
            className={`${inputClass} mt-1`}
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
            placeholder="https://www.linkedin.com/in/you"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          City
          <input
            className={`${inputClass} mt-1`}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Austin"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          State
          <input
            className={`${inputClass} mt-1`}
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="TX"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Years of experience
          <input
            className={`${inputClass} mt-1`}
            value={yearsExperience}
            onChange={(e) => setYearsExperience(e.target.value)}
            placeholder="5"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700 sm:col-span-2 lg:col-span-3">
          Target roles
          <input
            className={`${inputClass} mt-1`}
            value={targetRoles}
            onChange={(e) => setTargetRoles(e.target.value)}
            placeholder="Frontend Engineer, React Developer"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Authorized to work in the US? *
          <select
            className={`${inputClass} mt-1`}
            value={workAuthorized}
            onChange={(e) => setWorkAuthorized(e.target.value)}
          >
            <option value="">Select…</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Will you need sponsorship? *
          <select
            className={`${inputClass} mt-1`}
            value={needsSponsorship}
            onChange={(e) => setNeedsSponsorship(e.target.value)}
          >
            <option value="">Select…</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Resume (PDF, max 700 KB)
          <input
            type="file"
            accept=".pdf,application/pdf"
            className={`${inputClass} mt-1`}
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {initial?.resumeFileName && !file ? (
        <p className="mt-2 text-xs text-zinc-400">
          Current resume: {initial.resumeFileName}. Leave the resume field
          empty to keep it, or choose a new PDF to replace it.
        </p>
      ) : null}
      {fileError ? (
        <p className="mt-3 text-sm text-rose-600">{fileError}</p>
      ) : null}
      {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}

      <div className="mt-4 flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
        >
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Save my profile'}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-60"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  )
}
