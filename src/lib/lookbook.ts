import type { LookCollection, SavedLook, WardrobeItem } from '../types'

/**
 * Pure lookbook helpers — filtering, sorting and naming. Kept free of React and
 * storage so they can be unit-tested and reused by the page and any later
 * surfaces (Wishlist styling, occasion styling).
 */

export type LookSort = 'updated' | 'newest' | 'name' | 'pieces'

export interface LookFilters {
  /** Match looks filed under this collection. */
  collectionId?: string | null
  /** Match only favourite looks. */
  favouritesOnly?: boolean
  /** Match looks tagged with this occasion (case-insensitive). */
  occasion?: string
  /** Free-text query matched against the look and its pieces. */
  query?: string
}

function normalizeLookText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function splitTerms(query: string): string[] {
  return normalizeLookText(query).split(/\s+/).filter(Boolean)
}

/** Searchable text for a look, including the pieces it is made from. */
export function lookHaystack(
  look: SavedLook,
  itemById: Map<string, WardrobeItem>,
  collectionName?: string,
): string {
  const pieces = Object.values(look.picks).filter(
    (id): id is string => typeof id === 'string',
  )
  const pieceText = pieces
    .map((id) => {
      const item = itemById.get(id)
      return item ? `${item.name} ${item.id} ${item.color} ${item.style}` : id
    })
    .join(' ')
  return normalizeLookText(
    [
      look.name,
      look.notes,
      ...(look.occasions ?? []),
      collectionName ?? '',
      pieceText,
    ].join(' '),
  )
}

export function matchesLookQuery(
  look: SavedLook,
  query: string,
  itemById: Map<string, WardrobeItem>,
  collectionName?: string,
): boolean {
  const terms = splitTerms(query)
  if (terms.length === 0) return true
  const haystack = lookHaystack(look, itemById, collectionName)
  return terms.every((term) => haystack.includes(term))
}

/** The collections referenced by looks are still valid; orphans read as unfiled. */
export function filterLooks(
  looks: readonly SavedLook[],
  filters: LookFilters,
  itemById: Map<string, WardrobeItem>,
  collectionById: Map<string, LookCollection>,
): SavedLook[] {
  return looks.filter((look) => {
    if (filters.favouritesOnly && !look.favourite) return false
    if (filters.collectionId != null) {
      if ((look.collectionId ?? null) !== filters.collectionId) return false
    }
    if (filters.occasion) {
      const key = filters.occasion.toLowerCase()
      if (!(look.occasions ?? []).some((tag) => tag.toLowerCase() === key)) {
        return false
      }
    }
    if (filters.query) {
      const collectionName = look.collectionId
        ? collectionById.get(look.collectionId)?.name
        : undefined
      if (!matchesLookQuery(look, filters.query, itemById, collectionName)) return false
    }
    return true
  })
}

export function sortLooks(looks: readonly SavedLook[], sort: LookSort): SavedLook[] {
  const sorted = [...looks]
  switch (sort) {
    case 'newest':
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      break
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
      break
    case 'pieces':
      sorted.sort((a, b) => {
        const countA = Object.values(a.picks).filter((id) => typeof id === 'string').length
        const countB = Object.values(b.picks).filter((id) => typeof id === 'string').length
        return countB - countA || b.updatedAt.localeCompare(a.updatedAt)
      })
      break
    case 'updated':
    default:
      sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      break
  }
  return sorted
}

/** Distinct occasion tags across a set of looks, in first-seen order. */
export function distinctOccasions(looks: readonly SavedLook[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const look of looks) {
    for (const tag of look.occasions ?? []) {
      const key = tag.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      out.push(tag)
    }
  }
  return out
}

/** "Untitled look", "Untitled look 2", … skipping any name already in use. */
export function nextLookName(existingNames: readonly string[]): string {
  const used = new Set(existingNames.map((name) => name.trim().toLowerCase()))
  let index = 0
  let candidate: string
  do {
    index += 1
    candidate = index === 1 ? 'Untitled look' : `Untitled look ${index}`
  } while (used.has(candidate.toLowerCase()))
  return candidate
}

/** A "Copy of …" name that is unique among the existing look names. */
export function duplicateLookName(
  sourceName: string,
  existingNames: readonly string[],
): string {
  const used = new Set(existingNames.map((name) => name.trim().toLowerCase()))
  const base = sourceName.trim() || 'Untitled look'
  let index = 0
  let candidate = `${base} (copy)`
  while (used.has(candidate.toLowerCase())) {
    index += 1
    candidate = `${base} (copy ${index})`
  }
  return candidate
}

export function isValidLookCollection(value: unknown): value is LookCollection {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<LookCollection>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0
  )
}

/** Keep only structurally valid collections, de-duplicated by id. */
export function normalizeLookCollections(value: unknown): LookCollection[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const out: LookCollection[] = []
  for (const entry of value) {
    if (!isValidLookCollection(entry)) continue
    if (seen.has(entry.id)) continue
    seen.add(entry.id)
    out.push(entry)
  }
  return out
}
