import { SELECTION_CATEGORY_ORDER } from '../data/categories'
import { roleSelections, samePicks } from './lookAssignments'
import { pruneEmptySelections } from './packing'
import type {
  DaySelections,
  SelectionCategory,
  SelectionRole,
  Trip,
  TripDay,
  WardrobeItem,
} from '../types'

export interface CopyableDayLook {
  key: string
  day: TripDay
  sourceRole: SelectionRole
  picks: Partial<Record<SelectionCategory, string>>
  pieces: WardrobeItem[]
  pieceCount: number
}

export interface CopyDayApplyResult {
  nextSelections: Record<string, DaySelections>
  appliedPicks: Partial<Record<SelectionCategory, string>>
  previousPicks: Partial<Record<SelectionCategory, string>>
}

/**
 * Lists every non-empty Primary or Backup look across the trip that can be
 * copied into `(targetDayId, targetRole)`. Excludes the exact same day+role,
 * while allowing Primary -> Backup and Backup -> Primary on any day.
 */
export function listCopyableDayLooks(
  trip: Trip,
  selections: Record<string, DaySelections>,
  wardrobe: readonly WardrobeItem[],
  targetDayId: string,
  targetRole: SelectionRole,
): CopyableDayLook[] {
  const itemById = new Map(wardrobe.map((item) => [item.id, item]))
  const sortedDays = [...trip.days].sort((a, b) => a.dayNumber - b.dayNumber)
  const results: CopyableDayLook[] = []

  for (const day of sortedDays) {
    const daySel = selections[day.id]
    if (!daySel) continue

    for (const sourceRole of ['primary', 'secondary'] as const) {
      if (day.id === targetDayId && sourceRole === targetRole) continue

      const rawPicks = roleSelections(daySel, sourceRole)
      const picks: Partial<Record<SelectionCategory, string>> = {}
      const pieces: WardrobeItem[] = []

      for (const category of SELECTION_CATEGORY_ORDER) {
        const itemId = rawPicks[category]
        if (!itemId) continue
        const item = itemById.get(itemId)
        if (!item) continue
        picks[category] = item.id
        pieces.push(item)
      }

      if (pieces.length === 0) continue

      results.push({
        key: `${day.id}:${sourceRole}`,
        day,
        sourceRole,
        picks,
        pieces,
        pieceCount: pieces.length,
      })
    }
  }

  return results
}

/**
 * Atomically applies a copied set of picks to `(targetDayId, targetRole)`
 * without mutating the source day or the opposite role, and prunes empty shells.
 */
export function applyCopiedDayPicks(
  selections: Record<string, DaySelections>,
  targetDayId: string,
  targetRole: SelectionRole,
  sourcePicks: Partial<Record<SelectionCategory, string>>,
): CopyDayApplyResult {
  const currentDay = selections[targetDayId] ?? {}
  const previousPicks = roleSelections(currentDay, targetRole)
  const appliedPicks: Partial<Record<SelectionCategory, string>> = {}
  const nextDay: DaySelections = {}

  for (const category of SELECTION_CATEGORY_ORDER) {
    const existing = currentDay[category]
    const incomingId = sourcePicks[category]
    if (incomingId) appliedPicks[category] = incomingId

    const updated = { ...(existing ?? {}) }
    if (incomingId) {
      updated[targetRole] = incomingId
    } else {
      delete updated[targetRole]
    }

    if (updated.primary || updated.secondary) {
      nextDay[category] = updated
    }
  }

  const nextSelections = pruneEmptySelections({
    ...selections,
    [targetDayId]: nextDay,
  })

  return {
    nextSelections,
    appliedPicks,
    previousPicks,
  }
}

/**
 * Undo is only valid while the target role still holds the exact copied picks.
 */
export function canUndoCopiedDay(
  selections: Record<string, DaySelections>,
  targetDayId: string,
  targetRole: SelectionRole,
  expectedPicks: Partial<Record<SelectionCategory, string>>,
): boolean {
  return samePicks(roleSelections(selections[targetDayId], targetRole), expectedPicks)
}

/**
 * Invalidate an active day undo only when the planner leaves that day or when
 * the target role's selections diverge from the expected post-action state.
 * Unrelated-role edits leave the undo intact.
 */
export function shouldInvalidateDayUndo(
  undo: {
    dayId: string
    role: SelectionRole
    expectedPicks: Partial<Record<SelectionCategory, string>>
  },
  currentDayId: string | undefined,
  selections: Record<string, DaySelections>,
): boolean {
  if (!currentDayId || undo.dayId !== currentDayId) return true
  return !samePicks(roleSelections(selections[undo.dayId], undo.role), undo.expectedPicks)
}
