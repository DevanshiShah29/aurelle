import { SELECTION_CATEGORY_ORDER } from '../data/categories'
import { isWishlist } from './ownership'
import { deriveTripPackingList, type TripPackingSummary } from './packing'
import type { DaySelections, Trip, TripDay, WardrobeCategory, WardrobeItem } from '../types'

export interface PrintOutfitPiece {
  category: WardrobeCategory
  name: string
  wishlist: boolean
}

export interface PrintDayEntry {
  day: TripDay
  primary: PrintOutfitPiece[]
  secondary: PrintOutfitPiece[]
}

export interface TripPrintData {
  trip: Trip
  days: PrintDayEntry[]
  packing: TripPackingSummary
}

function resolveRolePieces(
  daySelections: DaySelections | undefined,
  role: 'primary' | 'secondary',
  itemById: Map<string, WardrobeItem>,
): PrintOutfitPiece[] {
  if (!daySelections) return []
  const pieces: PrintOutfitPiece[] = []

  for (const category of SELECTION_CATEGORY_ORDER) {
    const itemId = daySelections[category]?.[role]
    if (!itemId) continue
    const item = itemById.get(itemId)
    if (!item) continue
    pieces.push({
      category: item.category,
      name: item.name,
      wishlist: isWishlist(item),
    })
  }

  return pieces
}

/**
 * Builds a print-ready snapshot of the entire trip: all itinerary days in order
 * (including unstyled days), clearly separated Primary/Backup pieces, and the
 * owned + wishlist packing breakdown without internal database IDs.
 */
export function buildTripPrintData(
  trip: Trip,
  selections: Record<string, DaySelections>,
  wardrobe: readonly WardrobeItem[],
  packedItemIds: readonly string[] = [],
): TripPrintData {
  const itemById = new Map(wardrobe.map((item) => [item.id, item]))
  const sortedDays = [...trip.days].sort((a, b) => a.dayNumber - b.dayNumber)

  const days: PrintDayEntry[] = sortedDays.map((day) => ({
    day,
    primary: resolveRolePieces(selections[day.id], 'primary', itemById),
    secondary: resolveRolePieces(selections[day.id], 'secondary', itemById),
  }))

  const packing = deriveTripPackingList(trip, selections, wardrobe, packedItemIds)

  return { trip, days, packing }
}
