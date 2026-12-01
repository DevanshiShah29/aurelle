import { createInitialState, INITIAL_TRIP, TRIP_SEED_VERSION } from '../data/initialTrip'
import { DEFAULT_PREFERENCES } from '../data/categories'
import { SEEDED_WARDROBE, WARDROBE_SEED_VERSION } from '../data/seedWardrobe'
import { withDefaultOwnership } from './ownership'
import type { AppState } from '../types'

const DB_NAME = 'aurelle-wardrobe'
const DB_VERSION = 1
const STORE_NAME = 'app-state'
const STATE_KEY = 'main'
const META_KEY = 'main:updatedAt'
const FALLBACK_KEY = 'aurelle-wardrobe-state-v1'
const SERVER_STATE_PATH = '/api/state'
const SERVER_EVENTS_PATH = '/api/events'
const SERVER_READ_TIMEOUT_MS = 12_000
const SERVER_WRITE_TIMEOUT_MS = 60_000

type SaveTarget = 'neon' | 'sqlite' | 'indexeddb' | 'localstorage'
type ServerBackend = 'neon' | 'sqlite'

export interface SaveResult {
  target: SaveTarget
  /** The exact state that was persisted, with inline photos replaced by hosted URLs. */
  state: AppState
}

interface StoredState {
  state: AppState
  updatedAt: number
  /** True only when the cache holds edits that never reached the database. */
  dirty?: boolean
}

interface ServerSnapshot extends StoredState {
  revision: number
  backend: ServerBackend
}

interface ServerWriteResult extends ServerSnapshot {
  bytes: number
}

/** The newest revision this tab has loaded or written; used to ignore our own SSE echoes. */
let lastServerRevision = 0

function toTimestamp(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open storage'))
  })
}

function normalizeState(value: unknown): AppState | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Partial<AppState>
  if (!Array.isArray(candidate.trips) || !Array.isArray(candidate.wardrobe)) return null

  let wardrobe = candidate.wardrobe
  let seedVersion = typeof candidate.seedVersion === 'number' ? candidate.seedVersion : 0

  if (seedVersion < WARDROBE_SEED_VERSION) {
    const existingById = new Map(wardrobe.map((item) => [item.id, item]))
    const seedIds = new Set(SEEDED_WARDROBE.map((item) => item.id))
    const usedIds = new Set(wardrobe.map((item) => item.id))

    // A bundled piece points at a file shipped with the app; a personal piece
    // points at an uploaded/pasted image. Only bundled images are safe to
    // refresh — personal pieces must never be overwritten by a seed refresh.
    const isBundledImage = (image: unknown): image is string =>
      typeof image === 'string' && image.startsWith('/wardrobe/')

    const reserveId = (base: string) => {
      let candidate = base
      let suffix = 1
      while (usedIds.has(candidate)) {
        candidate = `${base}-${suffix}`
        suffix += 1
      }
      usedIds.add(candidate)
      return candidate
    }

    // Keep personal edits on curated pieces and refresh their bundled images.
    // If a seed id is already owned by a personal piece (e.g. an image-URL
    // upload that was auto-numbered before this seed existed), keep that piece
    // intact and give the curated piece a fresh, non-colliding id instead.
    const curated = SEEDED_WARDROBE.map((seed) => {
      const existing = existingById.get(seed.id)
      if (!existing) {
        usedIds.add(seed.id)
        return { ...seed }
      }

      if (!isBundledImage(existing.image)) {
        return { ...seed, id: reserveId(seed.id) }
      }

      const next = { ...existing, image: seed.image }
      if (seed.id === 'D2' && (existing.notes ?? '').includes('midi skirt')) {
        next.notes = seed.notes
      }
      return next
    })

    // Preserve every non-bundled (personal) piece, including collisions that
    // were renumbered above.
    const extras = wardrobe.filter(
      (item) => !seedIds.has(item.id) || !isBundledImage(item.image),
    )
    wardrobe = [...curated, ...extras]
    seedVersion = WARDROBE_SEED_VERSION
  }

  let trips = candidate.trips
  let tripSeedVersion =
    typeof candidate.tripSeedVersion === 'number' ? candidate.tripSeedVersion : 0

  if (tripSeedVersion < TRIP_SEED_VERSION) {
    // Refresh the bundled Uttarakhand itinerary (route, scenes and stops) while
    // keeping outfit selections — day IDs are stable across seed versions.
    trips = trips.map((trip) => (trip.id === INITIAL_TRIP.id ? { ...INITIAL_TRIP } : trip))
    tripSeedVersion = TRIP_SEED_VERSION
  }

  return {
    version: 1,
    seedVersion,
    tripSeedVersion,
    // Existing pieces were all real clothes, so anything saved before the
    // ownership field existed becomes explicitly owned on the next load.
    wardrobe: wardrobe.map(withDefaultOwnership),
    trips,
    activeTripId:
      candidate.activeTripId && trips.some((trip) => trip.id === candidate.activeTripId)
        ? candidate.activeTripId
        : (trips[0]?.id ?? null),
    selections: candidate.selections && typeof candidate.selections === 'object' ? candidate.selections : {},
    preferences:
      Array.isArray(candidate.preferences) && candidate.preferences.length > 0
        ? candidate.preferences
        : [...DEFAULT_PREFERENCES],
  }
}

async function readLocalState(): Promise<StoredState | null> {
  try {
    const database = await openDatabase()
    const result = await new Promise<{ raw: unknown; meta: unknown }>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly')
      const store = transaction.objectStore(STORE_NAME)
      const stateRequest = store.get(STATE_KEY)
      const metaRequest = store.get(META_KEY)
      transaction.oncomplete = () => resolve({ raw: stateRequest.result, meta: metaRequest.result })
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
    database.close()

    const normalized = normalizeState(result.raw)
    if (!normalized) return null

    // Older caches stored the timestamp as a bare ISO string. Treat those as
    // synced mirrors, not as unsaved offline edits.
    let updatedAt = 0
    let dirty = false
    if (typeof result.meta === 'string') {
      updatedAt = toTimestamp(result.meta)
    } else if (result.meta && typeof result.meta === 'object') {
      const meta = result.meta as { updatedAt?: unknown; dirty?: unknown }
      updatedAt = toTimestamp(meta.updatedAt)
      dirty = meta.dirty === true
    }

    return { state: normalized, updatedAt, dirty }
  } catch {
    return null
  }
}

async function writeLocalState(state: AppState, updatedAt: number, dirty = false): Promise<boolean> {
  try {
    const database = await openDatabase()
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      const store = transaction.objectStore(STORE_NAME)
      store.put(state, STATE_KEY)
      store.put(
        { updatedAt: new Date(updatedAt).toISOString(), dirty },
        META_KEY,
      )
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
    database.close()
    return true
  } catch {
    return false
  }
}

function serverBackend(value: unknown): ServerBackend {
  return value === 'neon' ? 'neon' : 'sqlite'
}

async function readServerState(): Promise<ServerSnapshot | null> {
  try {
    const response = await fetch(SERVER_STATE_PATH, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(SERVER_READ_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const payload = (await response.json()) as {
      state?: unknown
      revision?: number
      updatedAt?: string | null
      backend?: string
    }
    const normalized = normalizeState(payload.state)
    if (!normalized) return null

    const revision = Number(payload.revision) || 0
    lastServerRevision = Math.max(lastServerRevision, revision)

    return {
      state: normalized,
      updatedAt: toTimestamp(payload.updatedAt),
      revision,
      backend: serverBackend(payload.backend),
    }
  } catch {
    return null
  }
}

async function writeServerState(state: AppState): Promise<ServerWriteResult | null> {
  try {
    const response = await fetch(SERVER_STATE_PATH, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
      signal: AbortSignal.timeout(SERVER_WRITE_TIMEOUT_MS),
    })
    if (!response.ok) return null

    const payload = (await response.json()) as {
      state?: unknown
      revision?: number
      updatedAt?: string
      backend?: string
      bytes?: number
    }
    const normalized = normalizeState(payload.state)
    if (!normalized) return null

    const revision = Number(payload.revision) || 0
    lastServerRevision = Math.max(lastServerRevision, revision)

    return {
      state: normalized,
      revision,
      updatedAt: toTimestamp(payload.updatedAt) || Date.now(),
      backend: serverBackend(payload.backend),
      bytes: Number(payload.bytes) || 0,
    }
  } catch {
    return null
  }
}

function readFallbackState(): AppState | null {
  try {
    const fallback = localStorage.getItem(FALLBACK_KEY)
    return fallback ? normalizeState(JSON.parse(fallback)) : null
  } catch {
    return null
  }
}

export async function loadState(): Promise<AppState> {
  // The Neon-backed API is the durable copy; IndexedDB is the fast local cache
  // used when the API is unavailable (static hosting, offline). Whichever copy
  // was written most recently wins so offline edits are never discarded.
  const [server, local] = await Promise.all([readServerState(), readLocalState()])

  // The database wins whenever it has a state. A local cache only overrides it
  // when it holds explicit unsaved edits (for example edits made while Neon was
  // unreachable), never merely because its timestamp looks newer.
  if (server && (!local || !local.dirty || server.updatedAt >= local.updatedAt)) {
    void writeLocalState(server.state, server.updatedAt || Date.now(), false)
    return server.state
  }

  if (local) {
    if (!server || local.dirty) {
      const saved = await writeServerState(local.state)
      if (saved) {
        void writeLocalState(saved.state, saved.updatedAt || Date.now(), false)
        return saved.state
      }
    }
    if (local.updatedAt) void writeLocalState(local.state, local.updatedAt, local.dirty)
    return local.state
  }

  const fallback = readFallbackState()
  if (fallback) {
    const saved = await writeServerState(fallback)
    void writeLocalState(saved?.state ?? fallback, saved?.updatedAt ?? Date.now(), !saved)
    return saved?.state ?? fallback
  }

  const initial = createInitialState()
  void writeServerState(initial)
  return initial
}

export async function saveState(state: AppState, options?: { cache?: boolean }): Promise<SaveResult> {
  // Save to Neon first: the server swaps inline data URLs for content-addressed
  // image URLs and returns the compact copy, which the UI can adopt immediately.
  const server = await writeServerState(state)
  if (server) {
    if (options?.cache !== false) {
      void writeLocalState(server.state, server.updatedAt || Date.now(), false)
    }
    return { target: server.backend, state: server.state }
  }

  const updatedAt = Date.now()
  const localOk = await writeLocalState(state, updatedAt, true)
  if (localOk) return { target: 'indexeddb', state }

  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(state))
    return { target: 'localstorage', state }
  } catch {
    throw new Error('Your changes could not be saved.')
  }
}

/**
 * Live updates from the shared database. The server broadcasts state revisions
 * over server-sent events, so a change saved in another tab or device appears
 * here without a reload.
 */
export function subscribeToServerState(onState: (state: AppState) => void): () => void {
  if (typeof EventSource === 'undefined') return () => {}

  const source = new EventSource(SERVER_EVENTS_PATH)
  let fetching = false
  let pendingRevision = 0

  const refresh = async () => {
    if (fetching) return
    fetching = true
    try {
      // A newer revision can arrive while a fetch is in flight; keep reading
      // until this tab has caught up with the highest revision it has seen.
      while (pendingRevision > lastServerRevision) {
        const before = lastServerRevision
        const snapshot = await readServerState()
        if (!snapshot) return
        void writeLocalState(snapshot.state, snapshot.updatedAt || Date.now(), false)
        onState(snapshot.state)
        if (lastServerRevision <= before) return
      }
    } finally {
      fetching = false
    }
  }

  const handler = (event: MessageEvent) => {
    try {
      const payload = JSON.parse(event.data) as { revision?: number }
      const revision = Number(payload.revision)
      if (!Number.isFinite(revision) || revision <= lastServerRevision) return
      pendingRevision = Math.max(pendingRevision, revision)
      void refresh()
    } catch {
      // Ignore malformed events; the next revision will retry.
    }
  }

  source.addEventListener('state', handler as EventListener)
  return () => source.close()
}

let pendingState: AppState | null = null
let pendingTimer: number | null = null
let flushing: Promise<AppState | null> | null = null

export function hasPendingStateSave(): boolean {
  return pendingState !== null || flushing !== null
}

/**
 * Queue a save right after a CRUD action. Writes are coalesced for a few
 * milliseconds and run one at a time, so the newest state is always the one
 * left in the database even when several edits happen quickly.
 */
export function queueStateSave(state: AppState): void {
  pendingState = state
  if (pendingTimer !== null) return
  pendingTimer = window.setTimeout(() => {
    pendingTimer = null
    void flushStateQueue()
  }, 80)
}

export function flushStateQueue(): Promise<AppState | null> {
  if (flushing) return flushing
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer)
    pendingTimer = null
  }

  flushing = (async () => {
    let persisted: AppState | null = null
    while (pendingState) {
      const next = pendingState
      pendingState = null
      try {
        const result = await saveState(next)
        // The hosted copy may rewrite inline photos as URLs; callers use this
        // to adopt the compact state when no newer edit arrived meanwhile.
        persisted = result.state
      } catch {
        // Keep going: the local copy may still have been written.
      }
    }
    return persisted
  })().finally(() => {
    flushing = null
  })

  return flushing
}

/**
 * Best-effort save when the tab is hidden or closed. Large photo data URLs
 * are too big for keepalive/beacon requests, so the local IndexedDB copy gets
 * the fresh timestamp and wins the next time the app loads.
 */
export function flushStateOnExit(): void {
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer)
    pendingTimer = null
  }
  const next = pendingState
  if (!next) return
  pendingState = null

  // This copy never reached the server, so mark it as genuinely unsaved.
  void writeLocalState(next, Date.now(), true)

  try {
    const body = new Blob([JSON.stringify(next)], { type: 'application/json' })
    navigator.sendBeacon?.(SERVER_STATE_PATH, body)
  } catch {
    // The next load reconciles from IndexedDB.
  }
}
