import { Heart, Shirt } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import { CATEGORY_META } from '../data/categories'
import { isWishlist } from '../lib/ownership'

/**
 * Phase 1 placeholder: a read-focused list of existing wishlist pieces. The
 * full shopping workflow (priority, product link, price, styling against owned
 * pieces and "mark as owned") is Phase 2.
 */
export function WishlistPage() {
  const { state } = useWardrobe()
  const items = state.wardrobe.filter(isWishlist)

  return (
    <div className="page wishlist-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Shopping wishlist</p>
          <h1>Wishlist</h1>
          <p className="page-subtitle">
            Pieces you&rsquo;re considering, saved for inspiration. Styling them against what you
            already own arrives in the next update.
          </p>
        </div>
      </header>

      {items.length === 0 ? (
        <EmptyState
          icon={<Heart size={34} strokeWidth={1.2} />}
          eyebrow="Nothing saved yet"
          title="Your wishlist is empty"
          copy="Mark a piece as Wishlist when you add or edit it in your wardrobe, and it will gather here."
          action={
            <Link to="/wardrobe" className="button button-primary">
              Go to wardrobe
            </Link>
          }
        />
      ) : (
        <>
          <p className="wishlist-count" aria-live="polite">
            {items.length} {items.length === 1 ? 'piece' : 'pieces'}
          </p>
          <div className="wishlist-grid">
            {items.map((item) => {
              const meta = CATEGORY_META[item.category]
              return (
                <Link key={item.id} to="/wardrobe" className="wishlist-tile">
                  <div className="wishlist-thumb" style={{ background: meta.softColor }}>
                    <Photo src={item.image} alt={item.name} fallback={<Shirt size={20} />} />
                  </div>
                  <div className="wishlist-meta">
                    <strong>{item.name}</strong>
                    <span>
                      {item.id} · {item.category}
                    </span>
                    <span className="wishlist-colour">{item.color}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
