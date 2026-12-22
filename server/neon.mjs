import pg from 'pg'
import {
  collectImageIds,
  extractWebpDimensions,
  hashImageBytes,
  parseDataUrl,
} from './images.mjs'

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
  kind text,
  label text,
  source_url text,
  page_url text,
  credit text,
  width integer,
  height integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE aurelle_images ADD COLUMN IF NOT EXISTS kind text;
ALTER TABLE aurelle_images ADD COLUMN IF NOT EXISTS label text;
ALTER TABLE aurelle_images ADD COLUMN IF NOT EXISTS source_url text;
ALTER TABLE aurelle_images ADD COLUMN IF NOT EXISTS page_url text;
ALTER TABLE aurelle_images ADD COLUMN IF NOT EXISTS credit text;
ALTER TABLE aurelle_images ADD COLUMN IF NOT EXISTS width integer;
ALTER TABLE aurelle_images ADD COLUMN IF NOT EXISTS height integer;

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

/**
 * Creates a pg Pool with an idle-client error listener. Neon's pooler can drop
 * idle connections (ECONNRESET); without this listener pg re-emits the error as
 * an uncaught exception and crashes the API process. pg removes and replaces
 * the failed idle client automatically.
 */
export function createPool(connectionString, max = 8) {
  const pool = new Pool(poolOptions(connectionString, max))
  pool.on('error', (error) => {
    console.warn('[neon] idle database connection error:', error?.message ?? error)
  })
  return pool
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

/**
 * Accepts either `{ state, expectedRevision }` or a bare `AppState` payload
 * (used by legacy callers and `navigator.sendBeacon`).
 */
export function parseStateWriteBody(body) {
  if (body && typeof body === 'object' && 'state' in body && isAppState(body.state)) {
    const rawExpected = body.expectedRevision
    const expectedRevision =
      typeof rawExpected === 'number' && Number.isFinite(rawExpected)
        ? rawExpected
        : undefined
    return { state: body.state, expectedRevision }
  }
  if (isAppState(body)) {
    return { state: body, expectedRevision: undefined }
  }
  return null
}

export { collectImageIds }

/**
 * Deletes image bytes that are no longer referenced by any current state
 * (wardrobe items, trips, stays, sightseeing, materials) OR any retained
 * recovery snapshot in `aurelle_state_history`.
 */
async function pruneUnreferencedImages(client) {
  const referenced = new Set()

  const stateRows = await client.query('SELECT data FROM aurelle_state')
  for (const row of stateRows.rows) {
    collectImageIds(row.data, referenced)
  }

  const historyRows = await client.query('SELECT data FROM aurelle_state_history')
  for (const row of historyRows.rows) {
    collectImageIds(row.data, referenced)
  }

  if (referenced.size === 0) {
    await client.query("DELETE FROM aurelle_images WHERE COALESCE(kind, 'upload') = 'upload'")
    return
  }

  await client.query(
    "DELETE FROM aurelle_images WHERE COALESCE(kind, 'upload') = 'upload' AND NOT (id = ANY($1::text[]))",
    [[...referenced]],
  )
}

export async function applySchema(pool) {
  await pool.query(SCHEMA_SQL)
}

export function createNeonStore(pool, options = {}) {
  const stateId = options.stateId ?? DEFAULT_STATE_ID
  const historyLimit = options.historyLimit ?? HISTORY_LIMIT
  const historyIntervalMs = options.historyIntervalMs ?? HISTORY_INTERVAL_MS

  async function ingestDataUrl(client, uploaded, dataUrl, meta = {}) {
    const cached = uploaded.get(dataUrl)
    if (cached) return cached

    const parsed = parseDataUrl(dataUrl)
    if (!parsed) return dataUrl

    const id = hashImageBytes(parsed.bytes)
    const { width, height } = extractWebpDimensions(parsed.bytes)

    await client.query(
      `INSERT INTO aurelle_images (id, mime, bytes, byte_size, kind, label, source_url, width, height)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET
         kind = COALESCE(aurelle_images.kind, EXCLUDED.kind),
         label = COALESCE(aurelle_images.label, EXCLUDED.label),
         source_url = COALESCE(aurelle_images.source_url, EXCLUDED.source_url),
         width = COALESCE(aurelle_images.width, EXCLUDED.width),
         height = COALESCE(aurelle_images.height, EXCLUDED.height)`,
      [
        id,
        parsed.mime,
        parsed.bytes,
        parsed.bytes.length,
        meta.kind ?? 'upload',
        meta.label ?? null,
        meta.sourceUrl ?? null,
        width,
        height,
      ],
    )

    const url = `/api/images/${id}`
    uploaded.set(dataUrl, url)
    return url
  }

  async function prepareState(state, client = pool) {
    const uploaded = new Map()
    let next = state

    if (Array.isArray(state?.wardrobe)) {
      const wardrobe = [...state.wardrobe]
      let changed = false

      for (let index = 0; index < wardrobe.length; index += 1) {
        const item = wardrobe[index]
        const image = item?.image
        if (typeof image !== 'string' || !image.startsWith('data:image/')) continue

        const url = await ingestDataUrl(client, uploaded, image, {
          kind: 'upload',
          label: item.name || item.id || null,
          sourceUrl: item.imageUrl || null,
        })
        if (url !== image) {
          wardrobe[index] = { ...item, image: url }
          changed = true
        }
      }

      if (changed) next = { ...next, wardrobe }
    }

    return next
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
    async writeState(state, options = {}) {
      const client = await pool.connect()

      try {
        await client.query('BEGIN')
        // Serialise writers so a prune cannot race an image that a concurrent
        // save has inserted but not yet referenced from its state row.
        await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [728198412])

        const expectedRevision = options?.expectedRevision
        if (typeof expectedRevision === 'number' && Number.isFinite(expectedRevision)) {
          const current = await client.query(
            'SELECT revision, updated_at FROM aurelle_state WHERE id = $1',
            [stateId],
          )
          const currentRow = current.rows[0]
          const currentRevision = currentRow ? Number(currentRow.revision) : 0
          if (currentRevision !== expectedRevision) {
            await client.query('ROLLBACK')
            return {
              conflict: true,
              revision: currentRevision,
              updatedAt: currentRow ? new Date(currentRow.updated_at).toISOString() : null,
              backend: 'neon',
            }
          }
        }

        const prepared = await prepareState(state, client)
        const json = JSON.stringify(prepared)
        const bytes = Buffer.byteLength(json)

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

        await pruneUnreferencedImages(client)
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
    async listImages(kind) {
      const { rows } = kind
        ? await pool.query(
            `SELECT id, mime, byte_size, kind, width, height, created_at
             FROM aurelle_images WHERE kind = $1 ORDER BY created_at DESC`,
            [kind],
          )
        : await pool.query(
            `SELECT id, mime, byte_size, kind, width, height, created_at
             FROM aurelle_images ORDER BY created_at DESC`,
          )
      return rows.map((row) => ({
        id: row.id,
        url: `/api/images/${row.id}`,
        mime: row.mime,
        byteSize: row.byte_size,
        kind: row.kind ?? null,
        width: row.width ?? null,
        height: row.height ?? null,
        createdAt: new Date(row.created_at).toISOString(),
      }))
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
    const direct = createPool(process.env.DATABASE_URL_UNPOOLED || connectionString, 2)
    try {
      await applySchema(direct)
    } finally {
      await direct.end().catch(() => {})
    }

    return createNeonStore(createPool(connectionString, 8))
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
