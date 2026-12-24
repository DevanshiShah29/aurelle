import { createServer } from 'node:http'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import {
  HISTORY_INTERVAL_MS,
  HISTORY_LIMIT,
  applySchema,
  collectImageIds,
  createNeonStore,
  createPool,
  parseStateWriteBody,
} from './neon.mjs'
import {
  extractWebpDimensions,
  hashImageBytes,
  isAllowedImageMime,
  parseDataUrl,
} from './images.mjs'
import { isSameOriginRequest, securityHeaders } from './security.mjs'
import {
  LANDING_ID,
  LANDING_IMAGE_CACHE_CONTROL,
  LANDING_URL_PREFIX,
  MAX_LANDING_CONTENT_BYTES,
  landingContentBytes,
  parseLandingUploadBody,
  parseLandingWriteBody,
} from './landing.mjs'
import {
  checkLoginAllowed,
  clearSessionCookieHeader,
  createSessionToken,
  ensureAuthConfig,
  ensureSessionSecret,
  isAuthenticated,
  loginKey,
  recordLoginFailure,
  recordLoginSuccess,
  sessionCookieHeader,
  verifyCredentials,
} from './auth.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DB_PATH = process.env.AURELLE_DB ?? path.join(ROOT, 'data', 'aurelle.db')
const PORT = Number(process.env.AURELLE_API_PORT ?? 8787)
const STATE_ID = process.env.AURELLE_STATE_ID?.trim() || 'main'
const MAX_BODY_BYTES = 100 * 1024 * 1024
const IMAGE_CACHE_CONTROL = 'public, max-age=31536000, immutable'

// `.env.local` wins over `.env`; Node's loader never replaces values that are
// already in the environment, which makes command-line overrides (and smoke
// tests) predictable.
for (const file of ['.env.local', '.env']) {
  const filePath = path.join(ROOT, file)
  if (!existsSync(filePath)) continue
  try {
    process.loadEnvFile(filePath)
  } catch (error) {
    console.warn(`[api] could not load ${file}`, error)
  }
}

const DATABASE_URL = process.env.DATABASE_URL?.trim() || ''
const DATABASE_URL_DIRECT = process.env.DATABASE_URL_UNPOOLED?.trim() || DATABASE_URL
const USE_NEON = Boolean(DATABASE_URL)
const SKIP_LEGACY_MIGRATION = process.env.AURELLE_SKIP_LEGACY_MIGRATION === '1'
const RESPONSE_SECURITY_HEADERS = securityHeaders({
  production: process.env.NODE_ENV === 'production',
})

if (!USE_NEON) mkdirSync(path.dirname(DB_PATH), { recursive: true })

function send(response, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload)
  try {
    response.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      ...extraHeaders,
    })
    response.end(body)
  } catch {
    // The browser closed the connection (for example during a reload).
  }
}

function requireAuth(request, response) {
  if (isAuthenticated(request)) return true
  send(response, 401, { error: 'Unauthorized' })
  return false
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Please keep the wardrobe under 100 MB.'))
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    request.on('error', reject)
  })
}

/* -------------------------------------------------------------------------- */
/* Local SQLite fallback / one-time migration source                          */
/* -------------------------------------------------------------------------- */

function readLegacySqliteState() {
  if (!existsSync(DB_PATH)) return null

  let database
  try {
    database = new DatabaseSync(DB_PATH, { readOnly: true })
    const row = database.prepare('SELECT json FROM app_state WHERE id = ?').get('main')
    if (!row?.json) return null
    const state = JSON.parse(row.json)
    return state && Array.isArray(state.wardrobe) ? state : null
  } catch (error) {
    console.warn('[api] could not read the legacy SQLite wardrobe', error)
    return null
  } finally {
    try {
      database?.close()
    } catch {
      // Already closed.
    }
  }
}

function createSqliteStore() {
  const db = new DatabaseSync(DB_PATH)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS app_state (
      id TEXT PRIMARY KEY,
      json TEXT NOT NULL,
      bytes INTEGER NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS state_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      json TEXT NOT NULL,
      bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS aurelle_images (
      id TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      bytes BLOB NOT NULL,
      byte_size INTEGER NOT NULL,
      kind TEXT,
      label TEXT,
      source_url TEXT,
      page_url TEXT,
      credit TEXT,
      width INTEGER,
      height INTEGER,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS aurelle_landing (
      id TEXT PRIMARY KEY,
      json TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS aurelle_landing_images (
      id TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      bytes BLOB NOT NULL,
      byte_size INTEGER NOT NULL,
      label TEXT,
      width INTEGER,
      height INTEGER,
      created_at TEXT NOT NULL
    );
  `)

  const selectState = db.prepare('SELECT json, revision, updated_at FROM app_state WHERE id = ?')
  const upsertState = db.prepare(`
    INSERT INTO app_state (id, json, bytes, revision, updated_at)
    VALUES (?, ?, ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      json = excluded.json,
      bytes = excluded.bytes,
      revision = app_state.revision + 1,
      updated_at = excluded.updated_at
  `)
  const latestHistory = db.prepare('SELECT id, created_at FROM state_history ORDER BY id DESC LIMIT 1')
  const insertHistory = db.prepare('INSERT INTO state_history (json, bytes, created_at) VALUES (?, ?, ?)')
  const updateHistory = db.prepare('UPDATE state_history SET json = ?, bytes = ? WHERE id = ?')
  const pruneHistory = db.prepare(
    'DELETE FROM state_history WHERE id NOT IN (SELECT id FROM state_history ORDER BY id DESC LIMIT ?)',
  )
  const listHistory = db.prepare('SELECT id, bytes, created_at FROM state_history ORDER BY id DESC LIMIT ?')
  const readRevision = db.prepare('SELECT revision, updated_at FROM app_state WHERE id = ?')
  const insertImage = db.prepare(`
    INSERT INTO aurelle_images (id, mime, bytes, byte_size, kind, label, source_url, page_url, credit, width, height, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      kind = COALESCE(aurelle_images.kind, excluded.kind),
      label = COALESCE(aurelle_images.label, excluded.label),
      source_url = COALESCE(aurelle_images.source_url, excluded.source_url),
      width = COALESCE(aurelle_images.width, excluded.width),
      height = COALESCE(aurelle_images.height, excluded.height)
  `)
  const selectImage = db.prepare('SELECT id, mime, bytes FROM aurelle_images WHERE id = ?')
  const selectAllImages = db.prepare(
    'SELECT id, mime, byte_size, kind, width, height, created_at FROM aurelle_images ORDER BY created_at DESC',
  )
  const selectImagesByKind = db.prepare(
    'SELECT id, mime, byte_size, kind, width, height, created_at FROM aurelle_images WHERE kind = ? ORDER BY created_at DESC',
  )

  const selectLanding = db.prepare(
    'SELECT json, revision, updated_at FROM aurelle_landing WHERE id = ?',
  )
  const selectLandingRevision = db.prepare(
    'SELECT revision, updated_at FROM aurelle_landing WHERE id = ?',
  )
  const upsertLanding = db.prepare(`
    INSERT INTO aurelle_landing (id, json, revision, updated_at)
    VALUES (?, ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      json = excluded.json,
      revision = aurelle_landing.revision + 1,
      updated_at = excluded.updated_at
  `)
  const insertLandingImage = db.prepare(`
    INSERT INTO aurelle_landing_images (id, mime, bytes, byte_size, label, width, height, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      label = COALESCE(aurelle_landing_images.label, excluded.label)
  `)
  const selectLandingImage = db.prepare(
    'SELECT id, mime, bytes FROM aurelle_landing_images WHERE id = ?',
  )
  const selectLandingImageMeta = db.prepare(
    'SELECT id, mime, byte_size, label, width, height, created_at FROM aurelle_landing_images WHERE id = ?',
  )

  function prepareState(state, now) {
    if (!Array.isArray(state?.wardrobe)) return state
    const uploaded = new Map()
    const wardrobe = [...state.wardrobe]
    let changed = false

    for (let index = 0; index < wardrobe.length; index += 1) {
      const item = wardrobe[index]
      const image = item?.image
      if (typeof image !== 'string' || !image.startsWith('data:image/')) continue

      const cached = uploaded.get(image)
      if (cached) {
        wardrobe[index] = { ...item, image: cached }
        changed = true
        continue
      }

      const parsed = parseDataUrl(image)
      if (!parsed || !isAllowedImageMime(parsed.mime)) continue

      const id = hashImageBytes(parsed.bytes)
      const { width, height } = extractWebpDimensions(parsed.bytes)
      insertImage.run(
        id,
        parsed.mime,
        parsed.bytes,
        parsed.bytes.length,
        'upload',
        item.name || item.id || null,
        item.imageUrl || null,
        null,
        null,
        width,
        height,
        now,
      )

      const url = `/api/images/${id}`
      uploaded.set(image, url)
      wardrobe[index] = { ...item, image: url }
      changed = true
    }

    return changed ? { ...state, wardrobe } : state
  }

  function pruneUnreferencedImages() {
    const referenced = new Set()
    for (const row of db.prepare('SELECT json FROM app_state').all()) {
      try {
        collectImageIds(JSON.parse(row.json), referenced)
      } catch {
        // Ignore malformed state rows.
      }
    }
    for (const row of db.prepare('SELECT json FROM state_history').all()) {
      try {
        collectImageIds(JSON.parse(row.json), referenced)
      } catch {
        // Ignore malformed history rows.
      }
    }

    const existingIds = db
      .prepare("SELECT id FROM aurelle_images WHERE COALESCE(kind, 'upload') = 'upload'")
      .all()
      .map((row) => row.id)
    const staleIds = existingIds.filter((id) => !referenced.has(id))
    if (staleIds.length === 0) return 0

    const deleteImage = db.prepare('DELETE FROM aurelle_images WHERE id = ?')
    for (const id of staleIds) deleteImage.run(id)
    return staleIds.length
  }

  return {
    backend: 'sqlite',
    async readState() {
      const row = selectState.get(STATE_ID)
      if (!row) return null
      return {
        state: JSON.parse(row.json),
        revision: Number(row.revision),
        updatedAt: row.updated_at,
        bytes: Buffer.byteLength(row.json),
        backend: 'sqlite',
      }
    },
    async readRevision() {
      const row = readRevision.get(STATE_ID)
      if (!row) return null
      return { revision: Number(row.revision), updatedAt: row.updated_at }
    },
    async writeState(state, options = {}) {
      const now = new Date().toISOString()
      let prepared
      let json
      let bytes
      let deletedCount = 0

      db.exec('BEGIN IMMEDIATE')
      try {
        const expectedRevision = options?.expectedRevision
        if (typeof expectedRevision === 'number' && Number.isFinite(expectedRevision)) {
          const existing = readRevision.get(STATE_ID)
          const currentRevision = existing ? Number(existing.revision) : 0
          if (currentRevision !== expectedRevision) {
            db.exec('ROLLBACK')
            return {
              conflict: true,
              revision: currentRevision,
              updatedAt: existing?.updated_at ?? null,
              backend: 'sqlite',
            }
          }
        }

        prepared = prepareState(state, now)
        json = JSON.stringify(prepared)
        bytes = Buffer.byteLength(json)

        upsertState.run(STATE_ID, json, bytes, now)
        const latest = latestHistory.get()
        const latestTime = latest ? Date.parse(latest.created_at) : 0
        if (latest && Date.now() - latestTime < HISTORY_INTERVAL_MS) {
          updateHistory.run(json, bytes, latest.id)
        } else {
          insertHistory.run(json, bytes, now)
        }
        pruneHistory.run(HISTORY_LIMIT)
        deletedCount = pruneUnreferencedImages()
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }

      if (deletedCount > 0) {
        try {
          db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
          db.exec('VACUUM')
        } catch {
          // Physical compaction can wait.
        }
      }

      const row = selectState.get(STATE_ID)
      return {
        state: prepared,
        revision: Number(row.revision),
        updatedAt: row.updated_at,
        bytes,
        backend: 'sqlite',
      }
    },
    async listHistory(limit) {
      return listHistory.all(limit).map((row) => ({
        id: row.id,
        bytes: row.bytes,
        createdAt: row.created_at,
      }))
    },
    async readImage(id) {
      const row = selectImage.get(id)
      if (!row) return null
      return {
        id: row.id,
        mime: row.mime,
        bytes: Buffer.from(row.bytes),
      }
    },
    async listImages(kind) {
      const rows = kind ? selectImagesByKind.all(kind) : selectAllImages.all()
      return rows.map((row) => ({
        id: row.id,
        url: `/api/images/${row.id}`,
        mime: row.mime,
        byteSize: row.byte_size,
        kind: row.kind ?? null,
        width: row.width ?? null,
        height: row.height ?? null,
        createdAt: row.created_at,
      }))
    },

    /* ---- Public landing-page CMS ----------------------------------------- */

    async readLanding() {
      const row = selectLanding.get(LANDING_ID)
      if (!row) return null
      return {
        content: JSON.parse(row.json),
        revision: Number(row.revision),
        updatedAt: row.updated_at,
        backend: 'sqlite',
      }
    },

    async writeLanding(content, options = {}) {
      const now = new Date().toISOString()
      const json = JSON.stringify(content)
      const bytes = Buffer.byteLength(json)

      db.exec('BEGIN IMMEDIATE')
      try {
        const expectedRevision = options?.expectedRevision
        if (typeof expectedRevision === 'number' && Number.isFinite(expectedRevision)) {
          const existing = selectLandingRevision.get(LANDING_ID)
          const currentRevision = existing ? Number(existing.revision) : 0
          if (currentRevision !== expectedRevision) {
            db.exec('ROLLBACK')
            return {
              conflict: true,
              revision: currentRevision,
              updatedAt: existing?.updated_at ?? null,
              backend: 'sqlite',
            }
          }
        }

        upsertLanding.run(LANDING_ID, json, now)
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }

      const row = selectLandingRevision.get(LANDING_ID)
      return {
        content,
        revision: Number(row.revision),
        updatedAt: row.updated_at,
        bytes,
        backend: 'sqlite',
      }
    },

    async saveLandingImage(image) {
      const now = new Date().toISOString()
      insertLandingImage.run(
        image.id,
        image.mime,
        image.bytes,
        image.byteSize,
        image.label ?? null,
        image.width ?? null,
        image.height ?? null,
        now,
      )
      const row = selectLandingImageMeta.get(image.id)
      return {
        id: row.id,
        url: `${LANDING_URL_PREFIX}${row.id}`,
        mime: row.mime,
        byteSize: row.byte_size,
        label: row.label ?? null,
        width: row.width ?? null,
        height: row.height ?? null,
        createdAt: row.created_at,
      }
    },

    async readLandingImage(id) {
      const row = selectLandingImage.get(id)
      if (!row) return null
      return {
        id: row.id,
        mime: row.mime,
        bytes: Buffer.from(row.bytes),
      }
    },

    async close() {
      db.close()
    },
  }
}

async function migrateLegacyIfNeeded(store) {
  if (SKIP_LEGACY_MIGRATION) return
  const existing = await store.readState()
  if (existing) return

  const legacy = readLegacySqliteState()
  if (!legacy) return

  console.log(`[api] migrating ${legacy.wardrobe?.length ?? 0} wardrobe pieces from SQLite to Neon…`)
  const result = await store.writeState(legacy)
  console.log(`[api] migration complete at revision ${result.revision}`)
}

/* -------------------------------------------------------------------------- */
/* HTTP server                                                                */
/* -------------------------------------------------------------------------- */

let store = null
let ssePollTimer = null
const sseClients = new Set()

function writeSse(client, payload) {
  try {
    client.response.write(`event: state\ndata: ${JSON.stringify(payload)}\n\n`)
  } catch {
    sseClients.delete(client)
  }
}

function broadcastRevision(payload) {
  for (const client of sseClients) {
    if (payload.revision <= client.lastRevision) continue
    client.lastRevision = payload.revision
    writeSse(client, payload)
  }
}

function ensureSsePolling() {
  if (ssePollTimer) return
  ssePollTimer = setInterval(async () => {
    if (sseClients.size === 0) {
      clearInterval(ssePollTimer)
      ssePollTimer = null
      return
    }

    try {
      const current = await store.readRevision()
      if (!current) return
      for (const client of sseClients) {
        if (current.revision > client.lastRevision) {
          client.lastRevision = current.revision
          writeSse(client, current)
        }
      }
    } catch {
      // A transient database error is retried on the next tick.
    }
  }, 4000)
  ssePollTimer.unref?.()
}

const heartbeat = setInterval(() => {
  for (const client of sseClients) {
    try {
      client.response.write(': ping\n\n')
    } catch {
      sseClients.delete(client)
    }
  }
}, 25_000)
heartbeat.unref?.()

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost')
  for (const [name, value] of Object.entries(RESPONSE_SECURITY_HEADERS)) {
    response.setHeader(name, value)
  }

  if (request.method === 'OPTIONS') {
    send(response, 204, {})
    return
  }

  if (
    request.method !== 'GET' &&
    request.method !== 'HEAD' &&
    !isSameOriginRequest(request)
  ) {
    send(response, 403, { error: 'Forbidden' })
    return
  }

  try {
    if (url.pathname === '/api/health') {
      send(response, 200, { ok: true }, { 'Cache-Control': 'no-store' })
      return
    }

    if (url.pathname === '/api/login' && request.method === 'POST') {
      let body
      try {
        body = JSON.parse(await readBody(request))
      } catch {
        send(response, 400, { error: 'Body must be JSON.' })
        return
      }
      const username = typeof body?.username === 'string' ? body.username : ''
      const password = typeof body?.password === 'string' ? body.password : ''

      const key = loginKey(request, username)
      const attempt = checkLoginAllowed(key)
      if (!attempt.allowed) {
        send(
          response,
          429,
          {
            ok: false,
            error: `Too many attempts. Try again in about ${attempt.retryAfterSec}s.`,
          },
          { 'Retry-After': String(attempt.retryAfterSec) },
        )
        return
      }

      if (!verifyCredentials(username, password)) {
        recordLoginFailure(key)
        send(response, 401, { ok: false, error: 'Incorrect username or password.' })
        return
      }
      recordLoginSuccess(key)

      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': sessionCookieHeader(createSessionToken()),
      })
      response.end(JSON.stringify({ ok: true }))
      return
    }

    if (url.pathname === '/api/logout' && request.method === 'POST') {
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': clearSessionCookieHeader(),
      })
      response.end(JSON.stringify({ ok: true }))
      return
    }

    if (url.pathname === '/api/session' && request.method === 'GET') {
      if (isAuthenticated(request)) {
        // Slide the session window on each heartbeat so idle expiry is enforced
        // from the moment of last activity, not first login.
        response.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Set-Cookie': sessionCookieHeader(createSessionToken()),
        })
        response.end(JSON.stringify({ authenticated: true }))
        return
      }
      send(response, 200, { authenticated: false })
      return
    }

    if (url.pathname === '/api/events' && request.method === 'GET') {
      if (!requireAuth(request, response)) return
      response.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      })
      response.write('retry: 3000\n\n')

      const client = { response, lastRevision: 0 }
      sseClients.add(client)
      const current = await store.readRevision().catch(() => null)
      if (current) {
        client.lastRevision = current.revision
        writeSse(client, current)
      }
      ensureSsePolling()
      request.on('close', () => sseClients.delete(client))
      return
    }

    /* ---- Public landing-page CMS ---------------------------------------- */

    if (url.pathname === '/api/landing' && request.method === 'GET') {
      const current = await store.readLanding()
      send(
        response,
        200,
        {
          content: current?.content ?? null,
          revision: current?.revision ?? 0,
          updatedAt: current?.updatedAt ?? null,
          backend: store.backend,
        },
        { 'Cache-Control': 'no-store' },
      )
      return
    }

    if (
      url.pathname === '/api/landing' &&
      (request.method === 'PUT' || request.method === 'POST')
    ) {
      if (!requireAuth(request, response)) return
      let raw
      try {
        raw = JSON.parse(await readBody(request))
      } catch {
        send(response, 400, { error: 'Body must be JSON.' })
        return
      }
      const parsed = parseLandingWriteBody(raw)
      if (!parsed) {
        send(response, 400, { error: 'Body does not look like landing page content.' })
        return
      }
      if (landingContentBytes(parsed.content) > MAX_LANDING_CONTENT_BYTES) {
        send(response, 413, { error: 'Landing page content is too large.' })
        return
      }

      const result = await store.writeLanding(parsed.content, {
        expectedRevision: parsed.expectedRevision,
      })
      if (result.conflict) {
        send(response, 409, {
          error: 'Landing page revision conflict',
          revision: result.revision,
          updatedAt: result.updatedAt,
          backend: store.backend,
        })
        return
      }
      send(response, 200, result)
      return
    }

    if (url.pathname === '/api/landing/upload' && request.method === 'POST') {
      if (!requireAuth(request, response)) return
      let raw
      try {
        raw = JSON.parse(await readBody(request))
      } catch {
        send(response, 400, { error: 'Body must be JSON.' })
        return
      }
      const parsed = parseLandingUploadBody(raw)
      if (!parsed.ok) {
        send(response, 400, { error: parsed.error })
        return
      }
      const image = await store.saveLandingImage(parsed.image)
      send(response, 200, { image })
      return
    }

    const landingImageMatch = /^\/api\/landing\/images\/([a-f0-9]{16,64})$/.exec(url.pathname)
    if (landingImageMatch && request.method === 'GET') {
      const imageId = landingImageMatch[1]
      const etag = `"landing-${imageId}"`
      if (request.headers['if-none-match'] === etag) {
        response.writeHead(304, {
          ETag: etag,
          'Cache-Control': LANDING_IMAGE_CACHE_CONTROL,
          'Access-Control-Allow-Origin': '*',
          'X-Content-Type-Options': 'nosniff',
        })
        response.end()
        return
      }

      const image = await store.readLandingImage(imageId)
      if (!image) {
        send(response, 404, { error: 'Image not found' })
        return
      }

      response.writeHead(200, {
        'Content-Type': image.mime,
        'Content-Length': image.bytes.length,
        'Cache-Control': LANDING_IMAGE_CACHE_CONTROL,
        ETag: etag,
        'Access-Control-Allow-Origin': '*',
        'X-Content-Type-Options': 'nosniff',
      })
      response.end(image.bytes)
      return
    }

    if (url.pathname === '/api/images' && request.method === 'GET') {
      if (!requireAuth(request, response)) return
      const kind = url.searchParams.get('kind')?.trim() || undefined
      const images = await store.listImages(kind)
      send(response, 200, { count: images.length, images })
      return
    }

    const imageMatch = /^\/api\/images\/([a-f0-9]{16,64})$/.exec(url.pathname)
    if (imageMatch && request.method === 'GET') {
      if (!requireAuth(request, response)) return
      const imageId = imageMatch[1]
      const etag = `"${imageId}"`
      // Content-addressed immutable image: answer conditional requests from
      // the ETag without a database round trip.
      if (request.headers['if-none-match'] === etag) {
        response.writeHead(304, {
          ETag: etag,
          'Cache-Control': IMAGE_CACHE_CONTROL,
          'X-Content-Type-Options': 'nosniff',
        })
        response.end()
        return
      }

      const image = await store.readImage(imageId)
      if (!image) {
        send(response, 404, { error: 'Image not found' })
        return
      }

      response.writeHead(200, {
        'Content-Type': image.mime,
        'Content-Length': image.bytes.length,
        'Cache-Control': IMAGE_CACHE_CONTROL,
        ETag: etag,
        'X-Content-Type-Options': 'nosniff',
      })
      response.end(image.bytes)
      return
    }

    if (url.pathname === '/api/state' && request.method === 'GET') {
      if (!requireAuth(request, response)) return
      const current = await store.readState()
      if (!current) {
        send(response, 200, {
          state: null,
          revision: 0,
          updatedAt: null,
          backend: store.backend,
        })
        return
      }
      send(response, 200, current)
      return
    }

    if (url.pathname === '/api/state' && (request.method === 'PUT' || request.method === 'POST')) {
      if (!requireAuth(request, response)) return
      const body = await readBody(request)
      let raw
      try {
        raw = JSON.parse(body)
      } catch {
        send(response, 400, { error: 'Body must be JSON.' })
        return
      }
      const parsed = parseStateWriteBody(raw)
      if (!parsed) {
        send(response, 400, { error: 'Body does not look like wardrobe state.' })
        return
      }

      const result = await store.writeState(parsed.state, {
        expectedRevision: parsed.expectedRevision,
      })
      if (result.conflict) {
        send(response, 409, {
          error: 'State revision conflict',
          revision: result.revision,
          updatedAt: result.updatedAt,
          backend: store.backend,
        })
        return
      }
      broadcastRevision({ revision: result.revision, updatedAt: result.updatedAt })
      send(response, 200, result)
      return
    }

    if (url.pathname === '/api/history' && request.method === 'GET') {
      if (!requireAuth(request, response)) return
      const limit = Math.min(Number(url.searchParams.get('limit') ?? 10) || 10, HISTORY_LIMIT)
      const history = await store.listHistory(limit)
      send(response, 200, { backend: store.backend, history })
      return
    }

    send(response, 404, { error: 'Not found' })
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      (error.code === 'ECONNRESET' || error.code === 'ERR_STREAM_PREMATURE_CLOSE')
    ) {
      return
    }
    console.error('[api]', error)
    if (!response.headersSent) {
      send(response, 500, { error: 'Internal server error' })
    }
  }
})

async function start() {
  ensureAuthConfig()
  ensureSessionSecret()

  if (USE_NEON) {
    const directPool = createPool(DATABASE_URL_DIRECT, 2)
    try {
      await applySchema(directPool)
    } finally {
      await directPool.end().catch(() => {})
    }

    store = createNeonStore(createPool(DATABASE_URL, 8), { stateId: STATE_ID })
    await migrateLegacyIfNeeded(store)
  } else {
    store = createSqliteStore()
  }

  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[api] ${USE_NEON ? 'Neon Postgres' : 'SQLite'} wardrobe store ready`)
    console.log(`[api] listening on http://127.0.0.1:${PORT}`)
  })
}

start().catch((error) => {
  console.error('[api] could not start', error)
  process.exitCode = 1
  store?.close?.().catch(() => {})
  setTimeout(() => process.exit(1), 100)
})

async function shutdown() {
  for (const client of sseClients) {
    try {
      client.response.end()
    } catch {
      // Already closed.
    }
  }
  sseClients.clear()

  server.close(async () => {
    await store?.close?.().catch(() => {})
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
