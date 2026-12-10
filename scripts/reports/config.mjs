/**
 * Shared setup of the report scripts: settings from the environment, the test account session, the page list and the ids its routes need.
 * The page list follows the routers (src/play/routes/router.tsx, src/admin/routes/router.tsx) and the static pages: checkRouteCoverage fails when a route is missing.
 */
import { readFileSync } from 'node:fs'

/** Settings from the environment (see .env.example). */
export const env = {
  siteUrl: (process.env.WOTV_REPORT_URL || 'https://willofthevoid.horizonglitchstudio.workers.dev').replace(/\/$/, ''),
  apiUrl: (process.env.WOTV_API_URL || 'https://gruppo-08-will-of-the-void-backend.onrender.com/api/v1').replace(/\/$/, ''),
  username: process.env.WOTV_TEST_USERNAME ?? '',
  password: process.env.WOTV_TEST_PASSWORD ?? '',
}

/** System Google Chrome: the scripts use it instead of downloading a browser. */
export const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

/** Output folder of the reports. */
export const reportsDir = 'docs/reports'

/** localStorage of the site: cookie choice made (analytics off), so the consent banner stays hidden. */
export const consentStorage = { key: 'wotv.cookieConsent', value: () => JSON.stringify({ analytics: false, date: new Date().toISOString() }) }

/** localStorage key of the session (src/shared/api/client.ts). */
export const sessionKey = 'wotv.session'

/**
 * Writes one progress line.
 * @param {string} text
 */
export function log(text) {
  process.stdout.write(`${text}\n`)
}

/** Stops with a message when the test account is not set. */
export function requireCredentials() {
  if (env.username && env.password) return
  console.error('Set WOTV_TEST_USERNAME and WOTV_TEST_PASSWORD (in the shell or in .env).')
  process.exit(1)
}

/**
 * Signs in the test account and returns the session as the app stores it in localStorage.
 * @returns {Promise<{ id: string, tokens: { tokenType: string, accessToken: string, accessTokenExpiresIn: number, refreshToken: string, refreshTokenExpiresIn: number } }>}
 */
export async function login() {
  requireCredentials()
  const response = await fetch(`${env.apiUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ identifier: env.username, password: env.password }),
  })
  if (!response.ok) throw new Error(`Login failed with status ${response.status}`)
  const { tokenType, accessToken, accessTokenExpiresIn, refreshToken, refreshTokenExpiresIn } = await response.json()
  return { id: `report-${Date.now()}`, tokens: { tokenType, accessToken, accessTokenExpiresIn, refreshToken, refreshTokenExpiresIn } }
}

/**
 * GET request to the API with the session.
 * @param {string} path
 * @param {string} accessToken
 */
async function apiGet(path, accessToken) {
  const response = await fetch(`${env.apiUrl}${path}`, { headers: { authorization: `Bearer ${accessToken}` } })
  if (!response.ok) throw new Error(`GET ${path} failed with status ${response.status}`)
  return response.json()
}

/**
 * First id of a list response ({ items } or an array), or undefined when the list is empty.
 * @param {unknown} body
 * @param {(item: any) => unknown} [pick]
 */
function firstId(body, pick = (item) => item.id) {
  const items = Array.isArray(body) ? body : (body?.items ?? [])
  const item = items[0]
  return item === undefined ? undefined : String(pick(item))
}

/**
 * Ids for the routes with a parameter: read from the test account with GET requests only, nothing is created.
 * WOTV_ID_<NAME> (for example WOTV_ID_BATTLE=92) sets one by hand.
 * @param {string} accessToken
 * @returns {Promise<Record<string, string | undefined>>}
 */
export async function discoverIds(accessToken) {
  const sources = {
    battle: () => apiGet('/users/me/battles?status=PLAYED&size=1', accessToken).then((body) => firstId(body)),
    opening: () => apiGet('/users/me/pack-openings?size=1', accessToken).then((body) => firstId(body)),
    card: () => apiGet('/users/me/collection?size=1', accessToken).then((body) => firstId(body, (item) => item.card.id)),
    deck: () => apiGet('/users/me/decks', accessToken).then((body) => firstId(body)),
    trade: () => apiGet('/trades?size=1', accessToken).then((body) => firstId(body)),
    adminCard: () => apiGet('/backoffice/cards?size=1', accessToken).then((body) => firstId(body)),
    adminEvent: () => apiGet('/backoffice/event-packs?size=1', accessToken).then((body) => firstId(body)),
    summoner: async () => 'miao',
  }
  /** @type {Record<string, string | undefined>} */
  const ids = {}
  for (const [name, read] of Object.entries(sources)) {
    const manual = process.env[`WOTV_ID_${name.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}`]
    ids[name] = manual || (await read())
  }
  return ids
}

/**
 * @typedef {{ name: string, path: string, access: 'public' | 'member', route?: string, needs?: string, audit?: false }} PageSpec
 * name: file name of the report and screenshot. route: the router path it covers. needs: the id it takes (path holds :id).
 * audit false: screenshots only, Lighthouse refuses a page answered with status 404.
 */

/** @type {PageSpec[]} */
const pageSpecs = [
  // Static site
  { name: 'home', path: '/', access: 'public' },
  { name: 'about', path: '/about/', access: 'public' },
  { name: 'lore', path: '/lore/', access: 'public' },
  { name: 'rulebook', path: '/rulebook/', access: 'public' },
  { name: 'support', path: '/support/', access: 'public' },
  { name: 'privacy', path: '/privacy/', access: 'public' },
  { name: 'terms', path: '/terms/', access: 'public' },
  { name: 'cookies', path: '/cookies/', access: 'public' },
  { name: 'not-found', path: '/no-such-page', access: 'public', audit: false },
  // Play: account access
  { name: 'play-login', path: '/play/login', route: 'login', access: 'public' },
  { name: 'play-register', path: '/play/register', route: 'register', access: 'public' },
  { name: 'play-forgot-password', path: '/play/forgot-password', route: 'forgot-password', access: 'public' },
  { name: 'play-reset-password', path: '/play/reset-password', route: 'reset-password', access: 'public' },
  { name: 'play-verify-email', path: '/play/verify-email', route: 'verify-email', access: 'public' },
  // Play: platform
  { name: 'play-hub', path: '/play/', access: 'member' },
  { name: 'play-shop', path: '/play/shop', route: 'shop', access: 'member' },
  { name: 'play-shop-packs', path: '/play/shop/packs', route: 'packs', access: 'member' },
  { name: 'play-shop-shards', path: '/play/shop/shards', route: 'shards', access: 'member' },
  { name: 'play-shop-opening', path: '/play/shop/openings/:id', route: 'openings/:openingId', needs: 'opening', access: 'member' },
  { name: 'play-shop-history', path: '/play/shop/history', route: 'history', access: 'member' },
  { name: 'play-ship', path: '/play/ship', route: 'ship', access: 'member' },
  { name: 'play-ship-cards', path: '/play/ship/cards', route: 'cards', access: 'member' },
  { name: 'play-ship-card', path: '/play/ship/cards/:id', route: 'cards/:cardId', needs: 'card', access: 'member' },
  { name: 'play-ship-decks', path: '/play/ship/decks', route: 'decks', access: 'member' },
  { name: 'play-ship-deck-new', path: '/play/ship/decks/new', route: 'decks/new', access: 'member' },
  { name: 'play-ship-deck', path: '/play/ship/decks/:id', route: 'decks/:deckId', needs: 'deck', access: 'member' },
  { name: 'play-ship-trades', path: '/play/ship/trades', route: 'trades', access: 'member' },
  { name: 'play-ship-trade-new', path: '/play/ship/trades/new', route: 'trades/new', access: 'member' },
  { name: 'play-ship-trade', path: '/play/ship/trades/:id', route: 'trades/:tradeId', needs: 'trade', access: 'member' },
  { name: 'play-arena', path: '/play/arena', route: 'arena', access: 'member' },
  { name: 'play-arena-fight', path: '/play/arena/fight', route: 'fight', access: 'member' },
  { name: 'play-arena-quick', path: '/play/arena/fight/quick', route: 'quick', access: 'member' },
  { name: 'play-arena-ranked', path: '/play/arena/fight/ranked', route: 'ranked', access: 'member' },
  { name: 'play-arena-friend', path: '/play/arena/fight/friend', route: 'friend', access: 'member' },
  { name: 'play-arena-challenges', path: '/play/arena/fight/challenges', route: 'challenges', access: 'member' },
  { name: 'play-arena-battle', path: '/play/arena/battles/:id', route: 'battles/:battleId', needs: 'battle', access: 'member' },
  { name: 'play-arena-replay', path: '/play/arena/battles/:id/replay', route: 'battles/:battleId/replay', needs: 'battle', access: 'member' },
  { name: 'play-arena-history', path: '/play/arena/history', route: 'history', access: 'member' },
  { name: 'play-arena-leaderboard', path: '/play/arena/leaderboard', route: 'leaderboard', access: 'member' },
  { name: 'play-profile', path: '/play/profile', route: 'profile', access: 'member' },
  { name: 'play-profile-friends', path: '/play/profile/friends', route: 'profile/friends', access: 'member' },
  { name: 'play-community', path: '/play/community', route: 'community', access: 'member' },
  { name: 'play-summoner', path: '/play/summoners/:id', route: 'summoners/:username', needs: 'summoner', access: 'member' },
  { name: 'play-settings', path: '/play/settings', route: 'settings', access: 'member' },
  { name: 'play-story', path: '/play/story/1', route: 'story/:chapter', access: 'member' },
  { name: 'play-tutorial', path: '/play/tutorial', route: 'tutorial', access: 'member' },
  { name: 'play-not-found', path: '/play/no-such-page', access: 'member' },
  // Admin (the test account is an administrator)
  { name: 'admin-dashboard', path: '/admin/', access: 'member' },
  { name: 'admin-cards', path: '/admin/cards', route: 'cards', access: 'member' },
  { name: 'admin-card-new', path: '/admin/cards/new', route: 'cards/new', access: 'member' },
  { name: 'admin-card', path: '/admin/cards/:id', route: 'cards/:cardId', needs: 'adminCard', access: 'member' },
  { name: 'admin-packs', path: '/admin/packs', route: 'packs', access: 'member' },
  { name: 'admin-events', path: '/admin/events', route: 'events', access: 'member' },
  { name: 'admin-event-new', path: '/admin/events/new', route: 'events/new', access: 'member' },
  { name: 'admin-event', path: '/admin/events/:id', route: 'events/:eventId', needs: 'adminEvent', access: 'member' },
  { name: 'admin-shards', path: '/admin/shards', route: 'shards', access: 'member' },
  { name: 'admin-not-found', path: '/admin/no-such-page', access: 'member' },
]

/** Router paths that get no page of their own: dev only, redirects, catch-all. */
const routesWithoutPage = new Set(['dev/cards', 'story', '*', 'login'])

/**
 * Fails when a path of the routers has no page in the list, so the list follows new routes.
 * Checks the path segments as written in router.tsx (nested paths are relative to their parent).
 */
export function checkRouteCoverage() {
  const listed = new Set(pageSpecs.map((page) => page.route).filter(Boolean))
  const missing = []
  for (const file of ['src/play/routes/router.tsx', 'src/admin/routes/router.tsx']) {
    for (const [, route] of readFileSync(file, 'utf8').matchAll(/path: '([^']+)'/g)) {
      if (!routesWithoutPage.has(route) && !listed.has(route)) missing.push(`${file}: ${route}`)
    }
  }
  if (missing.length === 0) return
  console.error(`Routes without a page in scripts/reports/config.mjs:\n${missing.join('\n')}`)
  process.exit(1)
}

/**
 * The pages with their ids filled in. Pages whose id is missing (empty list on the account) are left out and logged.
 * @param {Record<string, string | undefined>} ids
 * @returns {(PageSpec & { url: string })[]}
 */
export function resolvePages(ids) {
  const pages = []
  for (const page of pageSpecs) {
    const id = page.needs ? ids[page.needs] : undefined
    if (page.needs && !id) {
      log(`skip ${page.name}: the test account has no ${page.needs}`)
      continue
    }
    pages.push({ ...page, url: env.siteUrl + page.path.replace(':id', encodeURIComponent(id ?? '')) })
  }
  return pages
}
