import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Luggage,
  MapPin,
  Pencil,
  Plus,
  Printer,
} from 'lucide-react'
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import type { AppShellContext } from '../components/AppShell'
import { TripFormModal } from '../components/TripFormModal'
import { EmptyState } from '../components/ui'
import { ROUTE_TRIP_ID } from '../data/route'
import { useWardrobe } from '../context/WardrobeContext'
import { outfitCompletion } from '../lib/outfit'
import { isOwned } from '../lib/ownership'
import { cn, daysUntil, formatDateRange, tripNightCount } from '../lib/utils'
import { TripCompactHeader } from './trip/TripCompactHeader'
import { TripExtras } from './trip/TripExtras'
import { TripGlanceCard } from './trip/TripGlanceCard'
import { TripInspirationSection } from './trip/TripInspirationSection'
import { TripItinerarySection } from './trip/TripItinerarySection'
import { TripPackingSection } from './trip/TripPackingSection'
import { TripPrintView } from './trip/TripPrintView'
import { TripRouteSection } from './trip/TripRouteSection'
import { TripSubNav, type TripView } from './trip/TripSubNav'

export function TripPage() {
  const { state, activeTrip } = useWardrobe()
  const navigate = useNavigate()
  const [editTripOpen, setEditTripOpen] = useState(false)
  const [newTripOpen, setNewTripOpen] = useState(false)
  const { openStyleProfile } = useOutletContext<AppShellContext>()

  const [searchParams] = useSearchParams()
  const requestedView = searchParams.get('view')
  const showRouteViews = activeTrip?.id === ROUTE_TRIP_ID
  const view: TripView =
    requestedView === 'packing'
      ? 'packing'
      : showRouteViews && (requestedView === 'route' || requestedView === 'inspiration')
        ? requestedView
        : 'itinerary'

  const [compactViewport, setCompactViewport] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 1024px)').matches
      : false,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(max-width: 1024px)')
    const sync = () => setCompactViewport(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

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

  const ownedWardrobeCount = useMemo(
    () => state.wardrobe.filter(isOwned).length,
    [state.wardrobe],
  )
  const placeGlanceAfterSubnav = compactViewport
  const glanceCard = (
    <TripGlanceCard
      className={placeGlanceAfterSubnav ? 'trip-glance-card--follow' : undefined}
      trip={activeTrip}
      percent={percent}
      plannedDays={plannedDays}
      completedLooks={completedLooks}
      totalLooks={totalLooks}
      wardrobeCount={ownedWardrobeCount}
      weatherRange={weatherRange}
    />
  )

  return (
    <div className="page trip-page has-subnav">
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
            <button type="button" className="button button-glass button-large" onClick={() => window.print()}>
              <Printer size={15} />
              Print / Save PDF
            </button>
          </div>
        </div>

        {!placeGlanceAfterSubnav && glanceCard}
      </section>

      <TripSubNav view={view} showRouteViews={showRouteViews} />

      {placeGlanceAfterSubnav && view === 'itinerary' && glanceCard}

      {view === 'itinerary' && (
        <>
          <TripItinerarySection tripId={activeTrip.id} entries={dayData} wardrobe={state.wardrobe} />
          <TripExtras
            preferences={state.preferences}
            wardrobe={state.wardrobe}
            onOpenPreferences={openStyleProfile}
          />
        </>
      )}

      {view === 'packing' && <TripPackingSection trip={activeTrip} />}

      {view === 'route' && showRouteViews && (
        <TripRouteSection
          trip={activeTrip}
          onSelectDay={(dayId) => navigate(`/trip/day/${dayId}`)}
        />
      )}

      {view === 'inspiration' && showRouteViews && <TripInspirationSection trip={activeTrip} />}

      <TripFormModal open={editTripOpen} onClose={() => setEditTripOpen(false)} trip={activeTrip} />

      <TripPrintView
        trip={activeTrip}
        selections={state.selections}
        wardrobe={state.wardrobe}
        packedItemIds={state.packedItemIds?.[activeTrip.id] ?? []}
      />
    </div>
  )
}
