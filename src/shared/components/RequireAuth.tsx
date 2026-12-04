import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import type { PlayerRole } from '@/shared/api/auth'
import { ApiError, getSessionVersion, setSession, subscribeToSession } from '@/shared/api/client'
import { apiErrorMessage } from '@/shared/api/error-message'
import { usersService, type CurrentUser } from '@/shared/api/users'
import { CurrentUserContext } from '@/shared/hooks/useCurrentUser'
import { ErrorBox } from './ErrorBox'
import { LoadingStatus } from './Loading'

/** Least time between two checks of the session when the tab comes back into view. */
const RECHECK_MS = 60_000

/** An answer that means the session is over: the token could not be refreshed, or the account no longer exists. */
function endsSession(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.code === 'PLAYER_NOT_FOUND')
}

/**
 * Blocks protected routes until the API validates the active session and role.
 * Then provides the current player to the routes inside it (useCurrentUser).
 * A tab left open checks again when it comes back into view, at most once a minute, without the session screen:
 * an expired session or a deleted account leads to the login, otherwise the player data (Shards, Trophies) is updated.
 */
export function RequireAuth({ requiredRole }: { requiredRole?: PlayerRole }) {
  const session = useSyncExternalStore(subscribeToSession, getSessionVersion)
  const { pathname, search, hash } = useLocation()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ session: number; attempt: number } & ({ user: CurrentUser } | { error: unknown })>()

  useEffect(() => {
    if (session === null) return
    const controller = new AbortController()
    usersService.getMe(controller.signal).then(
      (user) => {
        if (!controller.signal.aborted) setResult({ session, attempt, user })
      },
      (error: unknown) => {
        if (controller.signal.aborted || session !== getSessionVersion()) return
        if (endsSession(error)) setSession(null)
        else setResult({ session, attempt, error })
      },
    )
    return () => controller.abort()
  }, [session, attempt])

  // Check again when the tab comes back into view. Other errors (no network) are ignored: the next request shows them
  const lastCheck = useRef(0)
  useEffect(() => {
    if (session === null) return
    lastCheck.current = Date.now()
    function onVisible() {
      if (document.visibilityState !== 'visible' || Date.now() - lastCheck.current < RECHECK_MS) return
      lastCheck.current = Date.now()
      usersService.getMe().then(
        (user) => {
          if (session === getSessionVersion()) setResult((current) => (current && 'user' in current ? { ...current, user } : current))
        },
        (error: unknown) => {
          if (session === getSessionVersion() && endsSession(error)) setSession(null)
        },
      )
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [session])

  // Updates the player in place, without showing the session check again
  const reload = useCallback(async () => {
    const user = await usersService.getMe()
    setResult((current) => (current && 'user' in current ? { ...current, user } : current))
  }, [])

  const currentUser = useMemo(() => (result && 'user' in result ? { user: result.user, reload } : null), [result, reload])

  const returnTo = `${pathname}${search}${hash}`

  if (session === null) return <Navigate to="/login" state={{ returnTo }} replace />
  if (result?.session !== session || result.attempt !== attempt) return <LoadingStatus size="screen" label="Checking your session…" />
  if ('error' in result) {
    return (
      <main>
        <ErrorBox message={apiErrorMessage(result.error)} onRetry={() => setAttempt((value) => value + 1)} />
      </main>
    )
  }
  if (requiredRole && result.user.role !== requiredRole) return <Navigate to="/login" state={{ returnTo, roleDenied: true }} replace />

  return (
    <CurrentUserContext value={currentUser}>
      <Outlet key={session} />
    </CurrentUserContext>
  )
}
