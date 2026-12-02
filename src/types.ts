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
  notes?: string
}

export const STATUSES: ApplicationStatus[] = [
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
  'Blocked',
  'Closed',
  'Skipped',
]
