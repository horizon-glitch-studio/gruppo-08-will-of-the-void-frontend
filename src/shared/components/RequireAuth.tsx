import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import type { PlayerRole } from '@/shared/api/auth'
import { ApiError, getSessionVersion, setSession, subscribeToSession } from '@/shared/api/client'
import { apiErrorMessage } from '@/shared/api/error-message'
import { usersService, type CurrentUser } from '@/shared/api/users'
import { CurrentUserContext } from '@/shared/hooks/useCurrentUser'
import { backofficeHref } from '@/shared/site-links'
import { ErrorBox } from './ErrorBox'
import { LoadingStatus } from './Loading'

/** Least time between two checks of the session when the tab comes back into view. */
const RECHECK_MS = 60_000

/** An answer that means the session is over: the token could not be refreshed, or the account no longer exists. */
function endsSession(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.code === 'PLAYER_NOT_FOUND')
}

function backofficeDestination(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith(backofficeHref)) return backofficeHref
  const { pathname, search, hash } = new URL(value, window.location.origin)
  if (!pathname.startsWith(backofficeHref) || /^\/admin\/login(?:\/|$)/i.test(pathname)) return backofficeHref
  return `${pathname}${search}${hash}`
}

interface RequireAuthProps {
  requiredRole?: PlayerRole
  adminRedirectAfterLogin?: boolean
  loginHref?: (returnTo: string, roleDenied: boolean) => string
  /** Screen shown when the session cannot be checked (server down, no connection), with the way to try again. Without it, an ErrorBox. */
  errorScreen?: (message: string, retry: () => void) => ReactNode
}

/**
 * Blocks protected routes until the API validates the active session and role.
 * Then provides the current player to the routes inside it (useCurrentUser).
 * Play can open the backoffice after login, once the current profile confirms the administrator role.
 * A tab left open checks again when it comes back into view, at most once a minute, without the session screen:
 * an expired session or a deleted account leads to the login, otherwise the player data (Shards, Trophies) is updated.
 */
export function RequireAuth({ requiredRole, adminRedirectAfterLogin, loginHref, errorScreen }: RequireAuthProps) {
  const session = useSyncExternalStore(subscribeToSession, getSessionVersion)
  const { pathname, search, hash, state } = useLocation()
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
  const goToLogin = (roleDenied = false) => (loginHref ? <OpenSitePage to={loginHref(returnTo, roleDenied)} label="Opening log in…" /> : <Navigate to="/login" state={{ returnTo }} replace />)

  if (session === null) return goToLogin()
  if (result?.session !== session || result.attempt !== attempt) return <LoadingStatus size="screen" label="Checking your session…" />
  if ('error' in result) {
    const message = apiErrorMessage(result.error)
    const retry = () => setAttempt((value) => value + 1)
    if (errorScreen) return errorScreen(message, retry)
    return (
      <main>
        <ErrorBox message={message} onRetry={retry} />
      </main>
    )
  }
  if (requiredRole && result.user.role !== requiredRole) return goToLogin(true)
  if (adminRedirectAfterLogin && state?.afterLogin === true) {
    return result.user.role === 'ADMIN' ? <OpenSitePage to={backofficeDestination(state.backofficeReturnTo)} label="Opening the backoffice…" /> : <Navigate to={returnTo} replace />
  }

  return (
    <CurrentUserContext value={currentUser}>
      <Outlet key={session} />
    </CurrentUserContext>
  )
}

/** Navigates to another app on the site and replaces the current entry. */
function OpenSitePage({ to, label }: { to: string; label: string }) {
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    window.location.replace(to)
  }, [to])

  return <LoadingStatus size="screen" label={label} />
}
