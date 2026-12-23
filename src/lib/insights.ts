import type { DaySelections, SavedLook, Trip, WardrobeItem } from '../types'
import {
  COLOUR_GROUPS,
  needsColour,
  primaryColourGroup,
  type ColourGroupKey,
} from '../data/colourGroups'
import { CATEGORY_META, SELECTION_CATEGORY_ORDER, WARDROBE_CATEGORIES } from '../data/categories'
import { itemMaterials } from '../data/materials'
import { isOwned } from './ownership'

/**
 * Read-only wardrobe composition summary. Every count is derived from owned
 * pieces only and always reconciles to `ownedCount`; nothing here mutates the
 * input or writes state.
 */
export interface ColourInsightRow {
  key: ColourGroupKey
  label: string
  swatch: string
  soft: string
  textColor: string
  gradient?: string
  count: number
  share: number
}

export interface CategoryInsightRow {
  key: string
  label: string
  color: string
  textColor: string
  softColor: string
  count: number
  share: number
}

export interface WardrobeInsightCoverage {
  /** Owned pieces with a blank or unrecognised primary colour (counted under Other). */
  colourMissing: number
  /** Owned pieces with no recorded or inferred material. */
  materialMissing: number
  /** Owned pieces using a category outside WARDROBE_CATEGORIES (counted under Other). */
  categoryMissing: number
}

export interface DistributionInsightRow {
  key: string
  label: string
  count: number
  share: number
}

export interface PieceUtilisationEntry {
  item: WardrobeItem
  /** Number of distinct saved looks in the Lookbook containing this piece. */
  savedLookCount: number
  /** Number of distinct trip days wearing this piece (Primary and/or Backup counted once per day). */
  tripDayCount: number
}

export interface WardrobeUtilisationInsights {
  /** Owned pieces sorted by combined saved-look + trip-day usage (most styled first). */
  mostStyled: PieceUtilisationEntry[]
  /** Owned pieces used in 2 or more distinct saved looks or trip days. */
  versatileCount: number
  /** Owned pieces not yet included in any saved look or trip day. */
  neverUsed: WardrobeItem[]
}

export interface CurrencyPricingSummary {
  currency: string
  totalValue: number
  pricedCount: number
  averagePrice: number
  /** Priced pieces worn on at least one trip day. */
  wornCount: number
  /** Total trip days across priced pieces (Primary/Backup on one day count once). */
  totalWears: number
  /** Value of worn priced pieces divided by total wears; null when nothing is worn. */
  averageCostPerWear: number | null
}

export interface PiecePricingEntry {
  item: WardrobeItem
  price: number
  currency: string
  /** Distinct trip days wearing this piece (matches the piece editor's wears). */
  wearCount: number
  /** Price divided by wears; null when the piece has not been worn on a trip day. */
  costPerWear: number | null
}

export interface WardrobePricingInsights {
  /** Owned pieces with a recorded, valid purchase price. */
  pricedCount: number
  /** Owned pieces without a recorded, valid purchase price. */
  unpricedCount: number
  /** Per-currency totals, largest priced count first. */
  summaries: CurrencyPricingSummary[]
  /** Currency used for the ranked piece lists; null when no prices are recorded. */
  primaryCurrency: string | null
  /** Highest purchase prices in the primary currency, most expensive first. */
  highestPrice: PiecePricingEntry[]
  /** Lowest cost per wear among worn pieces in the primary currency. */
  bestValue: PiecePricingEntry[]
}

export interface WardrobeInsights {
  ownedCount: number
  colours: ColourInsightRow[]
  categories: CategoryInsightRow[]
  seasons: DistributionInsightRow[]
  warmth: DistributionInsightRow[]
  materials: DistributionInsightRow[]
  utilisation: WardrobeUtilisationInsights
  pricing: WardrobePricingInsights
  coverage: WardrobeInsightCoverage
}

function validItemPrice(item: WardrobeItem): number | null {
  const price = item.price
  return typeof price === 'number' && Number.isFinite(price) && price > 0 ? price : null
}

function itemCurrency(item: WardrobeItem): string {
  return item.priceCurrency?.trim() || '₹'
}

/** Display-only fallback for legacy/unexpected categories; not a storage category. */
const OTHER_CATEGORY_ROW = {
  key: 'other',
  label: 'Other',
  color: '#9a948c',
  textColor: '#746e66',
  softColor: '#eeeae5',
}

const SUPPORTED_CATEGORIES = new Set<string>(WARDROBE_CATEGORIES)

export function buildWardrobeInsights(
  items: readonly WardrobeItem[],
  looks: readonly SavedLook[] = [],
  selections: Record<string, DaySelections> = {},
  trips?: readonly Trip[],
): WardrobeInsights {
  const owned = items.filter(isOwned)
  const ownedCount = owned.length

  const colourCounts = new Map<ColourGroupKey, number>()
  const categoryCounts = new Map<string, number>()
  const seasonCounts = new Map<string, number>()
  const warmthCounts = new Map<'light' | 'medium' | 'warm', number>()
  const materialCounts = new Map<string, number>()
  let colourMissing = 0
  let materialMissing = 0
  let categoryMissing = 0

  for (const item of owned) {
    const colourKey = primaryColourGroup(item)
    colourCounts.set(colourKey, (colourCounts.get(colourKey) ?? 0) + 1)
    if (needsColour(item)) colourMissing += 1

    const rawCategory = String(item.category ?? '')
    if (SUPPORTED_CATEGORIES.has(rawCategory)) {
      categoryCounts.set(rawCategory, (categoryCounts.get(rawCategory) ?? 0) + 1)
    } else {
      categoryCounts.set(OTHER_CATEGORY_ROW.key, (categoryCounts.get(OTHER_CATEGORY_ROW.key) ?? 0) + 1)
      categoryMissing += 1
    }

    const seasonLabel = item.season?.trim() || 'Unspecified'
    seasonCounts.set(seasonLabel, (seasonCounts.get(seasonLabel) ?? 0) + 1)

    const warmthBand = item.warmth <= 2 ? 'light' : item.warmth === 3 ? 'medium' : 'warm'
    warmthCounts.set(warmthBand, (warmthCounts.get(warmthBand) ?? 0) + 1)

    const materials = new Set(itemMaterials(item))
    if (materials.size === 0) {
      materialMissing += 1
    } else {
      for (const material of materials) {
        materialCounts.set(material, (materialCounts.get(material) ?? 0) + 1)
      }
    }
  }

  const shareFor = (count: number) => (ownedCount > 0 ? count / ownedCount : 0)

  const lookCountByItem = new Map<string, number>()
  for (const look of looks) {
    const seenInLook = new Set<string>()
    for (const category of SELECTION_CATEGORY_ORDER) {
      const id = look.picks?.[category]
      if (id) seenInLook.add(id)
    }
    for (const id of seenInLook) {
      lookCountByItem.set(id, (lookCountByItem.get(id) ?? 0) + 1)
    }
  }

  const validDayIds = trips
    ? new Set(trips.flatMap((trip) => trip.days.map((day) => day.id)))
    : null
  const tripDayCountByItem = new Map<string, number>()
  for (const [dayId, daySelections] of Object.entries(selections)) {
    if (validDayIds && !validDayIds.has(dayId)) continue
    if (!daySelections) continue
    // Deduplicate Primary and Backup within the same day so a piece worn in
    // both roles on Day N counts as 1 trip day, never 2.
    const seenOnDay = new Set<string>()
    for (const category of SELECTION_CATEGORY_ORDER) {
      const slot = daySelections[category]
      if (!slot) continue
      if (slot.primary) seenOnDay.add(slot.primary)
      if (slot.secondary) seenOnDay.add(slot.secondary)
    }
    for (const id of seenOnDay) {
      tripDayCountByItem.set(id, (tripDayCountByItem.get(id) ?? 0) + 1)
    }
  }

  const styledEntries: PieceUtilisationEntry[] = []
  const neverUsed: WardrobeItem[] = []
  let versatileCount = 0

  for (const item of owned) {
    const savedLookCount = lookCountByItem.get(item.id) ?? 0
    const tripDayCount = tripDayCountByItem.get(item.id) ?? 0
    if (savedLookCount === 0 && tripDayCount === 0) {
      neverUsed.push(item)
    } else {
      styledEntries.push({ item, savedLookCount, tripDayCount })
      if (savedLookCount + tripDayCount >= 2) {
        versatileCount += 1
      }
    }
  }

  styledEntries.sort(
    (a, b) =>
      b.savedLookCount + b.tripDayCount - (a.savedLookCount + a.tripDayCount) ||
      b.tripDayCount - a.tripDayCount ||
      b.savedLookCount - a.savedLookCount ||
      a.item.name.localeCompare(b.item.name),
  )
  neverUsed.sort((a, b) => a.name.localeCompare(b.name))

  const currencyStats = new Map<
    string,
    { totalValue: number; pricedCount: number; wornCount: number; wornValue: number; totalWears: number }
  >()
  const pricedEntries: PiecePricingEntry[] = []
  for (const item of owned) {
    const price = validItemPrice(item)
    if (price === null) continue
    const currency = itemCurrency(item)
    const wearCount = tripDayCountByItem.get(item.id) ?? 0
    const costPerWear = wearCount > 0 ? price / wearCount : null
    pricedEntries.push({ item, price, currency, wearCount, costPerWear })

    const stats = currencyStats.get(currency) ?? {
      totalValue: 0,
      pricedCount: 0,
      wornCount: 0,
      wornValue: 0,
      totalWears: 0,
    }
    stats.totalValue += price
    stats.pricedCount += 1
    if (wearCount > 0) {
      stats.wornCount += 1
      stats.wornValue += price
      stats.totalWears += wearCount
    }
    currencyStats.set(currency, stats)
  }

  const pricingSummaries: CurrencyPricingSummary[] = Array.from(currencyStats.entries())
    .map(([currency, stats]) => ({
      currency,
      totalValue: stats.totalValue,
      pricedCount: stats.pricedCount,
      averagePrice: stats.pricedCount > 0 ? stats.totalValue / stats.pricedCount : 0,
      wornCount: stats.wornCount,
      totalWears: stats.totalWears,
      averageCostPerWear: stats.totalWears > 0 ? stats.wornValue / stats.totalWears : null,
    }))
    .sort((a, b) => b.pricedCount - a.pricedCount || a.currency.localeCompare(b.currency))

  const primaryCurrency = pricingSummaries[0]?.currency ?? null
  const primaryEntries = primaryCurrency
    ? pricedEntries.filter((entry) => entry.currency === primaryCurrency)
    : []

  const highestPrice = [...primaryEntries]
    .sort((a, b) => b.price - a.price || a.item.name.localeCompare(b.item.name))
    .slice(0, 5)

  const bestValue = primaryEntries
    .filter((entry) => entry.costPerWear !== null)
    .sort(
      (a, b) =>
        (a.costPerWear ?? Infinity) - (b.costPerWear ?? Infinity) ||
        b.wearCount - a.wearCount ||
        a.price - b.price ||
        a.item.name.localeCompare(b.item.name),
    )
    .slice(0, 5)

  const pricing: WardrobePricingInsights = {
    pricedCount: pricedEntries.length,
    unpricedCount: ownedCount - pricedEntries.length,
    summaries: pricingSummaries,
    primaryCurrency,
    highestPrice,
    bestValue,
  }

  const colours: ColourInsightRow[] = COLOUR_GROUPS.flatMap((group) => {
    const count = colourCounts.get(group.key) ?? 0
    if (count === 0) return []
    return [
      {
        key: group.key,
        label: group.label,
        swatch: group.swatch,
        soft: group.soft,
        textColor: group.textColor,
        ...(group.gradient ? { gradient: group.gradient } : {}),
        count,
        share: shareFor(count),
      },
    ]
  })

  const categories: CategoryInsightRow[] = WARDROBE_CATEGORIES.flatMap((category) => {
    const count = categoryCounts.get(category) ?? 0
    if (count === 0) return []
    const meta = CATEGORY_META[category]
    return [
      {
        key: category,
        label: category,
        color: meta.color,
        textColor: meta.textColor,
        softColor: meta.softColor,
        count,
        share: shareFor(count),
      },
    ]
  })

  const otherCategoryCount = categoryCounts.get(OTHER_CATEGORY_ROW.key) ?? 0
  if (otherCategoryCount > 0) {
    categories.push({
      ...OTHER_CATEGORY_ROW,
      count: otherCategoryCount,
      share: shareFor(otherCategoryCount),
    })
  }

  const seasons: DistributionInsightRow[] = Array.from(seasonCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label, count]) => ({
      key: label.toLowerCase(),
      label,
      count,
      share: shareFor(count),
    }))

  const warmthOrder: Array<{ key: 'light' | 'medium' | 'warm'; label: string }> = [
    { key: 'light', label: 'Light (1–2)' },
    { key: 'medium', label: 'Medium (3)' },
    { key: 'warm', label: 'Warm (4–5)' },
  ]
  const warmth: DistributionInsightRow[] = warmthOrder.flatMap(({ key, label }) => {
    const count = warmthCounts.get(key) ?? 0
    if (count === 0) return []
    return [{ key, label, count, share: shareFor(count) }]
  })

  const materials: DistributionInsightRow[] = Array.from(materialCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([label, count]) => ({
      key: label.toLowerCase(),
      label,
      count,
      share: shareFor(count),
    }))

  return {
    ownedCount,
    colours,
    categories,
    seasons,
    warmth,
    materials,
    utilisation: {
      mostStyled: styledEntries.slice(0, 6),
      versatileCount,
      neverUsed,
    },
    pricing,
    coverage: { colourMissing, materialMissing, categoryMissing },
  }
}

export function colourCoverageNote(colourMissing: number) {
  if (colourMissing === 0) return 'Every owned piece has a recognised colour group.'
  const piece = colourMissing === 1 ? 'piece has' : 'pieces have'
  const pronoun = colourMissing === 1 ? 'It is' : 'They are'
  return `${colourMissing} owned ${piece} no recognised colour group. ${pronoun} already counted in the Other row above — this note is not an additional count.`
}

export function materialCoverageNote(materialMissing: number) {
  if (materialMissing === 0) return 'Every owned piece has a recorded or inferred material.'
  if (materialMissing === 1) {
    return '1 owned piece has no material recorded or inferred from its name or notes.'
  }
  return `${materialMissing} owned pieces have no material recorded or inferred from their names or notes.`
}

export function categoryCoverageNote(categoryMissing: number) {
  if (categoryMissing === 0) return 'Every owned piece uses a standard wardrobe category.'
  const piece = categoryMissing === 1 ? 'piece uses' : 'pieces use'
  const pronoun = categoryMissing === 1 ? 'It is' : 'They are'
  return `${categoryMissing} owned ${piece} a category outside the standard list. ${pronoun} already counted in the Other row above — this note is not an additional count.`
}

export function priceCoverageNote(priceMissing: number) {
  if (priceMissing === 0) return 'Every owned piece has a recorded purchase price.'
  if (priceMissing === 1) return '1 owned piece has no purchase price recorded yet.'
  return `${priceMissing} owned pieces have no purchase price recorded yet.`
}
