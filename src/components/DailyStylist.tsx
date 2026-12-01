import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, Footprints, Heart, MapPin, Sparkles, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTE_TRIP_ID, SCENE_META, scenesForDay } from '../data/route'
import { CATEGORY_META, SELECTION_CATEGORY_ORDER } from '../data/categories'
import { useWardrobe } from '../context/WardrobeContext'
import { isWishlist } from '../lib/ownership'
import { recommendLook, orderedPicks, selectionIdsFromPicks } from '../lib/stylist'
import { useScrollFade } from '../lib/useScrollFade'
import { cn, scrollToId, weatherLabel } from '../lib/utils'
import type { SelectionCategory, SelectionRole, TripDay } from '../types'
import { OwnershipBadge, Photo } from './ui'

export function DailyStylist({
  day,
  tripId,
  onLookApplied,
}: {
  day: TripDay
  tripId: string
  /** A whole-look replacement makes any one-slot undo unsafe. */
  onLookApplied?: () => void
}) {
  const { state, applyLook, notify } = useWardrobe()
  const [role, setRole] = useState<SelectionRole>('primary')
  const [activeScene, setActiveScene] = useState(0)
  const sceneScroller = useScrollFade<HTMLDivElement>()
  const [undoState, setUndoState] = useState<{
    role: SelectionRole
    picks: Partial<Record<SelectionCategory, string>>
  } | null>(null)

  useEffect(() => {
    setUndoState(null)
  }, [day.id])

  const scenes = useMemo(
    () => (tripId === ROUTE_TRIP_ID ? scenesForDay(day.dayNumber) : []),
    [tripId, day.dayNumber],
  )

  const primary = useMemo(
    () => recommendLook(day, state.wardrobe, state.preferences, 'primary', [], scenes),
    [day, state.wardrobe, state.preferences, scenes],
  )

  const secondary = useMemo(
    () =>
      primary
        ? recommendLook(
            day,
            state.wardrobe,
            state.preferences,
            'secondary',
            primary.picks.map((pick) => pick.item.id),
            scenes,
          )
        : null,
    [day, state.wardrobe, state.preferences, primary, scenes],
  )

  const recommendation = role === 'primary' ? primary : secondary

  if (!recommendation) {
    return (
      <section className="stylist-card stylist-card-empty">
        <div>
          <p className="eyebrow">
            <Sparkles size={13} />
            Stylist
          </p>
          <h2>Add a few clothes and I can style this day</h2>
          <p>
            The stylist reasons from the forecast, the scenes you&apos;ll visit and the pieces you
            actually own. Add your wardrobe once and every day gets a recommendation.
          </p>
        </div>
        <Link to="/wardrobe" className="button button-primary button-small">
          Open wardrobe
          <ArrowRight size={14} />
        </Link>
      </section>
    )
  }

  const picks = orderedPicks(recommendation.picks)
  const wishlistPicks = picks.filter((pick) => isWishlist(pick.item))
  const currentSelection = state.selections[day.id]
  const isApplied = picks.every(
    (pick) => currentSelection?.[pick.category]?.[role] === pick.item.id,
  )
  const scene = scenes[activeScene]
  const sceneMeta = scene ? SCENE_META[scene.kind] : null

  const apply = () => {
    const current = state.selections[day.id] ?? {}
    const previous: Partial<Record<SelectionCategory, string>> = {}
    SELECTION_CATEGORY_ORDER.forEach((category) => {
      const id = current[category]?.[role]
      if (id) previous[category] = id
    })

    onLookApplied?.()
    applyLook(day.id, role, selectionIdsFromPicks(picks))
    setUndoState({ role, picks: previous })
    notify(
      role === 'primary'
        ? 'Stylist look saved as your primary outfit'
        : 'Backup idea saved — different pieces from the primary',
    )
    window.setTimeout(() => {
      scrollToId('look-board')
    }, 80)
  }

  const undo = () => {
    if (!undoState) return
    onLookApplied?.()
    applyLook(day.id, undoState.role, undoState.picks)
    setUndoState(null)
    notify('Previous look restored')
  }

  return (
    <section className="stylist-card" aria-labelledby="stylist-title">
      <header className="stylist-head">
        <div className="stylist-head-copy">
          <p className="eyebrow">
            <Sparkles size={13} />
            Stylist · with reasons
          </p>
          <h2 id="stylist-title">{recommendation.headline}</h2>
          <p className="stylist-lede">
            {weatherLabel(day)}
            {day.weather.condition ? ` · ${day.weather.condition}` : ''} — reasoned on this device
            from your wardrobe, the day&apos;s scenes and the forecast.
          </p>
        </div>

      </header>

      <div className="stylist-compare" role="group" aria-label="Compare the primary and backup ideas">
        {([
          ['primary', primary],
          ['secondary', secondary],
        ] as const).map(([option, idea]) =>
          idea ? (
            <button
              key={option}
              type="button"
              aria-pressed={role === option}
              className={cn('stylist-compare-option', `is-${option}`, role === option && 'is-active')}
              onClick={() => setRole(option)}
            >
              <span className="stylist-compare-top">
                <span className="stylist-compare-label">
                  <span className={option === 'primary' ? 'dot-primary' : 'dot-backup'} />
                  {option === 'primary' ? 'Primary' : 'Backup'}
                </span>
                <span className="stylist-compare-score">
                  {idea.score > 0 ? idea.score.toFixed(1) : '—'}
                  <small>/10</small>
                </span>
              </span>
              <span className="stylist-compare-summary">{idea.summary || idea.headline}</span>
            </button>
          ) : null,
        )}
      </div>

      {scenes.length > 0 && scene && sceneMeta && (
        <div className="stylist-scene-block">
          <div ref={sceneScroller.ref} className={cn('stylist-scenes', sceneScroller.className)} role="group" aria-label="Scenes for the day">
            {scenes.map((entry, index) => {
              const meta = SCENE_META[entry.kind]
              return (
                <button
                  key={`${entry.name}-${index}`}
                  type="button"
                  aria-pressed={activeScene === index}
                  className={cn('scene-chip', activeScene === index && 'is-active')}
                  onClick={() => setActiveScene(index)}
                  style={
                    activeScene === index
                      ? { borderColor: meta.color, background: meta.softColor }
                      : undefined
                  }
                >
                  <span
                    className="scene-chip-index"
                    style={{ background: meta.textColor }}
                  >
                    {index + 1}
                  </span>
                  <span className="scene-chip-copy">
                    <strong>{entry.name}</strong>
                    <small>{meta.label}</small>
                  </span>
                </button>
              )
            })}
          </div>

          <div className="stylist-scene-detail">
            <span
              className="scene-detail-badge"
              style={{ color: sceneMeta.textColor, background: sceneMeta.softColor }}
            >
              <MapPin size={12} />
              {sceneMeta.label}
            </span>
            <p>{scene.note}</p>
            <span className="scene-style-cue">
              <Sparkles size={12} />
              {scene.style}
            </span>
          </div>
        </div>
      )}

      <p className="stylist-detail-label">
        <span className={role === 'primary' ? 'dot-primary' : 'dot-backup'} />
        {role === 'primary' ? 'The primary edit' : 'The backup edit'}
      </p>

      <div className="stylist-picks">
        {picks.map((pick) => {
          const meta = CATEGORY_META[pick.item.category]
          return (
            <figure className="stylist-pick" key={`${pick.category}-${pick.item.id}`}>
              <div className="stylist-pick-photo" style={{ background: meta.softColor }}>
                <Photo
                  src={pick.item.image}
                  alt={pick.item.name}
                  className="stylist-pick-img"
                  fallback={<span className="stylist-pick-fallback">{pick.item.name.slice(0, 2)}</span>}
                />
                <span
                  className="item-id-badge"
                  style={{ color: meta.textColor, background: meta.softColor }}
                >
                  {pick.item.id}
                </span>
                {isWishlist(pick.item) && (
                  <OwnershipBadge compact className="stylist-pick-ownership-badge" />
                )}
              </div>
              <figcaption>
                <span className="stylist-pick-slot" style={{ color: meta.textColor }}>
                  {pick.slotLabel}
                </span>
                <strong>{pick.item.name}</strong>
                <p title={pick.reason}>{pick.reason}</p>
              </figcaption>
            </figure>
          )
        })}
      </div>

      {wishlistPicks.length > 0 && (
        <p className="stylist-wishlist-note">
          <Heart size={12} fill="currentColor" />
          {wishlistPicks.length === 1
            ? 'One piece here is on your wishlist'
            : `${wishlistPicks.length} pieces here are on your wishlist`}
          {' '}— inspiration only, so swap in something you own before you pack.
        </p>
      )}

      <div className="stylist-reasons">
        <div className="stylist-why">
          <h3>
            <Sparkles size={14} />
            Why this look
          </h3>
          <ul>
            {recommendation.rationale.slice(0, 3).map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>

        <aside className="stylist-signals">
          <h3>
            <Sun size={14} />
            What it is tuned to
          </h3>
          <div className="stylist-signal-list">
            <span>
              <strong>{recommendation.metrics.weather.toFixed(1)}</strong>
              weather fit
            </span>
            <span>
              <strong>{recommendation.metrics.walking.toFixed(1)}</strong>
              walking comfort
            </span>
            <span>
              <strong>{recommendation.metrics.activity.toFixed(1)}</strong>
              scene fit
            </span>
            <span>
              <strong>{recommendation.metrics.style.toFixed(1)}</strong>
              style fit
            </span>
          </div>
          {day.distanceKm != null && (
            <p className="stylist-travel-note">
              <Footprints size={13} />
              {day.distanceKm} km on the road
              {day.travelTime ? ` · ${day.travelTime}` : ''}
            </p>
          )}
        </aside>
      </div>

      <div className="stylist-actions">
        <button
          type="button"
          className={cn('button button-primary', isApplied && 'is-applied')}
          onClick={apply}
        >
          {isApplied ? <Check size={16} /> : <Sparkles size={16} />}
          {isApplied
            ? `Applied to ${role === 'primary' ? 'primary' : 'backup'}`
            : role === 'primary'
              ? wishlistPicks.length > 0
                ? 'Use this as primary'
                : 'Wear this as primary'
              : 'Save as backup idea'}
        </button>
        {undoState && isApplied && (
          <button type="button" className="button button-quiet" onClick={undo}>
            Undo
          </button>
        )}
        <span className="stylist-actions-note">
          {role === 'primary'
            ? 'The backup idea uses different pieces, so you always have a second option.'
            : 'Your primary look stays exactly as it is.'}
        </span>
      </div>
    </section>
  )
}
