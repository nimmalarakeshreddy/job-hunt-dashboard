/**
 * Accounts that belong to Rakesh, the dashboard's owner.
 *
 * The Claude-powered sections (Muse stats strip, Latest Jobs, Applied by
 * Muse) are fed by public JSON files containing Rakesh's personal
 * application data. Those sections are only ever rendered for these
 * accounts — a friend who signs up gets their own private dashboard and
 * never sees Rakesh's applications, stats, or jobs presented as theirs.
 */
export const OWNER_EMAILS = [
  'rakeshnreddy5@gmail.com',
  'rakeshnimmala26@gmail.com',
] as const

/** True when the given sign-in email belongs to the dashboard owner. */
export function isOwnerEmail(email: string | null | undefined): boolean {
  if (!email) return false
  const normalized = email.trim().toLowerCase()
  return (OWNER_EMAILS as readonly string[]).includes(normalized)
}
