import { createHash } from 'node:crypto'
import pg from 'pg'

const { Pool } = pg

export const DEFAULT_STATE_ID = 'main'
export const HISTORY_LIMIT = 40
export const HISTORY_INTERVAL_MS = 2 * 60 * 1000

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS aurelle_state (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  writer text,
  revision bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS aurelle_images (
  id text PRIMARY KEY,
  mime text NOT NULL,
  bytes bytea NOT NULL,
  byte_size integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS aurelle_state_history (
  id bigserial PRIMARY KEY,
  state_id text NOT NULL DEFAULT 'main',
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS aurelle_state_history_state_created_idx
  ON aurelle_state_history (state_id, created_at DESC);
`

export function poolOptions(connectionString, max = 8) {
  const url = new URL(connectionString)
  const local = ['localhost', '127.0.0.1', '::1'].includes(url.hostname)
  const sslmode = url.searchParams.get('sslmode')

  // neon env pull includes sslmode/channel_binding parameters that node-postgres
  // warns about. Pass TLS explicitly instead and let pg validate Neon's cert.
  url.searchParams.delete('sslmode')
  url.searchParams.delete('channel_binding')

  return {
    connectionString: url.toString(),
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
    ...(local || sslmode === 'disable' ? {} : { ssl: true }),
  }
}

export function isAppState(value) {
  return (
    value &&
    typeof value === 'object' &&
    Array.isArray(value.wardrobe) &&
    Array.isArray(value.trips) &&
    value.selections &&
    typeof value.selections === 'object'
  )
}

function parseDataUrl(value) {
  const match = /^data:([^;,]+);base64,(.*)$/s.exec(value)
  if (!match) return null
  try {
    return { mime: match[1] || 'application/octet-stream', bytes: Buffer.from(match[2], 'base64') }
  } catch {
    return null
  }
}

export async function applySchema(pool) {
  await pool.query(SCHEMA_SQL)
}

export function createNeonStore(pool, options = {}) {
  const stateId = options.stateId ?? DEFAULT_STATE_ID
  const historyLimit = options.historyLimit ?? HISTORY_LIMIT
  const historyIntervalMs = options.historyIntervalMs ?? HISTORY_INTERVAL_MS

  async function prepareState(state) {
    if (!Array.isArray(state?.wardrobe)) return state

    const wardrobe = [...state.wardrobe]
    const uploaded = new Map()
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
      if (!parsed) continue

      const id = createHash('sha256').update(parsed.bytes).digest('hex')
      await pool.query(
        `INSERT INTO aurelle_images (id, mime, bytes, byte_size)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [id, parsed.mime, parsed.bytes, parsed.bytes.length],
      )

      const url = `/api/images/${id}`
      uploaded.set(image, url)
      wardrobe[index] = { ...item, image: url }
      changed = true
    }

    return changed ? { ...state, wardrobe } : state
  }

  return {
    backend: 'neon',
    async readState() {
      const { rows } = await pool.query(
        'SELECT data, revision, updated_at FROM aurelle_state WHERE id = $1',
        [stateId],
      )
      const row = rows[0]
      if (!row) return null
      return {
        state: row.data,
        revision: Number(row.revision),
        updatedAt: new Date(row.updated_at).toISOString(),
        bytes: Buffer.byteLength(JSON.stringify(row.data)),
        backend: 'neon',
      }
    },
    async readRevision() {
      const { rows } = await pool.query(
        'SELECT revision, updated_at FROM aurelle_state WHERE id = $1',
        [stateId],
      )
      if (!rows[0]) return null
      return {
        revision: Number(rows[0].revision),
        updatedAt: new Date(rows[0].updated_at).toISOString(),
      }
    },
    async writeState(state) {
      const prepared = await prepareState(state)
      const json = JSON.stringify(prepared)
      const bytes = Buffer.byteLength(json)
      const client = await pool.connect()

      try {
        await client.query('BEGIN')

        const { rows } = await client.query(
          `INSERT INTO aurelle_state (id, data, revision, updated_at)
           VALUES ($1, $2::jsonb, 1, now())
           ON CONFLICT (id) DO UPDATE SET
             data = EXCLUDED.data,
             revision = aurelle_state.revision + 1,
             updated_at = now()
           RETURNING data, revision, updated_at`,
          [stateId, json],
        )
        const row = rows[0]

        const latest = await client.query(
          'SELECT id, created_at FROM aurelle_state_history WHERE state_id = $1 ORDER BY id DESC LIMIT 1',
          [stateId],
        )
        const latestRow = latest.rows[0]
        const latestTime = latestRow ? new Date(latestRow.created_at).getTime() : 0
        if (latestRow && Date.now() - latestTime < historyIntervalMs) {
          await client.query(
            'UPDATE aurelle_state_history SET data = $1::jsonb, created_at = now() WHERE id = $2',
            [json, latestRow.id],
          )
        } else {
          await client.query(
            'INSERT INTO aurelle_state_history (state_id, data) VALUES ($1, $2::jsonb)',
            [stateId, json],
          )
        }

        await client.query(
          `DELETE FROM aurelle_state_history
           WHERE state_id = $1
             AND id NOT IN (
               SELECT id FROM aurelle_state_history
               WHERE state_id = $1
               ORDER BY id DESC
               LIMIT $2
             )`,
          [stateId, historyLimit],
        )

        await client.query('COMMIT')

        return {
          state: row.data,
          revision: Number(row.revision),
          updatedAt: new Date(row.updated_at).toISOString(),
          bytes,
          backend: 'neon',
        }
      } catch (error) {
        try {
          await client.query('ROLLBACK')
        } catch {
          // The connection is already unusable; the pool will discard it.
        }
        throw error
      } finally {
        client.release()
      }
    },
    async listHistory(limit) {
      const { rows } = await pool.query(
        'SELECT id, data, created_at FROM aurelle_state_history WHERE state_id = $1 ORDER BY id DESC LIMIT $2',
        [stateId, limit],
      )
      return rows.map((row) => ({
        id: row.id,
        bytes: Buffer.byteLength(JSON.stringify(row.data)),
        createdAt: new Date(row.created_at).toISOString(),
      }))
    },
    async readImage(id) {
      const { rows } = await pool.query(
        'SELECT id, mime, bytes FROM aurelle_images WHERE id = $1',
        [id],
      )
      if (!rows[0]) return null
      return { id: rows[0].id, mime: rows[0].mime, bytes: rows[0].bytes }
    },
    async close() {
      await pool.end()
    },
  }
}

let sharedStorePromise = null

/**
 * Lazy singleton for serverless runtimes (Vercel). The schema is applied once
 * per cold-started function instance, then the store is reused for the
 * lifetime of that instance.
 */
export async function getNeonStore() {
  if (sharedStorePromise) return sharedStorePromise

  const connectionString = process.env.DATABASE_URL?.trim()
  if (!connectionString) throw new Error('DATABASE_URL is not set')

  sharedStorePromise = (async () => {
    const direct = new Pool(poolOptions(process.env.DATABASE_URL_UNPOOLED || connectionString, 2))
    try {
      await applySchema(direct)
    } finally {
      await direct.end().catch(() => {})
    }

    return createNeonStore(new Pool(poolOptions(connectionString, 8)))
  })()

  try {
    return await sharedStorePromise
  } catch (error) {
    sharedStorePromise = null
    throw error
  }
}

export async function readJsonBody(request) {
  if (Buffer.isBuffer(request.body)) return JSON.parse(request.body.toString('utf8'))
  if (request.body instanceof Uint8Array) {
    return JSON.parse(Buffer.from(request.body).toString('utf8'))
  }
  if (request.body && typeof request.body === 'object') return request.body

  if (typeof request.body === 'string') {
    return JSON.parse(request.body)
  }

  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : null
}
