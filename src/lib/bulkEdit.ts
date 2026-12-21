import { WARDROBE_TO_SELECTION } from '../data/categories'
import { canonicalMaterial, parseMaterialInput } from '../data/materials'
import { ownershipOf } from './ownership'
import { pruneEmptySelections } from './packing'
import { samePicks } from './lookAssignments'
import type {
  AppState,
  DaySelections,
  SelectionCategory,
  WardrobeCategory,
  WardrobeItem,
  WardrobeMaterial,
  WardrobeOwnership,
} from '../types'

export type BulkMaterialsMode = 'replace' | 'add'

export interface BulkWardrobePatch {
  category?: WardrobeCategory
  ownership?: WardrobeOwnership
  season?: string
  warmth?: number
  color?: string
  materials?: WardrobeMaterial[]
  materialsMode?: BulkMaterialsMode
  favourite?: boolean
}

export interface BulkFieldSummary {
  field: keyof Omit<BulkWardrobePatch, 'materialsMode'>
  label: string
  changedCount: number
}

export interface BulkEditSummary {
  totalSelected: number
  modifiedCount: number
  unchangedCount: number
  affectedIds: string[]
  fieldSummaries: BulkFieldSummary[]
}

export interface BulkEditUndoRecord {
  affectedIds: string[]
  previousItems: Record<string, WardrobeItem>
  expectedItems: Record<string, WardrobeItem>
  affectedDayIds: string[]
  previousDaySelections: Record<string, DaySelections | undefined>
  expectedDaySelections: Record<string, DaySelections | undefined>
  affectedLookIds: string[]
  previousLookPicks: Record<string, Partial<Record<SelectionCategory, string>>>
  expectedLookPicks: Record<string, Partial<Record<SelectionCategory, string>>>
  prunedPackedByTrip?: Record<string, string[]>
  previousPackedByTrip?: Record<string, string[]>
  expectedPackedByTrip?: Record<string, string[]>
}

function materialKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

/**
 * Normalize and deduplicate a list of materials using `canonicalMaterial`
 * while preserving first-seen order.
 */
export function normalizeMaterialList(values: readonly string[]): WardrobeMaterial[] {
  const seen = new Set<string>()
  const result: WardrobeMaterial[] = []

  for (const raw of values) {
    const parsed = raw.includes(',') || raw.includes('+') ? parseMaterialInput(raw) : [raw]
    for (const part of parsed) {
      const resolved = canonicalMaterial(part)
      if (!resolved) continue
      const key = materialKey(resolved)
      if (!key || seen.has(key)) continue
      seen.add(key)
      result.push(resolved)
    }
  }

  return result
}

function arraysEqual(a: readonly string[] | undefined, b: readonly string[] | undefined) {
  const left = a ?? []
  const right = b ?? []
  if (left.length !== right.length) return false
  return left.every((value, index) => value === right[index])
}

function computeNextMaterials(
  existing: readonly WardrobeMaterial[] | undefined,
  incoming: readonly WardrobeMaterial[],
  mode: BulkMaterialsMode,
): WardrobeMaterial[] {
  const normalizedIncoming = normalizeMaterialList(incoming)
  if (mode === 'replace') {
    return normalizedIncoming
  }
  const normalizedExisting = normalizeMaterialList(existing ?? [])
  return normalizeMaterialList([...normalizedExisting, ...normalizedIncoming])
}

function computePatchedItem(
  item: WardrobeItem,
  patch: BulkWardrobePatch,
): { next: WardrobeItem; changedFields: Array<keyof Omit<BulkWardrobePatch, 'materialsMode'>> } {
  const changedFields: Array<keyof Omit<BulkWardrobePatch, 'materialsMode'>> = []
  let next: WardrobeItem = item

  if (patch.category !== undefined && patch.category !== item.category) {
    changedFields.push('category')
    next = { ...next, category: patch.category }
  }
  if (patch.ownership !== undefined && patch.ownership !== ownershipOf(item)) {
    changedFields.push('ownership')
    next = { ...next, ownership: patch.ownership }
  }
  if (patch.season !== undefined && patch.season !== item.season) {
    changedFields.push('season')
    next = { ...next, season: patch.season }
  }
  if (patch.warmth !== undefined && patch.warmth !== item.warmth) {
    changedFields.push('warmth')
    next = { ...next, warmth: patch.warmth }
  }
  if (patch.color !== undefined) {
    const trimmed = patch.color.trim()
    if (trimmed !== item.color) {
      changedFields.push('color')
      next = {
        ...next,
        color: trimmed,
        secondaryColors: (next.secondaryColors ?? []).filter(
          (colour) => colour.toLowerCase() !== trimmed.toLowerCase(),
        ),
      }
    }
  }
  if (patch.materials !== undefined) {
    const mode = patch.materialsMode ?? 'replace'
    const nextMaterials = computeNextMaterials(item.materials, patch.materials, mode)
    if (!arraysEqual(item.materials, nextMaterials)) {
      changedFields.push('materials')
      next = { ...next, materials: nextMaterials }
    }
  }
  if (patch.favourite !== undefined && Boolean(patch.favourite) !== Boolean(item.favourite)) {
    changedFields.push('favourite')
    next = { ...next, favourite: Boolean(patch.favourite) }
  }

  return { next, changedFields }
}

const FIELD_LABELS: Record<keyof Omit<BulkWardrobePatch, 'materialsMode'>, string> = {
  category: 'Category',
  ownership: 'Ownership',
  season: 'Season',
  warmth: 'Warmth',
  color: 'Colour',
  materials: 'Materials',
  favourite: 'Favourite',
}

/**
 * Preview actual differences for a bulk edit. Unchanged items and unchanged
 * fields are excluded from modified counts.
 */
export function summarizeBulkEdit(
  wardrobe: readonly WardrobeItem[],
  selectedIds: ReadonlySet<string>,
  patch: BulkWardrobePatch,
): BulkEditSummary {
  let totalSelected = 0
  const affectedIds: string[] = []
  const fieldCounts = new Map<keyof Omit<BulkWardrobePatch, 'materialsMode'>, number>()

  for (const item of wardrobe) {
    if (!selectedIds.has(item.id)) continue
    totalSelected += 1
    const { changedFields } = computePatchedItem(item, patch)
    if (changedFields.length === 0) continue
    affectedIds.push(item.id)
    for (const field of changedFields) {
      fieldCounts.set(field, (fieldCounts.get(field) ?? 0) + 1)
    }
  }

  const fieldSummaries: BulkFieldSummary[] = []
  for (const [field, label] of Object.entries(FIELD_LABELS) as Array<
    [keyof Omit<BulkWardrobePatch, 'materialsMode'>, string]
  >) {
    const changedCount = fieldCounts.get(field) ?? 0
    if (changedCount > 0) {
      fieldSummaries.push({ field, label, changedCount })
    }
  }

  return {
    totalSelected,
    modifiedCount: affectedIds.length,
    unchangedCount: totalSelected - affectedIds.length,
    affectedIds,
    fieldSummaries,
  }
}

/**
 * Deterministic, non-overwriting migration of day selections and saved looks
 * when one or more items change category.
 *
 * Policy:
 * - Existing occupied destination slots are never overwritten.
 * - If a destination slot is empty and multiple moving items target it for the
 *   same day/role (or look), the first item in wardrobe order claims the slot;
 *   subsequent colliding items are removed from their source slot without
 *   overwriting the destination.
 */
export function migrateItemCategoryInState(
  state: Pick<AppState, 'selections' | 'looks'>,
  movedItems: Array<{ id: string; from: SelectionCategory; to: SelectionCategory }>,
) {
  if (movedItems.length === 0) {
    return {
      selections: state.selections,
      looks: state.looks,
      affectedDayIds: [] as string[],
      previousDaySelections: {} as Record<string, DaySelections | undefined>,
      expectedDaySelections: {} as Record<string, DaySelections | undefined>,
      affectedLookIds: [] as string[],
      previousLookPicks: {} as Record<string, Partial<Record<SelectionCategory, string>>>,
      expectedLookPicks: {} as Record<string, Partial<Record<SelectionCategory, string>>>,
    }
  }

  const nextSelections: Record<string, DaySelections> = { ...state.selections }
  const affectedDayIds: string[] = []
  const previousDaySelections: Record<string, DaySelections | undefined> = {}
  const expectedDaySelections: Record<string, DaySelections | undefined> = {}

  for (const [dayId, daySelections] of Object.entries(state.selections)) {
    const working: DaySelections = {}
    for (const [cat, sel] of Object.entries(daySelections) as Array<
      [SelectionCategory, NonNullable<DaySelections[SelectionCategory]>]
    >) {
      working[cat] = { ...sel }
    }

    let dayChanged = false
    for (const { id, from, to } of movedItems) {
      const source = working[from]
      if (!source || (source.primary !== id && source.secondary !== id)) continue

      const dest = { ...(working[to] ?? {}) }
      if (source.primary === id) {
        if (!dest.primary) dest.primary = id
        delete source.primary
        dayChanged = true
      }
      if (source.secondary === id) {
        if (!dest.secondary) dest.secondary = id
        delete source.secondary
        dayChanged = true
      }

      if (source.primary || source.secondary) working[from] = source
      else delete working[from]

      if (dest.primary || dest.secondary) working[to] = dest
      else delete working[to]
    }

    if (dayChanged) {
      const pruned = pruneEmptySelections({ [dayId]: working })
      affectedDayIds.push(dayId)
      previousDaySelections[dayId] = daySelections
      if (pruned[dayId]) {
        nextSelections[dayId] = pruned[dayId]
        expectedDaySelections[dayId] = pruned[dayId]
      } else {
        delete nextSelections[dayId]
        expectedDaySelections[dayId] = undefined
      }
    }
  }

  const affectedLookIds: string[] = []
  const previousLookPicks: Record<string, Partial<Record<SelectionCategory, string>>> = {}
  const expectedLookPicks: Record<string, Partial<Record<SelectionCategory, string>>> = {}

  const nextLooks = state.looks?.map((look) => {
    const workingPicks: Partial<Record<SelectionCategory, string>> = { ...look.picks }
    let lookChanged = false

    for (const { id, from, to } of movedItems) {
      if (workingPicks[from] !== id) continue
      delete workingPicks[from]
      if (!workingPicks[to]) {
        workingPicks[to] = id
      }
      lookChanged = true
    }

    if (!lookChanged) return look
    affectedLookIds.push(look.id)
    previousLookPicks[look.id] = look.picks
    expectedLookPicks[look.id] = workingPicks
    return { ...look, picks: workingPicks }
  })

  return {
    selections: nextSelections,
    looks: nextLooks,
    affectedDayIds,
    previousDaySelections,
    expectedDaySelections,
    affectedLookIds,
    previousLookPicks,
    expectedLookPicks,
  }
}

export function applyBulkWardrobePatch(
  state: AppState,
  selectedIds: ReadonlySet<string>,
  patch: BulkWardrobePatch,
  now: string,
): { nextState: AppState; undoRecord: BulkEditUndoRecord | null } {
  const affectedIds: string[] = []
  const previousItems: Record<string, WardrobeItem> = {}
  const expectedItems: Record<string, WardrobeItem> = {}
  const movedItems: Array<{ id: string; from: SelectionCategory; to: SelectionCategory }> = []
  const movedToWishlistIds = new Set<string>()

  const nextWardrobe = state.wardrobe.map((item) => {
    if (!selectedIds.has(item.id)) return item
    const { next, changedFields } = computePatchedItem(item, patch)
    if (changedFields.length === 0) return item

    const updated: WardrobeItem = { ...next, updatedAt: now }
    affectedIds.push(item.id)
    previousItems[item.id] = item
    expectedItems[item.id] = updated

    if (next.category !== item.category) {
      const from = WARDROBE_TO_SELECTION[item.category]
      const to = WARDROBE_TO_SELECTION[next.category]
      if (from !== to) {
        movedItems.push({ id: item.id, from, to })
      }
    }

    if (ownershipOf(item) === 'owned' && ownershipOf(updated) === 'wishlist') {
      movedToWishlistIds.add(item.id)
    }

    return updated
  })

  if (affectedIds.length === 0) {
    return { nextState: state, undoRecord: null }
  }

  const migration = migrateItemCategoryInState(state, movedItems)

  let nextPackedItemIds = state.packedItemIds
  const prunedPackedByTrip: Record<string, string[]> = {}
  const previousPackedByTrip: Record<string, string[]> = {}
  const expectedPackedByTrip: Record<string, string[]> = {}

  if (movedToWishlistIds.size > 0 && state.packedItemIds) {
    const workingPacked: Record<string, string[]> = { ...state.packedItemIds }
    let packingChanged = false

    for (const [tripId, ids] of Object.entries(state.packedItemIds)) {
      const pruned = ids.filter((id) => movedToWishlistIds.has(id))
      if (pruned.length === 0) continue

      const kept = ids.filter((id) => !movedToWishlistIds.has(id))
      packingChanged = true
      prunedPackedByTrip[tripId] = pruned
      previousPackedByTrip[tripId] = [...ids]
      expectedPackedByTrip[tripId] = kept

      if (kept.length > 0) {
        workingPacked[tripId] = kept
      } else {
        delete workingPacked[tripId]
      }
    }

    if (packingChanged) {
      nextPackedItemIds = workingPacked
    }
  }

  const hasPrunedPacking = Object.keys(prunedPackedByTrip).length > 0

  const nextState: AppState = {
    ...state,
    wardrobe: nextWardrobe,
    selections: migration.selections,
    ...(migration.looks !== undefined ? { looks: migration.looks } : {}),
    ...(nextPackedItemIds !== state.packedItemIds ? { packedItemIds: nextPackedItemIds } : {}),
  }

  return {
    nextState,
    undoRecord: {
      affectedIds,
      previousItems,
      expectedItems,
      affectedDayIds: migration.affectedDayIds,
      previousDaySelections: migration.previousDaySelections,
      expectedDaySelections: migration.expectedDaySelections,
      affectedLookIds: migration.affectedLookIds,
      previousLookPicks: migration.previousLookPicks,
      expectedLookPicks: migration.expectedLookPicks,
      ...(hasPrunedPacking
        ? { prunedPackedByTrip, previousPackedByTrip, expectedPackedByTrip }
        : {}),
    },
  }
}

function itemsEqual(a: WardrobeItem, b: WardrobeItem): boolean {
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.category === b.category &&
    a.color === b.color &&
    arraysEqual(a.secondaryColors, b.secondaryColors) &&
    a.style === b.style &&
    a.season === b.season &&
    a.warmth === b.warmth &&
    a.comfort === b.comfort &&
    a.walking === b.walking &&
    a.notes === b.notes &&
    a.image === b.image &&
    a.imageUrl === b.imageUrl &&
    Boolean(a.favourite) === Boolean(b.favourite) &&
    a.ownership === b.ownership &&
    a.wishlistPriority === b.wishlistPriority &&
    a.productUrl === b.productUrl &&
    arraysEqual(a.materials, b.materials) &&
    a.updatedAt === b.updatedAt
  )
}

function daySelectionsEqual(a: DaySelections | undefined, b: DaySelections | undefined): boolean {
  const left = a ?? {}
  const right = b ?? {}
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]) as Set<SelectionCategory>
  for (const key of keys) {
    if (left[key]?.primary !== right[key]?.primary) return false
    if (left[key]?.secondary !== right[key]?.secondary) return false
  }
  return true
}

/**
 * Verify that none of the affected items, day selections, or saved looks were
 * modified after the bulk edit before allowing an undo.
 */
export function canUndoBulkWardrobePatch(
  state: AppState,
  undoRecord: BulkEditUndoRecord,
): boolean {
  const itemById = new Map(state.wardrobe.map((item) => [item.id, item]))
  for (const id of undoRecord.affectedIds) {
    const current = itemById.get(id)
    const expected = undoRecord.expectedItems[id]
    if (!current || !expected || !itemsEqual(current, expected)) {
      return false
    }
  }

  for (const dayId of undoRecord.affectedDayIds) {
    if (
      !daySelectionsEqual(
        state.selections[dayId],
        undoRecord.expectedDaySelections[dayId],
      )
    ) {
      return false
    }
  }

  if (undoRecord.affectedLookIds.length > 0) {
    const lookById = new Map((state.looks ?? []).map((look) => [look.id, look]))
    for (const lookId of undoRecord.affectedLookIds) {
      const currentLook = lookById.get(lookId)
      const expectedPicks = undoRecord.expectedLookPicks[lookId]
      if (!currentLook || !expectedPicks || !samePicks(currentLook.picks, expectedPicks)) {
        return false
      }
    }
  }

  if (undoRecord.prunedPackedByTrip) {
    for (const [tripId, prunedIds] of Object.entries(undoRecord.prunedPackedByTrip)) {
      const currentPacked = new Set(state.packedItemIds?.[tripId] ?? [])
      for (const id of prunedIds) {
        if (currentPacked.has(id)) {
          return false
        }
      }
    }
  }

  return true
}

/**
 * Atomically restore the exact pre-edit item snapshots and any affected day
 * selections, saved look picks, and pruned trip packing entries, preserving all
 * unrelated state.
 */
export function undoBulkWardrobePatch(
  state: AppState,
  undoRecord: BulkEditUndoRecord,
): AppState | null {
  if (!canUndoBulkWardrobePatch(state, undoRecord)) return null

  const nextWardrobe = state.wardrobe.map(
    (item) => undoRecord.previousItems[item.id] ?? item,
  )

  let nextSelections = state.selections
  if (undoRecord.affectedDayIds.length > 0) {
    nextSelections = { ...state.selections }
    for (const dayId of undoRecord.affectedDayIds) {
      const prev = undoRecord.previousDaySelections[dayId]
      if (prev && Object.keys(prev).length > 0) {
        nextSelections[dayId] = prev
      } else {
        delete nextSelections[dayId]
      }
    }
  }

  let nextLooks = state.looks
  if (undoRecord.affectedLookIds.length > 0 && state.looks) {
    nextLooks = state.looks.map((look) => {
      if (!(look.id in undoRecord.previousLookPicks)) return look
      return { ...look, picks: undoRecord.previousLookPicks[look.id] }
    })
  }

  let nextPackedItemIds = state.packedItemIds
  if (undoRecord.prunedPackedByTrip) {
    const validTripIds = new Set(state.trips.map((trip) => trip.id))
    const workingPacked: Record<string, string[]> = { ...(state.packedItemIds ?? {}) }
    let packingRestored = false

    for (const [tripId, prunedIds] of Object.entries(undoRecord.prunedPackedByTrip)) {
      if (!validTripIds.has(tripId)) continue
      const currentTripPacked = state.packedItemIds?.[tripId] ?? []
      const expectedTripPacked = undoRecord.expectedPackedByTrip?.[tripId] ?? []
      const previousTripPacked = undoRecord.previousPackedByTrip?.[tripId] ?? []

      if (arraysEqual(currentTripPacked, expectedTripPacked)) {
        workingPacked[tripId] = [...previousTripPacked]
      } else {
        // Preserve any unrelated packing changes made on this trip after the bulk edit.
        const existingSet = new Set(currentTripPacked)
        const restored = [...currentTripPacked]
        for (const id of prunedIds) {
          if (!existingSet.has(id)) {
            existingSet.add(id)
            restored.push(id)
          }
        }
        workingPacked[tripId] = restored
      }
      packingRestored = true
    }

    if (packingRestored) {
      nextPackedItemIds = workingPacked
    }
  }

  return {
    ...state,
    wardrobe: nextWardrobe,
    selections: nextSelections,
    ...(nextLooks !== undefined ? { looks: nextLooks } : {}),
    ...(nextPackedItemIds !== state.packedItemIds ? { packedItemIds: nextPackedItemIds } : {}),
  }
}
