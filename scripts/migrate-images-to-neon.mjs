import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { applySchema, poolOptions } from '../server/neon.mjs'
import { extractWebpDimensions, hashImageBytes } from '../server/images.mjs'

const { Pool } = pg
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_DIR = '/tmp/aurelle-image-migration-cache'
mkdirSync(CACHE_DIR, { recursive: true })

for (const file of ['.env.local', '.env']) {
  const filePath = path.join(ROOT, file)
  if (!existsSync(filePath)) continue
  try {
    process.loadEnvFile(filePath)
  } catch {
    // Ignore optional env files.
  }
}

const DATABASE_URL = process.env.DATABASE_URL?.trim()
const DATABASE_URL_DIRECT = process.env.DATABASE_URL_UNPOOLED?.trim() || DATABASE_URL
if (!DATABASE_URL) {
  console.error('DATABASE_URL is required in .env.local or environment.')
  process.exit(1)
}

function convertToWebp(rawBytes, maxDimension) {
  const inputPath = path.join(CACHE_DIR, `in-${process.pid}`)
  const outputPath = path.join(CACHE_DIR, `out-${process.pid}.webp`)
  writeFileSync(inputPath, rawBytes)

  execFileSync(
    'python3',
    [
      '-c',
      `
import sys
from PIL import Image, ImageOps

in_path, out_path, max_dim = sys.argv[1], sys.argv[2], int(sys.argv[3])
with Image.open(in_path) as im:
    im = ImageOps.exif_transpose(im)
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB')
    w, h = im.size
    if max(w, h) > max_dim:
        scale = max_dim / max(w, h)
        im = im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.Resampling.LANCZOS)
    im.save(out_path, format='WEBP', quality=84, method=6)
`,
      inputPath,
      outputPath,
      String(maxDimension),
    ],
    { stdio: 'pipe' },
  )

  return readFileSync(outputPath)
}

async function fetchRemoteAsWebp(url, maxDimension) {
  const key = createHash('sha256').update(`${maxDimension}:${url}`).digest('hex')
  const cachedPath = path.join(CACHE_DIR, `${key}.webp`)
  if (existsSync(cachedPath)) {
    return readFileSync(cachedPath)
  }

  let lastError = null
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    try {
      // Polite pacing for Wikimedia Commons thumbnails.
      if (url.includes('wikimedia.org')) {
        await new Promise((resolve) => setTimeout(resolve, 650))
      }
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'TripPlanner/1.0 (local itinerary research; contact: dev@localhost)',
          Accept: 'image/webp,image/avif,image/apng,image/*,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(25_000),
      })
      if (response.status === 429) {
        const retryAfterSec = Number(response.headers.get('retry-after')) || attempt * 6
        await new Promise((resolve) => setTimeout(resolve, retryAfterSec * 1000))
        throw new Error(`HTTP 429 Too Many Requests`)
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`)
      }
      const arrayBuf = await response.arrayBuffer()
      const raw = Buffer.from(arrayBuf)
      const webp = convertToWebp(raw, maxDimension)
      writeFileSync(cachedPath, webp)
      return webp
    } catch (error) {
      lastError = error
      if (attempt < 6) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 2500))
      }
    }
  }
  throw new Error(`Failed to fetch ${url}: ${lastError?.message || lastError}`)
}

async function upsertImage(pool, bytes, meta, existingIds) {
  const id = hashImageBytes(bytes)
  const { width, height } = extractWebpDimensions(bytes)

  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      if (existingIds?.has(id)) {
        await pool.query(
          `UPDATE aurelle_images SET
             kind = COALESCE(kind, $2),
             label = COALESCE(label, $3),
             source_url = COALESCE(source_url, $4),
             page_url = COALESCE(page_url, $5),
             credit = COALESCE(credit, $6),
             width = COALESCE(width, $7),
             height = COALESCE(height, $8)
           WHERE id = $1`,
          [
            id,
            meta.kind,
            meta.label ?? null,
            meta.sourceUrl ?? null,
            meta.pageUrl ?? null,
            meta.credit ?? null,
            width,
            height,
          ],
        )
      } else {
        await pool.query(
          `INSERT INTO aurelle_images (id, mime, bytes, byte_size, kind, label, source_url, page_url, credit, width, height)
           VALUES ($1, 'image/webp', $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (id) DO UPDATE SET
             kind = COALESCE(aurelle_images.kind, EXCLUDED.kind),
             label = COALESCE(aurelle_images.label, EXCLUDED.label),
             source_url = COALESCE(aurelle_images.source_url, EXCLUDED.source_url),
             page_url = COALESCE(aurelle_images.page_url, EXCLUDED.page_url),
             credit = COALESCE(aurelle_images.credit, EXCLUDED.credit),
             width = COALESCE(aurelle_images.width, EXCLUDED.width),
             height = COALESCE(aurelle_images.height, EXCLUDED.height)`,
          [
            id,
            bytes,
            bytes.length,
            meta.kind,
            meta.label ?? null,
            meta.sourceUrl ?? null,
            meta.pageUrl ?? null,
            meta.credit ?? null,
            width,
            height,
          ],
        )
      }
      return `/api/images/${id}`
    } catch (error) {
      if (attempt === 4) throw error
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000))
    }
  }
}

function parseWardrobeSeedFiles() {
  const items = []
  const files = [
    'src/data/seedWardrobeUploads.ts',
    'src/data/seedWardrobeAdditions.ts',
    'src/data/seedWardrobe.ts',
  ]
  for (const rel of files) {
    const text = readFileSync(path.join(ROOT, rel), 'utf8')
    const blocks = text.matchAll(
      /\{[^{}]*?id:\s*['"]([^'"]+)['"][^{}]*?file:\s*['"]([^'"]+)['"][^{}]*?name:\s*(?:'([^']*)'|"([^"]*)")[^{}]*?\}/gs,
    )
    for (const m of blocks) {
      const id = m[1]
      const file = m[2].replace(/\.(jpg|jpeg|png)$/i, '.webp')
      const name = m[3] ?? m[4] ?? id
      items.push({ id, file, name })
    }
  }
  return items
}

function parseMaterialSlugs() {
  const text = readFileSync(path.join(ROOT, 'src/data/materialGuide.ts'), 'utf8')
  const entries = []
  const matches = text.matchAll(/material:\s*'([^']+)'[\s\S]*?\.\.\.texture\('([^']+)'\)/g)
  for (const m of matches) {
    entries.push({ material: m[1], slug: m[2] })
  }
  return entries
}

async function parseTsExportObject(relPath, exportName) {
  const tsPath = path.join(ROOT, relPath)
  let source = readFileSync(tsPath, 'utf8')
  source = source
    .replace(/^import\s+type\s+.*$/gm, '')
    .replace(/^import\s+\{[^}]*\}\s+from\s+'\.\/route'$/gm, "const ROUTE_TRIP_ID = 'uttarakhand-road-trip'")
    .replace(/:\s*Record<[^>]+>/g, '')
    .replace(/:\s*DayStayEntry\['role'\]/g, '')
    .replace(/:\s*keyof typeof TRIP_STAYS/g, '')
    .replace(/export\s+function\s+[\s\S]*$/m, '')
  const tmpJs = path.join(CACHE_DIR, `${path.basename(relPath)}.mjs`)
  writeFileSync(tmpJs, source)
  const mod = await import(`${tmpJs}?t=${Date.now()}`)
  return mod[exportName]
}

async function main() {
  // Phase 1: Prepare all WebP buffers locally (no open DB connections while fetching Wikimedia/stays).
  const wardrobeItems = parseWardrobeSeedFiles()
  const wardrobeFilesOnDisk = new Set(
    existsSync(path.join(ROOT, 'public/wardrobe'))
      ? (await import('node:fs')).readdirSync(path.join(ROOT, 'public/wardrobe'))
      : [],
  )
  console.log(`Preparing ${wardrobeItems.length} wardrobe images (disk: ${wardrobeFilesOnDisk.size})...`)

  const preparedImages = []
  const wardrobeFileToUrl = {}
  for (const item of wardrobeItems) {
    const diskPath = path.join(ROOT, 'public/wardrobe', item.file)
    const bytes = readFileSync(diskPath)
    const id = hashImageBytes(bytes)
    const url = `/api/images/${id}`
    wardrobeFileToUrl[`/wardrobe/${item.file}`] = url
    preparedImages.push({
      id,
      bytes,
      meta: {
        kind: 'wardrobe',
        label: `${item.id} · ${item.name}`,
        sourceUrl: `/wardrobe/${item.file}`,
      },
    })
  }

  const materials = parseMaterialSlugs()
  console.log(`Preparing ${materials.length * 2} material texture images...`)
  const materialImageMap = {}
  for (const { material, slug } of materials) {
    const guideBytes = readFileSync(path.join(ROOT, 'public/materials/guide', `${slug}.webp`))
    const thumbBytes = readFileSync(path.join(ROOT, 'public/materials/thumbs', `${slug}.webp`))
    const guideId = hashImageBytes(guideBytes)
    const thumbId = hashImageBytes(thumbBytes)
    const guideUrl = `/api/images/${guideId}`
    const thumbUrl = `/api/images/${thumbId}`
    materialImageMap[slug] = { image: guideUrl, thumb: thumbUrl }
    preparedImages.push(
      {
        id: guideId,
        bytes: guideBytes,
        meta: {
          kind: 'material-guide',
          label: `${material} (guide)`,
          sourceUrl: `/materials/guide/${slug}.webp`,
        },
      },
      {
        id: thumbId,
        bytes: thumbBytes,
        meta: {
          kind: 'material-thumb',
          label: `${material} (thumb)`,
          sourceUrl: `/materials/thumbs/${slug}.webp`,
        },
      },
    )
  }

  const sightImagesRaw = await parseTsExportObject('src/data/sightseeingImages.ts', 'SIGHT_IMAGES')
  const sightImagesMigrated = {}
  let sightCount = 0
  for (const [sceneName, list] of Object.entries(sightImagesRaw)) {
    sightImagesMigrated[sceneName] = []
    for (const entry of list) {
      const webp = await fetchRemoteAsWebp(entry.src, 1000)
      const id = hashImageBytes(webp)
      const url = `/api/images/${id}`
      preparedImages.push({
        id,
        bytes: webp,
        meta: {
          kind: 'sightseeing',
          label: entry.title ? `${sceneName} — ${entry.title}` : sceneName,
          sourceUrl: entry.src,
          pageUrl: entry.page || null,
          credit: entry.credit || null,
        },
      })
      sightImagesMigrated[sceneName].push({
        src: url,
        page: entry.page,
        title: entry.title,
        credit: entry.credit,
      })
      sightCount += 1
      if (sightCount % 20 === 0) console.log(`  sightseeing fetched: ${sightCount}...`)
    }
  }
  console.log(`Prepared ${sightCount} sightseeing images.`)

  const staysRaw = await parseTsExportObject('src/data/stays.ts', 'TRIP_STAYS')
  const staysMigrated = {}
  let stayCount = 0
  for (const [stayId, stay] of Object.entries(staysRaw)) {
    const migratedImages = []
    for (const entry of stay.images) {
      const webp = await fetchRemoteAsWebp(entry.src, 1200)
      const id = hashImageBytes(webp)
      const url = `/api/images/${id}`
      preparedImages.push({
        id,
        bytes: webp,
        meta: {
          kind: 'stay',
          label: entry.title ? `${stay.name} — ${entry.title}` : stay.name,
          sourceUrl: entry.src,
          pageUrl: entry.page || stay.website || null,
          credit: entry.credit || stay.name,
        },
      })
      migratedImages.push({
        src: url,
        page: entry.page,
        title: entry.title,
        credit: entry.credit,
      })
      stayCount += 1
    }
    staysMigrated[stayId] = { ...stay, images: migratedImages }
  }
  console.log(`Prepared ${stayCount} stay images.`)

  // Deduplicate by SHA-256 before writing to Neon.
  const uniqueImages = new Map()
  for (const entry of preparedImages) {
    if (!uniqueImages.has(entry.id)) uniqueImages.set(entry.id, entry)
  }
  console.log(`Uploading ${uniqueImages.size} unique WebP images to Neon...`)

  // Phase 2: Connect to Neon and upsert images + rewrite state.
  const direct = new Pool(poolOptions(DATABASE_URL_DIRECT, 2))
  try {
    await applySchema(direct)
  } finally {
    await direct.end()
  }

  const pool = new Pool(poolOptions(DATABASE_URL, 4))
  pool.on('error', (err) => console.warn('[neon pool warning]', err.message))

  try {
    const existingRows = await pool.query('SELECT id FROM aurelle_images')
    const existingIds = new Set(existingRows.rows.map((r) => r.id))
    let uploaded = 0
    for (const entry of uniqueImages.values()) {
      await upsertImage(pool, entry.bytes, entry.meta, existingIds)
      uploaded += 1
      if (uploaded % 50 === 0) console.log(`  uploaded to Neon: ${uploaded}/${uniqueImages.size}`)
    }

    const client = await pool.connect()
    try {
      const rewriteLegacyWardrobePaths = (node) => {
        if (!node || typeof node !== 'object') return false
        let changed = false
        if (Array.isArray(node.wardrobe)) {
          for (const item of node.wardrobe) {
            if (typeof item?.image === 'string' && wardrobeFileToUrl[item.image]) {
              item.image = wardrobeFileToUrl[item.image]
              changed = true
            }
          }
        }
        return changed
      }

      await client.query('BEGIN')
      await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [728198412])

      const stateRes = await client.query("SELECT data, revision FROM aurelle_state WHERE id = 'main'")
      if (stateRes.rows[0]) {
        const state = stateRes.rows[0].data
        rewriteLegacyWardrobePaths(state)
        state.seedVersion = 9
        state.tripSeedVersion = 3
        state.mediaSeedVersion = 1
        state.materialImages = materialImageMap
        state.sightImages = sightImagesMigrated
        state.stays = staysMigrated

        await client.query(
          `UPDATE aurelle_state
           SET data = $1::jsonb, revision = revision + 1, updated_at = now()
           WHERE id = 'main'`,
          [JSON.stringify(state)],
        )
        console.log(`Updated aurelle_state 'main' (previous rev ${stateRes.rows[0].revision}).`)
      }

      const histRes = await client.query('SELECT id, data FROM aurelle_state_history')
      let histUpdated = 0
      for (const row of histRes.rows) {
        const snap = row.data
        if (rewriteLegacyWardrobePaths(snap)) {
          await client.query('UPDATE aurelle_state_history SET data = $1::jsonb WHERE id = $2', [
            JSON.stringify(snap),
            row.id,
          ])
          histUpdated += 1
        }
      }
      console.log(`Updated ${histUpdated} history snapshots from /wardrobe/ to /api/images/.`)

      await client.query('COMMIT')
    } finally {
      client.release()
    }

    const manifestPath = path.join(ROOT, 'src/data/mediaManifest.ts')
    const manifestSource = `import type { DayStay, SightImage } from '../types'

/**
 * Generated content-addressed (/api/images/<sha256>) image references stored in Neon.
 * All image binaries live in the \`aurelle_images\` table (WebP bytea).
 */
export const MEDIA_SEED_VERSION = 1

export const SEEDED_WARDROBE_IMAGE_BY_FILE: Record<string, string> = ${JSON.stringify(wardrobeFileToUrl, null, 2)}

export const SEEDED_WARDROBE_IMAGE_SET = new Set<string>(Object.values(SEEDED_WARDROBE_IMAGE_BY_FILE))

export const SEEDED_MATERIAL_IMAGES: Record<string, { image: string; thumb: string }> = ${JSON.stringify(materialImageMap, null, 2)}

export const SEEDED_SIGHT_IMAGES: Record<string, SightImage[]> = ${JSON.stringify(sightImagesMigrated, null, 2)}

export const SEEDED_STAYS: Record<string, DayStay> = ${JSON.stringify(staysMigrated, null, 2)}
`
    writeFileSync(manifestPath, manifestSource)
    console.log(`Wrote ${path.relative(ROOT, manifestPath)}.`)

    const summary = await pool.query(
      'SELECT kind, count(*)::int as cnt, sum(byte_size)::bigint as bytes FROM aurelle_images GROUP BY kind ORDER BY kind',
    )
    console.log('Neon aurelle_images summary:', summary.rows)
  } finally {
    await pool.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
