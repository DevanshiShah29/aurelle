import { CalendarDays, MapPin } from 'lucide-react'
import { formatDateRange } from '../../lib/utils'
import type { Trip } from '../../types'

export function TripCompactHeader({ trip, percent }: { trip: Trip; percent: number }) {
  return (
    <header className="trip-compact-header">
      <div className="trip-compact-copy">
        <p className="eyebrow">Trip plan</p>
        <h1>{trip.name}</h1>
        <p className="trip-compact-meta">
          <span>
            <CalendarDays size={13} />
            {formatDateRange(trip.startDate, trip.endDate)}
          </span>
          <span>
            <MapPin size={13} />
            {trip.destination}
          </span>
        </p>
      </div>
      <span className="trip-compact-progress">
        <strong>{percent}%</strong>
        <span>styled</span>
      </span>
    </header>
  )
}
