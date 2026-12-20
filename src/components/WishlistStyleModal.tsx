import { CheckCircle2, Shirt, Sparkles } from 'lucide-react'
import { useMemo } from 'react'
import {
  buildWishlistSuggestions,
  wishlistStyleNeeds,
  type WishlistSuggestion,
} from '../lib/wishlist'
import type { WardrobeItem } from '../types'
import { Modal, Photo } from './ui'

function StylePiece({
  item,
  anchor = false,
}: {
  item: WardrobeItem
  anchor?: boolean
}) {
  return (
    <div className={anchor ? 'wishlist-style-piece is-anchor' : 'wishlist-style-piece'}>
      <div className="wishlist-style-piece-thumb">
        <Photo src={item.image} alt={item.name} fallback={<Shirt size={18} />} />
      </div>
      <div className="wishlist-style-piece-copy">
        <strong>{item.name}</strong>
        <span>
          {item.id} · {item.category}
        </span>
      </div>
      {anchor && <span className="wishlist-style-anchor-tag">Wishlist</span>}
    </div>
  )
}

function SuggestionCard({
  anchor,
  suggestion,
  index,
}: {
  anchor: WardrobeItem
  suggestion: WishlistSuggestion
  index: number
}) {
  return (
    <li className="wishlist-style-suggestion">
      <div className="wishlist-style-suggestion-head">
        <span className="wishlist-style-suggestion-title">Suggestion {index + 1}</span>
        <span
          className={
            suggestion.complete
              ? 'wishlist-style-badge'
              : 'wishlist-style-badge is-partial'
          }
        >
          {suggestion.complete ? (
            <>
              <CheckCircle2 size={12} aria-hidden="true" />
              Complete look
            </>
          ) : (
            'Partial pairing'
          )}
        </span>
      </div>
      <div className="wishlist-style-pieces">
        <StylePiece item={anchor} anchor />
        {suggestion.pieces.map((piece) => (
          <StylePiece key={piece.id} item={piece} />
        ))}
      </div>
      {suggestion.reason && (
        <p className="wishlist-style-reason">{suggestion.reason}</p>
      )}
      {suggestion.missing.length > 0 && (
        <p className="wishlist-style-missing">
          Missing: {suggestion.missing.join(' · ')}
        </p>
      )}
    </li>
  )
}

/**
 * Read-only Style with what I own preview. It reads a current-state snapshot,
 * renders deterministic owned-only suggestions and writes nothing to state,
 * storage or the network. If the anchor disappears the modal closes.
 */
export function WishlistStyleModal({
  anchor,
  wardrobe,
  open,
  onClose,
}: {
  anchor: WardrobeItem | null
  wardrobe: WardrobeItem[]
  open: boolean
  onClose: () => void
}) {
  const suggestions = useMemo(
    () => (anchor ? buildWishlistSuggestions(anchor, wardrobe) : []),
    [anchor, wardrobe],
  )

  return (
    <Modal
      open={open && Boolean(anchor)}
      onClose={onClose}
      title={`Style ${anchor?.name ?? 'this piece'}`}
      kicker="Read-only preview"
      size="large"
      footer={
        <div className="modal-footer-split">
          <span className="wishlist-style-readonly">
            <Sparkles size={13} aria-hidden="true" />
            Nothing is saved or changed.
          </span>
          <div className="modal-footer-actions wishlist-style-footer-actions">
            <button type="button" className="button button-primary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      }
    >
      {anchor && (
        <div className="wishlist-style-preview">
          <p className="wishlist-style-intro">
            Pairing <strong>{anchor.name}</strong> with pieces you already own. Up to three
            deterministic ideas, using the wardrobe currently saved on this device.
          </p>

          {suggestions.length === 0 ? (
            <div className="wishlist-style-empty">
              <div className="wishlist-style-empty-icon">
                <Shirt size={26} strokeWidth={1.4} aria-hidden="true" />
              </div>
              <strong>No owned pieces to pair yet</strong>
              <p>
                Your wardrobe doesn&rsquo;t have {wishlistStyleNeeds(anchor)} to work with this
                piece yet. Add owned pieces in the wardrobe and suggestions will appear here.
              </p>
            </div>
          ) : (
            <ol className="wishlist-style-list">
              {suggestions.map((suggestion, index) => (
                <SuggestionCard
                  key={suggestion.id}
                  anchor={anchor}
                  suggestion={suggestion}
                  index={index}
                />
              ))}
            </ol>
          )}
        </div>
      )}
    </Modal>
  )
}
