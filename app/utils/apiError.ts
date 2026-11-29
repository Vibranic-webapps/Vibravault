import { serverMessage } from '~/utils/serverMessage'

/**
 * What kind of failure was this? One place turns a failed $fetch into a
 * category the screens can speak about, instead of every form saying the same
 * "That didn't save".
 *
 * Pure (no i18n, no Nuxt), so it is unit-tested on its own.
 */
export type ApiErrorKind =
  | 'session'    // 401: the login ran out
  | 'offline'    // no response at all: no signal, DNS, server unreachable
  | 'forbidden'  // 403
  | 'notFound'   // 404: it was deleted elsewhere
  | 'conflict'   // 409: already exists
  | 'invalid'    // 400 / 422: the server refused the values
  | 'tooLarge'   // 413
  | 'rateLimit'  // 429
  | 'server'     // 5xx
  | 'unknown'

export interface ApiErrorInfo {
  kind: ApiErrorKind
  status: number | null
  /** The server's own English reason, when it gave one (e.g. "Enter a valid amount"). */
  reason: string
}

export function statusOf(e: unknown): number | null {
  const err = e as { statusCode?: unknown; status?: unknown; response?: { status?: unknown } } | null
  const s = err?.statusCode ?? err?.status ?? err?.response?.status
  return typeof s === 'number' && s > 0 ? s : null
}

export function classifyApiError(e: unknown): ApiErrorInfo {
  const status = statusOf(e)
  const reason = serverMessage(e).trim()

  let kind: ApiErrorKind = 'unknown'
  if (status === null) {
    // ofetch throws a FetchError with no response when the request never got
    // an answer. A plain Error from our own code (no `data`, no request) is
    // not a connection problem, so only call it offline when it looks like one.
    const looksLikeNetwork =
      typeof e === 'object' && e !== null &&
      ('request' in e || (e as { name?: string }).name === 'FetchError' || e instanceof TypeError)
    kind = looksLikeNetwork ? 'offline' : 'unknown'
  } else if (status === 401) kind = 'session'
  else if (status === 403) kind = 'forbidden'
  else if (status === 404) kind = 'notFound'
  else if (status === 409) kind = 'conflict'
  else if (status === 413) kind = 'tooLarge'
  else if (status === 429) kind = 'rateLimit'
  else if (status === 400 || status === 422) kind = 'invalid'
  else if (status >= 500) kind = 'server'

  return { kind, status, reason }
}

/** The kinds where the server's own reason is useful to show next to ours. */
const SHOWS_REASON: ApiErrorKind[] = ['invalid', 'conflict', 'forbidden']

/**
 * The sentence to show the person. `fallback` is used for kinds we have no
 * better words for (the old "That didn't save. Try again.").
 */
export function apiErrorText(e: unknown, fallback?: string): string {
  const { t } = useNuxtApp().$i18n
  const { kind, reason } = classifyApiError(e)
  if (kind === 'unknown') return fallback ?? t('errors.unknown')
  const base = t(`errors.${kind}`)
  // The server's reasons are written in English; they still beat nothing, and
  // a 5xx's text is never shown (it can describe internals).
  return reason && SHOWS_REASON.includes(kind) ? `${base} (${reason})` : base
}
