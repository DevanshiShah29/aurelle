import {
  CheckCircle2,
  ExternalLink,
  Heart,
  Pencil,
  Plus,
  Search,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ItemFormModal } from '../components/ItemFormModal'
import { WishlistStyleModal } from '../components/WishlistStyleModal'
import { EmptyState, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import { CATEGORY_META } from '../data/categories'
import { isWishlist } from '../lib/ownership'
import { cn } from '../lib/utils'
import {
  filterWishlistItems,
  isValidProductUrl,
  sortWishlistItems,
  toggleWishlistPriority,
  wishlistPriorityOf,
  type WishlistPriorityFilter,
  type WishlistSort,
} from '../lib/wishlist'
import type { WardrobeItem } from '../types'

const PRIORITY_FILTERS: Array<{ value: WishlistPriorityFilter; label: string }> = [
  { value: 'all', label: 'All pieces' },
  { value: 'must-have', label: 'Must-have' },
  { value: 'considering', label: 'Considering' },
]

const SORT_OPTIONS: Array<{ value: WishlistSort; label: string }> = [
  { value: 'must-have', label: 'Must-have first' },
  { value: 'recent', label: 'Recently added' },
  { value: 'name', label: 'Name A–Z' },
]

/**
 * Wishlist: existing wardrobe pieces marked as Wishlist, gathered for
 * consideration. Priority, product links, Mark as owned with one-level Undo,
 * and a read-only "Style with what I own" preview write only to the same
 * WardrobeItem records — no second store.
 */
export function WishlistPage() {
  const { state, markItemOwned, setWishlistPriority } = useWardrobe()
  const [priorityFilter, setPriorityFilter] = useState<WishlistPriorityFilter>('all')
  const [sort, setSort] = useState<WishlistSort>('must-have')
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WardrobeItem | null>(null)
  const [styleAnchorId, setStyleAnchorId] = useState<string | null>(null)

  const wishlistItems = useMemo(
    () => state.wardrobe.filter(isWishlist),
    [state.wardrobe],
  )

  const priorityCounts = useMemo(() => {
    let mustHave = 0
    let considering = 0
    for (const item of wishlistItems) {
      if (wishlistPriorityOf(item) === 'must-have') mustHave += 1
      else considering += 1
    }
    return { all: wishlistItems.length, mustHave, considering }
  }, [wishlistItems])

  const visibleItems = useMemo(() => {
    const filtered = filterWishlistItems(wishlistItems, priorityFilter)
    const query = search.trim().toLowerCase()
    const searched = query
      ? filtered.filter((item) =>
          [item.name, item.id, item.color, item.style, item.category, item.notes]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(query),
        )
      : filtered
    return sortWishlistItems(searched, sort)
  }, [wishlistItems, priorityFilter, search, sort])

  // Keep the preview tied to current state: if the anchor disappears it closes.
  const styleAnchor = useMemo(
    () =>
      styleAnchorId
        ? state.wardrobe.find(
            (item) => item.id === styleAnchorId && isWishlist(item),
          ) ?? null
        : null,
    [state.wardrobe, styleAnchorId],
  )

  useEffect(() => {
    if (styleAnchorId && !styleAnchor) setStyleAnchorId(null)
  }, [styleAnchorId, styleAnchor])

  const priorityHeadingDesktop =
    priorityFilter === 'all'
      ? 'All wishlist pieces'
      : priorityFilter === 'must-have'
        ? 'Must-have pieces'
        : 'Considering'
  const priorityHeadingMobile =
    priorityFilter === 'all'
      ? 'All pieces'
      : priorityFilter === 'must-have'
        ? 'Must-have pieces'
        : 'Considering'
  const priorityFilterLabel =
    PRIORITY_FILTERS.find((option) => option.value === priorityFilter)?.label ?? 'All'
  const sortLabel = SORT_OPTIONS.find((option) => option.value === sort)?.label ?? 'Must-have first'

  const openAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const openEdit = (item: WardrobeItem) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingItem(null)
  }

  return (
    <div className="page wishlist-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Shopping wishlist</p>
          <h1>Wishlist</h1>
          <p className="page-subtitle">
            Pieces you&rsquo;re considering, kept alongside your wardrobe. Prioritise what you
            want, mark pieces as owned, and see how they pair with what you already have.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="button button-primary" onClick={openAdd}>
            <Plus size={17} aria-hidden="true" />
            Add to wishlist
          </button>
        </div>
      </header>

      {wishlistItems.length === 0 ? (
        <EmptyState
          icon={<Heart size={34} strokeWidth={1.2} />}
          eyebrow="Nothing saved yet"
          title="Your wishlist is empty"
          copy="Save pieces you're considering here, or mark any existing wardrobe piece as Wishlist."
          action={
            <button type="button" className="button button-primary" onClick={openAdd}>
              <Plus size={17} aria-hidden="true" />
              Add your first wishlist piece
            </button>
          }
        />
      ) : (
        <>
          <section className="wishlist-filter-dock" aria-label="Filter and search wishlist">
            <div className="wishlist-dock-top">
              <label className="search-field wishlist-search">
                <Search size={16} aria-hidden="true" />
                <span className="visually-hidden">Search wishlist</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search wishlist by piece, colour, or style…"
                />
                {search && (
                  <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
                    <X size={14} />
                  </button>
                )}
              </label>

              <label className="wishlist-sort">
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span className="visually-hidden">Sort wishlist</span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as WishlistSort)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div
              className="wishlist-priority-filter"
              role="group"
              aria-label="Filter wishlist by priority"
            >
              {PRIORITY_FILTERS.map((option) => {
                const count =
                  option.value === 'all'
                    ? priorityCounts.all
                    : option.value === 'must-have'
                      ? priorityCounts.mustHave
                      : priorityCounts.considering
                return (
                  <button
                    key={option.value}
                    type="button"
                    className={cn(
                      'filter-chip',
                      'wishlist-filter-chip',
                      priorityFilter === option.value && 'is-active',
                    )}
                    aria-pressed={priorityFilter === option.value}
                    onClick={() => setPriorityFilter(option.value)}
                  >
                    {option.value === 'must-have' && (
                      <Star size={13} fill="currentColor" aria-hidden="true" />
                    )}
                    {option.value === 'considering' && <Heart size={13} aria-hidden="true" />}
                    <span>
                      {option.value === 'all' ? (
                        <>
                          <span className="wishlist-label-desktop">{option.label}</span>
                          <span className="wishlist-label-mobile">All</span>
                        </>
                      ) : (
                        option.label
                      )}
                    </span>
                    <span className="wishlist-chip-count">{count}</span>
                  </button>
                )
              })}
            </div>
          </section>

          <div className="wishlist-topline">
            <div className="wishlist-topline-title">
              <h2>
                <span className="wishlist-label-desktop">{priorityHeadingDesktop}</span>
                <span className="wishlist-label-mobile">{priorityHeadingMobile}</span>
              </h2>
              <span className="wishlist-count" aria-live="polite">
                {visibleItems.length} saved
              </span>
            </div>
            <p className="wishlist-topline-hint">
              Pair any piece with your owned closet before buying.
            </p>
            <span className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
              Showing {visibleItems.length} of {wishlistItems.length}{' '}
              {wishlistItems.length === 1 ? 'piece' : 'pieces'} · {priorityFilterLabel} ·{' '}
              {sortLabel}
            </span>
          </div>

          {visibleItems.length === 0 ? (
            <EmptyState
              icon={<Heart size={34} strokeWidth={1.2} />}
              eyebrow="No matches"
              title="No pieces match this priority"
              copy="Try another priority or clear the filter to see every wishlist piece."
              action={
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => setPriorityFilter('all')}
                >
                  Clear filter
                </button>
              }
            />
          ) : (
            <div className="wishlist-grid">
              {visibleItems.map((item) => {
                const meta = CATEGORY_META[item.category]
                const priority = wishlistPriorityOf(item)
                const isMustHave = priority === 'must-have'
                const productUrl = isValidProductUrl(item.productUrl)
                  ? item.productUrl.trim()
                  : null

                return (
                  <article key={item.id} className="wishlist-card">
                    <div className="wishlist-card-top">
                      <div className="wishlist-card-media">
                        <button
                          type="button"
                          className="wishlist-card-photo"
                          style={{ background: meta.softColor }}
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.name} (${item.id})`}
                        >
                          <Photo
                            src={item.image}
                            alt={item.name}
                            fallback={<Shirt size={22} />}
                          />
                          <span
                            className="item-id-badge"
                            style={{ color: meta.textColor, background: meta.softColor }}
                          >
                            {item.id}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={cn(
                            'wishlist-priority-toggle',
                            isMustHave && 'is-must-have',
                          )}
                          aria-pressed={isMustHave}
                          aria-label={`Priority: ${isMustHave ? 'Must-have' : 'Considering'}. Switch to ${
                            isMustHave ? 'Considering' : 'Must-have'
                          }.`}
                          title={
                            isMustHave
                              ? 'Must-have — switch back to Considering'
                              : 'Considering — mark as Must-have'
                          }
                          onClick={() =>
                            setWishlistPriority(item.id, toggleWishlistPriority(priority))
                          }
                        >
                          {isMustHave ? (
                            <Star size={14} fill="currentColor" aria-hidden="true" />
                          ) : (
                            <Heart size={14} aria-hidden="true" />
                          )}
                          <span>{isMustHave ? 'Must-have' : 'Considering'}</span>
                        </button>
                      </div>

                      <div className="wishlist-card-body">
                        <div className="wishlist-card-category-row">
                          <p className="wardrobe-category">{item.category}</p>
                          {productUrl && (
                            <a
                              className="wishlist-product-link wishlist-product-link-mobile"
                              href={productUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`View ${item.name} product page (opens in a new tab)`}
                            >
                              <ExternalLink size={14} aria-hidden="true" />
                              <span>Product</span>
                            </a>
                          )}
                        </div>
                        <h3 className="wishlist-card-name">{item.name}</h3>
                        <p className="wishlist-card-meta">
                          <span>{item.color || 'Colour not set'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.style || 'Personal style'}</span>
                        </p>

                        {productUrl && (
                          <a
                            className="wishlist-product-link wishlist-product-link-desktop"
                            href={productUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${item.name} product page (opens in a new tab)`}
                          >
                            <ExternalLink size={14} aria-hidden="true" />
                            <span>View product</span>
                          </a>
                        )}
                      </div>
                    </div>

                    <footer className="wishlist-card-actions">
                      <button
                        type="button"
                        className="button button-primary button-small wishlist-mark-owned"
                        onClick={() => markItemOwned(item.id)}
                      >
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>Mark as owned</span>
                      </button>
                      <div className="wishlist-card-secondary-actions">
                        <button
                          type="button"
                          className="button button-quiet button-small wishlist-style-button"
                          onClick={() => setStyleAnchorId(item.id)}
                          aria-label="Style with owned wardrobe"
                          title="Style with what I own"
                        >
                          <Sparkles size={15} aria-hidden="true" />
                          <span>Style</span>
                        </button>
                        <button
                          type="button"
                          className="wishlist-edit-button"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.name}`}
                          title={`Edit ${item.name}`}
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </footer>
                  </article>
                )
              })}

              <button type="button" className="wishlist-add-card" onClick={openAdd}>
                <span className="wishlist-add-card-icon" aria-hidden="true">
                  <Plus size={22} />
                </span>
                <span className="wishlist-add-card-copy">
                  <strong>Add a wishlist piece</strong>
                  <span>Save a garment or product link to test how it pairs with your closet.</span>
                </span>
              </button>
            </div>
          )}
        </>
      )}

      <ItemFormModal
        open={formOpen}
        onClose={closeForm}
        item={editingItem}
        initialOwnership="wishlist"
      />

      <WishlistStyleModal
        anchor={styleAnchor}
        wardrobe={state.wardrobe}
        open={Boolean(styleAnchorId)}
        onClose={() => setStyleAnchorId(null)}
      />
    </div>
  )
}
