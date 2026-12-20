import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { CalendarDays, Check, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useWardrobe } from '../context/WardrobeContext'
import { SELECTION_CATEGORY_ORDER } from '../data/categories'
import {
  buildIncomingSelections,
  dayFitNote,
  roleSelections,
  samePicks,
  summariseAssignment,
  wishlistPickCount,
  type AssignmentSummary,
} from '../lib/lookAssignments'
import { evaluateOutfit } from '../lib/outfit'
import { cn, formatDate, weatherLabel } from '../lib/utils'
import type { LookAssignmentResult, SelectionCategory, SelectionRole } from '../types'
import { MiniLookPhotos, WeatherIcon } from './OutfitBits'
import { EmptyState, Modal } from './ui'

function summaryLabel(summary: AssignmentSummary) {
  const parts: string[] = []
  if (summary.added) parts.push(`Adds ${summary.added}`)
  if (summary.replaced) parts.push(`Replaces ${summary.replaced}`)
  if (summary.cleared) parts.push(`Clears ${summary.cleared}`)
  if (summary.kept) parts.push(`Keeps ${summary.kept}`)
  return parts.join(' · ') || 'No change'
}

export function AssignLookModal({
  open,
  onClose,
  lookId,
  lookName,
  picks,
  onAssigned,
}: {
  open: boolean
  onClose: () => void
  lookId: string
  lookName: string
  picks: Partial<Record<SelectionCategory, string>>
  onAssigned?: (dayId: string, role: SelectionRole, result: LookAssignmentResult) => void
}) {
  const { state, activeTrip, assignLook, notify } = useWardrobe()
  const [selectedTripId, setSelectedTripId] = useState<string>('')
  const [role, setRole] = useState<SelectionRole>('primary')
  const [selectedDayId, setSelectedDayId] = useState<string>('')
  const dayRefs = useRef(new Map<string, HTMLButtonElement>())
  const pendingDayFocus = useRef<string | null>(null)

  useEffect(() => {
    const dayId = pendingDayFocus.current
    if (!dayId) return
    pendingDayFocus.current = null
    dayRefs.current.get(dayId)?.focus()
  }, [selectedDayId])

  const selectedTrip = useMemo(
    () =>
      state.trips.find((t) => t.id === selectedTripId) ??
      activeTrip ??
      state.trips[0] ??
      null,
    [state.trips, selectedTripId, activeTrip],
  )

  useEffect(() => {
    if (!open) return
    const trip = activeTrip ?? state.trips[0] ?? null
    setSelectedTripId(trip?.id ?? '')
    setRole('primary')
    if (trip && trip.days.length > 0) {
      const firstEmpty = trip.days.find((day) => {
        const sel = state.selections[day.id]
        return !sel || !SELECTION_CATEGORY_ORDER.some((cat) => Boolean(sel[cat]?.primary))
      })
      setSelectedDayId((firstEmpty ?? trip.days[0]).id)
    } else {
      setSelectedDayId('')
    }
  }, [open, activeTrip, state.trips, state.selections])

  useEffect(() => {
    if (!selectedTrip || selectedTrip.days.length === 0) {
      setSelectedDayId('')
      return
    }
    if (!selectedTrip.days.some((d) => d.id === selectedDayId)) {
      setSelectedDayId(selectedTrip.days[0].id)
    }
  }, [selectedTrip, selectedDayId])

  const selectedDay = selectedTrip?.days.find((d) => d.id === selectedDayId) ?? null
  const pieceCount = SELECTION_CATEGORY_ORDER.filter((cat) => Boolean(picks[cat])).length

  const daySelections = selectedDay ? state.selections[selectedDay.id] : undefined
  const summary = useMemo(
    () => summariseAssignment(picks, daySelections, role),
    [picks, daySelections, role],
  )
  const incomingSelections = useMemo(() => buildIncomingSelections(picks, role), [picks, role])
  const incoming = useMemo(
    () =>
      selectedDay
        ? evaluateOutfit(selectedDay, incomingSelections, role, state.wardrobe, state.preferences)
        : null,
    [selectedDay, incomingSelections, role, state.wardrobe, state.preferences],
  )
  const fitNote = selectedDay && incoming ? dayFitNote(incoming, selectedDay) : null
  const wishlistCount = wishlistPickCount(picks, state.wardrobe)
  const warning = incoming?.evaluation.warnings[0] ?? null

  const handleAssign = () => {
    if (!selectedDay || pieceCount === 0) return
    const result = assignLook(selectedDay.id, role, picks, lookId)
    const roleLabel = role === 'primary' ? 'Primary look' : 'Backup look'
    notify(`Assigned “${lookName}” as ${roleLabel} for Day ${selectedDay.dayNumber} · ${selectedDay.title}.`)
    onAssigned?.(selectedDay.id, role, result)
    onClose()
  }

  const handleDayKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!selectedTrip) return
    const days = selectedTrip.days
    if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()

    let nextIndex = index
    if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = days.length - 1
    else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') nextIndex = (index + 1) % days.length
    else nextIndex = (index - 1 + days.length) % days.length

    const nextDay = days[nextIndex]
    pendingDayFocus.current = nextDay.id
    setSelectedDayId(nextDay.id)
  }

  const confirmLabel = !selectedDay
    ? 'Assign'
    : summary.currentCount > 0
      ? `Replace ${role === 'primary' ? 'primary' : 'backup'} look on Day ${selectedDay.dayNumber}`
      : `Assign to Day ${selectedDay.dayNumber}`

  return (
    <Modal
      open={open}
      onClose={onClose}
      kicker="Assign to itinerary"
      title={`Assign “${lookName}”`}
      size="medium"
      variant="sheet"
      footer={
        selectedTrip && selectedTrip.days.length > 0 ? (
          <div className="modal-footer-split">
            {selectedDay ? (
              <Link
                to={`/trip/day/${selectedDay.id}`}
                className="button button-ghost"
                onClick={onClose}
              >
                Open Day {selectedDay.dayNumber}
              </Link>
            ) : (
              <span />
            )}
            <div className="modal-footer-actions">
              <button type="button" className="button button-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="button button-primary"
                disabled={!selectedDay || pieceCount === 0}
                onClick={handleAssign}
              >
                <Check size={16} />
                {confirmLabel}
              </button>
            </div>
          </div>
        ) : undefined
      }
    >
      {!selectedTrip || selectedTrip.days.length === 0 ? (
        <EmptyState
          icon={<CalendarDays size={28} />}
          title="No trip days yet"
          copy="Plan a trip first so you can assign this look to a specific day."
          action={
            <Link to="/trip" className="button button-primary" onClick={onClose}>
              Go to Trip plan
            </Link>
          }
        />
      ) : (
        <div className="assign-look-modal">
          <div className="assign-look-controls">
            {state.trips.length > 1 && (
              <label className="assign-look-field">
                <span>Trip</span>
                <select
                  value={selectedTrip.id}
                  onChange={(event) => setSelectedTripId(event.target.value)}
                >
                  {state.trips.map((trip) => (
                    <option key={trip.id} value={trip.id}>
                      {trip.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="assign-look-role-group">
              <span className="assign-look-role-label">Assign as</span>
              <div className="segmented-control" role="group" aria-label="Look slot">
                <button
                  type="button"
                  className={cn('segment', role === 'primary' && 'is-active')}
                  onClick={() => setRole('primary')}
                >
                  Primary look
                </button>
                <button
                  type="button"
                  className={cn('segment', role === 'secondary' && 'is-active')}
                  onClick={() => setRole('secondary')}
                >
                  Backup look
                </button>
              </div>
            </div>
          </div>

          {selectedDay && (
            <div className="assign-preview" id="assign-preview" aria-label="Assignment preview">
              <div className="assign-preview-side">
                <span className="assign-preview-label">Current</span>
                <MiniLookPhotos
                  selections={daySelections}
                  role={role}
                  wardrobe={state.wardrobe}
                  size="small"
                />
              </div>
              <div className="assign-preview-side">
                <span className="assign-preview-label">Incoming</span>
                <MiniLookPhotos
                  selections={incomingSelections}
                  role={role}
                  wardrobe={state.wardrobe}
                  size="small"
                />
              </div>
              <div className="assign-preview-notes">
                <p className="assign-preview-summary">{summaryLabel(summary)}</p>
                {fitNote && <p className="assign-preview-fit">{fitNote}</p>}
                {wishlistCount > 0 && (
                  <p>
                    Includes {wishlistCount} wishlist {wishlistCount === 1 ? 'piece' : 'pieces'}.
                  </p>
                )}
                {warning && <p className="assign-preview-warning">{warning}</p>}
              </div>
            </div>
          )}

          <div
            className="assign-day-list"
            role="radiogroup"
            aria-label="Choose a trip day"
            aria-controls="assign-preview"
            aria-orientation="vertical"
          >
            {selectedTrip.days.map((day, index) => {
              const daySel = state.selections[day.id]
              const existingCount = SELECTION_CATEGORY_ORDER.filter((cat) =>
                Boolean(daySel?.[cat]?.[role]),
              ).length
              const isMatch =
                pieceCount > 0 && samePicks(picks, roleSelections(daySel, role))
              const isSelected = day.id === selectedDayId

              return (
                <button
                  key={day.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  ref={(node) => {
                    if (node) dayRefs.current.set(day.id, node)
                    else dayRefs.current.delete(day.id)
                  }}
                  className={cn('assign-day-row', isSelected && 'is-selected')}
                  onClick={() => setSelectedDayId(day.id)}
                  onKeyDown={(event) => handleDayKeyDown(event, index)}
                >
                  <div className="assign-day-main">
                    <div className="assign-day-head">
                      <span className="assign-day-badge">Day {day.dayNumber}</span>
                      <span className="assign-day-date">{formatDate(day.date)}</span>
                      {isMatch && (
                        <span className="assign-day-match">
                          <Sparkles size={12} />
                          Current look
                        </span>
                      )}
                    </div>
                    <strong className="assign-day-title">{day.title}</strong>
                    <div className="assign-day-meta">
                      {day.destination && <span>{day.destination}</span>}
                      {day.weather.condition && (
                        <span className="assign-day-weather">
                          <WeatherIcon condition={day.weather.condition} size={13} />
                          {weatherLabel(day)}
                        </span>
                      )}
                    </div>
                    <p className="assign-day-status">
                      {existingCount === 0
                        ? `No ${role === 'primary' ? 'primary' : 'backup'} look yet`
                        : `${existingCount} ${existingCount === 1 ? 'piece' : 'pieces'} currently planned`}
                    </p>
                  </div>
                  <div className="assign-day-preview">
                    <MiniLookPhotos
                      selections={daySel}
                      role={role}
                      wardrobe={state.wardrobe}
                      size="small"
                    />
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </Modal>
  )
}
