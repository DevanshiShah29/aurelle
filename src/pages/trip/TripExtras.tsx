import { ArrowRight, ArrowUpRight, Pencil, Plus, Shirt } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { WardrobeItem } from '../../types'

export function TripExtras({
  preferences,
  wardrobe,
  onOpenPreferences,
}: {
  preferences: string[]
  wardrobe: WardrobeItem[]
  onOpenPreferences: () => void
}) {
  return (
    <section className="trip-extras">
      <article className="style-profile-card">
        <div className="extras-card-head">
          <div>
            <p className="eyebrow">Your point of view</p>
            <h2>Style profile</h2>
          </div>
          <button type="button" className="icon-button" onClick={onOpenPreferences} aria-label="Edit style profile">
            <Pencil size={15} />
          </button>
        </div>
        <p className="style-quote">
          {preferences.length > 0
            ? `“${preferences.slice(0, 3).join(' · ')}”`
            : '“Your point of view, in your own words.”'}
        </p>
        <div className="style-tag-list">
          {preferences.map((preference) => (
            <span key={preference}>{preference}</span>
          ))}
        </div>
        <button type="button" className="text-link" onClick={onOpenPreferences}>
          Refine my style notes
          <ArrowRight size={14} />
        </button>
      </article>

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
