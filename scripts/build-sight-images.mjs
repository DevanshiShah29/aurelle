// Builds src/data/sightseeingImages.ts from the generated markdown list.
import { readFileSync, writeFileSync } from 'node:fs'

const md = readFileSync(process.argv[2], 'utf8')

// Spot names as they appear in DAY_SCENES (src/data/route.ts).
const RENAME = {
  'Kathgodam (Kumaon foothills)': 'Kumaon foothills',
  'Mall Road, Mussoorie': 'Mall Road',
}

const spots = []
let spot = null
let day = null

for (const raw of md.split('\n')) {
  const line = raw.trimEnd()
  const dayMatch = line.match(/^## Day (\d+) - /)
  if (dayMatch) { day = Number(dayMatch[1]); spot = null; continue }
  if (line.startsWith('## ')) { day = null; continue }
  const heading = line.match(/^### (.+)$/)
  if (heading && day) {
    spot = { day, name: RENAME[heading[1]] ?? heading[1], images: [] }
    spots.push(spot)
    continue
  }
  if (!spot) continue
  const img = line.match(/^!\[[^\]]*\]\((\S+)\)$/)
  if (img) { spot.images.push({ src: img[1], page: '', title: '', credit: '' }); continue }
  const credit = line.match(/^<sub>\[(.+?)\]\((\S+?)\) - (.+?) - (.+?)<\/sub>$/)
  if (credit && spot.images.length) {
    const last = spot.images[spot.images.length - 1]
    last.title = credit[1]
    last.page = credit[2]
    last.credit = `${credit[3]} - ${credit[4]}`
  }
}

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")

let out = `import type { SightImage } from '../types'

/**
 * Reference photos for the bundled Uttarakhand itinerary, keyed by the scene
 * name used in DAY_SCENES (src/data/route.ts).
 *
 * Images are hotlinked from Wikimedia Commons (CC licensed, credited on the
 * card) rather than bundled, so the repository carries no photo assets.
 * Refresh with: node scripts/build-sight-images.mjs
 */
export const SIGHT_IMAGES: Record<string, SightImage[]> = {
`

for (const s of spots) {
  if (!s.images.length) continue
  out += `  '${esc(s.name)}': [\n`
  for (const i of s.images) {
    out += `    {\n`
    out += `      src: '${esc(i.src)}',\n`
    out += `      page: '${esc(i.page)}',\n`
    out += `      title: '${esc(i.title)}',\n`
    out += `      credit: '${esc(i.credit)}',\n`
    out += `    },\n`
  }
  out += `  ],\n`
}

out += `}

export function sightImagesFor(sceneName: string): SightImage[] {
  return SIGHT_IMAGES[sceneName] ?? []
}
`

writeFileSync(process.argv[3], out)
const total = spots.reduce((n, s) => n + s.images.length, 0)
console.log(`spots=${spots.length} images=${total}`)
