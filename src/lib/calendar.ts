import type { SavedLook, SelectionCategory, WardrobeItem } from '../types'

const HERO_CATEGORY_PRIORITY: SelectionCategory[] = [
  'indianDresses',
  'westernDresses',
  'outerwear',
  'tops',
  'knitwear',
  'bottoms',
  'skirts',
  'shoes',
  'accessories',
]

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** Format a local calendar date (`monthIndex` 0-based) as `YYYY-MM-DD`. */
export function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`
}

/** Return the local `YYYY-MM-DD` string for `now` (defaults to current time). */
export function todayIsoDate(now = new Date()): string {
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate())
}

/** Parse a `YYYY-MM-DD` string into a local Date at midnight, or null if invalid. */
export function parseIsoDate(dateIso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso)
  if (!match) return null
  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1
  const day = Number(match[3])
  const date = new Date(year, monthIndex, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== monthIndex ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

/** Number of days in the given 0-based `monthIndex` of `year`. */
export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate()
}

/** Number of leading empty cells before the 1st of the month (Monday = 0 .. Sunday = 6). */
export function leadingEmptyDays(year: number, monthIndex: number): number {
  const jsDay = new Date(year, monthIndex, 1).getDay()
  return (jsDay + 6) % 7
}

/** Number of trailing empty cells to complete the final 7-column week row. */
export function trailingEmptyDays(year: number, monthIndex: number): number {
  const total = leadingEmptyDays(year, monthIndex) + daysInMonth(year, monthIndex)
  return (7 - (total % 7)) % 7
}

/** Shift `(year, monthIndex)` by `delta` months, handling year boundaries cleanly. */
export function shiftMonth(
  year: number,
  monthIndex: number,
  delta: number,
): { year: number; monthIndex: number } {
  const shifted = new Date(year, monthIndex + delta, 1)
  return { year: shifted.getFullYear(), monthIndex: shifted.getMonth() }
}

/** Format a month header such as `December 2026`. */
export function formatMonthTitle(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
    new Date(year, monthIndex, 1),
  )
}

/** Format a selected day heading such as `Tuesday, 22 Dec`. */
export function formatSelectedDayHeading(dateIso: string): string {
  const date = parseIsoDate(dateIso)
  if (!date) return dateIso
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date)
  const month = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date)
  return `${weekday}, ${date.getDate()} ${month}`
}

/** Count how many days in the given month have an existing saved look assigned. */
export function countStyledDaysInMonth(
  year: number,
  monthIndex: number,
  calendarLooks: Record<string, string>,
  validLookIds: ReadonlySet<string>,
): number {
  const prefix = `${year}-${pad2(monthIndex + 1)}-`
  let count = 0
  for (const [dateIso, lookId] of Object.entries(calendarLooks)) {
    if (dateIso.startsWith(prefix) && validLookIds.has(lookId)) {
      count += 1
    }
  }
  return count
}

/** Resolve all existing wardrobe pieces in a saved look in display order. */
export function lookPieces(
  look: SavedLook,
  itemById: ReadonlyMap<string, WardrobeItem>,
): Array<{ category: SelectionCategory; item: WardrobeItem }> {
  const pieces: Array<{ category: SelectionCategory; item: WardrobeItem }> = []
  for (const category of HERO_CATEGORY_PRIORITY) {
    const itemId = look.picks[category]
    if (!itemId) continue
    const item = itemById.get(itemId)
    if (item) pieces.push({ category, item })
  }
  return pieces
}

/** Pick the most representative garment in a look for compact calendar/list thumbnails. */
export function lookHeroItem(
  look: SavedLook,
  itemById: ReadonlyMap<string, WardrobeItem>,
): WardrobeItem | null {
  for (const category of HERO_CATEGORY_PRIORITY) {
    const itemId = look.picks[category]
    if (!itemId) continue
    const item = itemById.get(itemId)
    if (item) return item
  }
  return null
}
