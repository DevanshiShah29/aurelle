import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Check, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useWardrobe } from '../context/WardrobeContext'
import { SELECTION_CATEGORY_ORDER } from '../data/categories'
import { cn, formatDate, weatherLabel } from '../lib/utils'
import type { SelectionCategory, SelectionRole } from '../types'
import { MiniLookPhotos, WeatherIcon } from './OutfitBits'
import { EmptyState, Modal } from './ui'

function picksMatchDay(
  picks: Partial<Record<SelectionCategory, string>>,
  daySelections: Record<string, { primary?: string; secondary?: string }> | undefined,
  role: SelectionRole,
) {
  const pickEntries = SELECTION_CATEGORY_ORDER.filter((cat) => Boolean(picks[cat]))
  if (pickEntries.length === 0) return false
  return SELECTION_CATEGORY_ORDER.every((cat) => {
    const expected = picks[cat]
    const actual = daySelections?.[cat]?.[role]
    return (expected ?? undefined) === (actual ?? undefined)
  })
}

export function AssignLookModal({
  open,
  onClose,
  lookName,
  picks,
  onAssigned,
}: {
  open: boolean
  onClose: () => void
  lookName: string
  picks: Partial<Record<SelectionCategory, string>>
  onAssigned?: (dayId: string, role: SelectionRole) => void
}) {
  const { state, activeTrip, applyLook, notify } = useWardrobe()
  const [selectedTripId, setSelectedTripId] = useState<string>('')
  const [role, setRole] = useState<SelectionRole>('primary')
  const [selectedDayId, setSelectedDayId] = useState<string>('')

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

  const handleAssign = () => {
    if (!selectedDay || pieceCount === 0) return
    applyLook(selectedDay.id, role, picks)
    const roleLabel = role === 'primary' ? 'Primary look' : 'Backup look'
    notify(`Assigned “${lookName}” as ${roleLabel} for Day ${selectedDay.dayNumber} · ${selectedDay.title}.`)
    onAssigned?.(selectedDay.id, role)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      kicker="Assign to itinerary"
      title={`Assign “${lookName}”`}
      size="medium"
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
                Assign to Day {selectedDay?.dayNumber ?? ''}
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

          <div className="assign-day-list" role="radiogroup" aria-label="Choose a trip day">
            {selectedTrip.days.map((day) => {
              const daySelections = state.selections[day.id]
              const existingCount = SELECTION_CATEGORY_ORDER.filter((cat) =>
                Boolean(daySelections?.[cat]?.[role]),
              ).length
              const isMatch = picksMatchDay(picks, daySelections, role)
              const isSelected = day.id === selectedDayId

              return (
                <button
                  key={day.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={cn('assign-day-row', isSelected && 'is-selected')}
                  onClick={() => setSelectedDayId(day.id)}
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
                        : `${existingCount} ${existingCount === 1 ? 'piece' : 'pieces'} currently planned — will be replaced`}
                    </p>
                  </div>
                  <div className="assign-day-preview">
                    <MiniLookPhotos
                      selections={daySelections}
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
