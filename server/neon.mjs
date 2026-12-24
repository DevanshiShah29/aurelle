import pg from 'pg'
import {
  collectImageIds,
  extractWebpDimensions,
  hasValidWardrobeImages,
  hashImageBytes,
  isAllowedImageMime,
  parseDataUrl,
} from './images.mjs'
import { LANDING_ID, LANDING_URL_PREFIX } from './landing.mjs'

const { Pool } = pg

export const DEFAULT_STATE_ID = 'main'
export const HISTORY_LIMIT = 40
export const HISTORY_INTERVAL_MS = 2 * 60 * 1000
export const HISTORY_REFRESH_MS = 60 * 1000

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
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE aurelle_state_history
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS aurelle_state_history_state_created_idx
  ON aurelle_state_history (state_id, created_at DESC);

CREATE INDEX IF NOT EXISTS aurelle_state_history_state_id_idx
  ON aurelle_state_history (state_id, id DESC);

CREATE TABLE IF NOT EXISTS aurelle_landing (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  revision bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS aurelle_landing_images (
  id text PRIMARY KEY,
  mime text NOT NULL,
  bytes bytea NOT NULL,
  byte_size integer NOT NULL,
  label text,
  width integer,
  height integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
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
  if (
    body &&
    typeof body === 'object' &&
    'state' in body &&
    isAppState(body.state) &&
    hasValidWardrobeImages(body.state)
  ) {
    const rawExpected = body.expectedRevision
    const expectedRevision =
      typeof rawExpected === 'number' && Number.isFinite(rawExpected)
        ? rawExpected
        : undefined
    return { state: body.state, expectedRevision }
  }
  if (isAppState(body) && hasValidWardrobeImages(body)) {
    return { state: body, expectedRevision: undefined }
  }
  return null
}

export { collectImageIds }

/**
 * Deletes image bytes that are no longer referenced by any current state
 * (wardrobe items, trips, stays, sightseeing, materials) OR any retained
 * recovery snapshot in `aurelle_state_history`. Runs entirely inside
 * Postgres so the full state/history JSON never crosses the connection.
 */
async function pruneUnreferencedImages(client, imageCache) {
  const { rows } = await client.query(
    `WITH refs AS (
       SELECT DISTINCT m[1] AS id
       FROM (
         SELECT regexp_matches(data::text, '/api/images/([a-f0-9]{16,64})', 'g') AS m
         FROM aurelle_state
         UNION ALL
         SELECT regexp_matches(data::text, '/api/images/([a-f0-9]{16,64})', 'g') AS m
         FROM aurelle_state_history
       ) AS found
     )
     DELETE FROM aurelle_images
     WHERE COALESCE(kind, 'upload') = 'upload'
       AND NOT EXISTS (SELECT 1 FROM refs WHERE refs.id = aurelle_images.id)
     RETURNING id`,
  )
  for (const row of rows) imageCache?.delete(row.id)
}

/**
 * Small content-addressed image cache. Image IDs are SHA-256 hashes of the
 * exact stored bytes and URLs are immutable, so a cached entry can never go
 * stale. This keeps warm server / serverless instances from re-reading the
 * same photos from Postgres on every request.
 */
export function createImageCache(maxBytes = 24 * 1024 * 1024) {
  const entries = new Map()
  let totalBytes = 0

  return {
    get(id) {
      const entry = entries.get(id)
      if (!entry) return null
      // Refresh LRU order.
      entries.delete(id)
      entries.set(id, entry)
      return entry
    },
    delete(id) {
      const existing = entries.get(id)
      if (!existing) return
      totalBytes -= existing.bytes.length
      entries.delete(id)
    },
    set(id, image) {
      const size = image?.bytes?.length ?? 0
      if (!size || size > maxBytes) return
      const existing = entries.get(id)
      if (existing) {
        totalBytes -= existing.bytes.length
        entries.delete(id)
      }
      entries.set(id, image)
      totalBytes += size
      for (const [key, entry] of entries) {
        if (totalBytes <= maxBytes) break
        entries.delete(key)
        totalBytes -= entry.bytes.length
      }
    },
  }
}

export async function applySchema(pool) {
  await pool.query(SCHEMA_SQL)
}

export function createNeonStore(pool, options = {}) {
  const stateId = options.stateId ?? DEFAULT_STATE_ID
  const historyLimit = options.historyLimit ?? HISTORY_LIMIT
  const historyIntervalMs = options.historyIntervalMs ?? HISTORY_INTERVAL_MS
  const historyRefreshMs = options.historyRefreshMs ?? HISTORY_REFRESH_MS
  const imageCache = createImageCache(options.imageCacheBytes ?? 24 * 1024 * 1024)
  const landingImageCache = createImageCache(options.imageCacheBytes ?? 24 * 1024 * 1024)

  async function prepareState(state, client = pool) {
    if (!Array.isArray(state?.wardrobe)) return state

    const uploads = new Map()
    const wardrobe = [...state.wardrobe]
    let changed = false

    for (let index = 0; index < wardrobe.length; index += 1) {
      const item = wardrobe[index]
      const image = item?.image
      if (typeof image !== 'string' || !image.startsWith('data:image/')) continue

      let upload = uploads.get(image)
      if (!upload) {
        const parsed = parseDataUrl(image)
        if (!parsed || !isAllowedImageMime(parsed.mime)) continue
        const id = hashImageBytes(parsed.bytes)
        const { width, height } = extractWebpDimensions(parsed.bytes)
        upload = {
          id,
          mime: parsed.mime,
          bytes: parsed.bytes,
          label: item.name || item.id || null,
          sourceUrl: item.imageUrl || null,
          width,
          height,
        }
        uploads.set(image, upload)
      }

      const url = `/api/images/${upload.id}`
      if (image !== url) {
        wardrobe[index] = { ...item, image: url }
        changed = true
      }
    }

    if (uploads.size > 0) {
      // Deduplicate identical bytes and insert every new upload in one round
      // trip instead of one query per photo.
      const byId = new Map()
      for (const upload of uploads.values()) {
        if (!byId.has(upload.id)) byId.set(upload.id, upload)
      }
      const rows = [...byId.values()]
      const chunkSize = 200
      for (let offset = 0; offset < rows.length; offset += chunkSize) {
        const chunk = rows.slice(offset, offset + chunkSize)
        const params = []
        const placeholders = chunk.map((upload) => {
          const base = params.length
          params.push(
            upload.id,
            upload.mime,
            upload.bytes,
            upload.bytes.length,
            'upload',
            upload.label,
            upload.sourceUrl,
            upload.width,
            upload.height,
          )
          return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9})`
        })
        await client.query(
          `INSERT INTO aurelle_images (id, mime, bytes, byte_size, kind, label, source_url, width, height)
           VALUES ${placeholders.join(', ')}
           ON CONFLICT (id) DO UPDATE SET
             kind = COALESCE(aurelle_images.kind, EXCLUDED.kind),
             label = COALESCE(aurelle_images.label, EXCLUDED.label),
             source_url = COALESCE(aurelle_images.source_url, EXCLUDED.source_url),
             width = COALESCE(aurelle_images.width, EXCLUDED.width),
             height = COALESCE(aurelle_images.height, EXCLUDED.height)`,
          params,
        )
      }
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
    async writeState(state, options = {}) {
      const client = await pool.connect()

      try {
        await client.query('BEGIN')
        // Serialise writers so a prune cannot race an image that a concurrent
        // save has inserted but not yet referenced from its state row.
        await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [728198412])

        // Also fetch the image references from the currently stored state in
        // SQL so we can tell whether this write could have orphaned an upload.
        const current = await client.query(
          `SELECT revision, updated_at,
                  ARRAY(
                    SELECT DISTINCT m[1]
                    FROM regexp_matches(data::text, '/api/images/([a-f0-9]{16,64})', 'g') AS m
                  ) AS image_ids
           FROM aurelle_state
           WHERE id = $1`,
          [stateId],
        )
        const currentRow = current.rows[0]
        const currentRevision = currentRow ? Number(currentRow.revision) : 0
        const expectedRevision = options?.expectedRevision
        if (
          typeof expectedRevision === 'number' &&
          Number.isFinite(expectedRevision) &&
          currentRevision !== expectedRevision
        ) {
          await client.query('ROLLBACK')
          return {
            conflict: true,
            revision: currentRevision,
            updatedAt: currentRow ? new Date(currentRow.updated_at).toISOString() : null,
            backend: 'neon',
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
           RETURNING revision, updated_at`,
          [stateId, json],
        )
        const row = rows[0]

        // History is a recovery snapshot: insert a new snapshot at most once
        // per interval, and refresh the current snapshot at most once per
        // refresh window so recovery never lags far behind active editing
        // without rewriting history on every single save.
        let historyPruned = false
        const latest = await client.query(
          'SELECT id, created_at, updated_at FROM aurelle_state_history WHERE state_id = $1 ORDER BY id DESC LIMIT 1',
          [stateId],
        )
        const latestRow = latest.rows[0]
        const now = Date.now()
        const latestTime = latestRow ? new Date(latestRow.created_at).getTime() : 0
        const refreshedTime = latestRow ? new Date(latestRow.updated_at).getTime() : 0
        if (!latestRow || now - latestTime >= historyIntervalMs) {
          await client.query(
            'INSERT INTO aurelle_state_history (state_id, data) VALUES ($1, $2::jsonb)',
            [stateId, json],
          )
          const trimmed = await client.query(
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
          historyPruned = (trimmed.rowCount ?? 0) > 0
        } else if (now - refreshedTime >= historyRefreshMs) {
          await client.query(
            'UPDATE aurelle_state_history SET data = $1::jsonb, updated_at = now() WHERE id = $2',
            [json, latestRow.id],
          )
        }

        // Prune orphaned uploads only when something could actually have been
        // orphaned: an existing image reference disappeared from the state, or
        // an old history snapshot holding a reference was just trimmed.
        const newImageIds = collectImageIds(prepared)
        const previousImageIds = currentRow?.image_ids ?? []
        const droppedReference =
          !currentRow || previousImageIds.some((id) => !newImageIds.has(id))
        if (droppedReference || historyPruned) {
          await pruneUnreferencedImages(client, imageCache)
        }

        await client.query('COMMIT')

        // Only echo the full state back when the server rewrote something
        // (inline photos converted to stable URLs). Otherwise the client
        // already holds the exact state, so skip the 100+ kB response body.
        return {
          ...(prepared !== state ? { state: prepared } : {}),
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
        `SELECT id, octet_length(data::text) AS bytes, created_at
         FROM aurelle_state_history
         WHERE state_id = $1
         ORDER BY id DESC
         LIMIT $2`,
        [stateId, limit],
      )
      return rows.map((row) => ({
        id: row.id,
        bytes: Number(row.bytes),
        createdAt: new Date(row.created_at).toISOString(),
      }))
    },
    async readImage(id) {
      const cached = imageCache.get(id)
      if (cached) return cached
      const { rows } = await pool.query(
        'SELECT id, mime, bytes FROM aurelle_images WHERE id = $1',
        [id],
      )
      if (!rows[0]) return null
      const image = { id: rows[0].id, mime: rows[0].mime, bytes: rows[0].bytes }
      imageCache.set(id, image)
      return image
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

    /* ---- Public landing-page CMS ----------------------------------------- */

    async readLanding() {
      const { rows } = await pool.query(
        'SELECT data, revision, updated_at FROM aurelle_landing WHERE id = $1',
        [LANDING_ID],
      )
      const row = rows[0]
      if (!row) return null
      return {
        content: row.data,
        revision: Number(row.revision),
        updatedAt: new Date(row.updated_at).toISOString(),
        backend: 'neon',
      }
    },

    async writeLanding(content, options = {}) {
      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [728198413])

        const current = await client.query(
          'SELECT revision, updated_at FROM aurelle_landing WHERE id = $1',
          [LANDING_ID],
        )
        const currentRow = current.rows[0]
        const currentRevision = currentRow ? Number(currentRow.revision) : 0
        const expectedRevision = options?.expectedRevision
        if (
          typeof expectedRevision === 'number' &&
          Number.isFinite(expectedRevision) &&
          currentRevision !== expectedRevision
        ) {
          await client.query('ROLLBACK')
          return {
            conflict: true,
            revision: currentRevision,
            updatedAt: currentRow ? new Date(currentRow.updated_at).toISOString() : null,
            backend: 'neon',
          }
        }

        const json = JSON.stringify(content)
        const { rows } = await client.query(
          `INSERT INTO aurelle_landing (id, data, revision, updated_at)
           VALUES ($1, $2::jsonb, 1, now())
           ON CONFLICT (id) DO UPDATE SET
             data = EXCLUDED.data,
             revision = aurelle_landing.revision + 1,
             updated_at = now()
           RETURNING revision, updated_at`,
          [LANDING_ID, json],
        )

        await client.query('COMMIT')
        return {
          content,
          revision: Number(rows[0].revision),
          updatedAt: new Date(rows[0].updated_at).toISOString(),
          bytes: Buffer.byteLength(json),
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

    async saveLandingImage(image) {
      const { rows } = await pool.query(
        `INSERT INTO aurelle_landing_images (id, mime, bytes, byte_size, label, width, height)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           label = COALESCE(aurelle_landing_images.label, EXCLUDED.label)
         RETURNING id, mime, byte_size, label, width, height, created_at`,
        [
          image.id,
          image.mime,
          image.bytes,
          image.byteSize,
          image.label ?? null,
          image.width ?? null,
          image.height ?? null,
        ],
      )
      const row = rows[0]
      return {
        id: row.id,
        url: `${LANDING_URL_PREFIX}${row.id}`,
        mime: row.mime,
        byteSize: row.byte_size,
        label: row.label ?? null,
        width: row.width ?? null,
        height: row.height ?? null,
        createdAt: new Date(row.created_at).toISOString(),
      }
    },

    async readLandingImage(id) {
      const cached = landingImageCache.get(id)
      if (cached) return cached
      const { rows } = await pool.query(
        'SELECT id, mime, bytes FROM aurelle_landing_images WHERE id = $1',
        [id],
      )
      if (!rows[0]) return null
      const image = { id: rows[0].id, mime: rows[0].mime, bytes: rows[0].bytes }
      landingImageCache.set(id, image)
      return image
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
