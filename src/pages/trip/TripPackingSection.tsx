import { useMemo } from 'react'
import { Check, ExternalLink, Heart, Luggage, Printer, RotateCcw, Shirt } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState, OwnershipBadge, Photo } from '../../components/ui'
import { useWardrobe } from '../../context/WardrobeContext'
import { CATEGORY_META } from '../../data/categories'
import { colourSwatchBackground } from '../../data/colourGroups'
import { deriveTripPackingList } from '../../lib/packing'
import { cn } from '../../lib/utils'
import { isValidProductUrl } from '../../lib/wishlist'
import type { Trip } from '../../types'

export function TripPackingSection({ trip }: { trip: Trip }) {
  const { state, togglePackedItem, clearPackedItems } = useWardrobe()

  const packedIds = state.packedItemIds?.[trip.id] ?? []
  const summary = useMemo(
    () => deriveTripPackingList(trip, state.selections, state.wardrobe, packedIds),
    [trip, state.selections, state.wardrobe, packedIds],
  )

  return (
    <section className="trip-section packing-section" aria-label="Trip packing list">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Derived from your itinerary</p>
          <h2>Packing list</h2>
        </div>
        {summary.ownedCount > 0 && (
          <div className="packing-summary-bar">
            <span className="packing-progress-text">
              <strong>{summary.packedCount}</strong> of {summary.ownedCount} owned{' '}
              {summary.ownedCount === 1 ? 'piece' : 'pieces'} packed ({summary.percentPacked}%)
            </span>
            {summary.packedCount > 0 && (
              <button
                type="button"
                className="button button-ghost button-small"
                onClick={() => clearPackedItems(trip.id)}
              >
                <RotateCcw size={13} aria-hidden="true" />
                Reset packed
              </button>
            )}
            <button
              type="button"
              className="button button-ghost button-small"
              onClick={() => window.print()}
            >
              <Printer size={13} aria-hidden="true" />
              Print / Save PDF
            </button>
          </div>
        )}
      </div>

      {summary.ownedCount === 0 && summary.wishlistCount === 0 ? (
        <EmptyState
          icon={<Luggage size={34} strokeWidth={1.2} />}
          eyebrow="Nothing to pack yet"
          title="Style a day to build your packing list"
          copy="Every piece you choose for a primary or backup look is gathered here automatically, with wear counts and day links."
          action={
            trip.days[0] ? (
              <Link to={`/trip/day/${trip.days[0].id}`} className="button button-primary">
                Style Day 1
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          {summary.ownedCount > 0 && (
            <div className="packing-progress-track" aria-hidden="true">
              <span style={{ width: `${summary.percentPacked}%` }} />
            </div>
          )}

          {summary.ownedGroups.length > 0 && (
            <div className="packing-groups">
              {summary.ownedGroups.map((group) => {
                const meta = CATEGORY_META[group.category]
                const groupPacked = group.items.filter((entry) => entry.packed).length
                return (
                  <section key={group.category} className="packing-group">
                    <div className="packing-group-head">
                      <span
                        className="packing-group-dot"
                        style={{ background: meta.color }}
                        aria-hidden="true"
                      />
                      <h3>{group.category}</h3>
                      <span className="packing-group-count">
                        {groupPacked}/{group.items.length}
                      </span>
                    </div>

                    <ul className="packing-list">
                      {group.items.map((entry) => {
                        const { item, appearances, dayCount, packed } = entry
                        return (
                          <li key={item.id} className={cn('packing-row', packed && 'is-packed')}>
                            <button
                              type="button"
                              className={cn('packing-check', packed && 'is-checked')}
                              aria-pressed={packed}
                              aria-label={`${packed ? 'Unmark' : 'Mark'} ${item.name} (${item.id}) as packed`}
                              onClick={() => togglePackedItem(trip.id, item.id)}
                            >
                              {packed && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
                            </button>

                            <span
                              className="packing-thumb"
                              style={{ background: meta.softColor }}
                            >
                              <Photo
                                src={item.image}
                                alt={item.name}
                                fallback={<Shirt size={16} />}
                              />
                            </span>

                            <div className="packing-item-main">
                              <div className="packing-item-title">
                                <strong>{item.name}</strong>
                                <span
                                  className="packing-item-id"
                                  style={{ color: meta.textColor, background: meta.softColor }}
                                >
                                  {item.id}
                                </span>
                              </div>
                              <div className="packing-item-meta">
                                <span className="packing-colour">
                                  <i
                                    style={{ background: colourSwatchBackground(item.color) }}
                                    aria-hidden="true"
                                  />
                                  {item.color || 'Colour not set'}
                                </span>
                                <span className="meta-divider" aria-hidden="true" />
                                <span>
                                  Worn {dayCount} {dayCount === 1 ? 'day' : 'days'}
                                </span>
                              </div>
                            </div>

                            <div className="packing-days" aria-label="Days worn">
                              {appearances.map((app) => (
                                <Link
                                  key={app.dayId}
                                  to={`/trip/day/${app.dayId}`}
                                  className="packing-day-pill"
                                  title={`Day ${app.dayNumber} · ${app.title}`}
                                >
                                  Day {app.dayNumber}
                                  <span className="packing-day-roles">
                                    {app.roles.map((r) => (r === 'primary' ? 'P' : 'B')).join('·')}
                                  </span>
                                </Link>
                              ))}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                )
              })}
            </div>
          )}

          {summary.wishlistItems.length > 0 && (
            <section
              className="packing-wishlist-section"
              aria-labelledby="packing-wishlist-heading"
            >
              <div className="packing-wishlist-head">
                <div>
                  <p className="eyebrow">
                    <Heart size={12} fill="currentColor" aria-hidden="true" /> To acquire
                  </p>
                  <h3 id="packing-wishlist-heading">
                    Wishlist pieces in this trip ({summary.wishlistCount})
                  </h3>
                  <p>
                    Planned in your outfits, but not in your wardrobe yet — these aren&rsquo;t
                    counted in your packed total.
                  </p>
                </div>
                <Link to="/wishlist" className="button button-quiet button-small">
                  Open wishlist
                </Link>
              </div>

              <ul className="packing-list">
                {summary.wishlistItems.map((entry) => {
                  const { item, appearances, dayCount } = entry
                  const meta = CATEGORY_META[item.category]
                  const productUrl = isValidProductUrl(item.productUrl)
                    ? item.productUrl.trim()
                    : null
                  return (
                    <li key={item.id} className="packing-row is-wishlist">
                      <span className="packing-thumb" style={{ background: meta.softColor }}>
                        <Photo
                          src={item.image}
                          alt={item.name}
                          fallback={<Shirt size={16} />}
                        />
                      </span>

                      <div className="packing-item-main">
                        <div className="packing-item-title">
                          <strong>{item.name}</strong>
                          <span
                            className="packing-item-id"
                            style={{ color: meta.textColor, background: meta.softColor }}
                          >
                            {item.id}
                          </span>
                          <OwnershipBadge compact />
                        </div>
                        <div className="packing-item-meta">
                          <span>{item.category}</span>
                          <span className="meta-divider" aria-hidden="true" />
                          <span>
                            Planned {dayCount} {dayCount === 1 ? 'day' : 'days'}
                          </span>
                          {productUrl && (
                            <>
                              <span className="meta-divider" aria-hidden="true" />
                              <a
                                href={productUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="packing-product-link"
                              >
                                <ExternalLink size={12} aria-hidden="true" />
                                View product
                              </a>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="packing-days" aria-label="Days planned">
                        {appearances.map((app) => (
                          <Link
                            key={app.dayId}
                            to={`/trip/day/${app.dayId}`}
                            className="packing-day-pill"
                            title={`Day ${app.dayNumber} · ${app.title}`}
                          >
                            Day {app.dayNumber}
                          </Link>
                        ))}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  )
}
