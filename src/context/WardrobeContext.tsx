import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createInitialState } from '../data/initialTrip'
import { WARDROBE_TO_SELECTION } from '../data/categories'
import {
  loadState,
  queueStateSave,
  flushStateQueue,
  flushStateOnExit,
  hasPendingStateSave,
  subscribeToServerState,
  syncPendingLocalState,
  fetchLatestState,
} from '../lib/storage'
import { warmOfflineImageCache } from '../lib/imageCache'
import {
  applyLookPropagation as applyLookPropagationInState,
  findAssignment,
  roleSelections,
  samePicks,
  undoLookPropagation as undoLookPropagationInState,
  upsertAssignment,
  type LookPropagationUndoRecord,
} from '../lib/lookAssignments'
import { ownershipOf } from '../lib/ownership'
import { applyCopiedDayPicks, canUndoCopiedDay } from '../lib/copyDay'
import {
  applyBulkWardrobePatch,
  migrateItemCategoryInState,
  undoBulkWardrobePatch,
  type BulkEditUndoRecord,
  type BulkWardrobePatch,
} from '../lib/bulkEdit'
import { applyBatchAddItems } from '../lib/batchUpload'
import { prunePackedItemId } from '../lib/packing'
import { createId, createItemId, getInclusiveDates } from '../lib/utils'
import { undoWishlistTarget, type WishlistUndoEntry } from '../lib/wishlist'
import type {
  AppState,
  DaySelections,
  ItemDraft,
  LookAssignment,
  LookAssignmentResult,
  LookCollection,
  SavedLook,
  SelectionCategory,
  SelectionRole,
  Trip,
  TripDay,
  WardrobeItem,
  WishlistPriority,
} from '../types'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

interface NewTripInput {
  name: string
  startDate: string
  endDate: string
  destination: string
  description: string
}

export interface BatchAddResult {
  ok: boolean
  items: WardrobeItem[]
  conflict?: boolean
  error?: string
}

interface StoreValue {
  state: AppState
  isLoaded: boolean
  saveStatus: SaveStatus
  toast: string | null
  notify: (message: string) => void
  dismissToast: () => void
  /** In-memory, one-level undo for Mark as owned. Never persisted. */
  wishlistUndo: WishlistUndoEntry | null
  markItemOwned: (itemId: string) => boolean
  undoWishlistOwned: () => boolean
  dismissWishlistUndo: () => void
  setWishlistPriority: (itemId: string, priority: WishlistPriority) => void
  addItem: (draft: ItemDraft) => WardrobeItem
  addItems: (drafts: ItemDraft[]) => Promise<BatchAddResult>
  updateItem: (item: WardrobeItem) => void
  bulkUpdateItems: (
    selectedIds: ReadonlySet<string>,
    patch: BulkWardrobePatch,
  ) => { modifiedCount: number; undoRecord: BulkEditUndoRecord | null }
  undoBulkUpdate: (undoRecord: BulkEditUndoRecord) => Promise<boolean>
  deleteItem: (itemId: string) => void
  setSelection: (dayId: string, category: SelectionCategory, role: SelectionRole, itemId: string) => void
  applyLook: (
    dayId: string,
    role: SelectionRole,
    picks: Partial<Record<SelectionCategory, string>>,
  ) => void
  copyDayLook: (
    targetDayId: string,
    targetRole: SelectionRole,
    sourcePicks: Partial<Record<SelectionCategory, string>>,
  ) => {
    appliedPicks: Partial<Record<SelectionCategory, string>>
    previousPicks: Partial<Record<SelectionCategory, string>>
  }
  undoCopyDayLook: (
    targetDayId: string,
    targetRole: SelectionRole,
    expectedPicks: Partial<Record<SelectionCategory, string>>,
    previousPicks: Partial<Record<SelectionCategory, string>>,
  ) => Promise<boolean>
  assignLook: (
    dayId: string,
    role: SelectionRole,
    picks: Partial<Record<SelectionCategory, string>>,
    lookId: string,
  ) => LookAssignmentResult
  undoLookAssignment: (
    dayId: string,
    role: SelectionRole,
    expectedRecordId: string,
    expectedPicks: Partial<Record<SelectionCategory, string>>,
    previousPicks: Partial<Record<SelectionCategory, string>>,
    previousRecord: LookAssignment | null,
  ) => Promise<boolean>
  propagateLookToDays: (
    lookId: string,
    picks: Partial<Record<SelectionCategory, string>>,
    targets: ReadonlyArray<{ dayId: string; role: SelectionRole }>,
  ) => { updatedCount: number; undoRecord: LookPropagationUndoRecord | null }
  undoLookPropagation: (undoRecord: LookPropagationUndoRecord) => Promise<boolean>
  clearSelection: (dayId: string, category: SelectionCategory, role?: SelectionRole) => void
  clearRoleSelections: (
    dayId: string,
    role: SelectionRole,
  ) => { previousPicks: Partial<Record<SelectionCategory, string>> }
  restoreRoleSelections: (
    dayId: string,
    role: SelectionRole,
    expectedCurrentPicks: Partial<Record<SelectionCategory, string>>,
    previousPicks: Partial<Record<SelectionCategory, string>>,
  ) => Promise<boolean>
  togglePackedItem: (tripId: string, itemId: string) => void
  clearPackedItems: (tripId: string) => void
  setActiveTrip: (tripId: string) => void
  createTrip: (input: NewTripInput) => string
  updateTrip: (tripId: string, input: NewTripInput) => void
  deleteTrip: (tripId: string) => void
  updateDay: (tripId: string, dayId: string, patch: Partial<TripDay>) => void
  setPreferences: (preferences: string[]) => void
  createLook: (input: {
    name: string
    notes: string
    picks: Partial<Record<SelectionCategory, string>>
    collectionId?: string | null
    occasions?: string[]
    favourite?: boolean
  }) => SavedLook
  updateLook: (look: SavedLook) => void
  deleteLook: (lookId: string) => void
  setCalendarLook: (dateIso: string, lookId: string | null) => void
  createCollection: (name: string) => LookCollection
  updateCollection: (collection: LookCollection) => void
  deleteCollection: (collectionId: string) => void
  activeTrip: Trip | null
}

const WardrobeContext = createContext<StoreValue | null>(null)

function emptyDay(tripId: string, dayNumber: number, date: string): TripDay {
  return {
    id: `${tripId}-day-${dayNumber}-${Math.random().toString(36).slice(2, 7)}`,
    dayNumber,
    date,
    title: `Day ${dayNumber}`,
    destination: '',
    places: [],
    activities: [],
    weather: { low: null, high: null, condition: '', note: '' },
    note: '',
  }
}

/** Replace one role across a day's categories, leaving the other role intact. */
function applyRolePicks(
  daySelections: DaySelections,
  role: SelectionRole,
  picks: Partial<Record<SelectionCategory, string>>,
): DaySelections {
  const next: DaySelections = {}

  for (const [category, selection] of Object.entries(daySelections) as Array<
    [SelectionCategory, NonNullable<DaySelections[SelectionCategory]>]
  >) {
    const nextSelection = { ...selection }
    delete nextSelection[role]
    if (nextSelection.primary || nextSelection.secondary) next[category] = nextSelection
  }

  for (const [category, itemId] of Object.entries(picks) as Array<[SelectionCategory, string]>) {
    next[category] = { ...(next[category] ?? {}), [role]: itemId }
  }

  return next
}

export function WardrobeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(createInitialState)
  const [isLoaded, setIsLoaded] = useState(false)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [toast, setToast] = useState<string | null>(null)
  const [wishlistUndo, setWishlistUndo] = useState<WishlistUndoEntry | null>(null)
  const toastTimer = useRef<number | null>(null)
  const latestState = useRef(state)

  useEffect(() => {
    latestState.current = state
  }, [state])

  // Every mutation goes through here: the ref is the source of truth so a
  // burst of edits never reads a stale snapshot, and each change is written to
  // SQLite/IndexedDB immediately instead of waiting on a long debounce.
  const applyState = useCallback((updater: (current: AppState) => AppState) => {
    const next = updater(latestState.current)
    latestState.current = next
    setState(next)
    setSaveStatus('saving')
    queueStateSave(next)
    return flushStateQueue()
      .then((persisted) => {
        if (!persisted) {
          setSaveStatus('error')
          return { ok: false as const, conflict: false }
        }
        setSaveStatus('saved')
        // The hosted copy may have swapped inline photos for their stable URLs
        // or returned the latest copy after a 409 revision conflict.
        if (latestState.current === next && persisted.state !== next) {
          latestState.current = persisted.state
          setState(persisted.state)
          if (persisted.conflict) {
            setToast('Another tab or device updated your wardrobe — loaded the latest version.')
          }
        }
        return {
          ok: !persisted.conflict,
          conflict: persisted.conflict,
          state: persisted.state,
        }
      })
      .catch(() => {
        setSaveStatus('error')
        return { ok: false as const, conflict: false }
      })
  }, [])

  useEffect(() => {
    let cancelled = false
    loadState().then((loaded) => {
      if (cancelled) return
      setState(loaded)
      latestState.current = loaded
      setIsLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Live updates from the hosted database. Another tab, phone or laptop can
  // add a piece or change a day and this view follows without a reload. Skip
  // remote snapshots while a local edit is still waiting to be written, so the
  // two never overwrite each other mid-save.
  useEffect(() => {
    if (!isLoaded) return
    return subscribeToServerState((remote) => {
      if (hasPendingStateSave()) return
      latestState.current = remote
      setState(remote)
    })
  }, [isLoaded])

  // When connectivity returns after offline edits/uploads, immediately flush
  // any dirty IndexedDB state to the server without requiring a page reload.
  useEffect(() => {
    if (!isLoaded || typeof window === 'undefined') return
    const handleOnline = () => {
      if (hasPendingStateSave()) return
      void syncPendingLocalState().then((synced) => {
        if (!synced || hasPendingStateSave()) return
        latestState.current = synced.state
        setState(synced.state)
        setSaveStatus('saved')
        if (synced.conflict) {
          notify('Another tab or device updated your wardrobe — loaded the latest version.')
        }
      })
    }
    window.addEventListener('online', handleOnline)
    return () => window.removeEventListener('online', handleOnline)
  }, [isLoaded])

  // Warm IndexedDB offline image cache in the background using the browser's
  // immutable HTTP cache (`force-cache`), so every wardrobe, material, sight
  // and stay photo stays available offline.
  useEffect(() => {
    if (!isLoaded) return
    const urls: string[] = []
    for (const item of state.wardrobe) {
      if (item.image) urls.push(item.image)
    }
    for (const entry of Object.values(state.materialImages ?? {})) {
      urls.push(entry.thumb, entry.image)
    }
    for (const list of Object.values(state.sightImages ?? {})) {
      for (const img of list) urls.push(img.src)
    }
    for (const stay of Object.values(state.stays ?? {})) {
      for (const img of stay.images) urls.push(img.src)
    }
    return warmOfflineImageCache(urls)
  }, [isLoaded, state.wardrobe, state.materialImages, state.sightImages, state.stays])

  useEffect(() => {
    const handleHide = () => {
      if (document.visibilityState === 'hidden') flushStateOnExit()
    }
    const handlePageHide = () => flushStateOnExit()

    document.addEventListener('visibilitychange', handleHide)
    window.addEventListener('pagehide', handlePageHide)
    return () => {
      document.removeEventListener('visibilitychange', handleHide)
      window.removeEventListener('pagehide', handlePageHide)
      flushStateOnExit()
    }
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  const notify = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3200)
  }, [])

  const dismissToast = useCallback(() => {
    setToast(null)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
  }, [])

  const dismissWishlistUndo = useCallback(() => {
    setWishlistUndo(null)
  }, [])

  /**
   * Mark a wishlist piece as owned in place. Only `ownership` changes: ID,
   * fields, timestamps, photos and every selection/look reference stay fixed.
   */
  const markItemOwned = useCallback((itemId: string) => {
    const item = latestState.current.wardrobe.find((entry) => entry.id === itemId)
    if (!item || ownershipOf(item) !== 'wishlist') return false

    applyState((current) => {
      const target = current.wardrobe.find((entry) => entry.id === itemId)
      if (!target || ownershipOf(target) !== 'wishlist') return current
      return {
        ...current,
        wardrobe: current.wardrobe.map((entry) =>
          entry.id === itemId ? { ...entry, ownership: 'owned' } : entry,
        ),
      }
    })
    setWishlistUndo({ itemId: item.id, itemName: item.name })
    return true
  }, [])

  /**
   * Undo only the ownership change on the latest version of the piece. If the
   * piece was deleted or its ownership changed again, this is a safe no-op.
   */
  const undoWishlistOwned = useCallback(() => {
    const entry = wishlistUndo
    if (!entry) return false
    if (!undoWishlistTarget(latestState.current.wardrobe, entry)) {
      setWishlistUndo(null)
      return false
    }

    let applied = false
    applyState((current) => {
      if (!undoWishlistTarget(current.wardrobe, entry)) return current
      applied = true
      return {
        ...current,
        wardrobe: current.wardrobe.map((item) =>
          item.id === entry.itemId ? { ...item, ownership: 'wishlist' } : item,
        ),
        packedItemIds: prunePackedItemId(current.packedItemIds, entry.itemId),
      }
    })
    setWishlistUndo(null)
    return applied
  }, [wishlistUndo])

  /** Targeted priority write: never changes createdAt, updatedAt or array order. */
  const setWishlistPriority = useCallback((itemId: string, priority: WishlistPriority) => {
    const currentItem = latestState.current.wardrobe.find((item) => item.id === itemId)
    if (!currentItem) return
    if (priority === 'must-have' && currentItem.wishlistPriority === 'must-have') return
    if (priority === 'considering' && currentItem.wishlistPriority === undefined) return

    applyState((current) => ({
      ...current,
      wardrobe: current.wardrobe.map((item) => {
        if (item.id !== itemId) return item
        if (priority === 'must-have') {
          return item.wishlistPriority === 'must-have'
            ? item
            : { ...item, wishlistPriority: 'must-have' }
        }
        if (item.wishlistPriority === undefined) return item
        const next = { ...item }
        delete next.wishlistPriority
        return next
      }),
    }))
  }, [])

  const addItem = useCallback((draft: ItemDraft) => {
    const timestamp = new Date().toISOString()
    const item: WardrobeItem = {
      ...draft,
      id: createItemId(
        draft.category,
        latestState.current.wardrobe,
        latestState.current.removedItemIds,
      ),
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    applyState((current) => ({
      ...current,
      wardrobe: [item, ...current.wardrobe],
    }))
    return item
  }, [])

  const addItems = useCallback(
    async (drafts: ItemDraft[]): Promise<BatchAddResult> => {
      if (drafts.length === 0) return { ok: true, items: [] }

      const timestamp = new Date().toISOString()
      const previousState = latestState.current
      const { nextState, items } = applyBatchAddItems(previousState, drafts, timestamp)
      const outcome = await applyState(() => nextState)

      if (!outcome.ok) {
        // Roll back optimistic wardrobe additions so retrying never duplicates items.
        if (latestState.current === nextState) {
          latestState.current = previousState
          setState(previousState)
        } else if (!outcome.conflict) {
          const addedIds = new Set(items.map((entry) => entry.id))
          const rolledBack: AppState = {
            ...latestState.current,
            wardrobe: latestState.current.wardrobe.filter((entry) => !addedIds.has(entry.id)),
          }
          latestState.current = rolledBack
          setState(rolledBack)
        }
        return {
          ok: false,
          items: [],
          conflict: outcome.conflict,
          error: outcome.conflict
            ? 'Another tab or device updated your wardrobe. Your new items were kept in the queue — try adding again.'
            : 'Could not save these pieces. Check your connection or storage space and try again.',
        }
      }

      return { ok: true, items }
    },
    [applyState],
  )

  const updateItem = useCallback((item: WardrobeItem) => {
    const previousOwnership = latestState.current.wardrobe.find(
      (existing) => existing.id === item.id,
    )?.ownership
    const ownershipChanged =
      previousOwnership === undefined
        ? item.ownership !== undefined
        : ownershipOf({ ownership: previousOwnership }) !== ownershipOf(item)

    applyState((current) => {
      const previous = current.wardrobe.find((existing) => existing.id === item.id)
      let selections = current.selections
      let looks = current.looks

      if (previous && previous.category !== item.category) {
        const from = WARDROBE_TO_SELECTION[previous.category]
        const to = WARDROBE_TO_SELECTION[item.category]
        if (from !== to) {
          const migration = migrateItemCategoryInState(current, [{ id: item.id, from, to }])
          selections = migration.selections
          looks = migration.looks
        }
      }

      return {
        ...current,
        wardrobe: current.wardrobe.map((existing) =>
          existing.id === item.id ? { ...item, updatedAt: new Date().toISOString() } : existing,
        ),
        selections,
        ...(looks !== undefined ? { looks } : {}),
      }
    })

    if (ownershipChanged) {
      setWishlistUndo((current) =>
        current && current.itemId === item.id ? null : current,
      )
    }
  }, [])

  const bulkUpdateItems = useCallback(
    (selectedIds: ReadonlySet<string>, patch: BulkWardrobePatch) => {
      let undoRecord: BulkEditUndoRecord | null = null
      let modifiedCount = 0
      const now = new Date().toISOString()

      applyState((current) => {
        const result = applyBulkWardrobePatch(current, selectedIds, patch, now)
        undoRecord = result.undoRecord
        modifiedCount = result.undoRecord?.affectedIds.length ?? 0
        return result.nextState
      })

      if (undoRecord) {
        const affected = new Set((undoRecord as BulkEditUndoRecord).affectedIds)
        setWishlistUndo((current) =>
          current && affected.has(current.itemId) ? null : current,
        )
      }

      return { modifiedCount, undoRecord }
    },
    [],
  )

  const undoBulkUpdate = useCallback(
    async (undoRecord: BulkEditUndoRecord): Promise<boolean> => {
      if (hasPendingStateSave()) {
        await flushStateQueue()
      }

      const latest = (await fetchLatestState()) ?? latestState.current
      if (!undoBulkWardrobePatch(latest, undoRecord)) {
        return false
      }

      let restored = false
      latestState.current = latest
      applyState((current) => {
        const next = undoBulkWardrobePatch(current, undoRecord)
        if (!next) return current
        restored = true
        return next
      })
      return restored
    },
    [applyState],
  )

  const deleteItem = useCallback((itemId: string) => {
    applyState((current) => {
      const selections: Record<string, DaySelections> = {}
      for (const [dayId, daySelections] of Object.entries(current.selections)) {
        const cleaned: DaySelections = {}
        for (const [category, selection] of Object.entries(daySelections) as Array<
          [SelectionCategory, NonNullable<DaySelections[SelectionCategory]>]
        >) {
          const next = { ...selection }
          if (next.primary === itemId) delete next.primary
          if (next.secondary === itemId) delete next.secondary
          if (next.primary || next.secondary) cleaned[category] = next
        }
        if (Object.keys(cleaned).length > 0) selections[dayId] = cleaned
      }
      const removedItemIds = current.removedItemIds?.includes(itemId)
        ? current.removedItemIds
        : [...(current.removedItemIds ?? []), itemId]
      const looks = current.looks?.map((look) => {
        const nextPicks: Partial<Record<SelectionCategory, string>> = {}
        let changed = false
        for (const [category, id] of Object.entries(look.picks) as Array<
          [SelectionCategory, string | undefined]
        >) {
          if (id === itemId) {
            changed = true
          } else if (id) {
            nextPicks[category] = id
          }
        }
        return changed ? { ...look, picks: nextPicks } : look
      })
      const packedItemIds = prunePackedItemId(current.packedItemIds, itemId)
      return {
        ...current,
        wardrobe: current.wardrobe.filter((item) => item.id !== itemId),
        removedItemIds,
        selections,
        packedItemIds,
        ...(looks !== undefined ? { looks } : {}),
      }
    })
    setWishlistUndo((current) => (current && current.itemId === itemId ? null : current))
  }, [])

  const setSelection = useCallback(
    (dayId: string, category: SelectionCategory, role: SelectionRole, itemId: string) => {
      applyState((current) => {
        const daySelections = current.selections[dayId] ?? {}
        const categorySelection = daySelections[category] ?? {}
        const updatedCategory = { ...categorySelection }

        if (updatedCategory[role] === itemId) {
          delete updatedCategory[role]
        } else {
          updatedCategory[role] = itemId
        }

        const nextDaySelections: DaySelections = { ...daySelections }
        if (updatedCategory.primary || updatedCategory.secondary) {
          nextDaySelections[category] = updatedCategory
        } else {
          delete nextDaySelections[category]
        }

        const nextSelections = { ...current.selections }
        if (Object.keys(nextDaySelections).length > 0) {
          nextSelections[dayId] = nextDaySelections
        } else {
          delete nextSelections[dayId]
        }

        return {
          ...current,
          selections: nextSelections,
        }
      })
    },
    [],
  )

  const applyLook = useCallback(
    (
      dayId: string,
      role: SelectionRole,
      picks: Partial<Record<SelectionCategory, string>>,
    ) => {
      applyState((current) => {
        const daySelections = current.selections[dayId] ?? {}
        return {
          ...current,
          selections: {
            ...current.selections,
            [dayId]: applyRolePicks(daySelections, role, picks),
          },
        }
      })
    },
    [],
  )

  const copyDayLook = useCallback(
    (
      targetDayId: string,
      targetRole: SelectionRole,
      sourcePicks: Partial<Record<SelectionCategory, string>>,
    ) => {
      let result: {
        appliedPicks: Partial<Record<SelectionCategory, string>>
        previousPicks: Partial<Record<SelectionCategory, string>>
      } | null = null

      applyState((current) => {
        const applied = applyCopiedDayPicks(
          current.selections,
          targetDayId,
          targetRole,
          sourcePicks,
        )
        result = {
          appliedPicks: applied.appliedPicks,
          previousPicks: applied.previousPicks,
        }
        return {
          ...current,
          selections: applied.nextSelections,
        }
      })

      return result!
    },
    [],
  )

  const undoCopyDayLook = useCallback(
    async (
      targetDayId: string,
      targetRole: SelectionRole,
      expectedPicks: Partial<Record<SelectionCategory, string>>,
      previousPicks: Partial<Record<SelectionCategory, string>>,
    ): Promise<boolean> => {
      if (hasPendingStateSave()) return false

      const latest = (await fetchLatestState()) ?? latestState.current
      if (!canUndoCopiedDay(latest.selections, targetDayId, targetRole, expectedPicks)) {
        return false
      }

      let applied = false
      latestState.current = latest
      applyState((current) => {
        if (!canUndoCopiedDay(current.selections, targetDayId, targetRole, expectedPicks)) {
          return current
        }
        applied = true
        return {
          ...current,
          selections: applyCopiedDayPicks(
            current.selections,
            targetDayId,
            targetRole,
            previousPicks,
          ).nextSelections,
        }
      })
      return applied
    },
    [],
  )

  const assignLook = useCallback(
    (
      dayId: string,
      role: SelectionRole,
      picks: Partial<Record<SelectionCategory, string>>,
      lookId: string,
    ): LookAssignmentResult => {
      let result: LookAssignmentResult | null = null

      applyState((current) => {
        const daySelections = current.selections[dayId] ?? {}
        const records = current.lookAssignments ?? []
        const previousRecord = findAssignment(records, dayId, role)
        const record: LookAssignment = {
          id: createId('assignment'),
          lookId,
          dayId,
          role,
          assignedAt: new Date().toISOString(),
        }

        result = {
          record,
          previousPicks: roleSelections(daySelections, role),
          previousRecord,
        }

        return {
          ...current,
          selections: {
            ...current.selections,
            [dayId]: applyRolePicks(daySelections, role, picks),
          },
          lookAssignments: upsertAssignment(records, record),
        }
      })

      // applyState runs its updater synchronously against the latest ref.
      return result!
    },
    [],
  )

  const undoLookAssignment = useCallback(
    async (
      dayId: string,
      role: SelectionRole,
      expectedRecordId: string,
      expectedPicks: Partial<Record<SelectionCategory, string>>,
      previousPicks: Partial<Record<SelectionCategory, string>>,
      previousRecord: LookAssignment | null,
    ): Promise<boolean> => {
      if (hasPendingStateSave()) return false

      // Revalidate against the freshest server copy so an edit in another tab
      // cannot be overwritten by an undo based on a stale snapshot.
      const latest = await fetchLatestState()
      if (!latest) return false

      const latestRecord = findAssignment(latest.lookAssignments ?? [], dayId, role)
      const latestPicks = roleSelections(latest.selections[dayId], role)
      if (
        !latestRecord ||
        latestRecord.id !== expectedRecordId ||
        !samePicks(latestPicks, expectedPicks)
      ) {
        return false
      }

      let applied = false
      latestState.current = latest
      applyState((current) => {
        const records = current.lookAssignments ?? []
        const currentRecord = findAssignment(records, dayId, role)
        if (!currentRecord || currentRecord.id !== expectedRecordId) return current
        const daySelections = current.selections[dayId] ?? {}
        if (!samePicks(roleSelections(daySelections, role), expectedPicks)) return current

        applied = true
        const nextRecords = records.filter((record) => record.id !== currentRecord.id)
        return {
          ...current,
          selections: {
            ...current.selections,
            [dayId]: applyRolePicks(daySelections, role, previousPicks),
          },
          lookAssignments: previousRecord
            ? upsertAssignment(nextRecords, previousRecord)
            : nextRecords,
        }
      })
      return applied
    },
    [],
  )

  const propagateLookToDays = useCallback(
    (
      lookId: string,
      picks: Partial<Record<SelectionCategory, string>>,
      targets: ReadonlyArray<{ dayId: string; role: SelectionRole }>,
    ) => {
      let undoRecord: LookPropagationUndoRecord | null = null
      let updatedCount = 0
      const now = new Date().toISOString()

      applyState((current) => {
        const result = applyLookPropagationInState(
          current,
          lookId,
          picks,
          targets,
          now,
          () => createId('assignment'),
        )
        undoRecord = result.undoRecord
        updatedCount = result.undoRecord?.targets.length ?? 0
        return result.nextState
      })

      return { updatedCount, undoRecord }
    },
    [],
  )

  const undoLookPropagation = useCallback(
    async (undoRecord: LookPropagationUndoRecord): Promise<boolean> => {
      if (hasPendingStateSave()) return false

      const latest = (await fetchLatestState()) ?? latestState.current
      if (!undoLookPropagationInState(latest, undoRecord)) {
        return false
      }

      let restored = false
      latestState.current = latest
      applyState((current) => {
        const next = undoLookPropagationInState(current, undoRecord)
        if (!next) return current
        restored = true
        return next
      })
      return restored
    },
    [],
  )

  const clearSelection = useCallback(
    (dayId: string, category: SelectionCategory, role?: SelectionRole) => {
      applyState((current) => {
        const daySelections = current.selections[dayId]
        if (!daySelections) return current
        const categorySelection = daySelections[category]
        if (!categorySelection) return current

        if (!role) {
          const nextDay = { ...daySelections }
          delete nextDay[category]
          const nextSelections = { ...current.selections }
          if (Object.keys(nextDay).length > 0) nextSelections[dayId] = nextDay
          else delete nextSelections[dayId]
          return { ...current, selections: nextSelections }
        }

        const nextCategory = { ...categorySelection }
        delete nextCategory[role]
        const nextDay = { ...daySelections }
        if (nextCategory.primary || nextCategory.secondary) {
          nextDay[category] = nextCategory
        } else {
          delete nextDay[category]
        }
        const nextSelections = { ...current.selections }
        if (Object.keys(nextDay).length > 0) nextSelections[dayId] = nextDay
        else delete nextSelections[dayId]

        return {
          ...current,
          selections: nextSelections,
        }
      })
    },
    [],
  )

  const clearRoleSelections = useCallback((dayId: string, role: SelectionRole) => {
    let previousPicks: Partial<Record<SelectionCategory, string>> = {}
    applyState((current) => {
      const daySelections = current.selections[dayId]
      if (!daySelections) return current

      previousPicks = roleSelections(daySelections, role)
      const nextDay = applyRolePicks(daySelections, role, {})
      const nextSelections = { ...current.selections }
      if (Object.keys(nextDay).length > 0) {
        nextSelections[dayId] = nextDay
      } else {
        delete nextSelections[dayId]
      }

      return {
        ...current,
        selections: nextSelections,
      }
    })
    return { previousPicks }
  }, [])

  const restoreRoleSelections = useCallback(
    async (
      dayId: string,
      role: SelectionRole,
      expectedCurrentPicks: Partial<Record<SelectionCategory, string>>,
      previousPicks: Partial<Record<SelectionCategory, string>>,
    ): Promise<boolean> => {
      if (hasPendingStateSave()) return false

      const latest = (await fetchLatestState()) ?? latestState.current
      if (!canUndoCopiedDay(latest.selections, dayId, role, expectedCurrentPicks)) {
        return false
      }

      let applied = false
      latestState.current = latest
      applyState((current) => {
        if (!canUndoCopiedDay(current.selections, dayId, role, expectedCurrentPicks)) {
          return current
        }
        applied = true
        return {
          ...current,
          selections: applyCopiedDayPicks(
            current.selections,
            dayId,
            role,
            previousPicks,
          ).nextSelections,
        }
      })
      return applied
    },
    [],
  )

  const togglePackedItem = useCallback((tripId: string, itemId: string) => {
    applyState((current) => {
      const existing = current.packedItemIds?.[tripId] ?? []
      const has = existing.includes(itemId)
      const nextIds = has ? existing.filter((id) => id !== itemId) : [...existing, itemId]
      const nextPacked = { ...(current.packedItemIds ?? {}) }
      if (nextIds.length > 0) {
        nextPacked[tripId] = nextIds
      } else {
        delete nextPacked[tripId]
      }
      return {
        ...current,
        packedItemIds: nextPacked,
      }
    })
  }, [])

  const clearPackedItems = useCallback((tripId: string) => {
    applyState((current) => {
      if (!current.packedItemIds?.[tripId]?.length) return current
      const nextPacked = { ...current.packedItemIds }
      delete nextPacked[tripId]
      return {
        ...current,
        packedItemIds: nextPacked,
      }
    })
  }, [])

  const setActiveTrip = useCallback((tripId: string) => {
    applyState((current) => ({ ...current, activeTripId: tripId }))
  }, [])

  const createTrip = useCallback((input: NewTripInput) => {
    const id = createId('trip')
    const dates = getInclusiveDates(input.startDate, input.endDate)
    const trip: Trip = {
      id,
      name: input.name.trim(),
      startDate: input.startDate,
      endDate: input.endDate,
      destination: input.destination.trim(),
      description: input.description.trim(),
      days: dates.map((date, index) => emptyDay(id, index + 1, date)),
      createdAt: new Date().toISOString(),
    }
    applyState((current) => ({
      ...current,
      trips: [...current.trips, trip],
      activeTripId: id,
    }))
    return id
  }, [])

  const updateTrip = useCallback((tripId: string, input: NewTripInput) => {
    applyState((current) => {
      const removedDayIds = new Set<string>()

      const trips = current.trips.map((trip) => {
        if (trip.id !== tripId) return trip
        const dates = getInclusiveDates(input.startDate, input.endDate)
        const byDate = new Map(trip.days.map((day) => [day.date, day]))
        const days = dates.map((date, index) => {
          const existing = byDate.get(date)
          return existing
            ? { ...existing, dayNumber: index + 1 }
            : emptyDay(trip.id, index + 1, date)
        })
        const keptDayIds = new Set(days.map((day) => day.id))
        trip.days.forEach((day) => {
          if (!keptDayIds.has(day.id)) removedDayIds.add(day.id)
        })
        return {
          ...trip,
          name: input.name.trim(),
          startDate: input.startDate,
          endDate: input.endDate,
          destination: input.destination.trim(),
          description: input.description.trim(),
          days,
        }
      })

      return {
        ...current,
        trips,
        ...(removedDayIds.size > 0
          ? {
              lookAssignments: (current.lookAssignments ?? []).filter(
                (record) => !removedDayIds.has(record.dayId),
              ),
            }
          : {}),
      }
    })
  }, [])

  const deleteTrip = useCallback((tripId: string) => {
    applyState((current) => {
      const trip = current.trips.find((entry) => entry.id === tripId)
      const trips = current.trips.filter((entry) => entry.id !== tripId)
      const selections = { ...current.selections }
      trip?.days.forEach((day) => delete selections[day.id])
      const removedDayIds = new Set(trip?.days.map((day) => day.id) ?? [])
      const nextPacked = { ...(current.packedItemIds ?? {}) }
      delete nextPacked[tripId]
      return {
        ...current,
        trips,
        selections,
        packedItemIds: nextPacked,
        ...(removedDayIds.size > 0
          ? {
              lookAssignments: (current.lookAssignments ?? []).filter(
                (record) => !removedDayIds.has(record.dayId),
              ),
            }
          : {}),
        activeTripId: current.activeTripId === tripId ? (trips[0]?.id ?? null) : current.activeTripId,
      }
    })
  }, [])

  const updateDay = useCallback((tripId: string, dayId: string, patch: Partial<TripDay>) => {
    applyState((current) => ({
      ...current,
      trips: current.trips.map((trip) =>
        trip.id === tripId
          ? {
              ...trip,
              days: trip.days.map((day) => (day.id === dayId ? { ...day, ...patch } : day)),
            }
          : trip,
      ),
    }))
  }, [])

  const setPreferences = useCallback((preferences: string[]) => {
    applyState((current) => ({ ...current, preferences }))
  }, [])

  const createLook = useCallback(
    (input: {
      name: string
      notes: string
      picks: Partial<Record<SelectionCategory, string>>
      collectionId?: string | null
      occasions?: string[]
      favourite?: boolean
    }) => {
      const timestamp = new Date().toISOString()
      const look: SavedLook = {
        id: createId('look'),
        name: input.name.trim(),
        notes: input.notes.trim(),
        picks: { ...input.picks },
        createdAt: timestamp,
        updatedAt: timestamp,
        ...(input.collectionId != null ? { collectionId: input.collectionId } : {}),
        ...(input.occasions && input.occasions.length > 0
          ? { occasions: input.occasions }
          : {}),
        ...(input.favourite ? { favourite: true } : {}),
      }
      applyState((current) => ({
        ...current,
        looks: [look, ...(current.looks ?? [])],
      }))
      return look
    },
    [],
  )

  const updateLook = useCallback((look: SavedLook) => {
    applyState((current) => ({
      ...current,
      looks: (current.looks ?? []).map((existing) =>
        existing.id === look.id
          ? {
              ...look,
              name: look.name.trim(),
              notes: look.notes.trim(),
              updatedAt: new Date().toISOString(),
            }
          : existing,
      ),
    }))
  }, [])

  const deleteLook = useCallback((lookId: string) => {
    applyState((current) => {
      const nextCalendarLooks: Record<string, string> = {}
      for (const [dateIso, assignedId] of Object.entries(current.calendarLooks ?? {})) {
        if (assignedId !== lookId) nextCalendarLooks[dateIso] = assignedId
      }
      return {
        ...current,
        looks: (current.looks ?? []).filter((look) => look.id !== lookId),
        lookAssignments: (current.lookAssignments ?? []).filter(
          (record) => record.lookId !== lookId,
        ),
        calendarLooks: nextCalendarLooks,
      }
    })
  }, [])

  const setCalendarLook = useCallback((dateIso: string, lookId: string | null) => {
    applyState((current) => {
      const next = { ...(current.calendarLooks ?? {}) }
      if (lookId) {
        next[dateIso] = lookId
      } else {
        delete next[dateIso]
      }
      return {
        ...current,
        calendarLooks: next,
      }
    })
  }, [])

  const createCollection = useCallback((name: string) => {
    const timestamp = new Date().toISOString()
    const collection: LookCollection = {
      id: createId('collection'),
      name: name.trim(),
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    applyState((current) => ({
      ...current,
      lookCollections: [...(current.lookCollections ?? []), collection],
    }))
    return collection
  }, [])

  const updateCollection = useCallback((collection: LookCollection) => {
    applyState((current) => ({
      ...current,
      lookCollections: (current.lookCollections ?? []).map((existing) =>
        existing.id === collection.id
          ? {
              ...collection,
              name: collection.name.trim(),
              updatedAt: new Date().toISOString(),
            }
          : existing,
      ),
    }))
  }, [])

  const deleteCollection = useCallback((collectionId: string) => {
    applyState((current) => ({
      ...current,
      lookCollections: (current.lookCollections ?? []).filter(
        (collection) => collection.id !== collectionId,
      ),
      // Unfile any looks in this collection; they are never deleted.
      looks: (current.looks ?? []).map((look) =>
        look.collectionId === collectionId ? { ...look, collectionId: null } : look,
      ),
    }))
  }, [])

  const activeTrip = useMemo(
    () => state.trips.find((trip) => trip.id === state.activeTripId) ?? null,
    [state.trips, state.activeTripId],
  )

  const value = useMemo<StoreValue>(
    () => ({
      state,
      isLoaded,
      saveStatus,
      toast,
      notify,
      dismissToast,
      wishlistUndo,
      markItemOwned,
      undoWishlistOwned,
      dismissWishlistUndo,
      setWishlistPriority,
      addItem,
      addItems,
      updateItem,
      bulkUpdateItems,
      undoBulkUpdate,
      deleteItem,
      setSelection,
      applyLook,
      copyDayLook,
      undoCopyDayLook,
      assignLook,
      undoLookAssignment,
      propagateLookToDays,
      undoLookPropagation,
      clearSelection,
      clearRoleSelections,
      restoreRoleSelections,
      togglePackedItem,
      clearPackedItems,
      setActiveTrip,
      createTrip,
      updateTrip,
      deleteTrip,
      updateDay,
      setPreferences,
      createLook,
      updateLook,
      deleteLook,
      setCalendarLook,
      createCollection,
      updateCollection,
      deleteCollection,
      activeTrip,
    }),
    [
      state,
      isLoaded,
      saveStatus,
      toast,
      notify,
      dismissToast,
      wishlistUndo,
      markItemOwned,
      undoWishlistOwned,
      dismissWishlistUndo,
      setWishlistPriority,
      addItem,
      addItems,
      updateItem,
      bulkUpdateItems,
      undoBulkUpdate,
      deleteItem,
      setSelection,
      applyLook,
      copyDayLook,
      undoCopyDayLook,
      assignLook,
      undoLookAssignment,
      propagateLookToDays,
      undoLookPropagation,
      clearSelection,
      clearRoleSelections,
      restoreRoleSelections,
      togglePackedItem,
      clearPackedItems,
      setActiveTrip,
      createTrip,
      updateTrip,
      deleteTrip,
      updateDay,
      setPreferences,
      createLook,
      updateLook,
      deleteLook,
      setCalendarLook,
      createCollection,
      updateCollection,
      deleteCollection,
      activeTrip,
    ],
  )

  return <WardrobeContext.Provider value={value}>{children}</WardrobeContext.Provider>
}

export function useWardrobe() {
  const context = useContext(WardrobeContext)
  if (!context) throw new Error('useWardrobe must be used inside WardrobeProvider')
  return context
}
