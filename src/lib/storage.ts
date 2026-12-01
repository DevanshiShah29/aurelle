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
const SERVER_READ_TIMEOUT_MS = 2500
const SERVER_WRITE_TIMEOUT_MS = 8000

type SaveTarget = 'sqlite' | 'indexeddb' | 'localstorage'

interface StoredState {
  state: AppState
  updatedAt: number
}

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
    return { state: normalized, updatedAt: toTimestamp(result.meta) }
  } catch {
    return null
  }
}

async function writeLocalState(state: AppState, updatedAt: number): Promise<boolean> {
  try {
    const database = await openDatabase()
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      const store = transaction.objectStore(STORE_NAME)
      store.put(state, STATE_KEY)
      store.put(new Date(updatedAt).toISOString(), META_KEY)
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

async function readServerState(): Promise<StoredState | null> {
  try {
    const response = await fetch(SERVER_STATE_PATH, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(SERVER_READ_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const payload = (await response.json()) as { state?: unknown; updatedAt?: string | null }
    const normalized = normalizeState(payload.state)
    if (!normalized) return null
    return { state: normalized, updatedAt: toTimestamp(payload.updatedAt) }
  } catch {
    return null
  }
}

async function writeServerState(state: AppState): Promise<boolean> {
  try {
    const response = await fetch(SERVER_STATE_PATH, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
      signal: AbortSignal.timeout(SERVER_WRITE_TIMEOUT_MS),
    })
    return response.ok
  } catch {
    return false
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
  // The SQLite-backed API is the durable copy; IndexedDB is the fast local
  // cache used when the API is unavailable (static hosting, offline). Whichever
  // copy was written most recently wins so offline edits are never discarded.
  const [server, local] = await Promise.all([readServerState(), readLocalState()])

  if (server && (!local || server.updatedAt >= local.updatedAt)) {
    void writeLocalState(server.state, server.updatedAt || Date.now())
    return server.state
  }

  if (local) {
    // This browser has newer (or the only) data: mirror it to the database.
    if (!server || local.updatedAt > server.updatedAt) {
      void writeServerState(local.state)
    }
    if (local.updatedAt) void writeLocalState(local.state, local.updatedAt)
    return local.state
  }

  if (server) return server.state

  const fallback = readFallbackState()
  if (fallback) {
    void writeServerState(fallback)
    void writeLocalState(fallback, Date.now())
    return fallback
  }

  const initial = createInitialState()
  void writeServerState(initial)
  return initial
}

export async function saveState(state: AppState): Promise<SaveTarget> {
  const updatedAt = Date.now()
  const [localOk, serverOk] = await Promise.all([
    writeLocalState(state, updatedAt),
    writeServerState(state),
  ])

  if (serverOk) return 'sqlite'
  if (localOk) return 'indexeddb'

  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(state))
    return 'localstorage'
  } catch {
    throw new Error('Your changes could not be saved.')
  }
}

let pendingState: AppState | null = null
let pendingTimer: number | null = null
let flushing: Promise<void> | null = null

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

export function flushStateQueue(): Promise<void> {
  if (flushing) return flushing
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer)
    pendingTimer = null
  }

  flushing = (async () => {
    while (pendingState) {
      const next = pendingState
      pendingState = null
      try {
        await saveState(next)
      } catch {
        // Keep going: the local copy may still have been written.
      }
    }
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

  void writeLocalState(next, Date.now())

  try {
    const body = new Blob([JSON.stringify(next)], { type: 'application/json' })
    navigator.sendBeacon?.(SERVER_STATE_PATH, body)
  } catch {
    // The next load reconciles from IndexedDB.
  }
}
