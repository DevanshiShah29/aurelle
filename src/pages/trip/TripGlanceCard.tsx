import { ArrowRight, CloudSun, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/utils'
import type { Trip } from '../../types'

export function TripGlanceCard({
  trip,
  percent,
  plannedDays,
  completedLooks,
  totalLooks,
  wardrobeCount,
  weatherRange,
  className,
}: {
  trip: Trip
  percent: number
  plannedDays: number
  completedLooks: number
  totalLooks: number
  wardrobeCount: number
  weatherRange: string
  className?: string
}) {
  return (
    <aside className={cn('trip-glance-card', className)}>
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
          <strong>{wardrobeCount}</strong>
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
          <span>{plannedDays} of {trip.days.length} days started</span>
          <span>{completedLooks}/{totalLooks} looks</span>
        </span>
        <span className="glance-progress-track">
          <span style={{ width: `${percent}%` }} />
        </span>
      </div>

      <div className="glance-tip">
        <Sparkles size={15} />
        <p>
          {wardrobeCount === 0
            ? 'Add your wardrobe photos first, then every day can be styled from pieces you actually own.'
            : 'Each day keeps two independent looks — a primary plan and a backup, all from your own clothes.'}
        </p>
      </div>
      {wardrobeCount === 0 && (
        <Link to="/wardrobe" className="glance-link">
          Build your wardrobe
          <ArrowRight size={14} />
        </Link>
      )}
    </aside>
  )
}
