import { useId } from 'react'
import { X } from 'lucide-react'
import { CATEGORY_META, SELECTION_TO_WARDROBE } from '../data/categories'
import {
  resolveLookSilhouette,
  type GarmentSilhouette,
  type SilhouettePiece,
} from '../lib/garmentSilhouette'
import { isWishlist } from '../lib/ownership'
import { cn } from '../lib/utils'
import type { SelectionCategory, WardrobeItem } from '../types'
import { Photo } from './ui'

export type MannequinPiece = SilhouettePiece

type MannequinSize = 'studio' | 'card' | 'saved'

function WishlistMark({ item }: { item: WardrobeItem }) {
  if (!isWishlist(item)) return null
  return (
    <span
      className="mannequin-wishlist"
      title="Wishlist piece — kept for inspiration, not in your wardrobe yet"
      aria-hidden="true"
    >
      ♡
    </span>
  )
}

function Legend({
  pieces,
  onRemove,
}: {
  pieces: MannequinPiece[]
  onRemove?: (category: SelectionCategory, item: WardrobeItem) => void
}) {
  return (
    <div className="mannequin-legend">
      {pieces.map((piece) => {
        const wishlist = isWishlist(piece.item)
        const content = (
          <>
            {piece.item.id}
            {wishlist && <i className="mannequin-legend-heart">♡</i>}
            {onRemove && <X size={11} aria-hidden="true" />}
          </>
        )
        const title = `${piece.item.name}${wishlist ? ' — wishlist' : ''}`
        return onRemove ? (
          <button
            key={`${piece.category}-${piece.item.id}`}
            type="button"
            className="mannequin-legend-item is-removable"
            onClick={() => onRemove(piece.category, piece.item)}
            aria-label={`Remove ${piece.item.name}`}
            title={`Remove ${title}`}
          >
            {content}
          </button>
        ) : (
          <span
            key={`${piece.category}-${piece.item.id}`}
            className="mannequin-legend-item"
            aria-hidden="true"
            title={title}
          >
            {content}
          </span>
        )
      })}
    </div>
  )
}

function silhouetteModifier(silhouette?: GarmentSilhouette): string | undefined {
  if (!silhouette) return undefined
  switch (silhouette.kind) {
    case 'top':
      if (silhouette.length !== 'regular') return `is-${silhouette.length}`
      return silhouette.shape === 'oversized' ? 'is-oversized' : 'is-regular'
    case 'knit':
      if (silhouette.detail === 'cardigan') return 'is-cardigan'
      if (silhouette.detail === 'vest') return 'is-vest'
      return silhouette.length === 'crop' ? 'is-crop' : 'is-regular'
    case 'bottom':
      return `is-${silhouette.length}`
    case 'skirt':
      return `is-${silhouette.length}`
    case 'dress':
      return `is-${silhouette.length}`
    case 'outer':
      return `is-${silhouette.length}`
    case 'shoes':
      return silhouette.height === 'midCalf' ? 'is-mid-calf' : `is-${silhouette.height}`
    case 'accessory':
      if (silhouette.subtype === 'necklace') return `is-${silhouette.variant}`
      if (silhouette.subtype === 'bag') return 'is-shoulder'
      return undefined
    default:
      return undefined
  }
}

/**
 * Exposes the classifier's decision on each rendered piece so a visual QA pass
 * can trace a wrong silhouette back to the matched name/notes token.
 */
function silhouetteData(silhouette?: GarmentSilhouette): Record<string, string> {
  if (!silhouette) return {}
  const data: Record<string, string> = {
    'data-silhouette-kind': silhouette.kind,
    'data-silhouette-confidence': silhouette.confidence,
    'data-silhouette-reason': silhouette.reason,
    'data-silhouette-source': silhouette.source,
  }
  if (silhouette.matched) data['data-silhouette-match'] = silhouette.matched
  if ('length' in silhouette) data['data-silhouette-length'] = silhouette.length
  if (silhouette.kind === 'top') data['data-silhouette-shape'] = silhouette.shape
  if (silhouette.kind === 'knit') data['data-silhouette-detail'] = silhouette.detail
  if (silhouette.kind === 'shoes') data['data-silhouette-height'] = silhouette.height
  if (silhouette.kind === 'accessory') {
    data['data-silhouette-subtype'] = silhouette.subtype
    data['data-silhouette-variant'] = silhouette.variant
  }
  if (silhouette.kind === 'dress' && silhouette.composite) {
    data['data-silhouette-composite'] = silhouette.composite
  }
  return data
}

/**
 * The look preview as a styled figure rather than a grid of separate product
 * photos. Each garment sits on the body zone it covers and is layered in
 * dressing order, so the outfit reads as one head-to-toe look.
 *
 * The silhouette is a headless "ghost mannequin". Length/height classes come
 * from `lib/garmentSilhouette`, not from category alone. When the classifier
 * cannot resolve a length-critical piece, the look falls back to a flat-lay.
 */
export function LookMannequin({
  pieces,
  size = 'card',
  onRemove,
  showIds = true,
  forceFigure = false,
  label,
}: {
  pieces: MannequinPiece[]
  size?: MannequinSize
  /** When provided, each garment gets a remove button (studio use). */
  onRemove?: (category: SelectionCategory, item: WardrobeItem) => void
  showIds?: boolean
  /**
   * Draw pieces on the figure even when silhouettes are partial or low
   * confidence. Used by the look composer so building a look stays on the
   * mannequin while pieces are being added.
   */
  forceFigure?: boolean
  label?: string
}) {
  const gradientId = `mannequin-body-${useId().replace(/:/g, '')}`
  const resolution = resolveLookSilhouette(pieces)
  const byCategory = new Map(pieces.map((piece) => [piece.category, piece]))
  const dress = byCategory.get('indianDresses') ?? byCategory.get('westernDresses')
  const top = byCategory.get('tops')
  const knit = byCategory.get('knitwear')
  const outer = byCategory.get('outerwear')
  const bottom = byCategory.get('bottoms')
  const skirt = byCategory.get('skirts')
  const shoes = byCategory.get('shoes')
  const accessory = byCategory.get('accessories')

  const detailPieces = resolution.detailPieces
    .map((category) => byCategory.get(category))
    .filter((piece): piece is MannequinPiece => Boolean(piece))
  const hasDetailAccessory = detailPieces.some((piece) => piece.category === 'accessories')
  const stageAccessory = accessory && !hasDetailAccessory ? accessory : undefined
  const accessorySilhouette = resolution.silhouettes.get('accessories')
  const accessoryClass =
    accessorySilhouette?.kind === 'accessory' && accessorySilhouette.subtype === 'bag'
      ? 'accessory-bag'
      : accessorySilhouette?.kind === 'accessory' && accessorySilhouette.subtype === 'stole'
        ? 'accessory-stole'
        : 'accessory-neck'

  const renderPiece = (
    piece: MannequinPiece,
    slot: string,
    silhouette: GarmentSilhouette | undefined,
  ) => (
    <span
      key={`${piece.category}-${piece.item.id}`}
      className={cn('mannequin-piece', `slot-${slot}`, silhouetteModifier(silhouette))}
      {...silhouetteData(silhouette)}
    >
      <Photo
        src={piece.item.image}
        alt=""
        className="mannequin-garment"
        trimTransparent={piece.category === 'shoes'}
        fallback={<span className="mannequin-fallback">{piece.item.id}</span>}
      />
    </span>
  )

  if (resolution.requiresFlatLay && !forceFigure) {
    return (
      <FlatLayLook
        pieces={pieces}
        size={size}
        onRemove={onRemove}
        showIds={showIds}
        label={label}
        reason={resolution.flatLayReason}
        silhouettes={resolution.silhouettes}
      />
    )
  }

  return (
    <figure
      className={cn('look-mannequin', `is-${size}`)}
      data-look-render="figure"
      data-silhouette-count={pieces.length}
    >
      <div className={cn('mannequin-stage', outer && 'has-outer')}>
        <svg className="mannequin-figure" viewBox="0 0 340 520" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#efe4d7" />
              <stop offset="55%" stopColor="#e4d3c1" />
              <stop offset="100%" stopColor="#d9c5b1" />
            </linearGradient>
          </defs>
          <g fill={`url(#${gradientId})`}>
            <path d="M170 30C154 30 140 37 132 50L122 140C120 164 130 180 142 184L146 252L194 252L198 184C210 180 220 164 218 140L208 50C200 37 186 30 170 30Z" />
            <path d="M146 246C132 254 126 266 128 280L132 304L208 304L212 280C214 266 208 254 194 246Z" />
            <rect x="148" y="298" width="18" height="168" rx="9" />
            <rect x="174" y="298" width="18" height="168" rx="9" />
            <ellipse cx="157" cy="470" rx="15" ry="9" />
            <ellipse cx="183" cy="470" rx="15" ry="9" />
          </g>
        </svg>

        <span className="mannequin-floor-shadow" aria-hidden="true" />

        {outer && renderPiece(outer, 'outer', resolution.silhouettes.get('outerwear'))}
        {dress
          ? renderPiece(dress, 'dress', resolution.silhouettes.get(dress.category))
          : (
              <>
                {bottom && renderPiece(bottom, 'bottom', resolution.silhouettes.get('bottoms'))}
                {skirt && renderPiece(skirt, 'skirt', resolution.silhouettes.get('skirts'))}
              </>
            )}
        {top && renderPiece(top, 'top', resolution.silhouettes.get('tops'))}
        {knit && renderPiece(knit, 'knit', resolution.silhouettes.get('knitwear'))}
        {shoes && renderPiece(shoes, 'shoes', resolution.silhouettes.get('shoes'))}
        {stageAccessory &&
          renderPiece(
            stageAccessory,
            `accessory ${accessoryClass}`,
            resolution.silhouettes.get('accessories'),
          )}
      </div>

      {detailPieces.length > 0 && (
        <div className="mannequin-detail-rail" aria-hidden="true">
          <span className="detail-rail-label">Details</span>
          {detailPieces.map((piece) => (
            <span
              key={`detail-${piece.category}-${piece.item.id}`}
              className="detail-rail-item"
              title={piece.item.name}
              {...silhouetteData(resolution.silhouettes.get(piece.category))}
            >
              <Photo
                src={piece.item.image}
                alt=""
                className="detail-rail-image"
                fallback={<span className="mannequin-fallback">{piece.item.id}</span>}
              />
            </span>
          ))}
        </div>
      )}

      <figcaption className="visually-hidden">
        {(label ?? 'Outfit on the figure') + ': '}
        {pieces.map((piece) => piece.item.name).join(', ')}
      </figcaption>

      {showIds && pieces.length > 0 && <Legend pieces={pieces} onRemove={onRemove} />}
    </figure>
  )
}

/**
 * Fallback composition for looks that would not read on a body: one piece, an
 * unknown length, a composite set with another layer, two base anchors, or an
 * unsupported accessory. The pieces are arranged like a stylist's flat-lay.
 */
function FlatLayLook({
  pieces,
  size,
  onRemove,
  showIds,
  label,
  reason,
  silhouettes,
}: {
  pieces: MannequinPiece[]
  size: MannequinSize
  onRemove?: (category: SelectionCategory, item: WardrobeItem) => void
  showIds: boolean
  label?: string
  reason: string | null
  silhouettes: Map<SelectionCategory, GarmentSilhouette>
}) {
  return (
    <figure
      className={cn('look-flatlay', `is-${size}`)}
      data-look-render="flat-lay"
      data-flat-lay-reason={reason ?? 'unspecified'}
    >
      <div className="flatlay-board">
        <span className="flatlay-tag" aria-hidden="true">
          Flat-lay
        </span>
        {pieces.map((piece, index) => {
          const meta = CATEGORY_META[SELECTION_TO_WARDROBE[piece.category][0]]
          return (
            <span
              key={`${piece.category}-${piece.item.id}`}
              className={cn('flatlay-piece', index === 0 && 'is-feature')}
              style={{ background: meta.softColor }}
              {...silhouetteData(silhouettes.get(piece.category))}
            >
              <Photo
                src={piece.item.image}
                alt={piece.item.name}
                className="flatlay-image"
                fallback={<span className="mannequin-fallback">{piece.item.id}</span>}
              />
              <WishlistMark item={piece.item} />
            </span>
          )
        })}
      </div>

      <figcaption className="visually-hidden">
        {(label ?? 'Outfit flat-lay') + ': '}
        {pieces.map((piece) => piece.item.name).join(', ')}
      </figcaption>

      {showIds && pieces.length > 0 && <Legend pieces={pieces} onRemove={onRemove} />}
    </figure>
  )
}
