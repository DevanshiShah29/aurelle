import type { WardrobeItem } from '../types'

/**
 * Normalise free text for matching: case-fold, turn punctuation and repeated
 * spaces into single spaces, and trim. This lets "black, midi", "black-midi"
 * and "Black  Midi" all match the same piece.
 */
function normalizeWardrobeText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/**
 * The searchable text for a piece. Kept in one place so the wardrobe page and
 * the day picker always agree on what a search can match.
 */
export function wardrobeHaystack(item: WardrobeItem) {
  return normalizeWardrobeText(
    [item.name, item.id, item.category, item.color, item.style, item.season, item.notes].join(' '),
  )
}

/** Trim, case-fold and punctuation-normalise a raw query; empty means "no search". */
export function normalizeWardrobeQuery(query: string) {
  return normalizeWardrobeText(query)
}

/**
 * Match a piece against a free-text query. Every word must appear somewhere in
 * the haystack, so "black midi" finds a black midi skirt even though the two
 * words are not adjacent in the item's fields. Order does not matter.
 */
export function matchesWardrobeQuery(item: WardrobeItem, query: string) {
  const normalized = normalizeWardrobeQuery(query)
  if (!normalized) return true

  const haystack = wardrobeHaystack(item)
  const terms = normalized.split(/\s+/).filter(Boolean)
  return terms.every((term) => haystack.includes(term))
}

/** Seasons offered as picker filters. "All seasons" pieces match every one. */
export const SEASON_FILTERS = ['Winter', 'Spring', 'Summer', 'Monsoon', 'Autumn'] as const

export type SeasonFilter = (typeof SEASON_FILTERS)[number]

/** Warmth is grouped so the picker stays a small, calm set of choices. */
export type WarmthBand = 'light' | 'medium' | 'warm'

export const WARMTH_BAND_LABELS: Record<WarmthBand, string> = {
  light: 'Light',
  medium: 'Medium',
  warm: 'Warm',
}

const WARMTH_RANGES: Record<WarmthBand, { min: number; max: number }> = {
  light: { min: 1, max: 2 },
  medium: { min: 3, max: 3 },
  warm: { min: 4, max: 5 },
}

export interface WardrobeFilters {
  query?: string
  season?: SeasonFilter | null
  warmth?: WarmthBand | null
  favouritesOnly?: boolean
}

export function matchesSeason(item: WardrobeItem, season?: SeasonFilter | null) {
  if (!season) return true
  return item.season === 'All seasons' || item.season === season
}

export function matchesWarmth(item: WardrobeItem, warmth?: WarmthBand | null) {
  if (!warmth) return true
  const range = WARMTH_RANGES[warmth]
  return item.warmth >= range.min && item.warmth <= range.max
}

/**
 * A piece matches when every active group agrees. Groups combine with AND;
 * inside a group only one value can be active at a time.
 */
export function matchesWardrobeFilters(item: WardrobeItem, filters: WardrobeFilters) {
  return (
    matchesSeason(item, filters.season) &&
    matchesWarmth(item, filters.warmth) &&
    (!filters.favouritesOnly || Boolean(item.favourite)) &&
    matchesWardrobeQuery(item, filters.query ?? '')
  )
}
