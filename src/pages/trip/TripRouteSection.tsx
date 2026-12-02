import { ArrowUpRight, BedDouble } from 'lucide-react'
import { RouteMap } from '../../components/RouteMap'
import { useWardrobe } from '../../context/WardrobeContext'
import { ROUTE_LEGS, SCENE_META, scenesForDay } from '../../data/route'
import { stayForDay } from '../../data/stays'
import type { Trip } from '../../types'

export function TripRouteSection({
  trip,
  onSelectDay,
}: {
  trip: Trip
  onSelectDay: (dayId: string) => void
}) {
  const { state } = useWardrobe()
  return (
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
        <RouteMap trip={trip} onSelectDay={onSelectDay} />

        <aside className="route-leg-list" aria-label="Route legs">
          {ROUTE_LEGS.map((leg) => {
            const day = trip.days.find((entry) => entry.dayNumber === leg.dayNumber)
            const scenes = scenesForDay(leg.dayNumber)
            const stayEntry = stayForDay(trip.id, leg.dayNumber, state.stays)
            return (
              <button
                key={leg.dayNumber}
                type="button"
                className="route-leg-card"
                onClick={() => day && onSelectDay(day.id)}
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
                  {stayEntry && (
                    <span className="route-leg-stay">
                      <BedDouble size={11} />
                      <span>
                        {stayEntry.stay.name}
                        {stayEntry.role === 'check-out' ? ' (check-out)' : ''}
                      </span>
                    </span>
                  )}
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
  )
}
