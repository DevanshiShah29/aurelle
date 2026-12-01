import { createServer } from 'node:http'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import pg from 'pg'
import {
  HISTORY_INTERVAL_MS,
  HISTORY_LIMIT,
  PURGED_IMAGE,
  applySchema,
  createNeonStore,
  isAppState,
  poolOptions,
} from './neon.mjs'

const { Pool } = pg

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

if (!USE_NEON) mkdirSync(path.dirname(DB_PATH), { recursive: true })

function send(response, status, payload) {
  const body = JSON.stringify(payload)
  try {
    response.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    response.end(body)
  } catch {
    // The browser closed the connection (for example during a reload).
  }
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
    async writeState(state) {
      const previousRow = selectState.get(STATE_ID)
      const previousState = previousRow ? JSON.parse(previousRow.json) : null
      const json = JSON.stringify(state)
      const bytes = Buffer.byteLength(json)
      const now = new Date().toISOString()

      const nextImages = new Set()
      for (const item of state.wardrobe ?? []) {
        if (typeof item.image === 'string' && item.image.startsWith('data:image/')) {
          nextImages.add(item.image)
        }
      }
      const staleImages = new Set()
      for (const item of previousState?.wardrobe ?? []) {
        if (
          typeof item.image === 'string' &&
          item.image.startsWith('data:image/') &&
          !nextImages.has(item.image)
        ) {
          staleImages.add(item.image)
        }
      }

      db.exec('BEGIN IMMEDIATE')
      try {
        upsertState.run(STATE_ID, json, bytes, now)
        const latest = latestHistory.get()
        const latestTime = latest ? Date.parse(latest.created_at) : 0
        if (latest && Date.now() - latestTime < HISTORY_INTERVAL_MS) {
          updateHistory.run(json, bytes, latest.id)
        } else {
          insertHistory.run(json, bytes, now)
        }
        pruneHistory.run(HISTORY_LIMIT)

        // Remove deleted or replaced photo bytes from older recovery
        // snapshots too, not only from the current wardrobe state.
        if (staleImages.size > 0) {
          const rows = db.prepare('SELECT id, json FROM state_history').all()
          const updateSnapshot = db.prepare('UPDATE state_history SET json = ?, bytes = ? WHERE id = ?')
          for (const row of rows) {
            const snapshot = JSON.parse(row.json)
            let changed = false
            for (const item of snapshot.wardrobe ?? []) {
              if (staleImages.has(item.image)) {
                item.image = PURGED_IMAGE
                changed = true
              }
            }
            if (!changed) continue
            const snapshotJson = JSON.stringify(snapshot)
            updateSnapshot.run(snapshotJson, Buffer.byteLength(snapshotJson), row.id)
          }
        }

        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }

      if (staleImages.size > 0) {
        try {
          db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
          db.exec('VACUUM')
        } catch {
          // The rows are already gone; physical compaction can wait.
        }
      }

      const row = selectState.get(STATE_ID)
      return {
        state,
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
    async readImage() {
      return null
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

  if (request.method === 'OPTIONS') {
    send(response, 204, {})
    return
  }

  try {
    if (url.pathname === '/api/health') {
      send(response, 200, {
        ok: true,
        backend: USE_NEON ? 'neon' : 'sqlite',
        db: USE_NEON ? 'neon-postgres' : DB_PATH,
        stateId: STATE_ID,
      })
      return
    }

    if (url.pathname === '/api/events' && request.method === 'GET') {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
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

    const imageMatch = /^\/api\/images\/([a-f0-9]{16,64})$/.exec(url.pathname)
    if (imageMatch && request.method === 'GET') {
      const image = await store.readImage(imageMatch[1])
      if (!image) {
        send(response, 404, { error: 'Image not found' })
        return
      }

      const etag = `"${image.id}"`
      if (request.headers['if-none-match'] === etag) {
        response.writeHead(304, {
          ETag: etag,
          'Cache-Control': IMAGE_CACHE_CONTROL,
          'Access-Control-Allow-Origin': '*',
        })
        response.end()
        return
      }

      response.writeHead(200, {
        'Content-Type': image.mime,
        'Content-Length': image.bytes.length,
        'Cache-Control': IMAGE_CACHE_CONTROL,
        ETag: etag,
        'Access-Control-Allow-Origin': '*',
      })
      response.end(image.bytes)
      return
    }

    if (url.pathname === '/api/state' && request.method === 'GET') {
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
      const body = await readBody(request)
      let parsed
      try {
        parsed = JSON.parse(body)
      } catch {
        send(response, 400, { error: 'Body must be JSON.' })
        return
      }
      if (!isAppState(parsed)) {
        send(response, 400, { error: 'Body does not look like wardrobe state.' })
        return
      }

      const result = await store.writeState(parsed)
      broadcastRevision({ revision: result.revision, updatedAt: result.updatedAt })
      send(response, 200, result)
      return
    }

    if (url.pathname === '/api/history' && request.method === 'GET') {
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
      send(response, 500, { error: error instanceof Error ? error.message : 'Storage error' })
    }
  }
})

async function start() {
  if (USE_NEON) {
    const directPool = new Pool(poolOptions(DATABASE_URL_DIRECT, 2))
    try {
      await applySchema(directPool)
    } finally {
      await directPool.end().catch(() => {})
    }

    store = createNeonStore(new Pool(poolOptions(DATABASE_URL, 8)), { stateId: STATE_ID })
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
