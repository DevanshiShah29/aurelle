import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Layers3,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { ItemFormModal } from '../components/ItemFormModal'
import { LookMannequin, type MannequinPiece } from '../components/LookMannequin'
import { EmptyState, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import { SELECTION_SECTIONS } from '../data/categories'
import { DAY_SCENES, ROUTE_TRIP_ID } from '../data/route'
import { sightImagesFor } from '../data/sightseeingImages'
import { isOwned, isWishlist } from '../lib/ownership'
import { formatDate } from '../lib/utils'
import { sortWishlistItems, wishlistPriorityOf } from '../lib/wishlist'
import type { DaySelections, SelectionCategory, TripDay, WardrobeItem } from '../types'

function timeGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function monthYearLabel(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(new Date())
}

function dayHasOutfit(selections: DaySelections | undefined): boolean {
  if (!selections) return false
  return Object.values(selections).some((slot) => Boolean(slot?.primary))
}

function daysUntil(dateIso: string): number | null {
  if (!dateIso) return null
  const target = new Date(`${dateIso}T00:00:00`)
  if (Number.isNaN(target.getTime())) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

function formatTempRange(day: TripDay): string | null {
  const { low, high, condition } = day.weather
  if (low !== null && high !== null) {
    return condition ? `${low}°–${high}°C · ${condition}` : `${low}°–${high}°C`
  }
  return condition || null
}

export function HomePage() {
  const { state, activeTrip } = useWardrobe()
  const navigate = useNavigate()
  const [addPieceOpen, setAddPieceOpen] = useState(false)

  const itemById = useMemo(
    () => new Map(state.wardrobe.map((item) => [item.id, item])),
    [state.wardrobe],
  )

  const ownedItems = useMemo(() => state.wardrobe.filter(isOwned), [state.wardrobe])
  const wishlistItems = useMemo(
    () => sortWishlistItems(state.wardrobe.filter(isWishlist), 'must-have'),
    [state.wardrobe],
  )

  const categoryStats = useMemo(() => {
    const topsAndKnits = ownedItems.filter(
      (i) => i.category === 'Tops' || i.category === 'Sweaters & knitwear',
    ).length
    const dressesAndSkirts = ownedItems.filter(
      (i) =>
        i.category === 'Skirts' ||
        i.category === 'Indian dresses' ||
        i.category === 'Western dresses',
    ).length
    const outerwear = ownedItems.filter((i) => i.category === 'Outerwear').length
    return { topsAndKnits, dressesAndSkirts, outerwear }
  }, [ownedItems])

  const tripStats = useMemo(() => {
    if (!activeTrip) return null
    const totalDays = activeTrip.days.length
    const styledDays = activeTrip.days.filter((d) => dayHasOutfit(state.selections[d.id])).length
    const nextDay =
      activeTrip.days.find((d) => !dayHasOutfit(state.selections[d.id])) ?? activeTrip.days[0]
    const allStyled = totalDays > 0 && styledDays === totalDays
    const countdown = daysUntil(activeTrip.startDate)
    const readinessPct = totalDays > 0 ? Math.round((styledDays / totalDays) * 100) : 0
    return { totalDays, styledDays, nextDay, allStyled, countdown, readinessPct }
  }, [activeTrip, state.selections])

  const heroPhoto = useMemo(() => {
    if (!activeTrip || !tripStats?.nextDay) return null
    if (activeTrip.id === ROUTE_TRIP_ID) {
      const scenes = DAY_SCENES[tripStats.nextDay.dayNumber] ?? []
      for (const scene of scenes) {
        const imgs = sightImagesFor(scene.name, state.sightImages)
        if (imgs.length > 0) return imgs[0]
      }
      for (const day of activeTrip.days) {
        for (const scene of DAY_SCENES[day.dayNumber] ?? []) {
          const imgs = sightImagesFor(scene.name, state.sightImages)
          if (imgs.length > 0) return imgs[0]
        }
      }
    }
    const firstSight = Object.values(state.sightImages ?? {}).find((imgs) => imgs.length > 0)
    return firstSight?.[0] ?? null
  }, [activeTrip, state.sightImages, tripStats])

  const recentLooks = useMemo(() => {
    return [...(state.looks ?? [])]
      .sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt))
      .slice(0, 3)
  }, [state.looks])

  const lookDayLookup = useMemo(() => {
    const map = new Map<string, string>()
    if (!activeTrip) return map
    const daysById = new Map(activeTrip.days.map((d) => [d.id, d]))
    for (const assignment of state.lookAssignments ?? []) {
      const day = daysById.get(assignment.dayId)
      if (day) {
        map.set(assignment.lookId, `Day ${day.dayNumber} · ${day.destination}`)
      }
    }
    return map
  }, [activeTrip, state.lookAssignments])

  const wishlistInTripsCount = useMemo(() => {
    const wishlistIds = new Set(wishlistItems.map((i) => i.id))
    const used = new Set<string>()
    for (const trip of state.trips) {
      for (const day of trip.days) {
        const daySel = state.selections[day.id]
        if (!daySel) continue
        for (const slot of Object.values(daySel)) {
          if (slot?.primary && wishlistIds.has(slot.primary)) used.add(slot.primary)
          if (slot?.secondary && wishlistIds.has(slot.secondary)) used.add(slot.secondary)
        }
      }
    }
    return used.size
  }, [state.selections, state.trips, wishlistItems])

  const subtitle = useMemo(() => {
    if (!activeTrip || !tripStats) {
      return `${ownedItems.length} pieces in your closet and ${(state.looks ?? []).length} saved looks.`
    }
    const countdownText =
      tripStats.countdown !== null && tripStats.countdown > 0
        ? ` starts in ${tripStats.countdown} ${tripStats.countdown === 1 ? 'day' : 'days'}`
        : tripStats.countdown === 0
          ? ' starts today'
          : ''
    return `${activeTrip.name}${countdownText} — ${tripStats.styledDays} of ${tripStats.totalDays} days styled so far.`
  }, [activeTrip, ownedItems.length, state.looks, tripStats])

  const nextDayTemp = tripStats?.nextDay ? formatTempRange(tripStats.nextDay) : null

  return (
    <div className="page home-page">
      {/* Editorial Header */}
      <header className="page-header home-header">
        <div>
          <p className="eyebrow">Your dressing room · {monthYearLabel()}</p>
          <h1>{timeGreeting()}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <div className="header-actions home-header-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => navigate('/looks?occasion=1')}
          >
            <Sparkles size={16} aria-hidden="true" />
            Style for an occasion
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={() => navigate('/looks?compose=1')}
          >
            <Plus size={17} aria-hidden="true" />
            Compose a look
          </button>
        </div>
      </header>

      {/* Current Journey Spotlight */}
      {activeTrip && tripStats?.nextDay ? (
        <section aria-label="Current journey spotlight">
          <article className="home-hero-card">
            <div className="home-hero-body">
              <div className="home-hero-copy">
                <div className="home-hero-badges">
                  <span className="home-badge-sage">
                    {tripStats.allStyled
                      ? `Trip styled · Day ${tripStats.nextDay.dayNumber}`
                      : `Next to style · Day ${tripStats.nextDay.dayNumber}`}
                  </span>
                  {nextDayTemp && (
                    <span className="home-chip-weather">
                      <Sun size={14} aria-hidden="true" />
                      {nextDayTemp}
                    </span>
                  )}
                </div>

                <h2>
                  {tripStats.nextDay.title} · {formatDate(tripStats.nextDay.date)}
                </h2>
                <p className="home-hero-notes">
                  {tripStats.nextDay.note ||
                    activeTrip.description ||
                    'Choose an outfit from your wardrobe or saved lookbook for this day.'}
                </p>
              </div>

              <div className="home-hero-footer">
                <div className="home-hero-actions">
                  <Link
                    to={`/trip/day/${tripStats.nextDay.id}`}
                    className="button button-primary"
                  >
                    Plan Day {tripStats.nextDay.dayNumber} outfit
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link to="/trip" className="button button-secondary">
                    Open {activeTrip.name} itinerary
                  </Link>
                </div>

                <div className="home-readiness">
                  <div className="home-readiness-label">
                    <strong>Trip readiness</strong>
                    <span>
                      {tripStats.styledDays} of {tripStats.totalDays} days styled
                    </span>
                  </div>
                  <div
                    className="home-readiness-track"
                    role="progressbar"
                    aria-valuenow={tripStats.readinessPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="home-readiness-fill"
                      style={{ width: `${tripStats.readinessPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="home-hero-media">
              {heroPhoto ? (
                <Photo src={heroPhoto.src} alt={heroPhoto.title || activeTrip.name} />
              ) : (
                <div className="home-hero-media-fallback" aria-hidden="true" />
              )}
              <div className="home-hero-media-overlay">
                <div>
                  <span className="home-hero-media-eyebrow">{activeTrip.name}</span>
                  <strong className="home-hero-media-title">
                    {activeTrip.destination || tripStats.nextDay.destination}
                  </strong>
                </div>
                <span className="home-hero-media-pill">
                  {tripStats.totalDays} {tripStats.totalDays === 1 ? 'day' : 'days'}
                </span>
              </div>
            </div>
          </article>
        </section>
      ) : null}

      {/* Recent Looks Section */}
      <section className="home-section" aria-label="Recent looks">
        <div className="home-section-head">
          <div className="home-section-title">
            <h2>Recent looks</h2>
            <span className="home-section-count">
              {(state.looks ?? []).length} saved in your lookbook
            </span>
          </div>
          <Link to="/looks" className="home-text-link">
            <span>Browse all</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {recentLooks.length === 0 ? (
          <EmptyState
            icon={<Layers3 size={30} strokeWidth={1.3} />}
            eyebrow="No looks yet"
            title="Compose your first outfit"
            copy="Combine pieces from your wardrobe into reusable looks for any day or occasion."
            action={
              <button
                type="button"
                className="button button-primary"
                onClick={() => navigate('/looks?compose=1')}
              >
                <Plus size={16} aria-hidden="true" />
                Compose a look
              </button>
            }
          />
        ) : (
          <div className="home-looks-grid">
            {recentLooks.map((look) => {
              const pieces: MannequinPiece[] = []
              for (const section of SELECTION_SECTIONS) {
                const id = look.picks[section.key as SelectionCategory]
                if (id) {
                  const item = itemById.get(id)
                  if (item) pieces.push({ category: section.key as SelectionCategory, item })
                }
              }
              const pieceSummary = pieces
                .slice(0, 3)
                .map((p) => p.item.name)
                .join(', ')
              const dayLabel = lookDayLookup.get(look.id)

              return (
                <Link
                  key={look.id}
                  to={`/looks?look=${encodeURIComponent(look.id)}`}
                  className="home-look-card"
                >
                  <div className="home-look-preview">
                    <LookMannequin pieces={pieces} size="card" showIds={false} />
                  </div>
                  <div className="home-look-body">
                    <div className="home-look-meta-top">
                      {look.occasions?.[0] ? (
                        <span className="home-look-occasion">{look.occasions[0]}</span>
                      ) : (
                        <span className="home-look-occasion">Lookbook</span>
                      )}
                      <span className="home-look-pieces-count">
                        {pieces.length} {pieces.length === 1 ? 'piece' : 'pieces'}
                      </span>
                    </div>
                    <h3>{look.name}</h3>
                    <p className="home-look-summary">
                      {pieceSummary || 'Saved outfit combination'}
                    </p>
                  </div>
                  <div className="home-look-footer">
                    <span className={dayLabel ? 'home-look-assigned' : 'home-look-unassigned'}>
                      {dayLabel && <CheckCircle2 size={14} aria-hidden="true" />}
                      <span>{dayLabel ?? 'Ready in lookbook'}</span>
                    </span>
                    <ChevronRight size={16} className="home-look-arrow" aria-hidden="true" />
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Wardrobe & Wishlist Snapshot */}
      <section className="home-overview-grid" aria-label="Wardrobe and wishlist overview">
        <article className="home-overview-card">
          <div className="home-overview-top">
            <div className="home-overview-head">
              <h3>Wardrobe at a glance</h3>
              <span className="home-mono-stat">{ownedItems.length} pieces</span>
            </div>
            <p className="home-overview-copy">
              Organised across 9 categories with automatic background cut-outs and fabric notes.
            </p>
            <div className="home-stat-tiles">
              <div className="home-stat-tile">
                <strong>{categoryStats.topsAndKnits}</strong>
                <span>Tops &amp; knits</span>
              </div>
              <div className="home-stat-tile">
                <strong>{categoryStats.dressesAndSkirts}</strong>
                <span>Dresses &amp; skirts</span>
              </div>
              <div className="home-stat-tile">
                <strong>{categoryStats.outerwear}</strong>
                <span>Outerwear</span>
              </div>
            </div>
          </div>
          <footer className="home-overview-footer">
            <Link to="/wardrobe" className="home-text-link">
              Open wardrobe
            </Link>
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() => setAddPieceOpen(true)}
            >
              <Plus size={15} aria-hidden="true" />
              Add piece
            </button>
          </footer>
        </article>

        <article className="home-overview-card">
          <div className="home-overview-top">
            <div className="home-overview-head">
              <h3>Wishlist highlights</h3>
              <span className="home-gold-badge">{wishlistItems.length} saved</span>
            </div>
            <p className="home-overview-copy">
              Try wishlist pieces inside any look before buying, then mark them owned in one tap.
            </p>
            {wishlistItems.length > 0 ? (
              <div className="home-wishlist-rows">
                {wishlistItems.slice(0, 2).map((item: WardrobeItem) => {
                  const priority = wishlistPriorityOf(item)
                  return (
                    <Link key={item.id} to="/wishlist" className="home-wishlist-row">
                      <div className="home-wishlist-row-main">
                        <span className="home-wishlist-id">{item.id}</span>
                        <strong>{item.name}</strong>
                      </div>
                      <span className="home-wishlist-priority">
                        {priority === 'must-have' ? 'Must-have' : 'Considering'}
                      </span>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <p className="home-overview-empty">No wishlist pieces saved yet.</p>
            )}
          </div>
          <footer className="home-overview-footer">
            <Link to="/wishlist" className="home-text-link">
              Open wishlist
            </Link>
            <span className="home-overview-muted">
              {wishlistInTripsCount} used in trip drafts
            </span>
          </footer>
        </article>
      </section>

      <ItemFormModal
        open={addPieceOpen}
        onClose={() => setAddPieceOpen(false)}
        item={null}
        initialOwnership="owned"
      />
    </div>
  )
}
