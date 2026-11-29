// Sliding sessions: a "remember me" login keeps counting from the last time the
// app was used, instead of ending 30 days after login no matter what.
//
// Pure (no database, no cookies), so the rules are unit-tested on their own.

const DAY_MS = 1000 * 60 * 60 * 24

/** How long a remembered login lasts from its last renewal. */
export const REMEMBER_TTL_MS = 30 * DAY_MS
/** However active you are, a login is never extended past this age. */
export const SESSION_MAX_AGE_MS = 180 * DAY_MS
/** Renew at most about once a day: no database write on every request. */
const MIN_STEP_MS = DAY_MS
/** A remembered session is created with exactly REMEMBER_TTL_MS; allow a little slack. */
const REMEMBER_DETECT_SLACK_MS = 60 * 1000

export interface SessionTimes {
  createdAt: Date
  expiresAt: Date
}

/**
 * The new expiry for this session, or null when it should be left alone.
 *
 * - A short "don't remember me" session (12 h, session cookie) is never extended.
 * - An already expired session is never revived.
 * - Otherwise: now + 30 days, capped at 180 days after login, and only when
 *   that moves the expiry forward by at least a day.
 */
export function renewedExpiry(session: SessionTimes, now: Date = new Date()): Date | null {
  const created = session.createdAt.getTime()
  const expires = session.expiresAt.getTime()
  const t = now.getTime()

  if (expires <= t) return null
  if (expires - created < REMEMBER_TTL_MS - REMEMBER_DETECT_SLACK_MS) return null

  const target = Math.min(t + REMEMBER_TTL_MS, created + SESSION_MAX_AGE_MS)
  if (target - expires < MIN_STEP_MS) return null
  return new Date(target)
}
