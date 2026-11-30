import { createInitialState, INITIAL_TRIP, TRIP_SEED_VERSION } from '../data/initialTrip'
import { DEFAULT_PREFERENCES } from '../data/categories'
import { SEEDED_WARDROBE, WARDROBE_SEED_VERSION } from '../data/seedWardrobe'
import type { AppState } from '../types'

const DB_NAME = 'aurelle-wardrobe'
const DB_VERSION = 1
const STORE_NAME = 'app-state'
const STATE_KEY = 'main'
const FALLBACK_KEY = 'aurelle-wardrobe-state-v1'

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
    wardrobe,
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

export async function loadState(): Promise<AppState> {
  try {
    const database = await openDatabase()
    const state = await new Promise<unknown>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly')
      const request = transaction.objectStore(STORE_NAME).get(STATE_KEY)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    database.close()
    const normalized = normalizeState(state)
    if (normalized) return normalized
  } catch {
    // Fall through to the small local-storage backup.
  }

  try {
    const fallback = localStorage.getItem(FALLBACK_KEY)
    if (fallback) {
      return normalizeState(JSON.parse(fallback)) ?? createInitialState()
    }
  } catch {
    // The in-memory app still works if local storage is blocked.
  }

  return createInitialState()
}

export async function saveState(state: AppState): Promise<'indexeddb' | 'localstorage'> {
  let savedToIndexedDb = false

  try {
    const database = await openDatabase()
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).put(state, STATE_KEY)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
    database.close()
    savedToIndexedDb = true
  } catch {
    savedToIndexedDb = false
  }

  if (savedToIndexedDb) return 'indexeddb'

  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(state))
    return 'localstorage'
  } catch {
    throw new Error('Your changes could not be saved.')
  }
}
