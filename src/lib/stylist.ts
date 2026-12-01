import {
  SCENE_PALETTE,
  scenesForDay,
} from '../data/route'
import { SELECTION_CATEGORY_ORDER, SELECTION_TO_WARDROBE } from '../data/categories'
import type {
  DayScene,
  DaySelections,
  OutfitMetrics,
  SelectionCategory,
  SelectionRole,
  TripDay,
  WardrobeItem,
} from '../types'
import { averageTemperature } from './utils'
import { detectColour, evaluateOutfit } from './outfit'
import { isOwned } from './ownership'

export interface StylistContext {
  temp: number | null
  low: number | null
  high: number | null
  scenes: DayScene[]
  kinds: Set<string>
  temple: boolean
  walking: boolean
  travel: boolean
  outdoor: boolean
  water: boolean
  photogenic: boolean
  evening: boolean
  sunny: boolean
  noteText: string
}

export interface StylistPick {
  category: SelectionCategory
  item: WardrobeItem
  reason: string
  slotLabel: string
}

export interface StylistRecommendation {
  role: SelectionRole
  picks: StylistPick[]
  byCategory: Partial<Record<SelectionCategory, WardrobeItem>>
  score: number
  metrics: OutfitMetrics
  headline: string
  rationale: string[]
  sceneCues: string[]
  complete: boolean
  summary: string
}

export const SLOT_LABELS: Record<SelectionCategory, string> = {
  tops: 'Top',
  knitwear: 'Knit layer',
  bottoms: 'Bottom',
  skirts: 'Skirt',
  dresses: 'Dress',
  outerwear: 'Outer layer',
  shoes: 'Shoes',
  accessories: 'Accessory',
}

const MODEST_CUES =
  /modest|long|midi|maxi|full[- ]?sleeve|covered|kurta|anarkali|jeans|trouser|wide[- ]?leg|palazzo|shawl|wrap|layered/
const SHORT_CUES = /\b(mini|short|shorts|crop|sleeveless|bodycon)\b|above[- ]?knee/
const FEMININE_CUES = /feminine|romantic|boho|elegant|chic|pretty|pinterest|classic/
const WALKING_SHOE_CUES = /sneaker|trainer|canvas|high[- ]?top|boot|walking|sport/
const DELICATE_SHOE_CUES = /heel|sandal|slipper|flat|ballet|mule/

function textOf(item: WardrobeItem) {
  return `${item.name} ${item.color} ${item.style} ${item.notes}`.toLowerCase()
}

function isModest(item: WardrobeItem) {
  return MODEST_CUES.test(textOf(item))
}

function hasShortCue(item: WardrobeItem) {
  return SHORT_CUES.test(textOf(item))
}

function seasonFit(item: WardrobeItem) {
  const season = item.season.toLowerCase()
  if (/summer/.test(season)) return -1
  if (/spring/.test(season)) return -0.45
  if (/monsoon/.test(season)) return -0.7
  return 0
}

function targetWarmth(temp: number | null, slot: 'base' | 'knit' | 'outer') {
  if (temp == null) return slot === 'base' ? 3.2 : 3.6
  if (slot === 'outer') {
    if (temp <= 5) return 5
    if (temp <= 9) return 4.5
    if (temp <= 14) return 4
    if (temp <= 18) return 3
    return 1.5
  }
  if (slot === 'knit') {
    if (temp <= 6) return 4.6
    if (temp <= 10) return 4.2
    if (temp <= 14) return 3.6
    if (temp <= 18) return 3
    return 2
  }
  if (temp <= 6) return 4.4
  if (temp <= 10) return 3.8
  if (temp <= 14) return 3.2
  if (temp <= 18) return 2.7
  return 2
}

function paletteBoost(item: WardrobeItem, scenes: DayScene[]) {
  const colourText = `${item.color} ${item.name}`.toLowerCase()
  const profile = detectColour(item.color)
  let boost = 0
  for (const scene of scenes) {
    const palette = SCENE_PALETTE[scene.kind]
    if (palette.some((word) => colourText.includes(word) || profile.name === word)) {
      boost = Math.max(boost, 0.6)
    }
  }
  return boost
}

function preferenceBoost(item: WardrobeItem, preferences: string[]) {
  const prefs = preferences.join(' ').toLowerCase()
  const style = item.style.toLowerCase()
  let boost = 0
  if (/skirt|dress/.test(prefs) && (item.category === 'Skirts' || item.category === 'Dresses')) {
    boost += 0.35
  }
  if (
    /layering|cold|winter|cosy|cozy/.test(prefs) &&
    (item.category === 'Sweaters & knitwear' || item.category === 'Outerwear')
  ) {
    boost += 0.3
  }
  if (/temple|modest/.test(prefs) && isModest(item)) boost += 0.25
  if (/practical|sightseeing|walk/.test(prefs) && item.walking >= 4) boost += 0.25
  if (/feminine|pinterest/.test(prefs) && FEMININE_CUES.test(style)) boost += 0.3
  return boost
}

function scoreBase(
  item: WardrobeItem,
  ctx: StylistContext,
  preferences: string[],
  kind: 'top' | 'bottom',
) {
  let score = item.comfort * 0.7 + item.walking * 0.25
  score -= Math.abs(item.warmth - targetWarmth(ctx.temp, 'base')) * 1.05
  score += paletteBoost(item, ctx.scenes)
  score += preferenceBoost(item, preferences)
  score += seasonFit(item)

  if (ctx.temple) {
    if (isModest(item)) score += 2.4
    if (hasShortCue(item)) score -= 4
  }
  if (ctx.walking) score += item.walking * 0.45
  if (ctx.water && /quick|dry|trouser|jeans|short/.test(textOf(item))) score -= 0.4
  if (ctx.travel && item.comfort >= 4) score += 0.45
  if (kind === 'bottom' && ctx.photogenic) score += 0.2
  return score
}

function scoreDress(item: WardrobeItem, ctx: StylistContext, preferences: string[]) {
  let score = item.comfort * 0.7 + item.walking * 0.3 + 0.35
  score -= Math.abs(item.warmth - targetWarmth(ctx.temp, 'base')) * 0.95
  score += paletteBoost(item, ctx.scenes)
  score += preferenceBoost(item, preferences)
  score += seasonFit(item)

  if (ctx.photogenic && !ctx.temple) score += 1
  if (ctx.temple) {
    if (isModest(item)) score += 2
    if (hasShortCue(item)) score -= 4.5
    if (!isModest(item)) score -= 0.8
  } else if (/ethnic/.test(item.style.toLowerCase())) {
    // A heavy anarkali is lovely for a temple, but not for a lake or a hike.
    score -= 1.4
  }
  if (ctx.walking) score += item.walking * 0.3
  if (ctx.travel) score += item.comfort * 0.15
  return score
}

function scoreKnit(item: WardrobeItem, ctx: StylistContext) {
  let score = item.comfort * 0.6 + item.warmth * 0.8 - seasonFit(item)
  score -= Math.abs(item.warmth - targetWarmth(ctx.temp, 'knit')) * 0.9
  score += paletteBoost(item, ctx.scenes)
  if (ctx.temple) score += 0.2
  return score
}

function scoreOuter(item: WardrobeItem, ctx: StylistContext) {
  let score = item.comfort * 0.5 + item.warmth * 1.1 - seasonFit(item)
  score -= Math.abs(item.warmth - targetWarmth(ctx.temp, 'outer')) * 1.6
  if (ctx.outdoor || ctx.water) score += 0.45
  if (ctx.evening) score += 0.3
  return score
}

function scoreShoes(item: WardrobeItem, ctx: StylistContext) {
  let score = item.comfort * 1.3 + item.walking * 1.7
  if (ctx.walking) score += item.walking * 0.8
  if (ctx.water) {
    if (WALKING_SHOE_CUES.test(textOf(item))) score += 1.1
    else if (DELICATE_SHOE_CUES.test(textOf(item))) score -= 1.2
  }
  if (ctx.temple && DELICATE_SHOE_CUES.test(textOf(item))) score -= 0.7
  if (ctx.travel && item.comfort >= 4) score += 0.4
  return score
}

function scoreAccessory(item: WardrobeItem, ctx: StylistContext) {
  const text = textOf(item)
  let score = item.comfort * 0.3
  if (ctx.walking && /bag|tote|crossbody|shoulder/.test(text)) score += 2.6
  if (ctx.temple && /stole|shawl|scarf|wrap|fur/.test(text)) score += 1.6
  if (ctx.temp != null && ctx.temp < 12 && /stole|shawl|scarf|wrap|fur|knit/.test(text)) score += 2.4
  if (ctx.evening && /stole|shawl|scarf|wrap|fur/.test(text)) score += 1.6
  if (ctx.sunny && /sunglass/.test(text)) score += 1.2
  if (ctx.photogenic && /necklace|pendant|chain|butterfly/.test(text)) score += 1
  if (ctx.evening && /necklace|pendant|chain|gold|rose gold/.test(text)) score += 0.9
  if (/watch/.test(text)) score += 0.5
  score += paletteBoost(item, ctx.scenes)
  return score
}

/**
 * A wishlist piece can inspire a look, but a piece already in the wardrobe is
 * the better real-world choice when the two are close. The boost is small, so
 * an exceptional wishlist match can still win — it will simply be labelled.
 */
const OWNED_PREFERENCE = 0.6

function pickBest(
  pool: WardrobeItem[],
  scorer: (item: WardrobeItem) => number,
  exclude: Set<string>,
) {
  if (pool.length === 0) return null
  return [...pool]
    .map((item) => ({
      item,
      score:
        scorer(item) +
        (isOwned(item) ? OWNED_PREFERENCE : 0) -
        (exclude.has(item.id) ? 3.5 : 0),
    }))
    .sort((a, b) => b.score - a.score)[0].item
}

function buildContext(day: TripDay, scenes: DayScene[]): StylistContext {
  const kinds = new Set(scenes.map((scene) => scene.kind))
  const text = `${day.title} ${day.destination} ${day.activities.join(' ')} ${day.note}`.toLowerCase()
  return {
    temp: averageTemperature(day.weather),
    low: day.weather.low,
    high: day.weather.high,
    scenes,
    kinds,
    temple:
      kinds.has('temple') ||
      kinds.has('ashram') ||
      kinds.has('aarti') ||
      /temple|aarti|ashram|spiritual|shrine/.test(text),
    walking:
      kinds.has('market') ||
      kinds.has('town') ||
      kinds.has('bridge') ||
      kinds.has('garden') ||
      kinds.has('viewpoint') ||
      /sightseeing|walk|market|garden|falls|tour|trek|hike|street/.test(text),
    travel: /drive|road trip|check-out|check out|train|flight/.test(text),
    outdoor:
      kinds.has('forest') ||
      kinds.has('wildlife') ||
      kinds.has('viewpoint') ||
      kinds.has('garden') ||
      /safari|nature|falls|trek|hike|outdoor/.test(text),
    water:
      kinds.has('lake') ||
      kinds.has('waterfall') ||
      kinds.has('river') ||
      kinds.has('adventure') ||
      /boating|rafting|cliff jumping|cave/.test(text),
    photogenic:
      kinds.has('lake') ||
      kinds.has('viewpoint') ||
      kinds.has('garden') ||
      kinds.has('waterfall') ||
      kinds.has('town') ||
      kinds.has('cafe'),
    evening: kinds.has('aarti') || kinds.has('cafe') || /aarti|evening|sunset/.test(text),
    sunny: /sun|clear/.test(day.weather.condition.toLowerCase()),
    noteText: text,
  }
}

function shortPlace(day: TripDay) {
  return day.destination.split(',')[0].replace(' & ', ' & ')
}

export function reasonFor(
  item: WardrobeItem,
  category: SelectionCategory,
  ctx: StylistContext,
  day: TripDay,
): string {
  const temp = ctx.temp
  const scenes = ctx.scenes
  const sceneName = scenes[0]?.name ?? shortPlace(day)
  const cold = temp != null && temp < 12
  const veryCold = temp != null && temp < 8

  switch (category) {
    case 'dresses':
      if (ctx.temple) {
        return `A ${item.warmth >= 3 ? 'warm ' : ''}${isModest(item) ? 'covered hemline' : 'dress'} that stays respectful at ${sceneName}${cold ? ' and layers easily' : ''}.`
      }
      return `One piece, ${item.comfort >= 4 ? 'comfortable' : 'neat'} and photo-ready at ${sceneName}.`
    case 'tops':
      if (ctx.temple) return `A modest, easy base for the temple stops${cold ? ', with room for a knit over it' : ''}.`
      if (ctx.walking) return `Breathable and easy to move in for a walking day around ${sceneName}.`
      return `A soft base that works with the ${item.warmth <= 2 ? 'mild afternoon' : 'cooler air'}.`
    case 'bottoms':
      if (ctx.walking) return `Easy movement and coverage for ${sceneName}, with shoe-friendly hems.`
      if (ctx.travel) return `Comfortable through a long drive day without looking rumpled.`
      return `A practical base that keeps the silhouette clean and the palette calm.`
    case 'skirts':
      return `A pretty, feminine piece that photographs beautifully against ${sceneName}.`
    case 'knitwear':
      if (veryCold) return `A warm mid-layer for a ${temp?.toFixed(0)}°C day — ${sceneName} stays shaded and cold.`
      return `Just enough warmth for the cool morning without bulk in the afternoon.`
    case 'outerwear':
      return `Mornings near ${ctx.low ?? temp?.toFixed(0)}°C${ctx.outdoor ? ` and time outdoors at ${sceneName}` : ''} call for a proper layer.`
    case 'shoes':
      if (ctx.water) return `Grip and cushioning for wet stone and uneven paths around ${sceneName}.`
      if (ctx.walking) return `Your most walk-friendly pair — ${day.destination.split(',')[0]} asks for a lot of time on your feet.`
      return `Comfortable enough for travel and tidy enough for the evening.`
    case 'accessories':
      if (ctx.walking && /bag|tote|crossbody|shoulder/.test(textOf(item))) {
        return 'Hands-free for bridges, markets and camera stops.'
      }
      if ((cold || ctx.temple) && /stole|shawl|scarf|wrap|fur/.test(textOf(item))) {
        return `A warm finish for the ${ctx.temple ? 'temple courtyard' : 'cold evening'}.`
      }
      if (ctx.sunny && /sunglass/.test(textOf(item))) return 'Bright Himalayan sun, especially on the drives and viewpoints.'
      return 'A small, polished finish that ties the look together.'
  }
}

function buildRationale(
  day: TripDay,
  ctx: StylistContext,
  picks: StylistPick[],
): string[] {
  const rationale: string[] = []
  const temp = ctx.temp
  const scenes = ctx.scenes

  if (temp != null) {
    const weatherLine =
      temp < 8
        ? `It averages ${temp.toFixed(0)}°C (${ctx.low}–${ctx.high}°C), so the look leans warm: a knit plus a proper outer layer.`
        : temp < 14
          ? `At ${ctx.low}–${ctx.high}°C the day is cool rather than freezing, so one warm mid-layer does the work.`
          : `At ${ctx.low}–${ctx.high}°C it is mild in the sun but cool in the shade, so the layers stay light.`
    rationale.push(weatherLine)
  }

  if (scenes.length > 0) {
    const names = scenes.slice(0, 2).map((scene) => scene.name)
    const sceneKinds = [...ctx.kinds].filter((kind) => kind !== 'drive')
    const lead = sceneKinds[0]
    const sceneLine =
      ctx.temple
        ? `${names.join(' and ')} set a modest, covered brief — no shorts or cropped hems today.`
        : ctx.water
          ? `${names.join(' and ')} mean water, spray and uneven ground, so the shoes and hemline matter more than the trend.`
          : ctx.photogenic
            ? `${names.join(' and ')} are the photo moments, so the palette and silhouette are doing the styling.`
            : `${names.join(' and ')} keep the day mostly on the move, so comfort leads.`
    if (lead) rationale.push(sceneLine)
  }

  if (ctx.walking) {
    rationale.push(`A lot of the day is on your feet, so the shoes are the most cushioned pair you own.`)
  } else if (ctx.travel) {
    rationale.push(`It is mostly a travel day, so the base pieces are soft, breathable and easy to layer in the car.`)
  }

  const palettePick = picks.find((pick) => pick.category !== 'shoes')
  if (palettePick) {
    const colour = detectColour(palettePick.item.color)
    const palette = scenes[0] ? SCENE_PALETTE[scenes[0].kind] : []
    if (
      colour.name !== 'neutral' &&
      palette.some((word) => palettePick.item.color.toLowerCase().includes(word))
    ) {
      rationale.push(
        `The ${palettePick.item.color.toLowerCase()} palette echoes the ${scenes[0].kind} setting without looking costume-y.`,
      )
    } else {
      rationale.push(`A calm, neutral-leaning palette keeps the outfit versatile across the day's stops.`)
    }
  }

  if (picks.some((pick) => pick.category === 'dresses' || pick.category === 'skirts')) {
    rationale.push('A dress or skirt keeps the feminine, Pinterest-inspired feel you asked for.')
  }

  return rationale.slice(0, 5)
}

function headlineFor(day: TripDay, ctx: StylistContext) {
  const cold = ctx.temp != null && ctx.temp < 9
  const longDrive = day.distanceKm != null && day.distanceKm >= 150
  const wildlife = ctx.kinds.has('wildlife')
  const mood =
    ctx.temple && wildlife
      ? 'Temple-to-jungle layers'
      : ctx.temple
        ? 'Temple-quiet layers'
        : cold
          ? 'Cold-weather layers'
          : longDrive
            ? 'Travel-soft layers'
            : ctx.water
              ? 'Water-side layers'
              : ctx.photogenic
                ? 'Photo-ready layers'
                : 'Easy layers'
  return `${mood} for ${shortPlace(day)}`
}

export function recommendLook(
  day: TripDay,
  wardrobe: WardrobeItem[],
  preferences: string[] = [],
  role: SelectionRole = 'primary',
  excludeIds: string[] = [],
  scenes: DayScene[] = scenesForDay(day.dayNumber),
): StylistRecommendation | null {
  if (wardrobe.length === 0) return null

  const ctx = buildContext(day, scenes)
  const exclude = new Set(excludeIds)
  const byCategoryAll = (category: WardrobeItem['category']) =>
    wardrobe.filter((item) => item.category === category)

  const dressPool = byCategoryAll('Dresses')
  const topPool = byCategoryAll('Tops')
  const bottomPool = byCategoryAll('Bottoms')
  const skirtPool = byCategoryAll('Skirts')
  const knitPool = byCategoryAll('Sweaters & knitwear')
  const outerPool = byCategoryAll('Outerwear')
  const shoePool = byCategoryAll('Shoes')
  const accessoryPool = byCategoryAll('Accessories')

  const bestDress = pickBest(dressPool, (item) => scoreDress(item, ctx, preferences), exclude)
  const bestTop = pickBest(topPool, (item) => scoreBase(item, ctx, preferences, 'top'), exclude)
  const bestBottom = pickBest(bottomPool, (item) => scoreBase(item, ctx, preferences, 'bottom'), exclude)
  const bestSkirt = pickBest(skirtPool, (item) => scoreBase(item, ctx, preferences, 'bottom'), exclude)

  const dressScore = bestDress ? scoreDress(bestDress, ctx, preferences) : -Infinity
  const separatesPool = bestTop
    ? Math.max(
        bestBottom ? scoreBase(bestBottom, ctx, preferences, 'bottom') : -Infinity,
        bestSkirt ? scoreBase(bestSkirt, ctx, preferences, 'bottom') : -Infinity,
      )
    : -Infinity
  const separatesScore = bestTop ? scoreBase(bestTop, ctx, preferences, 'top') + separatesPool * 0.55 : -Infinity

  let useDress = Boolean(bestDress) && dressScore >= separatesScore
  if (!bestTop) useDress = Boolean(bestDress)
  if (!bestBottom && !bestSkirt) useDress = Boolean(bestDress)

  // A dress is the cleaner choice on photogenic, non-temple days.
  if (bestDress && ctx.photogenic && !ctx.temple && !ctx.walking) useDress = true
  // Separates handle long walking and temple days better unless the dress is clearly stronger.
  if (bestDress && ctx.temple && bestDress && !isModest(bestDress) && (bestBottom || bestSkirt)) {
    useDress = false
  }

  const picks: StylistPick[] = []
  const addPick = (category: SelectionCategory, item: WardrobeItem | null) => {
    if (!item) return
    picks.push({
      category,
      item,
      reason: reasonFor(item, category, ctx, day),
      slotLabel: SLOT_LABELS[category],
    })
  }

  if (useDress && bestDress) {
    addPick('dresses', bestDress)
  } else {
    addPick('tops', bestTop)
    const skirtIsBetter = bestSkirt && bestBottom ? scoreBase(bestSkirt, ctx, preferences, 'bottom') > scoreBase(bestBottom, ctx, preferences, 'bottom') + 0.4 : Boolean(bestSkirt)
    if (skirtIsBetter && bestSkirt && !(ctx.travel && bestBottom)) {
      addPick('skirts', bestSkirt)
    } else if (bestBottom) {
      addPick('bottoms', bestBottom)
    } else {
      addPick('skirts', bestSkirt)
    }
  }

  if (ctx.temp == null || ctx.temp < 17 || ctx.temple) {
    addPick('knitwear', pickBest(knitPool, (item) => scoreKnit(item, ctx), exclude))
  }

  if (ctx.temp == null || ctx.temp < 19 || ctx.outdoor || ctx.evening) {
    addPick('outerwear', pickBest(outerPool, (item) => scoreOuter(item, ctx), exclude))
  }

  addPick('shoes', pickBest(shoePool, (item) => scoreShoes(item, ctx), exclude))
  addPick('accessories', pickBest(accessoryPool, (item) => scoreAccessory(item, ctx), exclude))

  const byCategory = picks.reduce<Partial<Record<SelectionCategory, WardrobeItem>>>(
    (result, pick) => {
      result[pick.category] = pick.item
      return result
    },
    {},
  )

  const selections: DaySelections = Object.fromEntries(
    picks.map((pick) => [pick.category, { [role]: pick.item.id }]),
  ) as DaySelections

  const evaluation = evaluateOutfit(day, selections, role, wardrobe, preferences)

  return {
    role,
    picks,
    byCategory,
    score: evaluation.evaluation.score,
    metrics: evaluation.evaluation.metrics,
    headline: headlineFor(day, ctx),
    rationale: buildRationale(day, ctx, picks),
    sceneCues: ctx.scenes.map((scene) => scene.style).slice(0, 3),
    complete: evaluation.evaluation.complete,
    summary: evaluation.evaluation.summary,
  }
}

export function selectionIdsFromPicks(
  picks: StylistPick[],
): Partial<Record<SelectionCategory, string>> {
  return Object.fromEntries(picks.map((pick) => [pick.category, pick.item.id]))
}

/** Keeps the order the planner renders in. */
export function orderedPicks(picks: StylistPick[]) {
  const order = new Map(SELECTION_CATEGORY_ORDER.map((category, index) => [category, index]))
  return [...picks].sort(
    (a, b) => (order.get(a.category) ?? 99) - (order.get(b.category) ?? 99),
  )
}

export interface SlotAlternative {
  item: WardrobeItem
  /** Whole-look score with this candidate in the target slot and every other piece unchanged. */
  score: number
  reason: string
}

export interface SlotAlternatives {
  role: SelectionRole
  category: SelectionCategory
  slotLabel: string
  currentItem: WardrobeItem | null
  currentScore: number
  alternatives: SlotAlternative[]
}

/**
 * Rank alternative pieces for one slot without changing anything.
 *
 * Every candidate is evaluated inside the rest of the current look, so the
 * score and reason reflect the pieces the user is keeping. The current piece
 * is never suggested; a backup also excludes the primary's piece in the same
 * category so the backup stays a distinct option. Only items still present in
 * the wardrobe are considered — there is no archive state today, and deleted
 * pieces are already absent.
 *
 * The preview is read-only. Accepting a candidate is the caller's job, via
 * `setSelection` for that one category and role.
 */
export function recommendSlotAlternative({
  day,
  wardrobe,
  preferences = [],
  role,
  category,
  selections,
  scenes = scenesForDay(day.dayNumber),
}: {
  day: TripDay
  wardrobe: WardrobeItem[]
  preferences?: string[]
  role: SelectionRole
  category: SelectionCategory
  selections: DaySelections
  scenes?: DayScene[]
}): SlotAlternatives | null {
  if (wardrobe.length === 0) return null

  const ctx = buildContext(day, scenes)
  const currentId = selections[category]?.[role]
  const currentItem = currentId ? (wardrobe.find((item) => item.id === currentId) ?? null) : null
  const currentScore = evaluateOutfit(day, selections, role, wardrobe, preferences).evaluation.score

  const excludedIds = new Set<string>()
  if (currentId) excludedIds.add(currentId)
  if (role === 'secondary') {
    const primaryId = selections[category]?.primary
    if (primaryId) excludedIds.add(primaryId)
  }

  const wardrobeCategory = SELECTION_TO_WARDROBE[category][0]
  const seen = new Set<string>()
  const alternatives = wardrobe
    .filter((item) => item.category === wardrobeCategory)
    .filter((item) => {
      if (excludedIds.has(item.id) || seen.has(item.id)) return false
      seen.add(item.id)
      return true
    })
    .map((item) => {
      const candidateSelections: DaySelections = {
        ...selections,
        [category]: {
          ...(selections[category] ?? {}),
          [role]: item.id,
        },
      }
      const evaluation = evaluateOutfit(day, candidateSelections, role, wardrobe, preferences).evaluation
      return {
        item,
        score: evaluation.score,
        reason: reasonFor(item, category, ctx, day),
      }
    })
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))

  return {
    role,
    category,
    slotLabel: SLOT_LABELS[category],
    currentItem,
    currentScore,
    alternatives,
  }
}

export type SlotSwapValidation =
  | { ok: true; item: WardrobeItem }
  | {
      ok: false
      reason:
        | 'candidate-unavailable'
        | 'slot-changed'
        | 'no-change'
        | 'duplicates-primary'
    }

/**
 * Re-check a previewed candidate immediately before accepting it.
 *
 * This protects against a wardrobe edit or a selection change that happened
 * while the tray was open, including a primary change that would make a backup
 * candidate duplicate the primary. A failed check must leave the current
 * selection untouched; the caller explains why the swap did not apply.
 */
export function validateSlotAlternative({
  wardrobe,
  category,
  role,
  selections,
  candidateId,
  expectedCurrentId,
}: {
  wardrobe: WardrobeItem[]
  category: SelectionCategory
  role: SelectionRole
  selections: DaySelections
  candidateId: string
  expectedCurrentId: string
}): SlotSwapValidation {
  const currentId = selections[category]?.[role]
  if (currentId !== expectedCurrentId) {
    return { ok: false, reason: 'slot-changed' }
  }
  if (candidateId === currentId) {
    return { ok: false, reason: 'no-change' }
  }
  if (role === 'secondary' && selections[category]?.primary === candidateId) {
    return { ok: false, reason: 'duplicates-primary' }
  }

  const wardrobeCategory = SELECTION_TO_WARDROBE[category][0]
  const item = wardrobe.find((entry) => entry.id === candidateId)
  if (!item || item.category !== wardrobeCategory) {
    return { ok: false, reason: 'candidate-unavailable' }
  }

  return { ok: true, item }
}
