import { useMemo } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  MapPin,
  Plus,
  Sparkles,
  Luggage,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { MiniLookPhotos, WeatherIcon } from '../components/OutfitBits'
import { EmptyState, StatusDot, StatusLabel } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import { outfitCompletion, selectionCount } from '../lib/outfit'
import { cn, formatDate, formatDateRange } from '../lib/utils'

export function CalendarPage() {
  const { state, activeTrip } = useWardrobe()

  const days = useMemo(() => {
    if (!activeTrip) return []
    return activeTrip.days.map((day) => {
      const selections = state.selections[day.id]
      const completion = outfitCompletion(selections, state.wardrobe)
      const hasAny = Object.values(selections ?? {}).some((entry) => Boolean(entry?.primary || entry?.secondary))
      return { day, selections, completion, hasAny }
    })
  }, [activeTrip, state.selections, state.wardrobe])

  if (!activeTrip) {
    return (
      <div className="page">
        <EmptyState
          icon={<Luggage size={38} strokeWidth={1.2} />}
          eyebrow="Nothing to calendar yet"
          title="Plan a trip first"
          copy="Once you have a trip, every day and every outfit will be collected here."
          action={
            <Link to="/trip" className="button button-primary">
              Go to trips
            </Link>
          }
        />
      </div>
    )
  }

  const completedLooks = days.reduce((total, entry) => total + entry.completion.completedLooks, 0)
  const totalLooks = days.length * 2
  const bothReadyDays = days.filter((entry) => entry.completion.primary && entry.completion.secondary).length
  const startedDays = days.filter((entry) => entry.hasAny).length
  const percent = totalLooks > 0 ? Math.round((completedLooks / totalLooks) * 100) : 0

  return (
    <div className="page calendar-page">
      <header className="page-header calendar-header">
        <div>
          <p className="eyebrow">Every day, considered</p>
          <h1>The outfit calendar</h1>
          <p className="page-lede">
            {activeTrip.name} · {formatDateRange(activeTrip.startDate, activeTrip.endDate)}
          </p>
        </div>
        <Link to={`/trip/day/${days.find((entry) => !entry.completion.primary || !entry.completion.secondary)?.day.id ?? days[0]?.day.id}`} className="button button-primary">
          <Sparkles size={16} />
          Style a day
        </Link>
      </header>

      <section className="calendar-summary">
        <div className="calendar-summary-copy">
          <div
            className="calendar-progress-ring"
            style={{ background: `conic-gradient(#b96b73 ${percent * 3.6}deg, rgba(82, 67, 57, 0.1) 0deg)` }}
            aria-label={`${percent}% of outfits complete`}
          >
            <span>
              <strong>{percent}%</strong>
              <small>styled</small>
            </span>
          </div>
          <div>
            <p className="eyebrow">Trip wardrobe</p>
            <h2>
              {completedLooks === 0
                ? 'Your looks will gather here'
                : completedLooks === totalLooks
                  ? 'Everything is ready'
                  : 'A work in progress, beautifully'}
            </h2>
            <p>
              {startedDays} of {days.length} days started · {bothReadyDays} with both looks ready
            </p>
          </div>
        </div>
        <div className="calendar-summary-stats">
          <span>
            <strong>{completedLooks}<small>/{totalLooks}</small></strong>
            Looks complete
          </span>
          <span>
            <strong>{state.wardrobe.length}</strong>
            Wardrobe pieces
          </span>
          <span>
            <strong>{days.length}</strong>
            Days to style
          </span>
        </div>
      </section>

      <div className="calendar-month-bar">
        <div>
          <CalendarDays size={17} />
          <span>
            {formatDate(activeTrip.startDate, { month: 'long', year: 'numeric' })} · {activeTrip.days.length} days
          </span>
        </div>
        <div className="calendar-month-legend">
          <span><StatusDot status="complete" /> Both looks ready</span>
          <span><StatusDot status="partial" /> In progress</span>
          <span><StatusDot status="empty" /> Not planned</span>
        </div>
      </div>

      <div className="calendar-day-grid">
        {days.map(({ day, selections, completion, hasAny }) => {
          const bothComplete = completion.primary && completion.secondary
          const primaryHasAny = selectionCount(selections, 'primary') > 0
          const secondaryHasAny = selectionCount(selections, 'secondary') > 0

          return (
            <Link
              to={`/trip/day/${day.id}`}
              key={day.id}
              className={cn('calendar-day-card', bothComplete && 'is-ready', hasAny && !bothComplete && 'in-progress')}
            >
              <div className="calendar-day-top">
                <div className="calendar-date-block">
                  <span className="calendar-weekday">{formatDate(day.date, { weekday: 'short' })}</span>
                  <strong>{formatDate(day.date, { day: '2-digit' })}</strong>
                  <span>{formatDate(day.date, { month: 'short' })}</span>
                </div>
                <div className="calendar-day-title">
                  <span className="calendar-day-number">Day {String(day.dayNumber).padStart(2, '0')}</span>
                  <h3>{day.title}</h3>
                  <p>
                    <MapPin size={12} />
                    {day.destination || 'Destination to add'}
                  </p>
                </div>
                <span className="calendar-open">
                  <ArrowUpRight size={16} />
                </span>
              </div>

              <div className="calendar-day-weather">
                <span className="calendar-weather-icon">
                  <WeatherIcon condition={day.weather.condition} size={16} />
                </span>
                <span>
                  {day.weather.low != null && day.weather.high != null
                    ? `${day.weather.low}° / ${day.weather.high}°`
                    : 'Forecast to add'}
                </span>
                <span className="calendar-weather-condition">{day.weather.condition}</span>
              </div>

              <div className="calendar-looks">
                <div className="calendar-look-column">
                  <div className="calendar-look-label">
                    <span className="dot-primary" />
                    Primary
                    {completion.primary ? <Check size={12} /> : null}
                  </div>
                  <MiniLookPhotos selections={selections} role="primary" wardrobe={state.wardrobe} />
                </div>
                <div className="calendar-look-column">
                  <div className="calendar-look-label">
                    <span className="dot-backup" />
                    Backup
                    {completion.secondary ? <Check size={12} /> : null}
                  </div>
                  <MiniLookPhotos selections={selections} role="secondary" wardrobe={state.wardrobe} />
                </div>
              </div>

              <div className="calendar-day-foot">
                <StatusLabel
                  tone={bothComplete ? 'complete' : hasAny ? 'partial' : 'empty'}
                  className="calendar-status"
                >
                  {bothComplete
                    ? 'Both looks ready'
                    : primaryHasAny || secondaryHasAny
                      ? primaryHasAny && secondaryHasAny
                        ? 'Looks need a piece or two'
                        : primaryHasAny
                          ? 'Primary started'
                          : 'Backup started'
                      : 'Not planned yet'}
                </StatusLabel>
                <span className="calendar-edit-label">
                  {hasAny ? 'Revisit day' : 'Plan this day'}
                  <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          )
        })}
      </div>

      {state.wardrobe.length === 0 && (
        <div className="calendar-empty-wardrobe">
          <div>
            <p className="eyebrow">Before the outfits</p>
            <h3>Add your clothes to the wardrobe</h3>
            <p>Your actual pieces power every look on this calendar.</p>
          </div>
          <Link to="/wardrobe" className="button button-secondary">
            <Plus size={16} />
            Build wardrobe
          </Link>
        </div>
      )}
    </div>
  )
}
