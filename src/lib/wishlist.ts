import type { WardrobeCategory, WardrobeItem, WishlistPriority } from '../types'

/**
 * Pure wishlist helpers — priority defaults, product-link validation, sorting,
 * filtering and deterministic read-only styling suggestions.
 *
 * Kept free of React, storage and network so they can be unit-tested and reused
 * without side effects. Only type imports are used.
 */

export type WishlistSort = 'must-have' | 'recent' | 'name'
export type WishlistPriorityFilter = 'all' | WishlistPriority

export interface WishlistUndoEntry {
  itemId: string
  itemName: string
}

export interface WishlistSuggestion {
  id: string
  /** Owned pieces paired with the anchor. The anchor itself is never included. */
  pieces: WardrobeItem[]
  complete: boolean
  /** Friendly names of categories still missing, e.g. "shoes". */
  missing: string[]
  /** Metadata-grounded explanation, omitted when nothing meaningful applies. */
  reason?: string
}

export type ProductUrlResult =
  | { ok: true; url: string | null }
  | { ok: false; error: string }

const TOP_CATEGORIES: readonly WardrobeCategory[] = ['Tops', 'Sweaters & knitwear']
const BOTTOM_CATEGORIES: readonly WardrobeCategory[] = ['Bottoms', 'Skirts']
const DRESS_CATEGORIES: readonly WardrobeCategory[] = ['Indian dresses', 'Western dresses']

function isOwnedItem(item: Pick<WardrobeItem, 'ownership'>) {
  return item.ownership !== 'wishlist'
}

function isTop(item: Pick<WardrobeItem, 'category'>) {
  return TOP_CATEGORIES.includes(item.category)
}

function isBottom(item: Pick<WardrobeItem, 'category'>) {
  return BOTTOM_CATEGORIES.includes(item.category)
}

function isDress(item: Pick<WardrobeItem, 'category'>) {
  return DRESS_CATEGORIES.includes(item.category)
}

/** Missing priority reads as Considering; never writes the field. */
export function wishlistPriorityOf(item: Pick<WardrobeItem, 'wishlistPriority'>): WishlistPriority {
  return item.wishlistPriority === 'must-have' ? 'must-have' : 'considering'
}

export function wishlistPriorityLabel(priority: WishlistPriority) {
  return priority === 'must-have' ? 'Must-have' : 'Considering'
}

export function toggleWishlistPriority(priority: WishlistPriority): WishlistPriority {
  return priority === 'must-have' ? 'considering' : 'must-have'
}

/**
 * Validate an optional product link. Whitespace-only input clears the field.
 * Anything else must parse as an http(s) URL with a host.
 */
export function validateProductUrl(input: string | null | undefined): ProductUrlResult {
  const trimmed = (input ?? '').trim()
  if (!trimmed) return { ok: true, url: null }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return { ok: false, error: 'Enter a full http:// or https:// link.' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Product links must start with http:// or https://.' }
  }

  if (!parsed.hostname) {
    return { ok: false, error: 'Enter a full http:// or https:// link.' }
  }

  return { ok: true, url: trimmed }
}

export function isValidProductUrl(value: string | null | undefined): value is string {
  return validateProductUrl(value).ok && Boolean((value ?? '').trim())
}

function priorityRank(priority: WishlistPriority) {
  return priority === 'must-have' ? 0 : 1
}

function createdAtValue(item: Pick<WardrobeItem, 'createdAt'>) {
  const value = Date.parse(item.createdAt)
  return Number.isFinite(value) ? value : 0
}

/** Stable creation order: newest createdAt first, then ID. Never reads updatedAt. */
function byRecent(a: WardrobeItem, b: WardrobeItem) {
  return createdAtValue(b) - createdAtValue(a) || a.id.localeCompare(b.id)
}

export function filterWishlistItems(
  items: readonly WardrobeItem[],
  priority: WishlistPriorityFilter,
): WardrobeItem[] {
  if (priority === 'all') return [...items]
  return items.filter((item) => wishlistPriorityOf(item) === priority)
}

export function sortWishlistItems(
  items: readonly WardrobeItem[],
  sort: WishlistSort,
): WardrobeItem[] {
  const sorted = [...items]
  switch (sort) {
    case 'recent':
      sorted.sort(byRecent)
      break
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
      break
    case 'must-have':
    default:
      sorted.sort(
        (a, b) =>
          priorityRank(wishlistPriorityOf(a)) - priorityRank(wishlistPriorityOf(b)) ||
          byRecent(a, b),
      )
      break
  }
  return sorted
}

/**
 * Undo only ever targets the current item by ID while it is still owned.
 * Any deletion or later ownership change makes the entry a safe no-op.
 */
export function undoWishlistTarget(
  wardrobe: readonly WardrobeItem[],
  entry: WishlistUndoEntry,
): WardrobeItem | null {
  const item = wardrobe.find((candidate) => candidate.id === entry.itemId)
  return item && item.ownership === 'owned' ? item : null
}

/* ---------- Styling suggestions (read-only) ---------- */

interface ColourProfile {
  hue: number | null
  neutral: boolean
}

const NEUTRAL_WORDS = [
  'black',
  'charcoal',
  'graphite',
  'grey',
  'gray',
  'slate',
  'ash',
  'white',
  'ivory',
  'cream',
  'beige',
  'sand',
  'stone',
  'taupe',
  'nude',
  'oatmeal',
  'khaki',
  'camel',
  'tan',
  'caramel',
  'brown',
  'chocolate',
  'espresso',
  'coffee',
  'mocha',
  'chestnut',
  'navy',
  'midnight',
]

const HUE_FAMILIES: Array<{ hue: number; words: string[] }> = [
  {
    hue: 345,
    words: [
      'red',
      'scarlet',
      'cherry',
      'rose',
      'raspberry',
      'burgundy',
      'maroon',
      'wine',
      'oxblood',
      'pink',
      'blush',
      'fuchsia',
      'magenta',
      'berry',
    ],
  },
  { hue: 25, words: ['orange', 'apricot', 'peach', 'coral', 'rust', 'terracotta'] },
  { hue: 48, words: ['yellow', 'mustard', 'gold', 'ochre', 'butter', 'lemon'] },
  {
    hue: 140,
    words: ['green', 'emerald', 'forest', 'olive', 'sage', 'mint', 'eucalyptus', 'teal', 'turquoise', 'aqua'],
  },
  { hue: 215, words: ['blue', 'cobalt', 'sky', 'azure', 'denim', 'indigo'] },
  { hue: 280, words: ['purple', 'violet', 'plum', 'lilac', 'lavender', 'mauve'] },
]

function colourProfile(name: string | undefined | null): ColourProfile | null {
  const text = (name ?? '').toLowerCase().trim()
  if (!text) return null
  if (NEUTRAL_WORDS.some((word) => text.includes(word))) return { hue: null, neutral: true }
  for (const family of HUE_FAMILIES) {
    if (family.words.some((word) => text.includes(word))) {
      return { hue: family.hue, neutral: false }
    }
  }
  return null
}

function hueDistance(a: number, b: number) {
  const difference = Math.abs(a - b)
  return Math.min(difference, 360 - difference)
}

function sharedMaterials(a: WardrobeItem, b: WardrobeItem) {
  const left = (a.materials ?? []).map((material) => material.toLowerCase())
  if (left.length === 0) return []
  return (b.materials ?? []).filter((material) => left.includes(material.toLowerCase()))
}

function pairScore(anchor: WardrobeItem, item: WardrobeItem) {
  let score = 0
  const anchorProfile = colourProfile(anchor.color)
  const itemProfile = colourProfile(item.color)
  if (anchorProfile && itemProfile) {
    if (anchorProfile.neutral || itemProfile.neutral) {
      score += 2.1
    } else if (anchorProfile.hue != null && itemProfile.hue != null) {
      const distance = hueDistance(anchorProfile.hue, itemProfile.hue)
      score += distance <= 40 ? 2.4 : distance >= 150 ? 2.1 : 1.4
    }
  }

  if (anchor.season && item.season) {
    if (anchor.season === item.season) score += 1.6
    else if (anchor.season === 'All seasons' || item.season === 'All seasons') score += 1
  }

  score += Math.max(0, 1.6 - Math.abs((anchor.warmth ?? 3) - (item.warmth ?? 3)) * 0.4)

  if (
    anchor.style &&
    item.style &&
    anchor.style.toLowerCase() === item.style.toLowerCase()
  ) {
    score += 1
  }

  score += Math.min(sharedMaterials(anchor, item).length, 2) * 0.5

  if (item.category === 'Shoes') {
    score += (item.walking ?? 3) * 0.3 + (item.comfort ?? 3) * 0.15
  }

  return score
}

function byPairScore(anchor: WardrobeItem) {
  return (a: WardrobeItem, b: WardrobeItem) =>
    pairScore(anchor, b) - pairScore(anchor, a) || a.id.localeCompare(b.id)
}

function comboScore(anchor: WardrobeItem, pieces: WardrobeItem[]) {
  let total = pieces.reduce((sum, piece) => sum + pairScore(anchor, piece), 0)
  for (let i = 0; i < pieces.length; i += 1) {
    for (let j = i + 1; j < pieces.length; j += 1) {
      total += pairScore(pieces[i], pieces[j]) * 0.5
    }
  }
  return total
}

function comboIds(pieces: WardrobeItem[]) {
  return pieces
    .map((piece) => piece.id)
    .sort()
    .join('|')
}

function buildBaseCombos(
  anchor: WardrobeItem,
  owned: WardrobeItem[],
  limit: number,
): WardrobeItem[][] {
  const dresses = owned.filter(isDress).sort(byPairScore(anchor))
  const tops = owned.filter(isTop).sort(byPairScore(anchor))
  const bottoms = owned.filter(isBottom).sort(byPairScore(anchor))
  const combos: WardrobeItem[][] = []

  dresses.slice(0, limit).forEach((dress) => combos.push([dress]))

  const topLimit = Math.min(tops.length, 2)
  const bottomLimit = Math.min(bottoms.length, 2)
  for (let i = 0; i < topLimit; i += 1) {
    for (let j = 0; j < bottomLimit; j += 1) {
      combos.push([tops[i], bottoms[j]])
    }
  }

  return combos
    .sort(
      (a, b) =>
        comboScore(anchor, b) - comboScore(anchor, a) ||
        comboIds(a).localeCompare(comboIds(b)),
    )
    .slice(0, limit)
}

function bestSupport(
  anchor: WardrobeItem,
  owned: WardrobeItem[],
  category: WardrobeCategory,
) {
  return owned.filter((item) => item.category === category).sort(byPairScore(anchor))[0]
}

function missingFor(anchor: WardrobeItem, pieces: WardrobeItem[]) {
  const categories = new Set<WardrobeCategory>([
    anchor.category,
    ...pieces.map((piece) => piece.category),
  ])
  const hasDress = [...categories].some((category) => DRESS_CATEGORIES.includes(category))
  const hasTop = [...categories].some((category) => TOP_CATEGORIES.includes(category))
  const hasBottom = [...categories].some((category) => BOTTOM_CATEGORIES.includes(category))
  const hasShoes = categories.has('Shoes')
  const missing: string[] = []

  if (!hasDress && !(hasTop && hasBottom)) {
    if (isTop(anchor)) missing.push('a bottom or skirt')
    else if (isBottom(anchor)) missing.push('a top or knitwear')
    else missing.push('a top and bottom or a dress')
  }
  if (!hasShoes) missing.push('shoes')

  return missing
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function reasonFor(anchor: WardrobeItem, pieces: WardrobeItem[]) {
  const reasons: string[] = []
  const anchorProfile = colourProfile(anchor.color)
  const profiles = pieces
    .map((piece) => colourProfile(piece.color))
    .filter((profile): profile is ColourProfile => Boolean(profile))

  if (anchorProfile && profiles.length > 0) {
    if ([anchorProfile, ...profiles].every((profile) => profile.neutral)) {
      reasons.push('a soft neutral palette')
    } else {
      const distances = profiles
        .filter((profile) => !profile.neutral && profile.hue != null)
        .map((profile) =>
          anchorProfile.neutral || anchorProfile.hue == null
            ? null
            : hueDistance(anchorProfile.hue, profile.hue as number),
        )
        .filter((distance): distance is number => distance != null)

      if (distances.some((distance) => distance <= 40)) {
        reasons.push('colours that sit close together')
      } else if (distances.some((distance) => distance >= 150)) {
        reasons.push('a gentle colour contrast')
      } else if (anchorProfile.neutral || profiles.some((profile) => profile.neutral)) {
        reasons.push('a neutral base that lets the colour lead')
      }
    }
  }

  if (anchor.season && pieces.some((piece) => piece.season === anchor.season)) {
    reasons.push(`works for ${anchor.season.toLowerCase()}`)
  } else if (anchor.season === 'All seasons' || pieces.some((piece) => piece.season === 'All seasons')) {
    reasons.push('easy across seasons')
  }

  if (pieces.some((piece) => Math.abs((piece.warmth ?? 3) - (anchor.warmth ?? 3)) <= 1)) {
    reasons.push('similar warmth')
  }

  if (
    anchor.style &&
    pieces.some(
      (piece) => piece.style && piece.style.toLowerCase() === anchor.style.toLowerCase(),
    )
  ) {
    reasons.push(`a shared ${anchor.style.toLowerCase()} mood`)
  }

  const sharedMaterial = pieces.flatMap((piece) => sharedMaterials(anchor, piece))[0]
  if (sharedMaterial) reasons.push(`shared ${sharedMaterial.toLowerCase()}`)

  const shoes = pieces.find((piece) => piece.category === 'Shoes')
  if (shoes && shoes.walking >= 4) reasons.push('an easy walking pair')

  if (reasons.length === 0) {
    const base = pieces.find(
      (piece) => !['Shoes', 'Outerwear', 'Accessories'].includes(piece.category),
    )
    if (base) reasons.push(`pairs with your ${base.category.toLowerCase()}`)
    else if (shoes) reasons.push('shoes to finish the look')
    else {
      const support = pieces[0]
      if (support) reasons.push(`layers with your ${support.category.toLowerCase()}`)
    }
  }

  return reasons.length > 0 ? capitalize(reasons.slice(0, 2).join(' · ')) : undefined
}

/** What owned pieces would make suggestions possible when none exist yet. */
export function wishlistStyleNeeds(anchor: WardrobeItem) {
  if (isTop(anchor)) return 'a bottom or skirt'
  if (isBottom(anchor)) return 'a top or knitwear'
  if (isDress(anchor)) return 'shoes or a light layer'
  return 'a top and bottom, or a dress'
}

/**
 * Build up to three deterministic suggestions pairing the anchor wishlist piece
 * with owned wardrobe pieces only. Complete looks are preferred; if none can be
 * formed, at most one best partial suggestion is returned with its missing
 * categories. Returns an empty list when no suitable owned pieces exist.
 */
export function buildWishlistSuggestions(
  anchor: WardrobeItem,
  wardrobe: readonly WardrobeItem[],
  limit = 3,
): WishlistSuggestion[] {
  if (!anchor || anchor.ownership !== 'wishlist') return []

  const owned = wardrobe.filter(
    (item) => item.id !== anchor.id && isOwnedItem(item),
  )

  const suggestions: WishlistSuggestion[] = []
  const seen = new Set<string>()

  const add = (candidatePieces: WardrobeItem[]) => {
    const pieces: WardrobeItem[] = []
    for (const piece of candidatePieces) {
      if (!piece || piece.id === anchor.id) continue
      if (!isOwnedItem(piece)) continue
      if (pieces.some((existing) => existing.id === piece.id)) continue
      pieces.push(piece)
    }
    if (pieces.length === 0) return

    const signature = comboIds(pieces)
    if (seen.has(signature)) return
    seen.add(signature)

    const missing = missingFor(anchor, pieces)
    suggestions.push({
      id: `wishlist-suggestion-${signature}`,
      pieces,
      complete: missing.length === 0,
      missing,
      reason: reasonFor(anchor, pieces),
    })
  }

  if (isTop(anchor)) {
    const bottoms = owned.filter(isBottom).sort(byPairScore(anchor))
    const shoes = bestSupport(anchor, owned, 'Shoes')
    const outer = bestSupport(anchor, owned, 'Outerwear')
    const accessory = bestSupport(anchor, owned, 'Accessories')

    bottoms.slice(0, limit).forEach((bottom) => {
      const pieces = [bottom]
      if (shoes) pieces.push(shoes)
      if (outer && outer.id !== shoes?.id) pieces.push(outer)
      if (accessory) pieces.push(accessory)
      add(pieces)
    })
  } else if (isBottom(anchor)) {
    const tops = owned.filter(isTop).sort(byPairScore(anchor))
    const shoes = bestSupport(anchor, owned, 'Shoes')
    const outer = bestSupport(anchor, owned, 'Outerwear')
    const accessory = bestSupport(anchor, owned, 'Accessories')

    tops.slice(0, limit).forEach((top) => {
      const pieces = [top]
      if (shoes) pieces.push(shoes)
      if (outer && outer.id !== shoes?.id) pieces.push(outer)
      if (accessory) pieces.push(accessory)
      add(pieces)
    })
  } else if (isDress(anchor)) {
    const shoes = owned.filter((item) => item.category === 'Shoes').sort(byPairScore(anchor))
    const outers = owned
      .filter((item) => item.category === 'Outerwear')
      .sort(byPairScore(anchor))
    const accessories = owned
      .filter((item) => item.category === 'Accessories')
      .sort(byPairScore(anchor))

    if (shoes.length > 0) {
      shoes.slice(0, Math.min(2, limit)).forEach((shoe, index) => {
        const pieces = [shoe]
        if (outers[0]) pieces.push(outers[0])
        if (index === 0 && accessories[0]) pieces.push(accessories[0])
        add(pieces)
      })
      if (outers.length > 1) add([shoes[0], outers[1]])
    } else if (outers.length > 0) {
      add([outers[0]])
      if (accessories[0]) add([outers[0], accessories[0]])
    }
  } else {
    // Anchor is outerwear, shoes or an accessory: build a base from owned
    // dresses or top + bottom pairings, then add supporting pieces.
    const bases = buildBaseCombos(anchor, owned, limit)
    const shoes =
      anchor.category === 'Shoes' ? undefined : bestSupport(anchor, owned, 'Shoes')
    const outer =
      anchor.category === 'Outerwear' ? undefined : bestSupport(anchor, owned, 'Outerwear')
    const accessory =
      anchor.category === 'Accessories'
        ? undefined
        : bestSupport(anchor, owned, 'Accessories')

    bases.forEach((base) => {
      const pieces = [...base]
      if (shoes) pieces.push(shoes)
      if (outer) pieces.push(outer)
      if (accessory && base.length === 1) pieces.push(accessory)
      add(pieces)
    })
  }

  const complete = suggestions.filter((suggestion) => suggestion.complete)
  if (complete.length > 0) return complete.slice(0, limit)
  return suggestions.slice(0, 1)
}
