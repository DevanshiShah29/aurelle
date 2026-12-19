import {
  SELECTION_CATEGORY_ORDER,
  WARDROBE_TO_SELECTION,
} from '../data/categories'
import { itemMaterials } from '../data/materials'
import { normalizeOccasion } from '../data/occasions'
import { buildIncomingSelections } from './lookAssignments'
import { evaluateOutfit } from './outfit'
import { isOwned } from './ownership'
import type {
  DaySelections,
  OutfitLook,
  SelectionCategory,
  TripDay,
  WardrobeItem,
} from '../types'

/**
 * Phase 4 — Occasion Styling.
 *
 * Pure, deterministic composition over owned wardrobe items. Colour harmony,
 * completeness and evaluation come from the unchanged `evaluateOutfit`; this
 * module only builds coherent candidates, applies a transparent lexicographic
 * occasion-fit ordering, and explains matched metadata cues. It never mutates
 * inputs, writes storage or calls the network.
 */

export type OccasionContextKey = 'walking' | 'cold' | 'modest'

export const OCCASION_CONTEXT_OPTIONS: ReadonlyArray<{
  key: OccasionContextKey
  label: string
  description: string
}> = [
  {
    key: 'walking',
    label: 'Lots of walking',
    description: 'Prefers shoes marked walking 4/5 or higher.',
  },
  {
    key: 'cold',
    label: 'Cold weather',
    description: 'Prefers a knit or outer layer marked warmth 4/5 or higher.',
  },
  {
    key: 'modest',
    label: 'Modest coverage',
    description:
      'Requires an explicit coverage cue in the piece name or notes — never inferred from style labels.',
  },
]

export type OccasionPicks = Partial<Record<SelectionCategory, string>>

export interface OccasionSuggestion {
  id: string
  picks: OccasionPicks
  pieces: WardrobeItem[]
  complete: boolean
  /** Plain-language missing groups; empty for a complete look. */
  missing: string[]
  /** Documented metadata matches only; omitted when nothing applies. */
  reasons: string[]
  /** Selected context toggles not confirmed by saved metadata. */
  unmetContext: OccasionContextKey[]
}

export interface OccasionStyleResult {
  occasion: string
  suggestions: OccasionSuggestion[]
  /** Profile label matched from a preset or documented free-text cue. */
  matchedProfile: string | null
  /** True when a free-text occasion had no documented profile cue. */
  usedFallback: boolean
  ownedCount: number
  emptyReason: 'no-owned-pieces' | 'no-suggestions' | null
}

type BaseShape =
  | 'indianDress'
  | 'westernDress'
  | 'separatesBottom'
  | 'separatesSkirt'

type ShapeTier = 0 | 1 | 2

interface OccasionProfile {
  key: string
  label: string
  keywords: string[]
  shapeTier: Record<BaseShape, ShapeTier>
  /** Exact existing `WardrobeItem.style` labels that are positive cues. */
  styleCues: string[]
  /** Exact existing style labels that are discouraged for this occasion. */
  discouragedStyles: string[]
  /** Existing material labels that are positive cues. */
  materialCues: string[]
}

function tiers(
  indianDress: ShapeTier,
  westernDress: ShapeTier,
  separatesBottom: ShapeTier,
  separatesSkirt: ShapeTier,
): Record<BaseShape, ShapeTier> {
  return { indianDress, westernDress, separatesBottom, separatesSkirt }
}

const PROFILES: readonly OccasionProfile[] = [
  {
    key: 'everyday',
    label: 'Everyday',
    keywords: ['everyday', 'daily', 'casual day', 'errand'],
    shapeTier: tiers(1, 1, 0, 1),
    styleCues: ['Casual', 'Minimal', 'Classic'],
    discouragedStyles: ['Loungewear'],
    materialCues: ['Cotton', 'Denim', 'Linen'],
  },
  {
    key: 'work',
    label: 'Work',
    keywords: ['work', 'office', 'interview', 'meeting'],
    shapeTier: tiers(1, 0, 0, 1),
    styleCues: ['Classic', 'Smart casual', 'Minimal'],
    discouragedStyles: ['Loungewear', 'Sporty'],
    materialCues: ['Cotton', 'Linen', 'Wool', 'Tweed'],
  },
  {
    key: 'brunch',
    label: 'Brunch',
    keywords: ['brunch', 'lunch', 'cafe'],
    shapeTier: tiers(1, 1, 1, 0),
    styleCues: ['Feminine', 'Smart casual', 'Classic'],
    discouragedStyles: ['Sporty'],
    materialCues: ['Linen', 'Cotton', 'Chiffon'],
  },
  {
    key: 'date-night',
    label: 'Date night',
    keywords: ['date night', 'date', 'anniversary', 'romantic'],
    shapeTier: tiers(1, 0, 1, 0),
    styleCues: ['Feminine', 'Boho', 'Classic'],
    discouragedStyles: ['Loungewear', 'Sporty'],
    materialCues: ['Silk', 'Satin', 'Velvet', 'Lace'],
  },
  {
    key: 'dinner',
    label: 'Dinner',
    keywords: ['dinner', 'dining'],
    shapeTier: tiers(1, 0, 1, 0),
    styleCues: ['Classic', 'Feminine', 'Minimal'],
    discouragedStyles: ['Loungewear', 'Sporty'],
    materialCues: ['Silk', 'Satin', 'Velvet', 'Lace'],
  },
  {
    key: 'wedding-guest',
    label: 'Wedding guest',
    keywords: ['wedding', 'sangeet', 'mehendi', 'reception', 'marriage'],
    shapeTier: tiers(0, 0, 2, 1),
    styleCues: ['Ethnic', 'Feminine', 'Classic'],
    discouragedStyles: ['Loungewear', 'Sporty'],
    materialCues: ['Silk', 'Satin', 'Georgette', 'Organza', 'Lace', 'Velvet'],
  },
  {
    key: 'party',
    label: 'Party',
    keywords: ['party', 'cocktail', 'celebration', 'club'],
    shapeTier: tiers(1, 0, 1, 1),
    styleCues: ['Feminine', 'Boho', 'Classic'],
    discouragedStyles: ['Loungewear', 'Sporty'],
    materialCues: ['Satin', 'Velvet', 'Lace', 'Organza'],
  },
  {
    key: 'festival',
    label: 'Festival',
    keywords: ['festival', 'concert', 'fair', 'mela'],
    shapeTier: tiers(0, 1, 1, 1),
    styleCues: ['Boho', 'Casual', 'Ethnic'],
    discouragedStyles: ['Loungewear'],
    materialCues: ['Cotton', 'Linen', 'Crochet', 'Denim'],
  },
  {
    key: 'travel',
    label: 'Travel',
    keywords: ['travel', 'airport', 'flight', 'road trip', 'vacation', 'holiday'],
    shapeTier: tiers(1, 1, 0, 1),
    styleCues: ['Casual', 'Minimal', 'Sporty'],
    discouragedStyles: ['Loungewear'],
    materialCues: ['Cotton', 'Linen', 'Denim', 'Modal / Lyocell', 'Rayon / Viscose'],
  },
  {
    key: 'loungewear',
    label: 'Loungewear',
    keywords: ['loungewear', 'lounge', 'home', 'rest', 'lazy'],
    shapeTier: tiers(2, 2, 0, 2),
    styleCues: ['Loungewear', 'Casual'],
    discouragedStyles: ['Sporty'],
    materialCues: ['Cotton', 'Knit', 'Fleece', 'Modal / Lyocell'],
  },
]

const FALLBACK_PROFILE: OccasionProfile = {
  key: 'fallback',
  label: 'Occasion',
  keywords: [],
  shapeTier: tiers(1, 1, 1, 1),
  styleCues: [],
  discouragedStyles: [],
  materialCues: [],
}

/**
 * Context-only TripDay satisfying the real TripDay shape without inventing a
 * date, weather values, destination, places or activities. Existing
 * `evaluateOutfit` heuristics therefore use their neutral fallbacks.
 */
const CONTEXT_DAY: TripDay = {
  id: 'occasion-context',
  dayNumber: 0,
  date: '',
  title: '',
  destination: '',
  places: [],
  activities: [],
  weather: { low: null, high: null, condition: '', note: '' },
  note: '',
}

/** Generic outfit pool sizes keep search bounded and deterministic. */
const POOL_LIMIT = 4
const MAX_COMPLETE_SUGGESTIONS = 3

/**
 * Explicit coverage vocabulary read from the saved name and notes only.
 * Generic style labels (for example "Feminine" or "Ethnic") are deliberately
 * excluded so modesty is never inferred from style metadata.
 */
const EXPLICIT_COVERAGE_CUES =
  /\b(modest|fully covered|full[- ]?sleeves?|full[- ]?length|floor[- ]?length|long[- ]?(?:sleeves?|hem|length)|midi|maxi|ankle[- ]?length|high[- ]?neck|turtle[- ]?neck|covered)\b/i

function cleanText(value: string | undefined | null) {
  return (value ?? '').trim().toLowerCase()
}

function hasWholeKeyword(text: string, keyword: string) {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(text)
}

function resolveProfile(occasion: string): {
  profile: OccasionProfile
  matchedProfile: string | null
  usedFallback: boolean
} {
  const normalized = normalizeOccasion(occasion)
  const lower = normalized.toLowerCase()
  if (!lower) {
    return { profile: FALLBACK_PROFILE, matchedProfile: null, usedFallback: true }
  }

  const exact = PROFILES.find((profile) => profile.label.toLowerCase() === lower)
  if (exact) return { profile: exact, matchedProfile: exact.label, usedFallback: false }

  for (const profile of PROFILES) {
    if (profile.keywords.some((keyword) => hasWholeKeyword(lower, keyword))) {
      return { profile, matchedProfile: profile.label, usedFallback: false }
    }
  }

  return { profile: FALLBACK_PROFILE, matchedProfile: null, usedFallback: true }
}

function explicitCoverageCue(item: WardrobeItem): string | null {
  const text = `${item.name ?? ''} ${item.notes ?? ''}`
  const matched = EXPLICIT_COVERAGE_CUES.exec(text)
  return matched ? matched[0].toLowerCase() : null
}

function styleKey(item: WardrobeItem) {
  return cleanText(item.style)
}

function isPreferredStyle(item: WardrobeItem, profile: OccasionProfile) {
  const style = styleKey(item)
  return Boolean(style) && profile.styleCues.some((cue) => cue.toLowerCase() === style)
}

function isDiscouragedStyle(item: WardrobeItem, profile: OccasionProfile) {
  const style = styleKey(item)
  return Boolean(style) && profile.discouragedStyles.some((cue) => cue.toLowerCase() === style)
}

function itemMaterialKeys(item: WardrobeItem) {
  return itemMaterials(item).map((material) => cleanText(material))
}

function itemPositiveCueCount(item: WardrobeItem, profile: OccasionProfile) {
  let matches = 0
  if (isPreferredStyle(item, profile)) matches += 1
  const materials = new Set(itemMaterialKeys(item))
  for (const cue of profile.materialCues) {
    if (materials.has(cue.toLowerCase())) matches += 1
  }
  return matches
}

function itemStyleTier(item: WardrobeItem, profile: OccasionProfile): ShapeTier {
  if (isPreferredStyle(item, profile)) return 0
  if (isDiscouragedStyle(item, profile)) return 2
  return 1
}

function itemConstraintMiss(
  item: WardrobeItem,
  context: ReadonlySet<OccasionContextKey>,
): number {
  let misses = 0
  if (context.has('walking') && item.category === 'Shoes' && item.walking < 4) misses += 1
  if (
    context.has('cold') &&
    (item.category === 'Sweaters & knitwear' || item.category === 'Outerwear') &&
    item.warmth < 4
  ) {
    misses += 1
  }
  if (
    context.has('modest') &&
    ['Tops', 'Bottoms', 'Skirts', 'Indian dresses', 'Western dresses'].includes(item.category) &&
    !explicitCoverageCue(item)
  ) {
    misses += 1
  }
  return misses
}

function rankPoolItem(
  a: WardrobeItem,
  b: WardrobeItem,
  profile: OccasionProfile,
  context: ReadonlySet<OccasionContextKey>,
) {
  return (
    itemConstraintMiss(a, context) - itemConstraintMiss(b, context) ||
    itemStyleTier(a, profile) - itemStyleTier(b, profile) ||
    itemPositiveCueCount(b, profile) - itemPositiveCueCount(a, profile) ||
    a.id.localeCompare(b.id)
  )
}

type Pools = Record<SelectionCategory, WardrobeItem[]>

function buildPools(
  owned: readonly WardrobeItem[],
  profile: OccasionProfile,
  context: ReadonlySet<OccasionContextKey>,
): Pools {
  const groups: Record<SelectionCategory, WardrobeItem[]> = {
    tops: [],
    knitwear: [],
    bottoms: [],
    skirts: [],
    indianDresses: [],
    westernDresses: [],
    outerwear: [],
    shoes: [],
    accessories: [],
  }

  for (const item of owned) {
    const slot = WARDROBE_TO_SELECTION[item.category]
    if (!slot) continue
    groups[slot].push(item)
  }

  const pools = {} as Pools
  for (const slot of SELECTION_CATEGORY_ORDER) {
    pools[slot] = [...groups[slot]]
      .sort((a, b) => rankPoolItem(a, b, profile, context))
      .slice(0, POOL_LIMIT)
  }
  return pools
}

interface BaseCandidate {
  picks: OccasionPicks
  baseKey: string
  shape: BaseShape
}

function baseShapeOf(
  picks: OccasionPicks,
  itemById: ReadonlyMap<string, WardrobeItem>,
): BaseShape | null {
  const dressId = picks.indianDresses ?? picks.westernDresses
  if (dressId) {
    const dress = itemById.get(dressId)
    if (!dress) return null
    if (dress.category === 'Indian dresses') return 'indianDress'
    if (dress.category === 'Western dresses') return 'westernDress'
    return null
  }
  if (picks.tops && (picks.bottoms || picks.skirts)) {
    return picks.bottoms ? 'separatesBottom' : 'separatesSkirt'
  }
  return null
}

function baseKeyOf(picks: OccasionPicks, shape: BaseShape) {
  if (shape === 'indianDress' || shape === 'westernDress') {
    return `${shape}:${picks.indianDresses ?? picks.westernDresses}`
  }
  return `separates:${picks.tops}|${picks.bottoms ?? picks.skirts}`
}

function buildBases(pools: Pools, itemById: ReadonlyMap<string, WardrobeItem>): BaseCandidate[] {
  const bases: BaseCandidate[] = []
  const seen = new Set<string>()

  const add = (picks: OccasionPicks) => {
    const shape = baseShapeOf(picks, itemById)
    if (!shape) return
    const baseKey = baseKeyOf(picks, shape)
    if (seen.has(baseKey)) return
    seen.add(baseKey)
    bases.push({ picks, baseKey, shape })
  }

  for (const dress of pools.indianDresses) add({ indianDresses: dress.id })
  for (const dress of pools.westernDresses) add({ westernDresses: dress.id })
  for (const top of pools.tops) {
    for (const bottom of pools.bottoms) add({ tops: top.id, bottoms: bottom.id })
    for (const skirt of pools.skirts) add({ tops: top.id, skirts: skirt.id })
  }
  return bases
}

function picksSignature(picks: OccasionPicks) {
  return SELECTION_CATEGORY_ORDER.map((category) =>
    picks[category] ? `${category}:${picks[category]}` : '',
  )
    .filter(Boolean)
    .join('|')
}

function uniqueIds(picks: OccasionPicks) {
  const ids = SELECTION_CATEGORY_ORDER.map((category) => picks[category]).filter(
    (id): id is string => Boolean(id),
  )
  return new Set(ids).size === ids.length
}

function orderedPieces(
  picks: OccasionPicks,
  itemById: ReadonlyMap<string, WardrobeItem>,
): WardrobeItem[] {
  return SELECTION_CATEGORY_ORDER.flatMap((category) => {
    const id = picks[category]
    if (!id) return []
    const item = itemById.get(id)
    return item ? [item] : []
  })
}

function basePiecesOf(
  picks: OccasionPicks,
  itemById: ReadonlyMap<string, WardrobeItem>,
): WardrobeItem[] {
  const ids = [picks.indianDresses, picks.westernDresses, picks.tops, picks.bottoms, picks.skirts]
  return ids
    .filter((id): id is string => Boolean(id))
    .map((id) => itemById.get(id))
    .filter((item): item is WardrobeItem => Boolean(item))
}

function lookConstraintState(
  picks: OccasionPicks,
  pieces: readonly WardrobeItem[],
  basePieces: readonly WardrobeItem[],
  context: ReadonlySet<OccasionContextKey>,
) {
  const unmetContext: OccasionContextKey[] = []

  if (context.has('walking')) {
    const shoe = picks.shoes
      ? pieces.find((item) => item.category === 'Shoes')
      : undefined
    if (!shoe || shoe.walking < 4) unmetContext.push('walking')
  }

  if (context.has('cold')) {
    const hasWarmLayer = pieces.some(
      (item) =>
        (item.category === 'Sweaters & knitwear' || item.category === 'Outerwear') &&
        item.warmth >= 4,
    )
    if (!hasWarmLayer) unmetContext.push('cold')
  }

  if (context.has('modest')) {
    const baseIsExplicitlyCovered =
      basePieces.length > 0 && basePieces.every((item) => Boolean(explicitCoverageCue(item)))
    if (!baseIsExplicitlyCovered) unmetContext.push('modest')
  }

  return unmetContext
}

function lookTraitMatches(
  pieces: readonly WardrobeItem[],
  profile: OccasionProfile,
) {
  const styles = new Set(pieces.map(styleKey).filter(Boolean))
  let positiveStyles = 0
  for (const cue of profile.styleCues) {
    if (styles.has(cue.toLowerCase())) positiveStyles += 1
  }
  let discouraged = 0
  for (const cue of profile.discouragedStyles) {
    if (styles.has(cue.toLowerCase())) discouraged += 1
  }

  const materials = new Set(pieces.flatMap(itemMaterialKeys))
  let positiveMaterials = 0
  for (const cue of profile.materialCues) {
    if (materials.has(cue.toLowerCase())) positiveMaterials += 1
  }

  return positiveStyles + positiveMaterials - discouraged
}

interface RankedCandidate {
  picks: OccasionPicks
  baseKey: string
  shape: BaseShape
  signature: string
  pieces: WardrobeItem[]
  basePieces: WardrobeItem[]
  complete: boolean
  missing: string[]
  constraintMisses: number
  categoryTier: ShapeTier
  traitMatches: number
  score: number
  evaluation: OutfitLook
  unmetContext: OccasionContextKey[]
  reasons: string[]
}

function evaluateForContext(
  picks: OccasionPicks,
  wardrobe: readonly WardrobeItem[],
  preferences: readonly string[],
): { selections: DaySelections; evaluation: OutfitLook } {
  const selections = buildIncomingSelections(picks, 'primary')
  const evaluation = evaluateOutfit(
    CONTEXT_DAY,
    selections,
    'primary',
    [...wardrobe],
    [...preferences],
  )
  return { selections, evaluation }
}

function matchesForReasons(
  pieces: readonly WardrobeItem[],
  profile: OccasionProfile,
  context: ReadonlySet<OccasionContextKey>,
  unmetContext: readonly OccasionContextKey[],
  basePieces: readonly WardrobeItem[],
): string[] {
  const reasons: string[] = []
  const isUnmet = (key: OccasionContextKey) => unmetContext.includes(key)

  if (context.has('walking') && !isUnmet('walking')) {
    const shoe = pieces.find((item) => item.category === 'Shoes' && item.walking >= 4)
    if (shoe) {
      reasons.push(`Shoes are marked walking ${shoe.walking}/5 for a walking-heavy brief.`)
    }
  }

  if (context.has('cold') && !isUnmet('cold')) {
    const layer = pieces.find(
      (item) =>
        (item.category === 'Sweaters & knitwear' || item.category === 'Outerwear') &&
        item.warmth >= 4,
    )
    if (layer) {
      reasons.push(`${layer.name} is marked warmth ${layer.warmth}/5 for cold weather.`)
    }
  }

  if (context.has('modest') && !isUnmet('modest')) {
    const cue = basePieces.map(explicitCoverageCue).find(Boolean)
    if (cue) {
      reasons.push(`Saved name or notes explicitly describe coverage (${cue}).`)
    }
  }

  if (profile.key !== 'fallback') {
    const matchedStyles = profile.styleCues.filter((cue) =>
      pieces.some((item) => styleKey(item) === cue.toLowerCase()),
    )
    if (matchedStyles.length > 0) {
      reasons.push(
        `Matches ${profile.label} style ${matchedStyles.length === 1 ? 'cue' : 'cues'}: ${matchedStyles.join(', ')}.`,
      )
    }

    const materials = new Set(pieces.flatMap(itemMaterialKeys))
    const matchedMaterials = profile.materialCues.filter((cue) =>
      materials.has(cue.toLowerCase()),
    )
    if (matchedMaterials.length > 0) {
      reasons.push(
        `Matches ${profile.label} material ${matchedMaterials.length === 1 ? 'cue' : 'cues'}: ${matchedMaterials.join(', ')}.`,
      )
    }
  }

  return reasons.slice(0, 2)
}

function makeRankedCandidate({
  picks,
  baseKey,
  shape,
  profile,
  wardrobe,
  preferences,
  itemById,
  context,
  missing,
}: {
  picks: OccasionPicks
  baseKey: string
  shape: BaseShape
  profile: OccasionProfile
  wardrobe: readonly WardrobeItem[]
  preferences: readonly string[]
  itemById: ReadonlyMap<string, WardrobeItem>
  context: ReadonlySet<OccasionContextKey>
  missing: string[]
}): RankedCandidate | null {
  if (!uniqueIds(picks)) return null
  const pieces = orderedPieces(picks, itemById)
  const expectedCount = SELECTION_CATEGORY_ORDER.filter((category) => picks[category]).length
  if (pieces.length !== expectedCount) return null

  const basePieces = basePiecesOf(picks, itemById)
  const { evaluation } = evaluateForContext(picks, wardrobe, preferences)
  const unmetContext = lookConstraintState(picks, pieces, basePieces, context)
  const constraintMisses = unmetContext.length
  const categoryTier = profile.shapeTier[shape]
  const traitMatches = lookTraitMatches(pieces, profile)
  const reasons = matchesForReasons(pieces, profile, context, unmetContext, basePieces)

  return {
    picks: { ...picks },
    baseKey,
    shape,
    signature: picksSignature(picks),
    pieces,
    basePieces,
    complete: evaluation.evaluation.complete && missing.length === 0,
    missing: [...missing],
    constraintMisses,
    categoryTier,
    traitMatches,
    score: evaluation.evaluation.score,
    evaluation,
    unmetContext,
    reasons,
  }
}

/** Lexicographic comparison excluding signature (used for optional support additions). */
function comparePrimary(a: RankedCandidate, b: RankedCandidate) {
  if (a.constraintMisses !== b.constraintMisses) {
    return a.constraintMisses - b.constraintMisses
  }
  if (a.categoryTier !== b.categoryTier) return a.categoryTier - b.categoryTier
  if (a.traitMatches !== b.traitMatches) return b.traitMatches - a.traitMatches
  return b.score - a.score
}

/** Full deterministic ordering: occasion fit, existing evaluator score, then stable ID signature. */
function compareFull(a: RankedCandidate, b: RankedCandidate) {
  const primary = comparePrimary(a, b)
  if (primary !== 0) return primary
  return a.signature.localeCompare(b.signature)
}

function toSuggestion(candidate: RankedCandidate): OccasionSuggestion {
  return {
    id: `occasion-suggestion-${candidate.signature}`,
    picks: { ...candidate.picks },
    pieces: candidate.pieces,
    complete: candidate.complete,
    missing: [...candidate.missing],
    reasons: [...candidate.reasons],
    unmetContext: [...candidate.unmetContext],
  }
}

function buildCompleteCandidates({
  bases,
  pools,
  profile,
  wardrobe,
  preferences,
  itemById,
  context,
}: {
  bases: BaseCandidate[]
  pools: Pools
  profile: OccasionProfile
  wardrobe: readonly WardrobeItem[]
  preferences: readonly string[]
  itemById: ReadonlyMap<string, WardrobeItem>
  context: ReadonlySet<OccasionContextKey>
}): RankedCandidate[] {
  const completed: RankedCandidate[] = []
  const seenSignatures = new Set<string>()

  for (const base of bases) {
    let current: RankedCandidate | null = null

    for (const shoe of pools.shoes) {
      const picks: OccasionPicks = { ...base.picks, shoes: shoe.id }
      const candidate = makeRankedCandidate({
        picks,
        baseKey: base.baseKey,
        shape: base.shape,
        profile,
        wardrobe,
        preferences,
        itemById,
        context,
        missing: [],
      })
      if (!candidate || !candidate.evaluation.evaluation.complete) continue
      if (!current || compareFull(candidate, current) < 0) current = candidate
    }

    if (!current) continue

    // Optional supports are considered in a fixed order; add one only when it
    // strictly improves the primary ranking tuple. Ties keep the simpler look.
    for (const slot of ['knitwear', 'outerwear', 'accessories'] as const) {
      let best: RankedCandidate | null = null
      for (const piece of pools[slot]) {
        if (Object.values(current.picks).includes(piece.id)) continue
        const picks: OccasionPicks = { ...current.picks, [slot]: piece.id }
        const candidate = makeRankedCandidate({
          picks,
          baseKey: base.baseKey,
          shape: base.shape,
          profile,
          wardrobe,
          preferences,
          itemById,
          context,
          missing: [],
        })
        if (!candidate || !candidate.evaluation.evaluation.complete) continue
        if (!best || comparePrimary(candidate, best) < 0) best = candidate
      }
      if (best && comparePrimary(best, current) < 0) current = best
    }

    if (seenSignatures.has(current.signature)) continue
    seenSignatures.add(current.signature)
    completed.push(current)
  }

  return completed.sort(compareFull)
}

function buildPartialCandidate({
  bases,
  pools,
  profile,
  wardrobe,
  preferences,
  itemById,
  context,
}: {
  bases: BaseCandidate[]
  pools: Pools
  profile: OccasionProfile
  wardrobe: readonly WardrobeItem[]
  preferences: readonly string[]
  itemById: ReadonlyMap<string, WardrobeItem>
  context: ReadonlySet<OccasionContextKey>
}): RankedCandidate | null {
  const partials: RankedCandidate[] = []
  const seen = new Set<string>()

  const add = ({
    picks,
    baseKey,
    shape,
    missing,
  }: {
    picks: OccasionPicks
    baseKey: string
    shape: BaseShape
    missing: string[]
  }) => {
    if (!uniqueIds(picks)) return
    const signature = picksSignature(picks)
    if (seen.has(signature)) return
    const candidate = makeRankedCandidate({
      picks,
      baseKey,
      shape,
      profile,
      wardrobe,
      preferences,
      itemById,
      context,
      missing,
    })
    if (!candidate) return
    // A partial must never masquerade as a complete look.
    if (candidate.evaluation.evaluation.complete) return
    seen.add(signature)
    partials.push(candidate)
  }

  // 1. A valid base with shoes missing.
  for (const base of bases) {
    add({
      picks: base.picks,
      baseKey: base.baseKey,
      shape: base.shape,
      missing: ['shoes'],
    })
  }

  // 2. A top plus shoes with the bottom/skirt missing.
  for (const top of pools.tops) {
    for (const shoe of pools.shoes) {
      add({
        picks: { tops: top.id, shoes: shoe.id },
        baseKey: `partial-top:${top.id}`,
        shape: 'separatesBottom',
        missing: ['a bottom or skirt'],
      })
    }
  }

  // 3. A bottom/skirt plus shoes with the top missing.
  for (const bottom of pools.bottoms) {
    for (const shoe of pools.shoes) {
      add({
        picks: { bottoms: bottom.id, shoes: shoe.id },
        baseKey: `partial-bottom:${bottom.id}`,
        shape: 'separatesBottom',
        missing: ['a top'],
      })
    }
  }
  for (const skirt of pools.skirts) {
    for (const shoe of pools.shoes) {
      add({
        picks: { skirts: skirt.id, shoes: shoe.id },
        baseKey: `partial-skirt:${skirt.id}`,
        shape: 'separatesSkirt',
        missing: ['a top'],
      })
    }
  }

  partials.sort(compareFull)
  return partials[0] ?? null
}

export function buildOccasionSuggestions({
  occasion,
  wardrobe,
  preferences = [],
  context = [],
}: {
  occasion: string
  wardrobe: readonly WardrobeItem[]
  preferences?: readonly string[]
  context?: readonly OccasionContextKey[]
}): OccasionStyleResult {
  const normalizedOccasion = normalizeOccasion(occasion)
  const owned = wardrobe.filter(isOwned)
  const { profile, matchedProfile, usedFallback } = resolveProfile(occasion)
  const contextSet = new Set(context)

  if (owned.length === 0) {
    return {
      occasion: normalizedOccasion,
      suggestions: [],
      matchedProfile,
      usedFallback,
      ownedCount: 0,
      emptyReason: 'no-owned-pieces',
    }
  }

  const itemById = new Map(owned.map((item) => [item.id, item]))
  const pools = buildPools(owned, profile, contextSet)
  const bases = buildBases(pools, itemById)

  const completed = buildCompleteCandidates({
    bases,
    pools,
    profile,
    wardrobe,
    preferences,
    itemById,
    context: contextSet,
  })

  if (completed.length > 0) {
    const chosen: RankedCandidate[] = []
    const seenBaseKeys = new Set<string>()
    for (const candidate of completed) {
      if (seenBaseKeys.has(candidate.baseKey)) continue
      seenBaseKeys.add(candidate.baseKey)
      chosen.push(candidate)
      if (chosen.length === MAX_COMPLETE_SUGGESTIONS) break
    }
    return {
      occasion: normalizedOccasion,
      suggestions: chosen.map(toSuggestion),
      matchedProfile,
      usedFallback,
      ownedCount: owned.length,
      emptyReason: null,
    }
  }

  const partial = buildPartialCandidate({
    bases,
    pools,
    profile,
    wardrobe,
    preferences,
    itemById,
    context: contextSet,
  })

  if (partial) {
    return {
      occasion: normalizedOccasion,
      suggestions: [toSuggestion(partial)],
      matchedProfile,
      usedFallback,
      ownedCount: owned.length,
      emptyReason: null,
    }
  }

  return {
    occasion: normalizedOccasion,
    suggestions: [],
    matchedProfile,
    usedFallback,
    ownedCount: owned.length,
    emptyReason: 'no-suggestions',
  }
}
