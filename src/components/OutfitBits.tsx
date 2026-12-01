import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Cloud,
  CloudRain,
  CloudSnow,
  CloudSun,
  Heart,
  Layers3,
  RefreshCw,
  Shirt,
  Sun,
  Umbrella,
} from 'lucide-react'
import { CATEGORY_META, SELECTION_CATEGORY_ORDER } from '../data/categories'
import { buildLook } from '../lib/outfit'
import { isWishlist } from '../lib/ownership'
import { recommendSlotAlternative, SLOT_LABELS } from '../lib/stylist'
import { cn, weatherLabel } from '../lib/utils'
import type {
  DayScene,
  DaySelections,
  OutfitEvaluation,
  OutfitLook,
  SelectionCategory,
  SelectionRole,
  TripDay,
  WardrobeItem,
} from '../types'
import { OwnershipBadge, Photo, StatusDot } from './ui'

export function WeatherIcon({
  condition,
  size = 18,
}: {
  condition: string
  size?: number
}) {
  const text = condition.toLowerCase()
  if (/rain|drizzle|shower/.test(text)) return <CloudRain size={size} />
  if (/snow/.test(text)) return <CloudSnow size={size} />
  if (/sun|clear/.test(text)) return <Sun size={size} />
  if (/cloud|overcast/.test(text)) return <CloudSun size={size} />
  return <Cloud size={size} />
}

export function WeatherBadge({ day, compact = false }: { day: TripDay; compact?: boolean }) {
  const hasWeather = day.weather.low != null || day.weather.high != null
  return (
    <div className={cn('weather-badge', compact && 'weather-badge-compact')}>
      <span className="weather-icon">
        {/rain|drizzle|shower/.test(day.weather.condition.toLowerCase()) ? (
          <Umbrella size={compact ? 15 : 18} />
        ) : (
          <WeatherIcon condition={day.weather.condition} size={compact ? 15 : 19} />
        )}
      </span>
      <span className="weather-reading">
        <strong>{hasWeather ? weatherLabel(day) : '—'}</strong>
        <span>{day.weather.condition || 'Weather to add'}</span>
      </span>
    </div>
  )
}

export function MiniLookPhotos({
  selections,
  role,
  wardrobe,
  size = 'regular',
}: {
  selections: DaySelections | undefined
  role: SelectionRole
  wardrobe: WardrobeItem[]
  size?: 'small' | 'regular'
}) {
  const byId = new Map(wardrobe.map((item) => [item.id, item]))
  const pieces = SELECTION_CATEGORY_ORDER.map((category) => {
    const id = selections?.[category]?.[role]
    return id ? byId.get(id) : undefined
  }).filter((item): item is WardrobeItem => Boolean(item))

  if (pieces.length === 0) {
    return (
      <div className={cn('mini-look-empty', `mini-look-${size}`)}>
        <Shirt size={size === 'small' ? 16 : 20} />
        <span>No pieces yet</span>
      </div>
    )
  }

  const visible = pieces.slice(0, 4)
  const hidden = pieces.length - visible.length

  return (
    <div className={cn('mini-look-photos', `mini-look-${size}`, `mini-count-${Math.min(visible.length, 4)}`)}>
      {visible.map((item) => (
        <span
          key={item.id}
          className="mini-look-photo"
          title={`${item.name} (${item.id})${isWishlist(item) ? ' · Wishlist' : ''}`}
        >
          <Photo
            src={item.image}
            alt={`${item.name}${isWishlist(item) ? ' (wishlist)' : ''}`}
            fallback={<Shirt size={14} />}
          />
          <span className="mini-look-id">{item.id}</span>
          {isWishlist(item) && (
            <span className="mini-look-wishlist" aria-hidden="true">
              ♡
            </span>
          )}
        </span>
      ))}
      {hidden > 0 && <span className="mini-look-more">+{hidden}</span>}
    </div>
  )
}

export function LookStatus({
  complete,
  hasPieces,
  showLabel = true,
}: {
  complete: boolean
  hasPieces: boolean
  showLabel?: boolean
}) {
  if (!hasPieces) {
    return (
      <span className="look-status is-empty">
        <StatusDot status="empty" />
        {showLabel && 'Not planned'}
      </span>
    )
  }
  return (
    <span className={cn('look-status', complete ? 'is-complete' : 'is-partial')}>
      <StatusDot status={complete ? 'complete' : 'partial'} />
      {showLabel && (complete ? 'Look complete' : 'Almost there')}
    </span>
  )
}

export function ScoreRing({ score, size = 76 }: { score: number; size?: number }) {
  const stroke = 4
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const progress = Math.max(0, Math.min(score / 10, 1))
  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="score-ring-track"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          className="score-ring-progress"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="score-ring-copy">
        <strong>{score > 0 ? score.toFixed(1) : '—'}</strong>
        <small>/10</small>
      </span>
    </div>
  )
}

const METRIC_ENTRIES: Array<{ key: keyof OutfitEvaluation['metrics']; label: string }> = [
  { key: 'color', label: 'Colour' },
  { key: 'weather', label: 'Weather' },
  { key: 'comfort', label: 'Comfort' },
  { key: 'walking', label: 'Walking' },
  { key: 'activity', label: 'Activity' },
  { key: 'style', label: 'Style' },
]

export type RerollAcceptResult = { ok: true } | { ok: false; message: string }

export interface SlotRerollUndo {
  category: SelectionCategory
  swappedItemName: string
  previousItemName: string
  onUndo: () => void
}

export interface SlotRerollConfig {
  openCategory: SelectionCategory | null
  wardrobe: WardrobeItem[]
  selections: DaySelections
  preferences: string[]
  scenes: DayScene[]
  onOpen: (category: SelectionCategory) => void
  onClose: () => void
  /** Revalidates and writes exactly one category + role. */
  onAccept: (
    category: SelectionCategory,
    candidateId: string,
    expectedCurrentId: string,
  ) => RerollAcceptResult
  /** Present only while the last accepted swap is still safe to reverse. */
  undo?: SlotRerollUndo
}

export function OutfitLookCard({
  look,
  day,
  onJumpToSelections,
  compact = false,
  reroll,
}: {
  look: OutfitLook
  day: TripDay
  onJumpToSelections?: () => void
  compact?: boolean
  reroll?: SlotRerollConfig
}) {
  const evaluation = look.evaluation
  const wishlistCount = look.pieces.filter((piece) => isWishlist(piece.item)).length
  const isPrimary = look.role === 'primary'
  const roleLabel = isPrimary ? 'Primary look' : 'Backup look'
  const roleCaption = isPrimary ? 'Built from your primary picks' : 'Built from your secondary picks'

  return (
    <article className={cn('outfit-look-card', isPrimary ? 'look-primary' : 'look-backup', compact && 'is-compact')}>
      <div className="outfit-look-head">
        <div>
          <div className="look-role">
            <span className={cn('look-role-dot', isPrimary ? 'dot-primary' : 'dot-backup')} />
            <span>{roleLabel}</span>
          </div>
          <p>{roleCaption}</p>
        </div>
        <ScoreRing score={evaluation.score} size={compact ? 64 : 76} />
      </div>

      {look.pieces.length > 0 ? (
        <div className={cn('outfit-collage', `collage-${Math.min(look.pieces.length, 8)}`)}>
          {look.pieces.map((piece, index) => {
            const meta = CATEGORY_META[piece.item.category]
            return (
              <figure
                key={`${piece.category}-${piece.item.id}`}
                className={cn('collage-piece', index === 0 && 'collage-feature')}
                style={{ background: meta.softColor }}
              >
                <Photo
                  src={piece.item.image}
                  alt={piece.item.name}
                  className="collage-image"
                  fallback={<Shirt size={26} />}
                />
                {isWishlist(piece.item) && (
                  <OwnershipBadge compact className="collage-ownership-badge" />
                )}
                <figcaption>
                  {/* Sits on the dark caption overlay, so keep the pale category tint. */}
                  <span style={{ color: meta.softColor }}>{piece.item.id}</span>
                  <strong>{piece.item.name}</strong>
                  <small>{piece.item.category}</small>
                </figcaption>
              </figure>
            )
          })}
        </div>
      ) : (
        <button type="button" className="look-empty-board" onClick={onJumpToSelections}>
          <span className="look-empty-icon">
            <Layers3 size={28} strokeWidth={1.3} />
          </span>
          <strong>Your {isPrimary ? 'primary' : 'backup'} look starts here</strong>
          <span>Choose pieces below — each selection appears in this board instantly.</span>
          {onJumpToSelections && <em>Browse your wardrobe ↓</em>}
        </button>
      )}

      {reroll && look.pieces.length > 0 && (
        <SlotReroll look={look} day={day} config={reroll} />
      )}

      {look.pieces.length > 0 && (
        <>
          <div className="look-summary-row">
            <LookStatus complete={evaluation.complete} hasPieces />
            {!evaluation.complete && evaluation.warnings.length > 0 && (
              <span className="look-warning">{evaluation.warnings[0]}</span>
            )}
          </div>
          {wishlistCount > 0 && (
            <p className="look-ownership-note">
              <Heart size={12} fill="currentColor" aria-hidden="true" />
              {wishlistCount} wishlist {wishlistCount === 1 ? 'piece' : 'pieces'} in this
              look — inspiration only, not in your wardrobe yet.
            </p>
          )}
          <p className="look-summary">{evaluation.summary}</p>

          <div className="metric-grid">
            {METRIC_ENTRIES.map(({ key, label }) => (
              <div key={key} className="metric">
                <span className="metric-label">
                  {label}
                  <strong>{evaluation.metrics[key].toFixed(1)}</strong>
                </span>
                <span className="metric-track">
                  <span
                    className="metric-fill"
                    style={{ width: `${Math.max(4, evaluation.metrics[key] * 10)}%` }}
                  />
                </span>
              </div>
            ))}
          </div>

          <div className="stylist-notes">
            <p className="stylist-notes-title">
              <span>✦</span>
              Stylist notes
            </p>
            <ul>
              {evaluation.suggestions.slice(0, 2).map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
            <p className="stylist-notes-foot">Suggestions only — your selections stay just as you chose them.</p>
          </div>
        </>
      )}

      {look.pieces.length === 0 && (
        <div className="look-tip-hint">
          <WeatherIcon condition={day.weather.condition} size={15} />
          <span>{day.weather.condition ? `${weatherLabel(day)} · ${day.weather.condition}` : 'Add the forecast for weather-smart styling'}</span>
        </div>
      )}
    </article>
  )
}

function SlotReroll({
  look,
  day,
  config,
}: {
  look: OutfitLook
  day: TripDay
  config: SlotRerollConfig
}) {
  const triggerRefs = useRef(new Map<SelectionCategory, HTMLButtonElement>())
  const activeCategory = config.openCategory

  // Wait for the removal or label update to commit before moving focus, so the
  // trigger is focusable and reports its new piece.
  const focusSlot = (category: SelectionCategory) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        triggerRefs.current.get(category)?.focus()
      })
    })
  }

  const close = () => {
    const category = activeCategory
    config.onClose()
    if (category) focusSlot(category)
  }

  const undoSwap = () => {
    const category = config.undo?.category
    config.undo?.onUndo()
    if (category) focusSlot(category)
  }

  return (
    <div className="look-swap">
      <div className="look-swap-row">
        <span className="look-swap-label">Swap a piece</span>
        <div
          className="look-swap-slots"
          role="group"
          aria-label={`Swap a piece in the ${look.role === 'primary' ? 'primary' : 'backup'} look`}
        >
          {look.pieces.map((piece) => {
            const active = activeCategory === piece.category
            return (
              <button
                key={piece.category}
                type="button"
                ref={(node) => {
                  if (node) triggerRefs.current.set(piece.category, node)
                }}
                className={cn('look-swap-button', active && 'is-active')}
                aria-expanded={active}
                aria-controls={active ? `slot-reroll-${look.role}` : undefined}
                aria-label={`Swap the ${SLOT_LABELS[piece.category].toLowerCase()}, ${piece.item.name} (${piece.item.id})`}
                onClick={() => (active ? close() : config.onOpen(piece.category))}
              >
                <RefreshCw size={12} />
                {SLOT_LABELS[piece.category]}
              </button>
            )
          })}
        </div>
      </div>

      {config.undo && (
        <div className="look-swap-undo">
          <span>
            {SLOT_LABELS[config.undo.category]} swapped to {config.undo.swappedItemName}.
          </span>
          <button type="button" className="look-swap-undo-button" onClick={undoSwap}>
            Undo {SLOT_LABELS[config.undo.category].toLowerCase()} swap
            <span className="visually-hidden"> — restore {config.undo.previousItemName}</span>
          </button>
        </div>
      )}

      {activeCategory && (
        <SlotRerollTray
          key={`${look.role}-${activeCategory}`}
          category={activeCategory}
          role={look.role}
          day={day}
          wardrobe={config.wardrobe}
          selections={config.selections}
          preferences={config.preferences}
          scenes={config.scenes}
          onAccept={config.onAccept}
          onClose={close}
        />
      )}
    </div>
  )
}

function SlotRerollTray({
  category,
  role,
  day,
  wardrobe,
  selections,
  preferences,
  scenes,
  onAccept,
  onClose,
}: {
  category: SelectionCategory
  role: SelectionRole
  day: TripDay
  wardrobe: WardrobeItem[]
  selections: DaySelections
  preferences: string[]
  scenes: DayScene[]
  onAccept: (
    category: SelectionCategory,
    candidateId: string,
    expectedCurrentId: string,
  ) => RerollAcceptResult
  onClose: () => void
}) {
  const result = useMemo(
    () =>
      recommendSlotAlternative({
        day,
        wardrobe,
        preferences,
        role,
        category,
        selections,
        scenes,
      }),
    [day, wardrobe, preferences, role, category, selections, scenes],
  )

  const [index, setIndex] = useState(0)
  const [acceptError, setAcceptError] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const selectionsRef = useRef(selections)

  useEffect(() => {
    panelRef.current?.focus()
  }, [])

  useEffect(() => {
    if (selectionsRef.current === selections) return
    selectionsRef.current = selections
    onClose()
  }, [selections, onClose])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (document.querySelector('.modal-backdrop')) return
      event.preventDefault()
      onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  const alternatives = result?.alternatives ?? []
  const safeIndex = Math.min(index, Math.max(0, alternatives.length - 1))
  const preview = alternatives[safeIndex]
  const current = result?.currentItem ?? null
  const slotLabel = SLOT_LABELS[category]
  const lowerSlot = slotLabel.toLowerCase()
  const atEnd = alternatives.length === 0 || safeIndex >= alternatives.length - 1
  const currentScore = result?.currentScore ?? 0
  const delta = preview ? Math.round((preview.score - currentScore) * 10) / 10 : 0
  const deltaText =
    delta > 0
      ? `+${delta.toFixed(1)} higher`
      : delta < 0
        ? `−${Math.abs(delta).toFixed(1)} lower`
        : 'no change'
  const primaryId = selections[category]?.primary
  const hasOther = wardrobe.some(
    (item) =>
      item.category === current?.category &&
      item.id !== current?.id &&
      !(role === 'secondary' && item.id === primaryId),
  )
  const emptyCopy = hasOther
    ? `No other ${lowerSlot} to try.`
    : role === 'secondary' && primaryId && primaryId !== current?.id
      ? `Every other ${lowerSlot} is already in your primary look, so this backup stays as it is.`
      : `This is the only ${lowerSlot} in your wardrobe.`

  useEffect(() => {
    setAcceptError(null)
  }, [preview?.item.id])

  const accept = () => {
    if (!preview) return
    const expectedCurrentId = selections[category]?.[role] ?? ''
    const outcome = onAccept(category, preview.item.id, expectedCurrentId)
    if (outcome.ok) {
      onClose()
      return
    }
    setAcceptError(outcome.message)
  }

  return (
    <div
      className="look-swap-tray"
      id={`slot-reroll-${role}`}
      role="region"
      aria-labelledby={`slot-reroll-title-${role}`}
      tabIndex={-1}
      ref={panelRef}
    >
      <div className="look-swap-tray-head">
        <div>
          <p className="eyebrow">Swap the {lowerSlot}</p>
          <h3 id={`slot-reroll-title-${role}`}>
            {preview ? `A different ${lowerSlot}` : `No other ${lowerSlot}`}
          </h3>
        </div>
        {preview && (
          <span className="look-swap-count" role="status" aria-live="polite" aria-atomic="true">
            Option {safeIndex + 1} of {alternatives.length}
          </span>
        )}
      </div>

      {preview ? (
        <>
          <div className="look-swap-compare">
            <div className="look-swap-piece is-current" title={current?.name}>
              <div className="look-swap-photo">
                {current ? (
                  <Photo
                    src={current.image}
                    alt={current.name}
                    fallback={<Shirt size={22} />}
                  />
                ) : (
                  <Shirt size={22} />
                )}
              </div>
              <div className="look-swap-piece-copy">
                <span className="look-swap-kicker">Now</span>
                <strong>{current?.name ?? 'Current piece unavailable'}</strong>
                <small>
                  {current
                    ? `${current.id} · ${slotLabel}${isWishlist(current) ? ' · Wishlist' : ''}`
                    : 'Unavailable'}
                </small>
              </div>
            </div>

            <span className="look-swap-arrow" aria-hidden="true">
              →
            </span>

            <div className="look-swap-piece is-suggested" title={preview.item.name}>
              <div className="look-swap-photo">
                <Photo
                  src={preview.item.image}
                  alt={preview.item.name}
                  fallback={<Shirt size={22} />}
                />
              </div>
              <div className="look-swap-piece-copy">
                <span className="look-swap-kicker">Try</span>
                <strong>{preview.item.name}</strong>
                <small>
                  {preview.item.id} · {slotLabel}
                  {isWishlist(preview.item) ? ' · Wishlist' : ''}
                </small>
              </div>
            </div>
          </div>

          <p className="look-swap-reason">{preview.reason}</p>

          <p className="look-swap-score">
            Look fit <strong>{currentScore.toFixed(1)}</strong>
            <span aria-hidden="true"> → </span>
            <span className="visually-hidden"> to </span>
            <strong>{preview.score.toFixed(1)}</strong>
            <span
              className={cn(
                'look-swap-delta',
                delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : 'is-even',
              )}
            >
              {deltaText}
            </span>
          </p>

          <div className="look-swap-actions">
            <button type="button" className="button button-primary button-small" onClick={accept}>
              Use this piece
            </button>
            <button
              type="button"
              className="button button-quiet button-small"
              onClick={() => {
                setAcceptError(null)
                setIndex(safeIndex + 1)
              }}
              disabled={atEnd}
            >
              Try another
            </button>
            <button type="button" className="button button-quiet button-small" onClick={onClose}>
              Keep current
            </button>
          </div>

          {acceptError && (
            <p className="look-swap-error" role="alert">
              {acceptError}
            </p>
          )}

          {atEnd && <p className="look-swap-note">That’s every option for this slot.</p>}
          <p className="look-swap-note">Preview only — your current look stays exactly as it is.</p>
        </>
      ) : (
        <div className="look-swap-empty">
          <RefreshCw size={18} />
          <p>{emptyCopy}</p>
          <button type="button" className="button button-quiet button-small" onClick={onClose}>
            Keep current
          </button>
        </div>
      )}
    </div>
  )
}

export function buildBothLooks(
  day: TripDay,
  selections: DaySelections | undefined,
  wardrobe: WardrobeItem[],
  preferences: string[] = [],
) {
  const safeSelections = selections ?? {}
  return {
    primary: buildLook(day, safeSelections, 'primary', wardrobe, preferences),
    secondary: buildLook(day, safeSelections, 'secondary', wardrobe, preferences),
  }
}
