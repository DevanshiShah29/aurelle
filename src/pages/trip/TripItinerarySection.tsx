import { ArrowUpRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MiniLookPhotos, WeatherIcon } from '../../components/OutfitBits'
import { StatusLabel } from '../../components/ui'
import { formatDate } from '../../lib/utils'
import type { DaySelections, TripDay, WardrobeItem } from '../../types'

export interface ItineraryEntry {
  day: TripDay
  selections: DaySelections | undefined
  completion: { primary: boolean; secondary: boolean; any: boolean; completedLooks: number }
  hasAny: boolean
}

export function TripItinerarySection({
  entries,
  wardrobe,
}: {
  entries: ItineraryEntry[]
  wardrobe: WardrobeItem[]
}) {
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
