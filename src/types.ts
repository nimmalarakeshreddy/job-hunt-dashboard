export type ApplicationStatus =
  | 'Applied'
  | 'Interview'
  | 'Offer'
  | 'Rejected'
  | 'Blocked'
  | 'Closed'
  | 'Skipped'

export interface Application {
  /** Unique id (job id + date is enough for the seed data). */
  id: string
  company: string
  role: string
  location: string
  /** Pay as listed on the posting, e.g. "$81/hr" or "$130,000–$145,000/yr". "—" when not listed. */
  pay: string
  /** ISO date the application was submitted (or the date it was last worked on for Blocked/Closed rows). */
  dateApplied: string
  status: ApplicationStatus
  /** Job ID from the posting, or the source reference when there is no ID. */
  jobId: string
  /** Link to the job posting or the employer portal page. */
  link: string
  /**
   * Which resume was used for this application. Every tailored version is
   * uploaded under the same file name (Rakesh_Reddy_Nimmala_Resume.pdf), so
   * this label records the tailored variant, e.g.
   * "Tailored — ML Technologies UI Developer".
   */
  resume: string
  notes?: string
}

/** Resume label used when an application has no tailored variant recorded. */
export const DEFAULT_RESUME_LABEL = 'Rakesh_Reddy_Nimmala_Resume.pdf'

export const STATUSES: ApplicationStatus[] = [
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
  'Blocked',
  'Closed',
  'Skipped',
]

export type QueueStatus = 'Queued' | 'Applied' | 'Skipped' | 'Blocked'

/**
 * A job the user wants to apply to, saved in the To Apply Queue
 * (`users/{uid}/queue`). Rakesh copies the still-queued items into his
 * Muse, which applies to them in the daily run; the item is
 * then marked Applied here.
 */
export interface QueueItem {
  id: string
  company: string
  role: string
  /** Link to the job posting. Required, must start with http. */
  jobUrl: string
  location?: string
  /** Pay as listed on the posting, e.g. "$81/hr". */
  pay?: string
  notes?: string
  status: QueueStatus
  /** ISO timestamp of when the job was added to the queue. */
  createdAt: string
}

export const QUEUE_STATUSES: QueueStatus[] = [
  'Queued',
  'Applied',
  'Skipped',
  'Blocked',
]

/**
 * One application submitted by Muse in its daily run, as published in the
 * public `muse-applications.json` file at the site root. Read-only — this
 * data is not stored in Firestore and does not belong to any user account.
 */
export interface ClaudeApplication {
  company: string
  role: string
  location?: string
  /** Pay as listed on the posting, e.g. "$81/hr". */
  pay?: string
  /** ISO date the application was submitted. */
  dateApplied: string
  status: string
  jobId?: string
  /** Link to the job posting or the employer portal page. */
  link?: string
  /** Label of the tailored resume variant submitted, e.g. "Tailored — ML Technologies UI Developer". */
  resumeLabel: string
  /** Path to the resume PDF under the site root (e.g. "resumes/MLTechnologies_UI-Developer.pdf"), or null when no PDF is published. */
  resumeUrl?: string | null
}

/** Shape of the `muse-applications.json` file Muse republishes after each daily run. */
export interface ClaudeApplicationsFile {
  /** ISO date the file was last republished. */
  updatedAt: string
  applications: ClaudeApplication[]
}

export type LatestJobStatus = 'Applied' | 'Available' | 'Needs attention'

/**
 * One fresh job posting as published in the public `muse-jobs.json` file at
 * the site root. Read-only — Muse republishes this file from its daily
 * fetch. The `status` reflects Rakesh's applications and is shown only to
 * him (his Apply button opens a prefilled GitHub issue Muse picks up);
 * other signed-in users see the same postings as a plain list, and their
 * Apply button adds the job to their own To Apply Queue.
 */
export interface LatestJob {
  company: string
  role: string
  location?: string
  /** Pay as listed on the posting, e.g. "$80/hr". */
  pay?: string
  /** ISO date the job was posted. */
  datePosted: string
  status: LatestJobStatus
  jobId?: string
  /** Link to the job posting. */
  link?: string
}

/** Shape of the `muse-jobs.json` file Muse republishes after each daily fetch. */
export interface LatestJobsFile {
  /** ISO date the file was last republished. */
  updatedAt: string
  jobs: LatestJob[]
}

/**
 * One live remote job fetched in the browser from a public, key-less job
 * board API (RemoteOK or Jobicy) and matched against the signed-in user's
 * own profile target roles. Unlike LatestJob, this data is per-user: it is
 * fetched on the fly, never published to the site, and never reflects
 * Rakesh's applications — every account sees matches for its own roles.
 */
export interface LiveJob {
  id: string
  company: string
  role: string
  location?: string
  /** Link to the job posting. */
  url: string
  source: 'RemoteOK' | 'Jobicy'
  /** ISO date (YYYY-MM-DD) the job was posted, '' when the source gave none. */
  datePosted: string
  tags: string[]
}

/**
 * A signed-in user's own profile, stored in Firestore as the single
 * document `users/{uid}/profile/main`. Every account has its own — a new
 * user is asked to set theirs up (with their own resume) before the
 * dashboard is of much use, and nobody can read anyone else's.
 */
export interface UserProfile {
  fullName: string
  phone: string
  city: string
  state: string
  /** LinkedIn profile URL. */
  linkedin: string
  /** Free-text list of roles being targeted, e.g. "Frontend Engineer, React Developer". */
  targetRoles: string
  /** Years of experience, kept as typed (e.g. "5", "5+"). */
  yearsExperience: string
  /** Legally authorized to work in the country they are applying in. */
  workAuthorized: boolean
  /** Will need visa sponsorship now or in the future. */
  needsSponsorship: boolean
  /** File name of the uploaded resume PDF, or null when none was uploaded. */
  resumeFileName: string | null
  /** ISO timestamp of the last resume upload, or null. */
  resumeUploadedAt: string | null
  /** ISO timestamp of the last profile save. */
  updatedAt: string
}

/** The editable profile fields, as collected by the profile setup form. */
export type ProfileFormData = Omit<
  UserProfile,
  'resumeFileName' | 'resumeUploadedAt' | 'updatedAt'
>

/**
 * A user's resume PDF, stored base64-encoded in Firestore at
 * `users/{uid}/profile/resume`. Firestore documents are capped at 1 MiB,
 * so uploads are limited to 700 KB (base64 inflates the size by ~4/3).
 */
export interface StoredResume {
  fileName: string
  /** Base64-encoded PDF bytes (no data-URL prefix). */
  base64: string
  /** ISO timestamp of the upload. */
  uploadedAt: string
}
