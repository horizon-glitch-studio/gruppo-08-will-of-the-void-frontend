import { useLocation, useMatches, useParams } from 'react-router'
import type { PageMeta } from '../routes/meta'

function isPageMeta(handle: unknown): handle is PageMeta {
  return typeof handle === 'object' && handle !== null && 'title' in handle
}

type BackLink = { to: string; label: string }

/** Router state that overrides the "back" link of the next screen: see {@link useBackToHere}. */
type BackState = { back: BackLink }

function isBackState(state: unknown): state is BackState {
  if (typeof state !== 'object' || state === null || !('back' in state)) return false
  const { back } = state as { back: unknown }
  return typeof back === 'object' && back !== null && typeof (back as BackLink).to === 'string' && (back as BackLink).to.startsWith('/') && typeof (back as BackLink).label === 'string'
}

/**
 * Meta of the current screen (deepest route with a handle) and where its "back" link goes.
 * The link goes to the parent screen of routes/meta.ts, unless the screen was opened with a back state (useBackToHere).
 */
export function usePageMeta() {
  const matches = useMatches()
  const params = useParams()
  const { state } = useLocation()
  const meta = matches.map((match) => match.handle).findLast(isPageMeta)
  const parent = meta?.parent
  const fromMeta = parent?.path ? { to: typeof parent.path === 'function' ? parent.path(params) : parent.path, label: parent.title } : undefined
  const back = isBackState(state) ? state.back : fromMeta

  return { meta, back }
}

/**
 * Link state for screens reachable from several places (a Summoner profile from the leaderboard, the history or a trade):
 * their "back" link returns to this screen, filters and page included. Use it as `<Link state={...}>`.
 */
export function useBackToHere(): BackState | undefined {
  const { meta } = usePageMeta()
  const { pathname, search } = useLocation()
  return meta ? { back: { to: pathname + search, label: meta.title } } : undefined
}
