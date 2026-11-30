import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  CloudSun,
  Luggage,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
} from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PreferencesModal } from '../components/PreferencesModal'
import { TripFormModal } from '../components/TripFormModal'
import { EmptyState } from '../components/ui'
import { ROUTE_TRIP_ID } from '../data/route'
import { useWardrobe } from '../context/WardrobeContext'
import { outfitCompletion } from '../lib/outfit'
import { cn, daysUntil, formatDateRange, tripNightCount } from '../lib/utils'
import { TripCompactHeader } from './trip/TripCompactHeader'
import { TripExtras } from './trip/TripExtras'
import { TripInspirationSection } from './trip/TripInspirationSection'
import { TripItinerarySection } from './trip/TripItinerarySection'
import { TripRouteSection } from './trip/TripRouteSection'
import { TripSubNav, type TripView } from './trip/TripSubNav'

export function TripPage() {
  const { state, activeTrip, setActiveTrip } = useWardrobe()
  const navigate = useNavigate()
  const [editTripOpen, setEditTripOpen] = useState(false)
  const [newTripOpen, setNewTripOpen] = useState(false)
  const [preferencesOpen, setPreferencesOpen] = useState(false)

  const [searchParams] = useSearchParams()
  const requestedView = searchParams.get('view')
  const showRouteViews = activeTrip?.id === ROUTE_TRIP_ID
  const view: TripView =
    showRouteViews && (requestedView === 'route' || requestedView === 'inspiration')
      ? requestedView
      : 'itinerary'

  // Each trip view remembers its own scroll offset, so switching tabs does not
  // throw the reader back to the top of the page.
  const scrollPositions = useRef<Partial<Record<TripView, number>>>({})
  const previousView = useRef<TripView>(view)
  const currentView = useRef<TripView>(view)

  useEffect(() => {
    const record = () => {
      scrollPositions.current[currentView.current] = window.scrollY
    }
    window.addEventListener('scroll', record, { passive: true })
    return () => window.removeEventListener('scroll', record)
  }, [])

  useLayoutEffect(() => {
    if (previousView.current !== view) {
      const target = scrollPositions.current[view] ?? 0
      // The stylesheet sets `scroll-behavior: smooth`; `instant` restores the
      // saved offset immediately instead of animating the reader down the page.
      window.scrollTo({ top: target, left: 0, behavior: 'instant' })
      previousView.current = view
      currentView.current = view
      // Chromium can nudge the offset once more as the new view lays out.
      // Settle on the intended position a frame later.
      const frame = window.requestAnimationFrame(() => {
        window.scrollTo({ top: target, left: 0, behavior: 'instant' })
      })
      return () => window.cancelAnimationFrame(frame)
    }
    currentView.current = view
  }, [view])

  const dayData = useMemo(() => {
    if (!activeTrip) return []
    return activeTrip.days.map((day) => {
      const selections = state.selections[day.id]
      const completion = outfitCompletion(selections, state.wardrobe)
      const hasAny = Object.values(selections ?? {}).some(
        (entry) => Boolean(entry?.primary || entry?.secondary),
      )
      return { day, selections, completion, hasAny }
    })
  }, [activeTrip, state.selections, state.wardrobe])

  if (!activeTrip) {
    return (
      <div className="page">
        <EmptyState
          icon={<Luggage size={38} strokeWidth={1.2} />}
          eyebrow="No journey yet"
          title="Where are you going next?"
          copy="Create a trip, add your dates and itinerary, then style every day from your own wardrobe."
          action={
            <button type="button" className="button button-primary" onClick={() => setNewTripOpen(true)}>
              <Plus size={17} />
              Plan a trip
            </button>
          }
        />
        <TripFormModal open={newTripOpen} onClose={() => setNewTripOpen(false)} />
      </div>
    )
  }

  const totalLooks = activeTrip.days.length * 2
  const completedLooks = dayData.reduce((total, entry) => total + entry.completion.completedLooks, 0)
  const plannedDays = dayData.filter((entry) => entry.hasAny).length
  const percent = totalLooks > 0 ? Math.round((completedLooks / totalLooks) * 100) : 0
  const nextDay = dayData.find((entry) => !entry.completion.primary || !entry.completion.secondary) ?? dayData[0]
  const countdown = daysUntil(activeTrip.startDate)
  const lows = activeTrip.days.map((day) => day.weather.low).filter((value): value is number => value != null)
  const highs = activeTrip.days.map((day) => day.weather.high).filter((value): value is number => value != null)
  const weatherRange =
    lows.length > 0 && highs.length > 0
      ? `${Math.min(...lows)}°–${Math.max(...highs)}°`
      : 'Add weather'

  const countdownLabel =
    countdown > 1
      ? `In ${countdown} days`
      : countdown === 1
        ? 'Tomorrow'
        : countdown === 0
          ? 'Today'
          : countdown < 0
            ? 'A saved journey'
            : ''

  return (
    <div className="page trip-page">
      {view !== 'itinerary' && <TripCompactHeader trip={activeTrip} percent={percent} />}

      <section className={cn('trip-hero', view !== 'itinerary' && 'is-view-hidden')}>
        <div className="trip-hero-art" aria-hidden="true">
          <span className="hero-arch hero-arch-one" />
          <span className="hero-arch hero-arch-two" />
          <span className="hero-sun" />
          <span className="hero-dash-line" />
        </div>

        <div className="trip-hero-copy">
          <div className="hero-topline">
            <span className="hero-pill">
              <span className="hero-pill-dot" />
              {countdownLabel || 'Travel journal'}
            </span>
            <span className="hero-pill hero-pill-quiet">
              <MapPin size={13} />
              {activeTrip.destination}
            </span>
            {state.trips.length > 1 && (
              <label className="hero-trip-switch">
                <span className="visually-hidden">Switch journey</span>
                <select
                  value={activeTrip.id}
                  onChange={(event) => {
                    setActiveTrip(event.target.value)
                    navigate('/trip')
                  }}
                >
                  {state.trips.map((trip) => (
                    <option key={trip.id} value={trip.id}>
                      {trip.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <h1>{activeTrip.name}</h1>
          <p className="trip-hero-description">{activeTrip.description}</p>

          <div className="trip-hero-meta">
            <span>
              <CalendarDays size={15} />
              {formatDateRange(activeTrip.startDate, activeTrip.endDate)}
            </span>
            <span>
              <Luggage size={15} />
              {activeTrip.days.length} days · {tripNightCount(activeTrip)} nights
            </span>
            <span>
              <MapPin size={15} />
              {activeTrip.destination}
            </span>
          </div>

          <div className="trip-hero-actions">
            <Link to={`/trip/day/${nextDay?.day.id}`} className="button button-primary button-large">
              {plannedDays > 0 ? 'Continue styling' : 'Start planning'}
              <ArrowRight size={17} />
            </Link>
            <button type="button" className="button button-glass button-large" onClick={() => setEditTripOpen(true)}>
              <Pencil size={15} />
              Edit trip
            </button>
          </div>
        </div>

        <aside className="trip-glance-card">
          <div className="glance-head">
            <div>
              <p className="eyebrow">Trip at a glance</p>
              <h2>{plannedDays === 0 ? 'Ready when you are' : percent === 100 ? 'Every look, ready' : 'Coming together nicely'}</h2>
            </div>
            <div
              className="planning-ring"
              style={{
                background: `conic-gradient(#b96b73 ${percent * 3.6}deg, rgba(82, 67, 57, 0.1) 0deg)`,
              }}
              role="img"
              aria-label={`${percent}% of looks complete`}
            >
              <span>
                <strong>{percent}%</strong>
                <small>styled</small>
              </span>
            </div>
          </div>

          <div className="glance-rule" />

          <div className="glance-stats">
            <div>
              <span>Looks complete</span>
              <strong>{completedLooks}<small> / {totalLooks}</small></strong>
            </div>
            <div>
              <span>Wardrobe pieces</span>
              <strong>{state.wardrobe.length}</strong>
            </div>
            <div>
              <span>Trip weather</span>
              <strong className="glance-weather">
                <CloudSun size={17} />
                {weatherRange}
              </strong>
            </div>
          </div>

          <div className="glance-progress">
            <span className="glance-progress-label">
              <span>{plannedDays} of {activeTrip.days.length} days started</span>
              <span>{completedLooks}/{totalLooks} looks</span>
            </span>
            <span className="glance-progress-track">
              <span style={{ width: `${percent}%` }} />
            </span>
          </div>

          <div className="glance-tip">
            <Sparkles size={15} />
            <p>
              {state.wardrobe.length === 0
                ? 'Add your wardrobe photos first, then every day can be styled from pieces you actually own.'
                : 'Each day keeps two independent looks — a primary plan and a backup, all from your own clothes.'}
            </p>
          </div>
          {state.wardrobe.length === 0 && (
            <Link to="/wardrobe" className="glance-link">
              Build your wardrobe
              <ArrowRight size={14} />
            </Link>
          )}
        </aside>
      </section>

      {showRouteViews && <TripSubNav view={view} />}

      {view === 'itinerary' && (
        <>
          <TripItinerarySection entries={dayData} wardrobe={state.wardrobe} />
          <TripExtras
            preferences={state.preferences}
            wardrobe={state.wardrobe}
            onOpenPreferences={() => setPreferencesOpen(true)}
          />
        </>
      )}

      {view === 'route' && showRouteViews && (
        <TripRouteSection
          trip={activeTrip}
          onSelectDay={(dayId) => navigate(`/trip/day/${dayId}`)}
        />
      )}

      {view === 'inspiration' && showRouteViews && <TripInspirationSection trip={activeTrip} />}

      <TripFormModal open={editTripOpen} onClose={() => setEditTripOpen(false)} trip={activeTrip} />
      <PreferencesModal open={preferencesOpen} onClose={() => setPreferencesOpen(false)} />
    </div>
  )
}
