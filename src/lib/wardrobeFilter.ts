import type { WardrobeItem } from '../types'

/**
 * The searchable text for a piece. Kept in one place so the wardrobe page and
 * the day picker always agree on what a search can match.
 */
export function wardrobeHaystack(item: WardrobeItem) {
  return [item.name, item.id, item.category, item.color, item.style, item.season, item.notes]
    .join(' ')
    .toLowerCase()
}

/** Trim and lower-case a raw query; an empty string means "no search". */
export function normalizeWardrobeQuery(query: string) {
  return query.trim().toLowerCase()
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
