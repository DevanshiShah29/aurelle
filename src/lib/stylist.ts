import { scenesForDay } from '../data/route'
import { SELECTION_TO_WARDROBE } from '../data/categories'
import type {
  DayScene,
  DaySelections,
  SelectionCategory,
  SelectionRole,
  TripDay,
  WardrobeItem,
} from '../types'
import { averageTemperature } from './utils'
import { evaluateOutfit } from './outfit'

interface StylistContext {
  temp: number | null
  low: number | null
  scenes: DayScene[]
  kinds: Set<string>
  temple: boolean
  walking: boolean
  travel: boolean
  outdoor: boolean
  water: boolean
  evening: boolean
  sunny: boolean
}

export const SLOT_LABELS: Record<SelectionCategory, string> = {
  tops: 'Top',
  knitwear: 'Knit layer',
  bottoms: 'Bottom',
  skirts: 'Skirt',
  indianDresses: 'Indian dress',
  westernDresses: 'Western dress',
  outerwear: 'Outer layer',
  shoes: 'Shoes',
  accessories: 'Accessory',
}

const MODEST_CUES =
  /modest|long|midi|maxi|full[- ]?sleeve|covered|kurta|anarkali|saree|sari|sharara|lehenga|salwar|jeans|trouser|wide[- ]?leg|palazzo|shawl|wrap|layered/

function textOf(item: WardrobeItem) {
  return `${item.name} ${item.color} ${item.style} ${item.notes}`.toLowerCase()
}

function isModest(item: WardrobeItem) {
  return MODEST_CUES.test(textOf(item))
}

function buildContext(day: TripDay, scenes: DayScene[]): StylistContext {
  const kinds = new Set(scenes.map((scene) => scene.kind))
  const text = `${day.title} ${day.destination} ${day.activities.join(' ')} ${day.note}`.toLowerCase()
  return {
    temp: averageTemperature(day.weather),
    low: day.weather.low,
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
    evening: kinds.has('aarti') || kinds.has('cafe') || /aarti|evening|sunset/.test(text),
    sunny: /sun|clear/.test(day.weather.condition.toLowerCase()),
  }
}

function shortPlace(day: TripDay) {
  return day.destination.split(',')[0].replace(' & ', ' & ')
}

function reasonFor(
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
    case 'indianDresses':
      if (ctx.temple) {
        return `An ethnic silhouette with ${isModest(item) ? 'covered elegance' : 'graceful ease'} that fits right in at ${sceneName}${cold ? ' and layers easily' : ''}.`
      }
      return `Rich traditional detail, ${item.comfort >= 4 ? 'comfortable' : 'statement-ready'} and photogenic at ${sceneName}.`
    case 'westernDresses':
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
