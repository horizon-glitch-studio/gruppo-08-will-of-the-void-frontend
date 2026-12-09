/**
 * Copies the active card catalog of the API (GET /cards, every page) into src/static/cards.json.
 * The home page renders its cards from it at build time (src/static/cards.tsx), without calling the API.
 *
 * Usage: npm run cards-json -- <API base URL, /api/v1 included>, or with VITE_API_BASE_URL set in the shell.
 * Output: src/static/cards.json, sorted by id.
 * Run it again when the catalog changes, then check that the names in src/static/featured-cards.json still exist.
 */
import { writeFile } from 'node:fs/promises'

const OUTPUT = 'src/static/cards.json'
const PAGE_SIZE = 100

const base = (process.argv[2] ?? process.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
if (!base) throw new Error('Usage: npm run cards-json -- <API base URL, /api/v1 included>')

const cards = []
let totalPages = 1
for (let page = 0; page < totalPages; page++) {
  const response = await fetch(`${base}/cards?page=${page}&size=${PAGE_SIZE}`)
  if (!response.ok) throw new Error(`GET /cards page ${page}: ${response.status} ${response.statusText}`)
  const result = await response.json()
  cards.push(...result.items)
  totalPages = result.totalPages
}
cards.sort((a, b) => a.id - b.id)

await writeFile(OUTPUT, `${JSON.stringify(cards, null, 2)}\n`)
process.stdout.write(`${OUTPUT}: ${cards.length} cards\n`)
