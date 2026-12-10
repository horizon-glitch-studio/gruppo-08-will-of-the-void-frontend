/**
 * Full-page screenshots of every page, desktop and mobile.
 *
 * Usage: npm run report:screenshots [-- --viewports=desktop] [-- --pages=play-hub,home]
 * Output: docs/reports/screenshots/<viewport>/<page>.jpg
 *
 * One login per viewport, reused for all its pages. Write requests are blocked, so the test account does not change.
 * Before each shot: loading states and skeletons gone, fonts and images loaded, animations off.
 * Boxes that scroll inside the page (deck list, trade summary) are shown whole: the viewport grows until nothing scrolls, then the shot covers the whole page.
 */
import { mkdir, rm } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { checkRouteCoverage, chromePath, consentStorage, discoverIds, log, login, reportsDir, resolvePages, sessionKey } from './config.mjs'

/** Viewports of the delivery. */
const viewports = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
}

/** JPEG quality: small files, text still sharp. */
const QUALITY = 80

/** Write requests that only read: deck validation. Token refresh keeps the session alive. */
const allowedWrites = ['/users/me/decks/validate', '/auth/refresh']

/** Tallest screenshot Chrome can draw. */
const MAX_HEIGHT = 16000

const READY_TIMEOUT = 30_000

/** Drawing a tall page full of cards (deck editor) takes long while all viewports run at once. */
const SHOT_TIMEOUT = 120_000

/**
 * Value of a --name=a,b argument.
 * @param {string} name
 */
function argList(name) {
  const arg = process.argv.find((a) => a.startsWith(`--${name}=`))
  return arg ? arg.slice(name.length + 3).split(',') : undefined
}

/** Loading markers of src/shared/components/Loading.tsx: a Skeleton still loading, a LoadingStatus, a busy region. */
const LOADING = '[data-loading], output[data-size], [aria-busy="true"]'

/**
 * Waits until the page shows its content: no loading status, no skeleton still loading, fonts loaded.
 * On timeout the error names the element still loading.
 * @param {import('playwright-core').Page} page
 */
async function waitUntilLoaded(page) {
  await page.waitForLoadState('networkidle', { timeout: READY_TIMEOUT }).catch(() => {})
  try {
    await page.waitForFunction((selector) => !document.querySelector(selector) && document.fonts.status === 'loaded', LOADING, { timeout: READY_TIMEOUT })
  } catch {
    const pending = await page.evaluate((selector) => document.querySelector(selector)?.outerHTML.slice(0, 120) ?? 'fonts', LOADING)
    throw new Error(`still loading after ${READY_TIMEOUT / 1000} s: ${pending}`)
  }
}

/**
 * Loads every image and waits for them. Lazy images load now, as after a scroll: some never enter the viewport (3D transformed cards on the home page).
 * @param {import('playwright-core').Page} page
 */
async function waitForImages(page) {
  await page.evaluate(() => {
    for (const image of document.images) image.loading = 'eager'
  })
  await page.waitForFunction(() => [...document.images].every((image) => image.complete), undefined, { timeout: READY_TIMEOUT }).catch(() => log(`  images still loading on ${page.url()}`))
}

/**
 * Grows the viewport to the height of the page plus what its inner boxes hide, until nothing scrolls.
 * @param {import('playwright-core').Page} page
 * @param {{ width: number, height: number }} base
 */
async function growToContent(page, base) {
  let height = base.height
  for (let round = 0; round < 5; round++) {
    const needed = await page.evaluate(() => {
      let hidden = 0
      for (const element of document.querySelectorAll('body *')) {
        const { overflowY } = getComputedStyle(element)
        if (overflowY === 'auto' || overflowY === 'scroll') hidden = Math.max(hidden, element.scrollHeight - element.clientHeight)
      }
      return Math.max(document.documentElement.scrollHeight, innerHeight + hidden)
    })
    const next = Math.min(Math.ceil(needed), MAX_HEIGHT)
    if (next <= height) break
    height = next
    await page.setViewportSize({ width: base.width, height })
    await page.waitForTimeout(300)
  }
}

/**
 * Screenshots of every page in one viewport.
 * @param {import('playwright-core').Browser} browser
 * @param {string} name
 * @param {ReturnType<typeof resolvePages>} pages
 */
async function shootViewport(browser, name, pages) {
  const options = viewports[name]
  const folder = `${reportsDir}/screenshots/${name}`
  // A full run replaces the folder, so removed pages leave no old screenshot; --pages replaces only its pages
  if (!only) await rm(folder, { recursive: true, force: true })
  await mkdir(folder, { recursive: true })

  const session = pages.some((page) => page.access === 'member') ? JSON.stringify(await login()) : undefined
  const consent = consentStorage.value()
  const failures = []

  for (const access of ['public', 'member']) {
    const context = await browser.newContext({ ...options, reducedMotion: 'reduce' })
    await context.addInitScript(
      ([consentKey, consentValue, key, value]) => {
        localStorage.setItem(consentKey, consentValue)
        if (value && !localStorage.getItem(key)) localStorage.setItem(key, value)
      },
      [consentStorage.key, consent, sessionKey, access === 'member' ? session : undefined],
    )
    await context.route('**/*', (route) => {
      const request = route.request()
      const blocked = request.method() !== 'GET' && request.method() !== 'OPTIONS' && !allowedWrites.some((path) => request.url().includes(path))
      return blocked ? route.abort() : route.continue()
    })
    const page = await context.newPage()

    for (const target of pages.filter((p) => p.access === access)) {
      try {
        await page.setViewportSize(options.viewport)
        await page.goto(target.url, { waitUntil: 'load' })
        await waitUntilLoaded(page)
        if (access === 'member' && new URL(page.url()).pathname.endsWith('/login')) throw new Error('redirected to the login: session lost')
        await growToContent(page, options.viewport)
        await waitForImages(page)
        // Loaded images can change the height
        await growToContent(page, options.viewport)
        await page.screenshot({ path: `${folder}/${target.name}.jpg`, type: 'jpeg', quality: QUALITY, fullPage: true, animations: 'disabled', caret: 'hide', timeout: SHOT_TIMEOUT })
        log(`✓ ${name}/${target.name}`)
      } catch (error) {
        failures.push(`${name}/${target.name}: ${error instanceof Error ? error.message.split('\n')[0] : error}`)
        log(`✗ ${name}/${target.name}`)
      }
    }
    await context.close()
  }
  return failures
}

const only = argList('pages')
checkRouteCoverage()
const names = argList('viewports') ?? Object.keys(viewports)
const unknown = names.filter((name) => !(name in viewports))
if (unknown.length) {
  console.error(`Unknown viewports: ${unknown.join(', ')}. Known: ${Object.keys(viewports).join(', ')}`)
  process.exit(1)
}

const ids = await discoverIds((await login()).tokens.accessToken)
const pages = resolvePages(ids).filter((page) => !only || only.includes(page.name))
const started = Date.now()
const browser = await chromium.launch({ executablePath: chromePath })
const failures = (await Promise.all(names.map((name) => shootViewport(browser, name, pages)))).flat()
await browser.close()

log(`\n${pages.length} pages × ${names.length} viewports in ${Math.round((Date.now() - started) / 1000)} s`)
if (failures.length) {
  console.error(`Failed:\n${failures.join('\n')}`)
  process.exitCode = 1
}
