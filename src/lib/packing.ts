import { SELECTION_CATEGORY_ORDER, WARDROBE_CATEGORIES } from '../data/categories'
import { isOwned, isWishlist } from './ownership'
import type {
  DaySelections,
  SelectionCategory,
  SelectionRole,
  Trip,
  WardrobeCategory,
  WardrobeItem,
} from '../types'

export interface PackingDayAppearance {
  dayId: string
  dayNumber: number
  title: string
  roles: SelectionRole[]
}

export interface PackingPieceEntry {
  item: WardrobeItem
  appearances: PackingDayAppearance[]
  dayCount: number
  packed: boolean
}

export interface PackingCategoryGroup {
  category: WardrobeCategory
  items: PackingPieceEntry[]
}

export interface TripPackingSummary {
  ownedGroups: PackingCategoryGroup[]
  wishlistItems: PackingPieceEntry[]
  ownedCount: number
  packedCount: number
  wishlistCount: number
  percentPacked: number
}

/**
 * Removes empty category objects and empty day entries from `selections`
 * so cleared looks never leave `{ [category]: {} }` shells behind.
 */
export function pruneEmptySelections(
  selections: Record<string, DaySelections>,
): Record<string, DaySelections> {
  const next: Record<string, DaySelections> = {}

  for (const [dayId, daySelections] of Object.entries(selections)) {
    if (!daySelections || typeof daySelections !== 'object') continue
    const cleanedDay: DaySelections = {}

    for (const [category, entry] of Object.entries(daySelections) as Array<
      [SelectionCategory, DaySelections[SelectionCategory]]
    >) {
      if (!entry || typeof entry !== 'object') continue
      const primary = typeof entry.primary === 'string' && entry.primary ? entry.primary : undefined
      const secondary =
        typeof entry.secondary === 'string' && entry.secondary ? entry.secondary : undefined
      if (primary || secondary) {
        cleanedDay[category] = {
          ...(primary ? { primary } : {}),
          ...(secondary ? { secondary } : {}),
        }
      }
    }

    if (Object.keys(cleanedDay).length > 0) {
      next[dayId] = cleanedDay
    }
  }

  return next
}

/**
 * Removes `itemId` from every trip's packed list and drops empty trip entries.
 */
export function prunePackedItemId(
  packedItemIds: Record<string, string[]> | undefined,
  itemId: string,
): Record<string, string[]> {
  if (!packedItemIds) return {}
  const next: Record<string, string[]> = {}
  for (const [tripId, ids] of Object.entries(packedItemIds)) {
    const filtered = ids.filter((id) => id !== itemId)
    if (filtered.length > 0) {
      next[tripId] = filtered
    }
  }
  return next
}

/**
 * Normalizes persisted `packedItemIds` by keeping only known trips,
 * deduplicated owned item IDs, and dropping empty trip entries.
 */
export function normalizePackedItemIds(
  raw: unknown,
  trips: readonly Trip[],
  wardrobe: readonly WardrobeItem[],
): Record<string, string[]> {
  if (!raw || typeof raw !== 'object') return {}
  const tripIds = new Set(trips.map((trip) => trip.id))
  const ownedIds = new Set(wardrobe.filter(isOwned).map((item) => item.id))
  const normalized: Record<string, string[]> = {}

  for (const [tripId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!tripIds.has(tripId) || !Array.isArray(value)) continue
    const seen = new Set<string>()
    for (const entry of value) {
      if (typeof entry === 'string' && ownedIds.has(entry)) {
        seen.add(entry)
      }
    }
    if (seen.size > 0) {
      normalized[tripId] = Array.from(seen)
    }
  }

  return normalized
}

/**
 * Derives a trip's packing list strictly from its day selections.
 * Owned items are grouped by wardrobe category and track packed state;
 * wishlist items are separated as items to acquire, never packable owned items.
 */
export function deriveTripPackingList(
  trip: Trip,
  selections: Record<string, DaySelections>,
  wardrobe: readonly WardrobeItem[],
  packedItemIds: readonly string[] = [],
): TripPackingSummary {
  const itemById = new Map(wardrobe.map((item) => [item.id, item]))
  const packedSet = new Set(packedItemIds)
  const sortedDays = [...trip.days].sort((a, b) => a.dayNumber - b.dayNumber)

  const byItem = new Map<
    string,
    {
      item: WardrobeItem
      byDay: Map<string, PackingDayAppearance>
    }
  >()

  for (const day of sortedDays) {
    const daySel = selections[day.id]
    if (!daySel) continue

    for (const role of ['primary', 'secondary'] as const) {
      for (const category of SELECTION_CATEGORY_ORDER) {
        const itemId = daySel[category]?.[role]
        if (!itemId) continue
        const item = itemById.get(itemId)
        if (!item) continue

        let record = byItem.get(item.id)
        if (!record) {
          record = { item, byDay: new Map() }
          byItem.set(item.id, record)
        }

        let appearance = record.byDay.get(day.id)
        if (!appearance) {
          appearance = {
            dayId: day.id,
            dayNumber: day.dayNumber,
            title: day.title,
            roles: [],
          }
          record.byDay.set(day.id, appearance)
        }
        if (!appearance.roles.includes(role)) {
          appearance.roles.push(role)
        }
      }
    }
  }

  const ownedByCategory = new Map<WardrobeCategory, PackingPieceEntry[]>()
  const wishlistItems: PackingPieceEntry[] = []
  let ownedCount = 0
  let packedCount = 0

  for (const { item, byDay } of byItem.values()) {
    const appearances = Array.from(byDay.values()).sort((a, b) => a.dayNumber - b.dayNumber)
    const entry: PackingPieceEntry = {
      item,
      appearances,
      dayCount: appearances.length,
      packed: isOwned(item) && packedSet.has(item.id),
    }

    if (isWishlist(item)) {
      wishlistItems.push(entry)
    } else {
      ownedCount += 1
      if (entry.packed) packedCount += 1
      const list = ownedByCategory.get(item.category) ?? []
      list.push(entry)
      ownedByCategory.set(item.category, list)
    }
  }

  const ownedGroups: PackingCategoryGroup[] = WARDROBE_CATEGORIES.flatMap((category) => {
    const items = ownedByCategory.get(category)
    if (!items || items.length === 0) return []
    items.sort((a, b) => a.item.name.localeCompare(b.item.name))
    return [{ category, items }]
  })

  const categoryOrder = new Map(WARDROBE_CATEGORIES.map((category, index) => [category, index]))
  wishlistItems.sort(
    (a, b) =>
      (categoryOrder.get(a.item.category) ?? 99) - (categoryOrder.get(b.item.category) ?? 99) ||
      a.item.name.localeCompare(b.item.name),
  )

  return {
    ownedGroups,
    wishlistItems,
    ownedCount,
    packedCount,
    wishlistCount: wishlistItems.length,
    percentPacked: ownedCount > 0 ? Math.round((packedCount / ownedCount) * 100) : 0,
  }
}

/**
 * Maps each item ID to the sorted list of *other* day numbers in `trip`
 * where it is already selected (in primary or backup).
 */
export function itemRewearDays(
  trip: Trip,
  selections: Record<string, DaySelections>,
  currentDayId: string,
): Map<string, number[]> {
  const rewear = new Map<string, Set<number>>()

  for (const day of trip.days) {
    if (day.id === currentDayId) continue
    const daySel = selections[day.id]
    if (!daySel) continue

    for (const category of SELECTION_CATEGORY_ORDER) {
      const entry = daySel[category]
      if (!entry) continue
      for (const itemId of [entry.primary, entry.secondary]) {
        if (!itemId) continue
        let days = rewear.get(itemId)
        if (!days) {
          days = new Set()
          rewear.set(itemId, days)
        }
        days.add(day.dayNumber)
      }
    }
  }

  const result = new Map<string, number[]>()
  for (const [itemId, days] of rewear.entries()) {
    result.set(
      itemId,
      Array.from(days).sort((a, b) => a - b),
    )
  }
  return result
}
