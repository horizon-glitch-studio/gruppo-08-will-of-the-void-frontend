/**
 * Converts the card images from JPG to WebP, in 3 widths.
 *
 * Usage: node scripts/cards-images.mjs, from the folder that holds input and output.
 * Input: input/<faction>/<card>.jpg, one subfolder per faction. Hidden files are skipped.
 * Output: output/<faction>/<card>-<width>w.webp, folder and file names in lowercase.
 * Images narrower than a width are not enlarged.
 */
import { readdir, mkdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const SRC = 'input' // input folder path
const OUT = 'output' // output folder path
const WIDTHS = [320, 640, 848]
const QUALITY = 82

for (const faction of await readdir(SRC)) {
  if (faction.startsWith('.')) continue // ignore hidden files
  const outFaction = faction.toLowerCase()
  await mkdir(path.join(OUT, outFaction), { recursive: true })
  for (const file of await readdir(path.join(SRC, faction))) {
    if (!/\.jpe?g$/i.test(file)) continue
    const name = path.parse(file).name.toLowerCase()
    for (const w of WIDTHS) {
      await sharp(path.join(SRC, faction, file))
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: QUALITY })
        .toFile(path.join(OUT, outFaction, `${name}-${w}w.webp`))
    }
    process.stdout.write(`✓ ${outFaction}/${name}\n`)
  }
}
