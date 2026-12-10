/**
 * Writes docs/reports/README.md: the average Lighthouse scores of the static site and of the apps (/play and /admin), mobile and desktop.
 * Reads the manifest.json files written by lighthouse.mjs, which runs it at the end; it also runs alone.
 *
 * Usage: node scripts/reports/summary.mjs
 */
import { readFile, writeFile } from 'node:fs/promises'
import { log, reportsDir } from './config.mjs'

const presets = ['mobile', 'desktop']
const categories = [
  ['performance', 'Performance'],
  ['accessibility', 'Accessibility'],
  ['best-practices', 'Best practices'],
  ['seo', 'SEO'],
]
const groups = [
  ['Static site', (path) => !path.startsWith('/play') && !path.startsWith('/admin')],
  ['Play and admin', (path) => path.startsWith('/play') || path.startsWith('/admin')],
]

/**
 * Average score (0–100, rounded) of a category over the entries.
 * @param {{ summary: Record<string, number> }[]} entries
 * @param {string} category
 */
const average = (entries, category) => Math.round((entries.reduce((sum, entry) => sum + entry.summary[category], 0) / entries.length) * 100)

const rows = []
let site = ''
let latest = ''
for (const [group, matches] of groups) {
  for (const preset of presets) {
    /** @type {{ url: string, summary: Record<string, number>, htmlPath: string }[]} */
    const manifest = JSON.parse(await readFile(`${reportsDir}/lighthouse/${preset}/manifest.json`, 'utf8'))
    const entries = manifest.filter((entry) => matches(new URL(entry.url).pathname))
    if (entries.length === 0) continue
    site = new URL(entries[0].url).origin
    for (const entry of entries) {
      const fetchTime = (await readFile(entry.htmlPath, 'utf8')).match(/"fetchTime":"([^"]+)"/)?.[1] ?? ''
      if (fetchTime > latest) latest = fetchTime
    }
    rows.push(`| ${group} | ${preset} | ${entries.length} | ${categories.map(([key]) => average(entries, key)).join(' | ')} |`)
  }
}

const markdown = `# Reports

Lighthouse averages on ${site}, ${latest.slice(0, 10)}. One run per page; scores out of 100.

| Pages | Device | Count | ${categories.map(([, label]) => label).join(' | ')} |
|---|---|---|---|---|---|---|
${rows.join('\n')}

Play and admin pages are noindex: the SEO score counts it.

- Lighthouse [mobile](lighthouse/mobile/) and [desktop](lighthouse/desktop/): one HTML report per page, scores of every page in manifest.json.
- [Screenshots](screenshots/): full page, desktop and mobile.
- Regenerate: \`npm run report\`.
`

await writeFile(`${reportsDir}/README.md`, markdown)
log(`${reportsDir}/README.md`)
