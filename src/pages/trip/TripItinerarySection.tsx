import { ArrowUpRight, BedDouble, MapPin, Navigation } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MiniLookPhotos, WeatherIcon } from '../../components/OutfitBits'
import { StatusLabel } from '../../components/ui'
import { useWardrobe } from '../../context/WardrobeContext'
import { SCENE_META, legForDay, scenesForDay } from '../../data/route'
import { stayForDay } from '../../data/stays'
import { formatDate } from '../../lib/utils'
import type { DaySelections, TripDay, WardrobeItem } from '../../types'

export interface ItineraryEntry {
  day: TripDay
  selections: DaySelections | undefined
  completion: { primary: boolean; secondary: boolean; any: boolean; completedLooks: number }
  hasAny: boolean
}

export function TripItinerarySection({
  tripId,
  entries,
  wardrobe,
}: {
  tripId: string
  entries: ItineraryEntry[]
  wardrobe: WardrobeItem[]
}) {
  const { state } = useWardrobe()
  return (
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
        {entries.map(({ day, selections, completion, hasAny }) => {
          const bothComplete = completion.primary && completion.secondary
          const status = bothComplete ? 'Ready' : hasAny ? 'In progress' : 'Not planned'
          const leg = legForDay(day.dayNumber)
          const scenes = scenesForDay(day.dayNumber)
          const stayEntry = stayForDay(tripId, day.dayNumber, state.stays)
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
                {stayEntry && (
                  <p className="journey-stay-meta">
                    <BedDouble size={12} />
                    <span>
                      <strong>{stayEntry.stay.name}</strong> · {stayEntry.label}
                    </span>
                  </p>
                )}
                {leg && (
                  <p className="journey-route-meta">
                    <Navigation size={12} />
                    <span>
                      {leg.mode === 'local' ? 'Local day' : `${leg.distanceKm ?? 0} km`}
                      {leg.travelTime ? ` · ${leg.travelTime}` : ''}
                      {leg.mode === 'daytrip' ? ' · day trip' : ''}
                    </span>
                  </p>
                )}
                <div className="journey-activity-row">
                  {day.activities.slice(0, 3).map((activity) => (
                    <span key={activity} className="activity-pill">{activity}</span>
                  ))}
                  {day.activities.length > 3 && <span className="activity-more">+{day.activities.length - 3}</span>}
                </div>
                {scenes.length > 0 && (
                  <div className="journey-scene-row">
                    {scenes.slice(0, 2).map((scene) => (
                      <span
                        key={scene.name}
                        className="journey-scene-chip"
                        title={`${SCENE_META[scene.kind].label} — ${scene.style}`}
                      >
                        <i style={{ background: SCENE_META[scene.kind].color }} aria-hidden="true" />
                        <span>{scene.name}</span>
                      </span>
                    ))}
                    {scenes.length > 2 && <span className="journey-scene-more">+{scenes.length - 2}</span>}
                  </div>
                )}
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
                  <MiniLookPhotos selections={selections} role="primary" wardrobe={wardrobe} size="small" />
                </div>
                <div className="journey-look">
                  <span className="journey-look-label">Backup</span>
                  <MiniLookPhotos selections={selections} role="secondary" wardrobe={wardrobe} size="small" />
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
  )
}
