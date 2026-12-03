import { SELECTION_CATEGORY_ORDER } from '../data/categories'
import { isWishlist } from './ownership'
import { evaluateOutfit } from './outfit'
import { weatherLabel } from './utils'
import type {
  DaySelections,
  LookAssignment,
  OutfitLook,
  SelectionCategory,
  SelectionRole,
  TripDay,
  WardrobeItem,
} from '../types'

type Picks = Partial<Record<SelectionCategory, string>>

/** Equality across every selection category, including empty slots. */
export function samePicks(a: Picks, b: Picks) {
  return SELECTION_CATEGORY_ORDER.every(
    (category) => (a[category] ?? undefined) === (b[category] ?? undefined),
  )
}

/** The picks a day/role is currently wearing. */
export function roleSelections(daySelections: DaySelections | undefined, role: SelectionRole): Picks {
  const picks: Picks = {}
  for (const category of SELECTION_CATEGORY_ORDER) {
    const itemId = daySelections?.[category]?.[role]
    if (itemId) picks[category] = itemId
  }
  return picks
}

/** Shape picks as day selections so the existing evaluator can score them. */
export function buildIncomingSelections(picks: Picks, role: SelectionRole): DaySelections {
  const selections: DaySelections = {}
  for (const category of SELECTION_CATEGORY_ORDER) {
    const itemId = picks[category]
    if (itemId) selections[category] = { [role]: itemId }
  }
  return selections
}

export type AssignmentChangeKind = 'added' | 'replaced' | 'cleared' | 'kept'

export interface AssignmentChange {
  category: SelectionCategory
  kind: AssignmentChangeKind
  current?: string
  incoming?: string
}

export interface AssignmentSummary {
  added: number
  replaced: number
  cleared: number
  kept: number
  currentCount: number
  incomingCount: number
  changes: AssignmentChange[]
}

/** Exact diff between what the day/role holds now and what the look would write. */
export function summariseAssignment(
  picks: Picks,
  daySelections: DaySelections | undefined,
  role: SelectionRole,
): AssignmentSummary {
  const changes: AssignmentChange[] = []
  let added = 0
  let replaced = 0
  let cleared = 0
  let kept = 0

  for (const category of SELECTION_CATEGORY_ORDER) {
    const incoming = picks[category]
    const current = daySelections?.[category]?.[role]

    if (incoming && !current) {
      added += 1
      changes.push({ category, kind: 'added', incoming })
    } else if (incoming && current && incoming !== current) {
      replaced += 1
      changes.push({ category, kind: 'replaced', current, incoming })
    } else if (!incoming && current) {
      cleared += 1
      changes.push({ category, kind: 'cleared', current })
    } else if (incoming && current) {
      kept += 1
    }
  }

  return {
    added,
    replaced,
    cleared,
    kept,
    currentCount: replaced + cleared + kept,
    incomingCount: added + replaced + kept,
    changes,
  }
}

/** Score the incoming look against the real day, reusing the day engine. */
export function incomingLook(
  day: TripDay,
  picks: Picks,
  role: SelectionRole,
  wardrobe: WardrobeItem[],
  preferences: string[],
): OutfitLook {
  return evaluateOutfit(day, buildIncomingSelections(picks, role), role, wardrobe, preferences)
}

/** One quiet sentence about weather fit; no numbers, no ranking. */
export function dayFitNote(look: OutfitLook, day: TripDay): string | null {
  if (day.weather.low == null || day.weather.high == null) return null
  const temperature = day.weather.high != null ? `${day.weather.high}°` : weatherLabel(day)
  const condition = day.weather.condition?.trim().toLowerCase()
  const detail = condition ? `${temperature} and ${condition}` : temperature
  const weather = look.evaluation.metrics.weather
  if (weather >= 7) return `Suits ${detail}`
  if (weather >= 4.5) return `Workable for ${detail}`
  return `Thin for ${detail}`
}

/** Format an assignment timestamp without assuming a date-only string. */
export function formatAssignmentDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(date)
}

export function wishlistPickCount(picks: Picks, wardrobe: WardrobeItem[]) {
  const byId = new Map(wardrobe.map((item) => [item.id, item]))
  return SELECTION_CATEGORY_ORDER.reduce((count, category) => {
    const itemId = picks[category]
    const item = itemId ? byId.get(itemId) : undefined
    return item && isWishlist(item) ? count + 1 : count
  }, 0)
}

export function findAssignment(
  records: LookAssignment[],
  dayId: string,
  role: SelectionRole,
): LookAssignment | null {
  return records.find((record) => record.dayId === dayId && record.role === role) ?? null
}

export function assignmentsForLook(records: LookAssignment[], lookId: string) {
  return records.filter((record) => record.lookId === lookId)
}

/** The single shared derivation for the card and any other assignment label. */
export function lookAssignmentState(
  record: LookAssignment,
  lookPicks: Picks,
  daySelections: DaySelections | undefined,
  role: SelectionRole,
): 'wearing' | 'edited' {
  return samePicks(lookPicks, roleSelections(daySelections, role)) ? 'wearing' : 'edited'
}

/** Keep at most one record per day/role; the new one wins. */
export function upsertAssignment(records: LookAssignment[], next: LookAssignment) {
  return [
    ...records.filter((record) => !(record.dayId === next.dayId && record.role === next.role)),
    next,
  ]
}

function isLookAssignment(value: unknown): value is LookAssignment {
  if (!value || typeof value !== 'object') return false
  const record = value as Partial<LookAssignment>
  return (
    typeof record.id === 'string' &&
    typeof record.lookId === 'string' &&
    typeof record.dayId === 'string' &&
    (record.role === 'primary' || record.role === 'secondary') &&
    typeof record.assignedAt === 'string'
  )
}

function isNewer(candidate: LookAssignment, existing: LookAssignment) {
  const byTime = candidate.assignedAt.localeCompare(existing.assignedAt)
  if (byTime !== 0) return byTime > 0
  return candidate.id.localeCompare(existing.id) > 0
}

/**
 * Deterministic load-time normalisation: drop malformed records, collapse
 * duplicates per day/role to the newest, and return a stable newest-first order.
 */
export function normalizeAssignments(value: unknown): LookAssignment[] {
  if (!Array.isArray(value)) return []
  const bySlot = new Map<string, LookAssignment>()

  for (const candidate of value) {
    if (!isLookAssignment(candidate)) continue
    const key = `${candidate.dayId}::${candidate.role}`
    const existing = bySlot.get(key)
    if (!existing || isNewer(candidate, existing)) bySlot.set(key, candidate)
  }

  return [...bySlot.values()].sort(
    (a, b) => b.assignedAt.localeCompare(a.assignedAt) || b.id.localeCompare(a.id),
  )
}
