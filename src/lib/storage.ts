import { createInitialState, INITIAL_TRIP, TRIP_SEED_VERSION } from '../data/initialTrip'
import { DEFAULT_PREFERENCES, WARDROBE_TO_SELECTION } from '../data/categories'
import {
  MEDIA_SEED_VERSION,
  SEEDED_MATERIAL_IMAGES,
  SEEDED_SIGHT_IMAGES,
  SEEDED_STAYS,
  SEEDED_WARDROBE_IMAGE_BY_FILE,
  SEEDED_WARDROBE_IMAGE_SET,
} from '../data/mediaManifest'
import { SEEDED_WARDROBE, WARDROBE_SEED_VERSION } from '../data/seedWardrobe'
import { openAurelleDb, STATE_STORE_NAME } from './indexedDb'
import { extractApiImageHash, putOfflineImageBlob } from './imageCache'
import { normalizeAssignments } from './lookAssignments'
import { normalizeLookCollections } from './lookbook'
import { normalizePackedItemIds, pruneEmptySelections } from './packing'
import { withDefaultOwnership } from './ownership'
import type {
  AppState,
  CategorySelection,
  DaySelections,
  SavedLook,
  SelectionCategory,
  WardrobeCategory,
  WardrobeItem,
} from '../types'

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
  /** True when the server held a newer revision (409 Conflict) and the latest copy was fetched instead. */
  conflict?: boolean
}

interface StoredState {
  state: AppState
  updatedAt: number
  /** True only when the cache holds edits that never reached the database. */
  dirty?: boolean
  /** The server revision this local copy was derived from (used for expectedRevision checks). */
  baseRevision?: number
}

interface ServerSnapshot extends StoredState {
  revision: number
  backend: ServerBackend
}

interface ServerWriteResult extends ServerSnapshot {
  bytes: number
}

type ServerWriteOutcome =
  | ({ conflict: false } & ServerWriteResult)
  | { conflict: true; latest: ServerSnapshot }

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

const isSeededWardrobeImage = (image: unknown): image is string =>
  typeof image === 'string' &&
  (image.startsWith('/wardrobe/') || SEEDED_WARDROBE_IMAGE_SET.has(image))

const INDIAN_DRESS_CUES =
  /\b(anarkali|kurta|kurti|saree|sari|lehenga|sharara|gharara|salwar|kameez|patiala|churidar|dupatta|ethnic|indo[- ]?western|bandhani|chikankari|banarasi|kanjeevaram)\b/i

function classifyLegacyDress(item: WardrobeItem): WardrobeCategory {
  if (item.style?.trim().toLowerCase() === 'ethnic') return 'Indian dresses'
  if (INDIAN_DRESS_CUES.test(`${item.name} ${item.notes}`)) return 'Indian dresses'
  return 'Western dresses'
}

function migrateLegacyDresses(wardrobe: WardrobeItem[]): WardrobeItem[] {
  const seedCategoryById = new Map(SEEDED_WARDROBE.map((item) => [item.id, item.category]))
  return wardrobe.map((item) => {
    if ((item.category as string) !== 'Dresses') return item
    const bundled = isSeededWardrobeImage(item.image)
    const nextCategory = bundled
      ? (seedCategoryById.get(item.id) ?? classifyLegacyDress(item))
      : classifyLegacyDress(item)
    return { ...item, category: nextCategory }
  })
}

function migrateLegacyDressSelections(
  rawSelections: Record<string, DaySelections>,
  wardrobe: WardrobeItem[],
): Record<string, DaySelections> {
  const categoryById = new Map(wardrobe.map((item) => [item.id, item.category]))
  let changed = false
  const nextSelections: Record<string, DaySelections> = {}

  for (const [dayId, daySelections] of Object.entries(rawSelections)) {
    const rawDay = daySelections as Record<string, CategorySelection | undefined>
    const legacyDresses = rawDay?.dresses
    if (!legacyDresses) {
      nextSelections[dayId] = daySelections
      continue
    }

    changed = true
    const migratedDay: DaySelections = { ...daySelections }
    delete (migratedDay as Record<string, CategorySelection | undefined>).dresses

    for (const role of ['primary', 'secondary'] as const) {
      const itemId = legacyDresses[role]
      if (!itemId) continue
      const itemCategory = categoryById.get(itemId)
      const targetSlot: SelectionCategory =
        itemCategory === 'Indian dresses'
          ? 'indianDresses'
          : itemCategory === 'Western dresses'
            ? 'westernDresses'
            : itemCategory
              ? WARDROBE_TO_SELECTION[itemCategory]
              : 'westernDresses'
      if (!migratedDay[targetSlot]?.[role]) {
        migratedDay[targetSlot] = { ...(migratedDay[targetSlot] ?? {}), [role]: itemId }
      }
    }

    nextSelections[dayId] = migratedDay
  }

  return changed ? nextSelections : rawSelections
}

const ISO_DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

function normalizeCalendarLooks(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const next: Record<string, string> = {}
  for (const [dateKey, lookId] of Object.entries(value as Record<string, unknown>)) {
    if (ISO_DATE_KEY.test(dateKey) && typeof lookId === 'string' && lookId.trim()) {
      next[dateKey] = lookId
    }
  }
  return next
}

function normalizeState(value: unknown): AppState | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Partial<AppState>
  if (!Array.isArray(candidate.trips) || !Array.isArray(candidate.wardrobe)) return null

  let wardrobe = candidate.wardrobe
  let seedVersion = typeof candidate.seedVersion === 'number' ? candidate.seedVersion : 0
  const presentIds = new Set(wardrobe.map((item) => item.id))
  const removedSet = new Set(
    Array.isArray(candidate.removedItemIds)
      ? candidate.removedItemIds.filter(
          (id): id is string => typeof id === 'string' && !presentIds.has(id),
        )
      : [],
  )

  if (seedVersion < WARDROBE_SEED_VERSION) {
    const existingById = new Map(wardrobe.map((item) => [item.id, item]))
    const seedIds = new Set(SEEDED_WARDROBE.map((item) => item.id))
    const usedIds = new Set(wardrobe.map((item) => item.id))
    // Seed v8 only split `Dresses` into `Indian dresses` / `Western dresses`
    // without adding new items, so missing v7 seeds are user deletions.
    const isUnexpandedDressSplitUpgrade = seedVersion >= 7 && WARDROBE_SEED_VERSION <= 8

    // A seeded piece points at a curated `/api/images/:hash` (or legacy `/wardrobe/`),
    // whereas a personal piece points at an uploaded/pasted image. Only seeded images
    // are safe to refresh — personal pieces must never be overwritten by a seed refresh.
    const isBundledImage = (image: unknown): image is string => isSeededWardrobeImage(image)

    const reserveId = (base: string) => {
      let candidateId = base
      let suffix = 1
      while (usedIds.has(candidateId)) {
        candidateId = `${base}-${suffix}`
        suffix += 1
      }
      usedIds.add(candidateId)
      return candidateId
    }

    // Keep personal edits on curated pieces and refresh their bundled images.
    // Never resurrect pieces the user removed, and never duplicate a curated
    // piece whose photo was replaced in Neon/IndexedDB.
    const curated = SEEDED_WARDROBE.map((seed): WardrobeItem | null => {
      const existing = existingById.get(seed.id)
      if (!existing) {
        if (removedSet.has(seed.id)) return null
        if (isUnexpandedDressSplitUpgrade) {
          removedSet.add(seed.id)
          return null
        }
        usedIds.add(seed.id)
        return { ...seed }
      }

      if (!isBundledImage(existing.image)) {
        if (
          isUnexpandedDressSplitUpgrade ||
          existing.name.trim().toLowerCase() === seed.name.trim().toLowerCase()
        ) {
          return null
        }
        return { ...seed, id: reserveId(seed.id) }
      }

      const next = { ...existing, image: seed.image }
      if (seed.id === 'D2' && (existing.notes ?? '').includes('midi skirt')) {
        next.notes = seed.notes
      }
      return next
    }).filter((item): item is WardrobeItem => item !== null)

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

  const migratedWardrobe = migrateLegacyDresses(wardrobe.map(withDefaultOwnership)).map((item) => {
    const mapped =
      typeof item.image === 'string' ? SEEDED_WARDROBE_IMAGE_BY_FILE[item.image] : undefined
    return mapped ? { ...item, image: mapped } : item
  })
  const rawSelections =
    candidate.selections && typeof candidate.selections === 'object' ? candidate.selections : {}

  const mediaSeedVersion =
    typeof candidate.mediaSeedVersion === 'number' ? candidate.mediaSeedVersion : 0
  const needsMediaSeed = mediaSeedVersion < MEDIA_SEED_VERSION

  return {
    version: 1,
    seedVersion,
    tripSeedVersion,
    mediaSeedVersion: MEDIA_SEED_VERSION,
    // Existing pieces were all real clothes, so anything saved before the
    // ownership field existed becomes explicitly owned on the next load.
    wardrobe: migratedWardrobe,
    ...(removedSet.size > 0 ? { removedItemIds: Array.from(removedSet) } : {}),
    trips,
    activeTripId:
      candidate.activeTripId && trips.some((trip) => trip.id === candidate.activeTripId)
        ? candidate.activeTripId
        : (trips[0]?.id ?? null),
    selections: pruneEmptySelections(migrateLegacyDressSelections(rawSelections, migratedWardrobe)),
    looks: Array.isArray(candidate.looks)
      ? candidate.looks.filter(
          (look): look is SavedLook =>
            Boolean(look) &&
            typeof look === 'object' &&
            typeof look.id === 'string' &&
            typeof look.name === 'string' &&
            Boolean(look.picks) &&
            typeof look.picks === 'object',
        )
      : [],
    lookCollections: normalizeLookCollections(candidate.lookCollections),
    lookAssignments: normalizeAssignments(candidate.lookAssignments),
    calendarLooks: normalizeCalendarLooks(candidate.calendarLooks),
    packedItemIds: normalizePackedItemIds(candidate.packedItemIds, trips, migratedWardrobe),
    preferences:
      Array.isArray(candidate.preferences) && candidate.preferences.length > 0
        ? candidate.preferences
        : [...DEFAULT_PREFERENCES],
    materialImages:
      !needsMediaSeed && candidate.materialImages
        ? candidate.materialImages
        : SEEDED_MATERIAL_IMAGES,
    sightImages:
      !needsMediaSeed && candidate.sightImages
        ? candidate.sightImages
        : SEEDED_SIGHT_IMAGES,
    stays: !needsMediaSeed && candidate.stays ? candidate.stays : SEEDED_STAYS,
  }
}

async function readLocalState(): Promise<StoredState | null> {
  try {
    const database = await openAurelleDb()
    const result = await new Promise<{ raw: unknown; meta: unknown }>((resolve, reject) => {
      const transaction = database.transaction(STATE_STORE_NAME, 'readonly')
      const store = transaction.objectStore(STATE_STORE_NAME)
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
    let baseRevision: number | undefined
    if (typeof result.meta === 'string') {
      updatedAt = toTimestamp(result.meta)
    } else if (result.meta && typeof result.meta === 'object') {
      const meta = result.meta as { updatedAt?: unknown; dirty?: unknown; baseRevision?: unknown }
      updatedAt = toTimestamp(meta.updatedAt)
      dirty = meta.dirty === true
      if (typeof meta.baseRevision === 'number' && Number.isFinite(meta.baseRevision)) {
        baseRevision = meta.baseRevision
      }
    }

    return { state: normalized, updatedAt, dirty, baseRevision }
  } catch {
    return null
  }
}

async function writeLocalState(
  state: AppState,
  updatedAt: number,
  dirty = false,
  baseRevision?: number,
): Promise<boolean> {
  try {
    const resolvedBaseRevision =
      typeof baseRevision === 'number' && Number.isFinite(baseRevision)
        ? baseRevision
        : lastServerRevision > 0
          ? lastServerRevision
          : undefined
    const database = await openAurelleDb()
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STATE_STORE_NAME, 'readwrite')
      const store = transaction.objectStore(STATE_STORE_NAME)
      store.put(state, STATE_KEY)
      store.put(
        {
          updatedAt: new Date(updatedAt).toISOString(),
          dirty,
          ...(resolvedBaseRevision !== undefined ? { baseRevision: resolvedBaseRevision } : {}),
        },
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
      cache: 'no-store',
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

/**
 * Select the authoritative state for validation: prefer dirty local state when
 * offline/unsynced edits exist, otherwise revalidate against the server.
 */
export async function resolveLatestState(
  readLocal: () => Promise<{ state: AppState; dirty?: boolean } | null>,
  readServer: () => Promise<{ state: AppState } | null>,
): Promise<AppState | null> {
  const local = await readLocal()
  if (local?.dirty) {
    return local.state
  }
  const snapshot = await readServer()
  return snapshot?.state ?? null
}

/** Fresh server state for actions that must not act on a stale snapshot. */
export async function fetchLatestState(): Promise<AppState | null> {
  return resolveLatestState(readLocalState, readServerState)
}

async function writeServerState(
  state: AppState,
  expectedRevision?: number,
): Promise<ServerWriteOutcome | null> {
  try {
    const body =
      typeof expectedRevision === 'number' && Number.isFinite(expectedRevision)
        ? JSON.stringify({ state, expectedRevision })
        : JSON.stringify({ state })

    const response = await fetch(SERVER_STATE_PATH, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(SERVER_WRITE_TIMEOUT_MS),
    })

    if (response.status === 409) {
      const latest = await readServerState()
      return latest ? { conflict: true, latest } : null
    }
    if (!response.ok) return null

    const payload = (await response.json()) as {
      state?: unknown
      revision?: number
      updatedAt?: string
      backend?: string
      bytes?: number
    }
    // The API omits `state` when it stored the payload unchanged; in that case
    // the state we just sent is authoritative and needs no re-parsing.
    const normalized = payload.state === undefined ? state : normalizeState(payload.state)
    if (!normalized) return null

    const revision = Number(payload.revision) || 0
    lastServerRevision = Math.max(lastServerRevision, revision)

    return {
      conflict: false,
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
  // was written most recently wins, unless the server has advanced to a newer
  // revision (409 Conflict), in which case the latest server state is fetched.
  const [server, local] = await Promise.all([readServerState(), readLocalState()])

  if (server && (!local || !local.dirty || server.updatedAt >= local.updatedAt)) {
    void writeLocalState(server.state, server.updatedAt || Date.now(), false, server.revision)
    return server.state
  }

  if (local) {
    if (!server || local.dirty) {
      const expectedRevision = local.baseRevision ?? server?.revision
      const outcome = await writeServerState(local.state, expectedRevision)
      if (outcome) {
        if (outcome.conflict) {
          void writeLocalState(
            outcome.latest.state,
            outcome.latest.updatedAt || Date.now(),
            false,
            outcome.latest.revision,
          )
          return outcome.latest.state
        }
        void writeLocalState(
          outcome.state,
          outcome.updatedAt || Date.now(),
          false,
          outcome.revision,
        )
        return outcome.state
      }
    }
    if (local.updatedAt) {
      void writeLocalState(local.state, local.updatedAt, local.dirty, local.baseRevision)
    }
    return local.state
  }

  const fallback = readFallbackState()
  if (fallback) {
    const outcome = await writeServerState(fallback, server?.revision)
    if (outcome) {
      const next = outcome.conflict ? outcome.latest : outcome
      void writeLocalState(next.state, next.updatedAt || Date.now(), false, next.revision)
      return next.state
    }
    void writeLocalState(fallback, Date.now(), true)
    return fallback
  }

  const initial = createInitialState()
  void writeServerState(initial, server?.revision ?? 0)
  return initial
}

async function cacheUploadedImageBlobs(original: AppState, persisted: AppState): Promise<void> {
  if (!Array.isArray(original.wardrobe) || !Array.isArray(persisted.wardrobe)) return
  const originalById = new Map(original.wardrobe.map((item) => [item.id, item]))
  for (const item of persisted.wardrobe) {
    const hash = extractApiImageHash(item.image)
    if (!hash) continue
    const prev = originalById.get(item.id)
    if (!prev || typeof prev.image !== 'string' || !prev.image.startsWith('data:image/')) continue
    try {
      const response = await fetch(prev.image)
      const blob = await response.blob()
      if (blob.size > 0) await putOfflineImageBlob(hash, blob)
    } catch {
      // Best-effort offline cache population.
    }
  }
}

export async function syncPendingLocalState(): Promise<{
  state: AppState
  conflict: boolean
} | null> {
  const local = await readLocalState()
  if (!local?.dirty) return null
  const outcome = await writeServerState(local.state, local.baseRevision)
  if (!outcome) return null
  if (outcome.conflict) {
    void writeLocalState(
      outcome.latest.state,
      outcome.latest.updatedAt || Date.now(),
      false,
      outcome.latest.revision,
    )
    return { state: outcome.latest.state, conflict: true }
  }
  await cacheUploadedImageBlobs(local.state, outcome.state)
  void writeLocalState(outcome.state, outcome.updatedAt || Date.now(), false, outcome.revision)
  return { state: outcome.state, conflict: false }
}

async function saveState(state: AppState, options?: { cache?: boolean }): Promise<SaveResult> {
  // Save to Neon first with expectedRevision: if another tab/device advanced
  // the server revision (409 Conflict), fetch and adopt the latest copy.
  const expectedRevision = lastServerRevision > 0 ? lastServerRevision : undefined
  const outcome = await writeServerState(state, expectedRevision)
  if (outcome) {
    if (outcome.conflict) {
      if (options?.cache !== false) {
        void writeLocalState(
          outcome.latest.state,
          outcome.latest.updatedAt || Date.now(),
          false,
          outcome.latest.revision,
        )
      }
      return { target: outcome.latest.backend, state: outcome.latest.state, conflict: true }
    }

    void cacheUploadedImageBlobs(state, outcome.state)
    if (options?.cache !== false) {
      void writeLocalState(
        outcome.state,
        outcome.updatedAt || Date.now(),
        false,
        outcome.revision,
      )
    }
    return { target: outcome.backend, state: outcome.state, conflict: false }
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

  let source: EventSource | null = null
  let disposed = false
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

  const connect = () => {
    if (disposed || source) return
    source = new EventSource(SERVER_EVENTS_PATH)
    source.addEventListener('state', handler as EventListener)
  }

  const disconnect = () => {
    if (!source) return
    source.close()
    source = null
  }

  const handleVisibility = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      // Background tabs don't need live updates. Closing the stream stops the
      // server (and its database polling) while the tab is hidden; on return
      // we reconnect and catch up on the latest revision.
      disconnect()
    } else {
      connect()
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility)
  }
  connect()

  return () => {
    disposed = true
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibility)
    }
    disconnect()
  }
}

// Coalesce rapid edits into one state write. Local state still updates
// immediately; only the network/database save waits briefly.
const SAVE_DEBOUNCE_MS = 250

let pendingState: AppState | null = null
let inFlightState: AppState | null = null
let pendingTimer: number | null = null
let flushing: Promise<{ state: AppState; conflict: boolean } | null> | null = null
let saveWaiters: Array<(result: { state: AppState; conflict: boolean } | null) => void> = []

function settleSaveWaiters(result: { state: AppState; conflict: boolean } | null): void {
  const waiters = saveWaiters
  saveWaiters = []
  for (const resolve of waiters) resolve(result)
}

export function hasPendingStateSave(): boolean {
  return pendingState !== null || inFlightState !== null || flushing !== null
}

/**
 * Queue a save after a CRUD action. Writes are debounced and run one at a
 * time, so a burst of edits becomes a single state write and the newest state
 * is always the one left in the database.
 */
export function queueStateSave(
  state: AppState,
): Promise<{ state: AppState; conflict: boolean } | null> {
  pendingState = state
  return new Promise((resolve) => {
    saveWaiters.push(resolve)
    if (pendingTimer !== null) return
    pendingTimer = window.setTimeout(() => {
      pendingTimer = null
      void flushStateQueue()
    }, SAVE_DEBOUNCE_MS)
  })
}

export function flushStateQueue(): Promise<{ state: AppState; conflict: boolean } | null> {
  if (flushing) return flushing
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer)
    pendingTimer = null
  }

  let persisted: { state: AppState; conflict: boolean } | null = null
  flushing = (async () => {
    while (pendingState) {
      const next = pendingState
      pendingState = null
      inFlightState = next
      try {
        const result = await saveState(next)
        // The hosted copy may rewrite inline photos as URLs or resolve a 409
        // conflict with the latest server copy.
        persisted = { state: result.state, conflict: result.conflict === true }
      } catch {
        // Keep going: the local copy may still have been written.
      } finally {
        inFlightState = null
      }
    }
    return persisted
  })().finally(() => {
    flushing = null
    // A new edit may have arrived while the final save was in flight; make
    // sure it still gets flushed.
    if (pendingState && pendingTimer === null) {
      pendingTimer = window.setTimeout(() => {
        pendingTimer = null
        void flushStateQueue()
      }, SAVE_DEBOUNCE_MS)
    }
    settleSaveWaiters(persisted)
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
  const next = pendingState ?? inFlightState
  if (!next) return
  pendingState = null

  // This copy never reached the server, so mark it as genuinely unsaved.
  void writeLocalState(next, Date.now(), true)
  // Resolve any awaited save so the UI doesn't stay stuck on "Saving…" if the
  // page is only hidden rather than being unloaded.
  settleSaveWaiters({ state: next, conflict: false })

  try {
    const payload =
      lastServerRevision > 0
        ? { state: next, expectedRevision: lastServerRevision }
        : { state: next }
    const body = new Blob([JSON.stringify(payload)], { type: 'application/json' })
    navigator.sendBeacon?.(SERVER_STATE_PATH, body)
  } catch {
    // The next load reconciles from IndexedDB.
  }
}
