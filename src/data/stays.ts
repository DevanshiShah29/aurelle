import type { DayStay, DayStayEntry } from '../types'
import { SEEDED_STAYS } from './mediaManifest'
import { ROUTE_TRIP_ID } from './route'

/**
 * Curated stay details and database-managed WebP photos (`/api/images/:hash`)
 * for the Uttarakhand itinerary.
 */
export const TRIP_STAYS: Record<string, DayStay> = SEEDED_STAYS

const DAY_STAY_MAP: Record<number, { stayId: string; role: DayStayEntry['role']; label: string }> = {
  1: { stayId: 'almora', role: 'check-in', label: 'Night 1 · Check-in' },
  2: { stayId: 'almora', role: 'staying', label: 'Night 2 · Based here' },
  3: { stayId: 'bhimtal', role: 'check-in', label: 'Night 3 · Check-in' },
  4: { stayId: 'corbett', role: 'check-in', label: 'Night 4 · Check-in' },
  5: { stayId: 'rishikesh', role: 'check-in', label: 'Night 5 · Check-in' },
  6: { stayId: 'rishikesh', role: 'staying', label: 'Night 6 · Based here' },
  7: { stayId: 'mussoorie', role: 'check-in', label: 'Night 7 · Check-in' },
  8: { stayId: 'mussoorie', role: 'staying', label: 'Night 8 · Based here' },
  9: { stayId: 'mussoorie', role: 'check-out', label: 'Morning check-out' },
}

export function stayForDay(
  tripId: string | undefined,
  dayNumber: number,
  stays?: Record<string, DayStay>,
): DayStayEntry | null {
  if (tripId !== ROUTE_TRIP_ID) return null
  const assignment = DAY_STAY_MAP[dayNumber]
  if (!assignment) return null
  const source = stays ?? TRIP_STAYS
  const stay = source[assignment.stayId] ?? TRIP_STAYS[assignment.stayId]
  return stay ? { stay, role: assignment.role, label: assignment.label } : null
}

export function stayForStop(
  stopId: string,
  stays?: Record<string, DayStay>,
): DayStay | null {
  const source = stays ?? TRIP_STAYS
  return source[stopId] ?? TRIP_STAYS[stopId] ?? null
}
