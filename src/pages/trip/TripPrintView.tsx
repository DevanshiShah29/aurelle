import { useMemo } from 'react'
import { buildTripPrintData } from '../../lib/tripPrint'
import { formatDate, formatDateRange, tripNightCount } from '../../lib/utils'
import type { DaySelections, Trip, WardrobeItem } from '../../types'

export function TripPrintView({
  trip,
  selections,
  wardrobe,
  packedItemIds,
}: {
  trip: Trip
  selections: Record<string, DaySelections>
  wardrobe: readonly WardrobeItem[]
  packedItemIds: readonly string[]
}) {
  const data = useMemo(
    () => buildTripPrintData(trip, selections, wardrobe, packedItemIds),
    [trip, selections, wardrobe, packedItemIds],
  )

  return (
    <article className="trip-print-sheet" aria-hidden="true">
      <header className="trip-print-header">
        <p className="trip-print-kicker">Aurelle · Trip Plan</p>
        <h1>{data.trip.name}</h1>
        <p className="trip-print-meta">
          {data.trip.destination} · {formatDateRange(data.trip.startDate, data.trip.endDate)} ·{' '}
          {data.trip.days.length} days ({tripNightCount(data.trip)} nights)
        </p>
        {data.trip.description && <p className="trip-print-desc">{data.trip.description}</p>}
      </header>

      <section className="trip-print-section">
        <h2>Itinerary &amp; Outfits</h2>
        <div className="trip-print-days">
          {data.days.map(({ day, primary, secondary }) => (
            <section key={day.id} className="trip-print-day">
              <div className="trip-print-day-head">
                <strong>
                  Day {day.dayNumber} · {day.title}
                </strong>
                <span>
                  {formatDate(day.date)}
                  {day.destination ? ` · ${day.destination}` : ''}
                </span>
              </div>
              {day.note && <p className="trip-print-day-note">{day.note}</p>}

              <div className="trip-print-roles">
                <div className="trip-print-role">
                  <h3>Primary look</h3>
                  {primary.length > 0 ? (
                    <ul>
                      {primary.map((piece, idx) => (
                        <li key={`${piece.category}-${piece.name}-${idx}`}>
                          <span className="trip-print-cat">{piece.category}:</span> {piece.name}
                          {piece.wishlist ? ' (Wishlist)' : ''}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="trip-print-empty">No primary outfit assigned</p>
                  )}
                </div>

                <div className="trip-print-role">
                  <h3>Backup look</h3>
                  {secondary.length > 0 ? (
                    <ul>
                      {secondary.map((piece, idx) => (
                        <li key={`${piece.category}-${piece.name}-${idx}`}>
                          <span className="trip-print-cat">{piece.category}:</span> {piece.name}
                          {piece.wishlist ? ' (Wishlist)' : ''}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="trip-print-empty">No backup outfit assigned</p>
                  )}
                </div>
              </div>
            </section>
          ))}
        </div>
      </section>

      <section className="trip-print-section trip-print-packing">
        <h2>
          Packing List ({data.packing.packedCount}/{data.packing.ownedCount} packed)
        </h2>

        {data.packing.ownedGroups.length === 0 ? (
          <p className="trip-print-empty">No owned pieces assigned to any trip day yet.</p>
        ) : (
          <div className="trip-print-packing-groups">
            {data.packing.ownedGroups.map((group) => (
              <div key={group.category} className="trip-print-packing-group">
                <h3>{group.category}</h3>
                <ul>
                  {group.items.map((entry) => (
                    <li key={entry.item.id} className="trip-print-packing-item">
                      <span className="trip-print-box" data-packed={entry.packed ? 'true' : 'false'}>
                        {entry.packed ? '✓' : ' '}
                      </span>
                      <span className="trip-print-item-name">{entry.item.name}</span>
                      <span className="trip-print-item-meta">
                        {entry.packed ? 'Packed' : 'To pack'} · {entry.dayCount}{' '}
                        {entry.dayCount === 1 ? 'day' : 'days'} (
                        {entry.appearances.map((app) => `D${app.dayNumber}`).join(', ')})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {data.packing.wishlistItems.length > 0 && (
          <div className="trip-print-wishlist">
            <h3>Wishlist pieces (to acquire — not yet owned)</h3>
            <ul>
              {data.packing.wishlistItems.map((entry) => (
                <li key={entry.item.id} className="trip-print-packing-item">
                  <span className="trip-print-box trip-print-box-wishlist">◇</span>
                  <span className="trip-print-item-name">
                    {entry.item.category}: {entry.item.name}
                  </span>
                  <span className="trip-print-item-meta">
                    {entry.appearances.map((app) => `D${app.dayNumber}`).join(', ')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </article>
  )
}
