import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CloudSun,
  MapPin,
  Pencil,
  Plus,
  Shirt,
  Sparkles,
  Luggage,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { MiniLookPhotos, WeatherIcon } from '../components/OutfitBits'
import { RouteMap } from '../components/RouteMap'
import { PreferencesModal } from '../components/PreferencesModal'
import { TripFormModal } from '../components/TripFormModal'
import { EmptyState, StatusLabel } from '../components/ui'
import { ROUTE_LEGS, ROUTE_TRIP_ID, SCENE_META, scenesForDay } from '../data/route'
import { sightImagesFor } from '../data/sightseeingImages'
import { useWardrobe } from '../context/WardrobeContext'
import { outfitCompletion } from '../lib/outfit'
import {
  cn,
  daysUntil,
  formatDate,
  formatDateRange,
  tripNightCount,
} from '../lib/utils'

export function TripPage() {
  const { state, activeTrip, setActiveTrip } = useWardrobe()
  const navigate = useNavigate()
  const [editTripOpen, setEditTripOpen] = useState(false)
  const [newTripOpen, setNewTripOpen] = useState(false)
  const [preferencesOpen, setPreferencesOpen] = useState(false)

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
      <section className="trip-hero">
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
                <select value={activeTrip.id} onChange={(event) => setActiveTrip(event.target.value)}>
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

      {activeTrip.id === ROUTE_TRIP_ID && (
      <section className="trip-section journey-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">The route</p>
            <h2>Delhi to the hills, and back</h2>
          </div>
          <p className="section-aside">
            <span className="hand-arrow">↘</span>
            Every stop, scene and drive day — select a stop, then open its day to style it.
          </p>
        </div>

        <div className="route-layout">
          <RouteMap
            trip={activeTrip}
            onSelectDay={(dayId) => navigate(`/trip/day/${dayId}`)}
          />

          <aside className="route-leg-list" aria-label="Route legs">
            {ROUTE_LEGS.map((leg) => {
              const day = activeTrip.days.find((entry) => entry.dayNumber === leg.dayNumber)
              const scenes = scenesForDay(leg.dayNumber)
              return (
                <button
                  key={leg.dayNumber}
                  type="button"
                  className="route-leg-card"
                  onClick={() => day && navigate(`/trip/day/${day.id}`)}
                >
                  <span className="route-leg-day">
                    Day {String(leg.dayNumber).padStart(2, '0')}
                  </span>
                  <span className="route-leg-main">
                    <strong>{leg.label}</strong>
                    <span className="route-leg-meta">
                      {leg.distanceKm ? `${leg.distanceKm} km` : 'Local'}
                      {leg.travelTime ? ` · ${leg.travelTime}` : ''}
                      {leg.mode === 'daytrip' ? ' · day trip' : ''}
                    </span>
                    {scenes.length > 0 && (
                      <span className="route-leg-scenes">
                        {scenes.slice(0, 3).map((scene) => (
                          <i
                            key={scene.name}
                            title={`${scene.name} — ${scene.note}`}
                            style={{ background: SCENE_META[scene.kind].color }}
                          />
                        ))}
                        <em>{scenes.slice(0, 2).map((scene) => scene.name).join(' · ')}</em>
                      </span>
                    )}
                  </span>
                  <ArrowUpRight size={15} className="route-leg-open" />
                </button>
              )
            })}
          </aside>
        </div>
      </section>
      )}

      {activeTrip.id === ROUTE_TRIP_ID && (
        <section className="trip-section sightseeing-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Before you pack</p>
              <h2>Every stop, at a glance</h2>
            </div>
            <p className="section-aside">
              <span className="hand-arrow">↘</span>
              Real photos of each stop, so you can read the light, the ground and the crowd before
              choosing an outfit.
            </p>
          </div>

          <div className="sight-days">
            {activeTrip.days.map((day) => {
              const stopScenes = scenesForDay(day.dayNumber)
                .map((scene) => ({ scene, images: sightImagesFor(scene.name) }))
                .filter((entry) => entry.images.length > 0)
              if (stopScenes.length === 0) return null

              return (
                <div key={day.id} className="sight-day">
                  <div className="sight-day-head">
                    <span className="sight-day-label">
                      Day {String(day.dayNumber).padStart(2, '0')}
                    </span>
                    <span className="sight-day-title">{day.title}</span>
                    {day.weather.low != null && day.weather.high != null && (
                      <span className="sight-day-weather">
                        {day.weather.low}° / {day.weather.high}°
                      </span>
                    )}
                  </div>

                  <div className="sight-grid">
                    {stopScenes.map(({ scene, images }) => (
                      <a
                        key={scene.name}
                        className="sight-card"
                        href={images[0].page}
                        target="_blank"
                        rel="noreferrer noopener"
                        title={`${scene.name} — open photo source`}
                      >
                        <span className="sight-card-media">
                          <img src={images[0].src} alt={scene.name} loading="lazy" decoding="async" />
                          <span
                            className="sight-card-kind"
                            style={{ background: SCENE_META[scene.kind].color }}
                          >
                            {SCENE_META[scene.kind].label}
                          </span>
                        </span>
                        <span className="sight-card-body">
                          <strong>{scene.name}</strong>
                          <span className="sight-card-style">{scene.style}</span>
                          <span className="sight-card-credit">
                            {images[0].credit}
                            {images.length > 1 ? ` · +${images.length - 1} more` : ''}
                          </span>
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="trip-section journey-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">The itinerary</p>
            <h2>Day by day</h2>
          </div>
          <p className="section-aside">
            <span className="hand-arrow">↘</span>
            Tap a day to style its primary and backup looks.
          </p>
        </div>

        <div className="journey-list">
          {dayData.map(({ day, selections, completion, hasAny }) => {
            const bothComplete = completion.primary && completion.secondary
            const status = bothComplete ? 'Ready' : hasAny ? 'In progress' : 'Not planned'
            return (
              <Link to={`/trip/day/${day.id}`} key={day.id} className="journey-day-card">
                <div className="journey-date-column">
                  <span className="journey-day-number">Day {String(day.dayNumber).padStart(2, '0')}</span>
                  <span className="journey-weekday">{formatDate(day.date, { weekday: 'short' })}</span>
                  <span className="journey-date">{formatDate(day.date, { month: 'short', day: 'numeric' })}</span>
                </div>

                <div className="journey-main">
                  <h3>{day.title}</h3>
                  <p className="journey-destination">
                    <MapPin size={13} />
                    {day.destination || 'Destination not added'}
                  </p>
                  <div className="journey-activity-row">
                    {day.activities.slice(0, 3).map((activity) => (
                      <span key={activity} className="activity-pill">{activity}</span>
                    ))}
                    {day.activities.length > 3 && <span className="activity-more">+{day.activities.length - 3}</span>}
                  </div>
                  {day.note && <p className="journey-note">{day.note}</p>}
                </div>

                <div className="journey-weather">
                  <span className="weather-compact-icon">
                    <WeatherIcon condition={day.weather.condition} size={19} />
                  </span>
                  <div>
                    <strong>
                      {day.weather.low != null && day.weather.high != null
                        ? `${day.weather.low}° / ${day.weather.high}°`
                        : 'Weather'}
                    </strong>
                    <span>{day.weather.condition || 'Add forecast'}</span>
                  </div>
                </div>

                <div className="journey-looks">
                  <div className="journey-look">
                    <span className="journey-look-label">Primary</span>
                    <MiniLookPhotos selections={selections} role="primary" wardrobe={state.wardrobe} size="small" />
                  </div>
                  <div className="journey-look">
                    <span className="journey-look-label">Backup</span>
                    <MiniLookPhotos selections={selections} role="secondary" wardrobe={state.wardrobe} size="small" />
                  </div>
                </div>

                <div className="journey-end">
                  <StatusLabel
                    tone={bothComplete ? 'complete' : hasAny ? 'partial' : 'empty'}
                    className="journey-status"
                  >
                    {status}
                  </StatusLabel>
                  <span className="journey-open-icon">
                    <ArrowUpRight size={17} />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="trip-extras">
        <article className="style-profile-card">
          <div className="extras-card-head">
            <div>
              <p className="eyebrow">Your point of view</p>
              <h2>Style profile</h2>
            </div>
            <button type="button" className="icon-button" onClick={() => setPreferencesOpen(true)} aria-label="Edit style profile">
              <Pencil size={15} />
            </button>
          </div>
          <p className="style-quote">
            {state.preferences.length > 0
              ? `“${state.preferences.slice(0, 3).join(' · ')}”`
              : '“Your point of view, in your own words.”'}
          </p>
          <div className="style-tag-list">
            {state.preferences.map((preference) => (
              <span key={preference}>{preference}</span>
            ))}
          </div>
          <button type="button" className="text-link" onClick={() => setPreferencesOpen(true)}>
            Refine my style notes
            <ArrowRight size={14} />
          </button>
        </article>

        <article className="wardrobe-snapshot">
          <div className="extras-card-head">
            <div>
              <p className="eyebrow">The real you</p>
              <h2>Wardrobe notes</h2>
            </div>
            <Link to="/wardrobe" className="icon-button" aria-label="Open wardrobe">
              <ArrowUpRight size={16} />
            </Link>
          </div>
          {state.wardrobe.length === 0 ? (
            <div className="snapshot-empty">
              <span className="snapshot-icon">
                <Shirt size={26} strokeWidth={1.3} />
              </span>
              <div>
                <strong>Your wardrobe is still empty</strong>
                <p>Add photos of the clothes you actually own to begin.</p>
              </div>
              <Link to="/wardrobe" className="button button-secondary button-small">
                <Plus size={14} />
                Add pieces
              </Link>
            </div>
          ) : (
            <>
              <div className="snapshot-count">
                <strong>{state.wardrobe.length}</strong>
                <span>pieces ready to style</span>
              </div>
              <div className="snapshot-categories">
                {Object.entries(
                  state.wardrobe.reduce<Record<string, number>>((counts, item) => {
                    counts[item.category] = (counts[item.category] ?? 0) + 1
                    return counts
                  }, {}),
                )
                  .slice(0, 5)
                  .map(([category, count]) => (
                    <span key={category}>
                      {category}
                      <strong>{count}</strong>
                    </span>
                  ))}
              </div>
              <Link to="/wardrobe" className="text-link">
                Open the full wardrobe
                <ArrowRight size={14} />
              </Link>
            </>
          )}
        </article>
      </section>

      <TripFormModal open={editTripOpen} onClose={() => setEditTripOpen(false)} trip={activeTrip} />
      <PreferencesModal open={preferencesOpen} onClose={() => setPreferencesOpen(false)} />
    </div>
  )
}
