import { ArrowRight, ArrowUpRight, Plus, Shirt } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { WardrobeItem } from '../../types'

export function TripExtras({
  wardrobe,
}: {
  wardrobe: WardrobeItem[]
}) {
  return (
    <section className="trip-extras">

      <article className="wardrobe-snapshot">
        <div className="extras-card-head">
          <div>
            <p className="eyebrow">The real you</p>
            <h2>Wardrobe notes</h2>
          </div>
          <Link to="/wardrobe" className="icon-button" aria-label="Open wardrobe">
            <ArrowUpRight size={16} />
          </Link>
        </div>
        {wardrobe.length === 0 ? (
          <div className="snapshot-empty">
            <span className="snapshot-icon">
              <Shirt size={26} strokeWidth={1.3} />
            </span>
            <div>
              <strong>Your wardrobe is still empty</strong>
              <p>Add photos of the clothes you actually own to begin.</p>
            </div>
            <Link to="/wardrobe" className="button button-secondary button-small">
              <Plus size={14} />
              Add pieces
            </Link>
          </div>
        ) : (
          <>
            <div className="snapshot-count">
              <strong>{wardrobe.length}</strong>
              <span>pieces ready to style</span>
            </div>
            <div className="snapshot-categories">
              {Object.entries(
                wardrobe.reduce<Record<string, number>>((counts, item) => {
                  counts[item.category] = (counts[item.category] ?? 0) + 1
                  return counts
                }, {}),
              )
                .slice(0, 5)
                .map(([category, count]) => (
                  <span key={category}>
                    {category}
                    <strong>{count}</strong>
                  </span>
                ))}
            </div>
            <Link to="/wardrobe" className="text-link">
              Open the full wardrobe
              <ArrowRight size={14} />
            </Link>
          </>
        )}
      </article>
    </section>
  )
}
