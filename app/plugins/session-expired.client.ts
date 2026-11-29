/**
 * When the login runs out while the app is still open (an installed PWA can
 * stay open for days, showing cached screens), every save comes back 401.
 * Instead of leaving each form to say "That didn't save", the first 401 from
 * an app API call sends the person to the login page with a clear notice.
 *
 * Wraps the global $fetch, so it covers every store and component without
 * touching them. /api/auth/* is left alone: a wrong password is also a 401
 * there, and /api/auth/me answers "nobody" without one.
 */
export default defineNuxtPlugin(() => {
  const user = useAuthUser()
  let leaving = false

  function isAppApi(request: unknown): boolean {
    const raw = typeof request === 'string' ? request : (request as { url?: string } | null)?.url ?? ''
    let path = raw
    try { path = new URL(raw, window.location.origin).pathname } catch { /* keep raw */ }
    return path.startsWith('/api/') && !path.startsWith('/api/auth/')
  }

  globalThis.$fetch = globalThis.$fetch.create({
    onResponseError({ request, response }) {
      if (response.status !== 401 || leaving || !isAppApi(request)) return
      // Already on the login page: nothing to leave (and no reload loop).
      if (window.location.pathname.startsWith('/login')) return
      leaving = true
      user.value = null
      // A full page load (external) also clears every store's stale data.
      navigateTo('/login?expired=1', { external: true })
    },
  })
})
