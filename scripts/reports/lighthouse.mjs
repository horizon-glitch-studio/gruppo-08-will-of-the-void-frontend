/**
 * Lighthouse reports of every page with Lighthouse CI, mobile and desktop, on the site at WOTV_REPORT_URL.
 *
 * Usage: npm run report:lighthouse [-- --presets=mobile] [-- --pages=play-hub,home]
 * Output: docs/reports/lighthouse/<mobile|desktop>/<page>.report.html, plus manifest.json with the scores of every page, then the averages in docs/reports/README.md (summary.mjs).
 *
 * One login for the whole run: lighthouse-login.cjs gives the session to the pages behind login.
 * Public pages run first, before any session is stored in the browser.
 */
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkRouteCoverage, chromePath, discoverIds, log, login, reportsDir, resolvePages } from './config.mjs'

const presets = ['mobile', 'desktop']

/**
 * Value of a --name=a,b argument.
 * @param {string} name
 */
function argList(name) {
  const arg = process.argv.find((a) => a.startsWith(`--${name}=`))
  return arg ? arg.slice(name.length + 3).split(',') : undefined
}

/**
 * Runs the Lighthouse CI command, output shown live. Stops the script when it fails.
 * @param {string[]} args
 */
function lhci(args) {
  const { status } = spawnSync('node_modules/.bin/lhci', args, { stdio: 'inherit' })
  if (status !== 0) throw new Error(`lhci ${args[0]} failed`)
}

/**
 * Audits the pages with one preset and saves the reports under the page names.
 * @param {'mobile' | 'desktop'} preset
 * @param {ReturnType<typeof resolvePages>} pages
 * @param {string} configDir
 */
async function audit(preset, pages, configDir) {
  const outputDir = `${reportsDir}/lighthouse/${preset}`
  const config = join(configDir, `lighthouserc.${preset}.json`)
  const settings = { disableStorageReset: true, ...(preset === 'desktop' && { preset: 'desktop' }) }
  await writeFile(
    config,
    JSON.stringify({
      ci: {
        collect: { url: pages.map((page) => page.url), numberOfRuns: 1, chromePath, puppeteerScript: 'scripts/reports/lighthouse-login.cjs', settings },
        upload: { target: 'filesystem', outputDir, reportFilenamePattern: '%%PATHNAME%%-%%DATETIME%%.report.%%EXTENSION%%' },
      },
    }),
  )

  // A full run replaces the folder, so removed pages leave no old report; --pages replaces only its pages and keeps the others in manifest.json
  const manifestPath = `${outputDir}/manifest.json`
  const previous = only ? JSON.parse(await readFile(manifestPath, 'utf8').catch(() => '[]')) : []
  if (!only) await rm(outputDir, { recursive: true, force: true })
  lhci(['collect', `--config=${config}`])
  lhci(['upload', `--config=${config}`])

  // Lighthouse CI names files after the address and the time: rename them after the page, so each run replaces the last one.
  // Only the HTML report is kept: it holds the whole result.
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  for (const entry of manifest) {
    await rm(entry.jsonPath, { force: true })
    delete entry.jsonPath
    const page = pages.find((p) => p.url === entry.url || `${p.url}/` === entry.url)
    if (!page) continue
    const target = `${outputDir}/${page.name}.report.html`
    await rename(entry.htmlPath, target)
    entry.htmlPath = target
    entry.page = page.name
  }
  // Same order as before, so a partial run changes only its lines
  const merged = previous.map((entry) => manifest.find((fresh) => fresh.page === entry.page) ?? entry)
  const added = manifest.filter((fresh) => !previous.some((entry) => entry.page === fresh.page))
  await writeFile(manifestPath, `${JSON.stringify([...merged, ...added], null, 2)}\n`)
}

checkRouteCoverage()
const session = await login()
const ids = await discoverIds(session.tokens.accessToken)
const only = argList('pages')
const pages = resolvePages(ids)
  .filter((page) => page.audit !== false && (!only || only.includes(page.name)))
  .sort((a, b) => Number(a.access === 'member') - Number(b.access === 'member'))
process.env.WOTV_REPORT_SESSION = JSON.stringify(session)

const started = Date.now()
const configDir = await mkdtemp(join(tmpdir(), 'wotv-lhci-'))
try {
  for (const preset of argList('presets') ?? presets) {
    if (!presets.includes(preset)) throw new Error(`Unknown preset ${preset}. Known: ${presets.join(', ')}`)
    log(`\nLighthouse ${preset}: ${pages.length} pages`)
    await audit(/** @type {'mobile' | 'desktop'} */ (preset), pages, configDir)
  }
} finally {
  await rm(configDir, { recursive: true, force: true })
  await rm('.lighthouseci', { recursive: true, force: true })
}
await import('./summary.mjs')
log(`\nDone in ${Math.round((Date.now() - started) / 60000)} min`)
