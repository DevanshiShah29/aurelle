import { Link } from 'react-router-dom'
import { useScrollFade } from '../../lib/useScrollFade'
import { cn } from '../../lib/utils'

export type TripView = 'itinerary' | 'route' | 'inspiration'

const VIEWS: Array<{ key: TripView; label: string; to: string }> = [
  { key: 'itinerary', label: 'Itinerary', to: '/trip' },
  { key: 'route', label: 'Route', to: '/trip?view=route' },
  { key: 'inspiration', label: 'Inspiration', to: '/trip?view=inspiration' },
]

export function TripSubNav({ view }: { view: TripView }) {
  const scroller = useScrollFade<HTMLDivElement>()
  return (
    <nav className="trip-subnav" aria-label="Trip sections">
      <div ref={scroller.ref} className={cn('trip-subnav-inner', scroller.className)}>
        {VIEWS.map((item) => (
          <Link
            key={item.key}
            to={item.to}
            className={cn('trip-subnav-link', view === item.key && 'is-active')}
            aria-current={view === item.key ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
