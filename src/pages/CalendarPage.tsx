import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Shirt, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LookMannequin } from '../components/LookMannequin'
import { Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import {
  countStyledDaysInMonth,
  daysInMonth,
  formatMonthTitle,
  formatSelectedDayHeading,
  leadingEmptyDays,
  lookHeroItem,
  lookPieces,
  parseIsoDate,
  shiftMonth,
  todayIsoDate,
  toIsoDate,
  trailingEmptyDays,
} from '../lib/calendar'
import { distinctOccasions } from '../lib/lookbook'
import { cn } from '../lib/utils'

const WEEKDAYS = [
  { full: 'Mon', short: 'M' },
  { full: 'Tue', short: 'T' },
  { full: 'Wed', short: 'W' },
  { full: 'Thu', short: 'T' },
  { full: 'Fri', short: 'F' },
  { full: 'Sat', short: 'S' },
  { full: 'Sun', short: 'S' },
]

export function CalendarPage() {
  const { state, setCalendarLook, notify } = useWardrobe()

  const todayIso = useMemo(() => todayIsoDate(), [])
  const initialDate = useMemo(() => parseIsoDate(todayIso) ?? new Date(), [todayIso])

  const [viewMonth, setViewMonth] = useState(() => ({
    year: initialDate.getFullYear(),
    monthIndex: initialDate.getMonth(),
  }))
  const [selectedDate, setSelectedDate] = useState<string>(todayIso)
  const [occasionFilter, setOccasionFilter] = useState<string>('All')

  const looks = useMemo(() => state.looks ?? [], [state.looks])
  const calendarLooks = useMemo(() => state.calendarLooks ?? {}, [state.calendarLooks])

  const itemById = useMemo(
    () => new Map(state.wardrobe.map((item) => [item.id, item])),
    [state.wardrobe],
  )
  const lookById = useMemo(() => new Map(looks.map((look) => [look.id, look])), [looks])
  const validLookIds = useMemo(() => new Set(looks.map((look) => look.id)), [looks])

  const monthDays = daysInMonth(viewMonth.year, viewMonth.monthIndex)
  const leadingEmpty = leadingEmptyDays(viewMonth.year, viewMonth.monthIndex)
  const trailingEmpty = trailingEmptyDays(viewMonth.year, viewMonth.monthIndex)
  const monthTitle = formatMonthTitle(viewMonth.year, viewMonth.monthIndex)
  const styledCount = countStyledDaysInMonth(
    viewMonth.year,
    viewMonth.monthIndex,
    calendarLooks,
    validLookIds,
  )

  const selectedLookId = calendarLooks[selectedDate]
  const assignedLook = selectedLookId ? (lookById.get(selectedLookId) ?? null) : null
  const assignedPieces = useMemo(
    () => (assignedLook ? lookPieces(assignedLook, itemById) : []),
    [assignedLook, itemById],
  )

  const occasions = useMemo(() => distinctOccasions(looks), [looks])
  const activeFilter =
    occasionFilter === 'All' ||
    occasions.some((occ) => occ.toLowerCase() === occasionFilter.toLowerCase())
      ? occasionFilter
      : 'All'

  const filteredLooks = useMemo(() => {
    if (activeFilter === 'All') return looks
    const target = activeFilter.toLowerCase()
    return looks.filter((look) =>
      (look.occasions ?? []).some((occ) => occ.trim().toLowerCase() === target),
    )
  }, [activeFilter, looks])

  const selectedDayHeading = formatSelectedDayHeading(selectedDate)
  const isSelectedToday = selectedDate === todayIso

  const handleShiftMonth = (delta: number) => {
    const next = shiftMonth(viewMonth.year, viewMonth.monthIndex, delta)
    setViewMonth(next)
    setSelectedDate(toIsoDate(next.year, next.monthIndex, 1))
  }

  const handleJumpToday = () => {
    const parsed = parseIsoDate(todayIso) ?? new Date()
    setViewMonth({ year: parsed.getFullYear(), monthIndex: parsed.getMonth() })
    setSelectedDate(todayIso)
  }

  const handleAssignLook = (lookId: string, lookName: string) => {
    setCalendarLook(selectedDate, lookId)
    notify(`Assigned “${lookName}” to ${selectedDayHeading}`)
  }

  const handleClearDay = () => {
    setCalendarLook(selectedDate, null)
    notify(`Cleared look for ${selectedDayHeading}`)
  }

  return (
    <div className="page calendar-page">
      <header className="page-header calendar-header">
        <div>
          <p className="eyebrow">Daily planner</p>
          <h1>Outfit calendar</h1>
          <p className="page-subtitle calendar-subtitle">
            Select any day on the calendar to assign or swap a saved look from your Lookbook.
          </p>
        </div>

        <div className="calendar-header-controls">
          <span className="calendar-styled-pill" aria-live="polite">
            {styledCount} / {monthDays} days styled
          </span>

          <div className="calendar-month-switcher">
            <button
              type="button"
              className="calendar-month-btn"
              onClick={() => handleShiftMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span className="calendar-month-label">{monthTitle}</span>
            <button
              type="button"
              className="calendar-month-btn"
              onClick={() => handleShiftMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>

          <button type="button" className="button button-ghost calendar-today-btn" onClick={handleJumpToday}>
            Today
          </button>
        </div>
      </header>

      <div className="calendar-layout">
        <section className="calendar-card" aria-label="Monthly outfit calendar">
          <div className="calendar-weekdays" aria-hidden="true">
            {WEEKDAYS.map((day, idx) => (
              <span key={`${day.full}-${idx}`} className="calendar-weekday">
                <span className="calendar-weekday-full">{day.full}</span>
                <span className="calendar-weekday-short">{day.short}</span>
              </span>
            ))}
          </div>

          <div className="calendar-grid">
            {Array.from({ length: leadingEmpty }).map((_, index) => (
              <div key={`lead-${index}`} className="calendar-cell is-empty" aria-hidden="true" />
            ))}

            {Array.from({ length: monthDays }).map((_, index) => {
              const day = index + 1
              const dateIso = toIsoDate(viewMonth.year, viewMonth.monthIndex, day)
              const lookId = calendarLooks[dateIso]
              const look = lookId ? (lookById.get(lookId) ?? null) : null
              const hero = look ? lookHeroItem(look, itemById) : null
              const isSelected = dateIso === selectedDate
              const isToday = dateIso === todayIso

              return (
                <button
                  key={dateIso}
                  type="button"
                  onClick={() => setSelectedDate(dateIso)}
                  aria-pressed={isSelected}
                  aria-label={`${formatSelectedDayHeading(dateIso)}${look ? `, ${look.name}` : ', open'}`}
                  className={cn(
                    'calendar-cell is-day',
                    isSelected && 'is-selected',
                    isToday && 'is-today',
                  )}
                >
                  <div className="calendar-cell-top">
                    <span className={cn('calendar-day-num', isToday && 'is-today')}>{day}</span>
                    {isToday && <span className="calendar-today-dot" aria-label="Today" />}
                  </div>

                  {look ? (
                    <div className="calendar-cell-look">
                      {hero ? (
                        <Photo src={hero.image} alt={look.name} className="calendar-cell-thumb" />
                      ) : (
                        <span className="calendar-cell-thumb-fallback" aria-hidden="true">
                          <Shirt size={14} />
                        </span>
                      )}
                      <span className="calendar-cell-look-name">{look.name}</span>
                    </div>
                  ) : (
                    <div className="calendar-cell-open" aria-hidden="true">
                      <Plus size={14} className="calendar-cell-open-plus" />
                      <span className="calendar-cell-open-dot" />
                    </div>
                  )}
                </button>
              )
            })}

            {Array.from({ length: trailingEmpty }).map((_, index) => (
              <div
                key={`trail-${index}`}
                className="calendar-cell is-empty is-trailing"
                aria-hidden="true"
              />
            ))}
          </div>
        </section>

        <aside className="calendar-inspector" aria-label="Selected day look">
          <div className="calendar-inspector-head">
            <div>
              <p className="eyebrow">{isSelectedToday ? 'Today' : 'Selected day'}</p>
              <h2>{selectedDayHeading}</h2>
            </div>
            <span className={cn('calendar-status-pill', assignedLook ? 'is-styled' : 'is-open')}>
              {assignedLook ? 'Styled' : 'Open'}
            </span>
          </div>

          {assignedLook ? (
            <div className="calendar-assigned-card">
              <div className="calendar-assigned-preview">
                <LookMannequin pieces={assignedPieces} size="card" showIds={false} />
                <span className="calendar-piece-count">
                  {assignedPieces.length} {assignedPieces.length === 1 ? 'piece' : 'pieces'}
                </span>
              </div>

              <div className="calendar-assigned-meta">
                {assignedLook.occasions && assignedLook.occasions.length > 0 && (
                  <div className="calendar-occasion-tags">
                    {assignedLook.occasions.map((occ) => (
                      <span key={occ} className="calendar-occasion-tag">
                        {occ}
                      </span>
                    ))}
                  </div>
                )}
                <h3>{assignedLook.name}</h3>
                {assignedLook.notes && <p className="calendar-assigned-notes">{assignedLook.notes}</p>}
              </div>

              <div className="calendar-assigned-actions">
                <Link to="/looks" className="calendar-edit-link">
                  Edit in Lookbook
                </Link>
                <button type="button" className="calendar-clear-btn" onClick={handleClearDay}>
                  <X size={15} aria-hidden="true" />
                  <span>Clear day</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="calendar-empty-day">
              <span className="calendar-empty-icon" aria-hidden="true">
                <Shirt size={20} />
              </span>
              <p className="calendar-empty-title">No look assigned yet</p>
              <p className="calendar-empty-copy">
                Pick a saved look below to assign it to {selectedDayHeading}.
              </p>
            </div>
          )}

          <div className="calendar-picker">
            <div className="calendar-picker-head">
              <h3>Assign a saved look</h3>
              <Link to="/looks" className="calendar-edit-link">
                Lookbook
              </Link>
            </div>

            {occasions.length > 0 && (
              <div className="calendar-filter-pills" role="group" aria-label="Filter looks by occasion">
                {['All', ...occasions].map((occ) => {
                  const isActive = occ.toLowerCase() === activeFilter.toLowerCase()
                  return (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => setOccasionFilter(occ)}
                      className={cn('calendar-filter-pill', isActive && 'is-active')}
                    >
                      {occ}
                    </button>
                  )
                })}
              </div>
            )}

            {looks.length === 0 ? (
              <div className="calendar-no-looks">
                <p>No saved looks in your Lookbook yet.</p>
                <Link to="/looks?compose=1" className="button button-primary">
                  Compose a look
                </Link>
              </div>
            ) : filteredLooks.length === 0 ? (
              <p className="calendar-no-filter-match">No saved looks match “{activeFilter}”.</p>
            ) : (
              <ul className="calendar-picker-list">
                {filteredLooks.map((look) => {
                  const pieces = lookPieces(look, itemById)
                  const hero = lookHeroItem(look, itemById)
                  const isAssigned = look.id === assignedLook?.id
                  const occasionLabel =
                    look.occasions && look.occasions.length > 0 ? look.occasions[0] : 'Saved look'

                  return (
                    <li key={look.id}>
                      <button
                        type="button"
                        onClick={() => handleAssignLook(look.id, look.name)}
                        className={cn('calendar-picker-item', isAssigned && 'is-assigned')}
                      >
                        <div className="calendar-picker-item-left">
                          {hero ? (
                            <Photo src={hero.image} alt={look.name} className="calendar-picker-thumb" />
                          ) : (
                            <span className="calendar-picker-thumb-fallback" aria-hidden="true">
                              <Shirt size={16} />
                            </span>
                          )}
                          <div className="calendar-picker-item-copy">
                            <strong>{look.name}</strong>
                            <span>
                              {occasionLabel} · {pieces.length}{' '}
                              {pieces.length === 1 ? 'piece' : 'pieces'}
                            </span>
                          </div>
                        </div>
                        <span className={cn('calendar-assign-pill', isAssigned && 'is-assigned')}>
                          {isAssigned ? 'Assigned' : 'Assign'}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
