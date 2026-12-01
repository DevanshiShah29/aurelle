import { createServer } from 'node:http'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DB_PATH = process.env.AURELLE_DB ?? path.join(ROOT, 'data', 'aurelle.db')
const PORT = Number(process.env.AURELLE_API_PORT ?? 8787)
const MAX_BODY_BYTES = 100 * 1024 * 1024
const HISTORY_LIMIT = 40
const HISTORY_INTERVAL_MS = 2 * 60 * 1000

mkdirSync(path.dirname(DB_PATH), { recursive: true })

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
  VALUES ('main', ?, ?, 1, ?)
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

function isAppState(value) {
  return (
    value &&
    typeof value === 'object' &&
    Array.isArray(value.wardrobe) &&
    Array.isArray(value.trips) &&
    value.selections &&
    typeof value.selections === 'object'
  )
}

function readState() {
  const row = selectState.get('main')
  if (!row) return null
  return {
    state: JSON.parse(row.json),
    revision: row.revision,
    updatedAt: row.updated_at,
    bytes: Buffer.byteLength(row.json),
  }
}

function writeState(state) {
  const json = JSON.stringify(state)
  const bytes = Buffer.byteLength(json)
  const now = new Date().toISOString()

  db.exec('BEGIN IMMEDIATE')
  try {
    upsertState.run(json, bytes, now)

    // Keep a rolling history of checkpoints so a bad CRUD operation can be
    // recovered. Saves debounce every few hundred milliseconds while typing,
    // so replace the latest checkpoint instead of inserting a new one within
    // the interval.
    const latest = latestHistory.get()
    const latestTime = latest ? Date.parse(latest.created_at) : 0
    if (latest && Date.now() - latestTime < HISTORY_INTERVAL_MS) {
      updateHistory.run(json, bytes, latest.id)
    } else {
      insertHistory.run(json, bytes, now)
    }
    pruneHistory.run(HISTORY_LIMIT)

    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  const row = selectState.get('main')
  return { revision: row.revision, updatedAt: row.updated_at, bytes }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost')

  if (request.method === 'OPTIONS') {
    send(response, 204, {})
    return
  }

  try {
    if (url.pathname === '/api/health') {
      send(response, 200, { ok: true, db: DB_PATH })
      return
    }

    if (url.pathname === '/api/state' && request.method === 'GET') {
      const current = readState()
      if (!current) {
        send(response, 200, { state: null, revision: 0, updatedAt: null })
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
      send(response, 200, writeState(parsed))
      return
    }

    if (url.pathname === '/api/history' && request.method === 'GET') {
      const limit = Math.min(Number(url.searchParams.get('limit') ?? 10) || 10, 40)
      const rows = listHistory.all(limit)
      send(response, 200, {
        history: rows.map((row) => ({
          id: row.id,
          bytes: row.bytes,
          createdAt: row.created_at,
        })),
      })
      return
    }

    send(response, 404, { error: 'Not found' })
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      ('code' in error && (error.code === 'ECONNRESET' || error.code === 'ERR_STREAM_PREMATURE_CLOSE'))
    ) {
      return
    }
    console.error('[api]', error)
    if (!response.headersSent) {
      send(response, 500, { error: error instanceof Error ? error.message : 'Storage error' })
    }
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[api] wardrobe database ready at ${DB_PATH}`)
  console.log(`[api] listening on http://127.0.0.1:${PORT}`)
})

function shutdown() {
  server.close(() => {
    db.close()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
