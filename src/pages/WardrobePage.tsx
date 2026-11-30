import { useMemo, useState } from 'react'
import {
  Grid2X2,
  Pencil,
  Plus,
  Search,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { ItemFormModal } from '../components/ItemFormModal'
import { EmptyState, FilterChip, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import {
  CATEGORY_META,
  WARDROBE_CATEGORIES,
  WARMTH_LABELS,
} from '../data/categories'
import { useScrollFade } from '../lib/useScrollFade'
import { cn, getColourHex } from '../lib/utils'
import { matchesWardrobeQuery } from '../lib/wardrobeFilter'
import type { WardrobeCategory, WardrobeItem } from '../types'

type Filter = 'All' | WardrobeCategory
type Sort = 'newest' | 'oldest' | 'name' | 'warmth'

function WardrobeCard({
  item,
  onOpen,
  onToggleFavourite,
}: {
  item: WardrobeItem
  onOpen: () => void
  onToggleFavourite: () => void
}) {
  const meta = CATEGORY_META[item.category]
  return (
    <article className="wardrobe-card">
      <button type="button" className="wardrobe-photo-button" onClick={onOpen} aria-label={`Edit ${item.name} (${item.id})`}>
        <div className="wardrobe-photo">
          <Photo
            src={item.image}
            alt={item.name}
            className="wardrobe-photo-img"
            fallback={<Shirt size={30} />}
          />
          <span className="item-id-badge" style={{ color: meta.textColor, background: meta.softColor }}>
            {item.id}
          </span>
        </div>
      </button>
      <button type="button" className="wardrobe-quick-edit" onClick={onOpen} aria-label={`Edit ${item.name} (${item.id})`}>
        <Pencil size={15} />
      </button>
      <div className="wardrobe-card-body">
        <div className="wardrobe-card-title">
          <p className="wardrobe-category">{item.category}</p>
          <h3>{item.name}</h3>
        </div>
        <div className="wardrobe-meta">
          <span className="colour-meta">
            <span className="colour-dot" style={{ background: getColourHex(item.color, CATEGORY_META[item.category].color) }} />
            {item.color || 'Colour not set'}
          </span>
          <span className="meta-divider" />
          <span>{item.style || 'Personal style'}</span>
        </div>
        <div className="wardrobe-card-foot">
          <span className="warmth-mini" title={`Warmth: ${WARMTH_LABELS[item.warmth]}`}>
            <span className="warmth-mini-label">Warmth</span>
            <span className="warmth-dots">
              {[1, 2, 3, 4, 5].map((level) => (
                <span key={level} className={cn(level <= item.warmth && 'is-filled')} />
              ))}
            </span>
          </span>
          <div className="wardrobe-foot-right">
            <span className="season-label">{item.season}</span>
            <button
              type="button"
              className={cn('favourite-toggle', 'wardrobe-favourite', item.favourite && 'is-on')}
              aria-pressed={Boolean(item.favourite)}
              aria-label={item.favourite ? 'Remove from favourites' : 'Add to favourites'}
              title={item.favourite ? 'Remove from favourites' : 'Add to favourites'}
              onClick={onToggleFavourite}
            >
              <Star size={15} fill={item.favourite ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

export function WardrobePage() {
  const { state, updateItem } = useWardrobe()
  const [filter, setFilter] = useState<Filter>('All')
  const [favouritesOnly, setFavouritesOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Sort>('newest')
  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WardrobeItem | null>(null)
  const filterScroller = useScrollFade<HTMLDivElement>()

  const filtered = useMemo(() => {
    const matches = state.wardrobe.filter((item) => {
      const matchesFilter = filter === 'All' || item.category === filter
      const matchesFavourite = !favouritesOnly || Boolean(item.favourite)
      return matchesFilter && matchesFavourite && matchesWardrobeQuery(item, search)
    })

    const sorted = [...matches]
    switch (sort) {
      case 'oldest':
        sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        break
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name))
        break
      case 'warmth':
        sorted.sort((a, b) => b.warmth - a.warmth || a.name.localeCompare(b.name))
        break
      default:
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }
    return sorted
  }, [state.wardrobe, filter, favouritesOnly, search, sort])

  const counts = useMemo(() => {
    const map = new Map<WardrobeCategory, number>()
    state.wardrobe.forEach((item) => map.set(item.category, (map.get(item.category) ?? 0) + 1))
    return map
  }, [state.wardrobe])

  const favouritesCount = useMemo(
    () => state.wardrobe.filter((item) => item.favourite).length,
    [state.wardrobe],
  )

  const toggleFavourite = (item: WardrobeItem) => {
    updateItem({ ...item, favourite: !item.favourite })
  }

  const openAdd = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const openEdit = (item: WardrobeItem) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  return (
    <div className="page wardrobe-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Your closet, digitised</p>
          <h1>The wardrobe</h1>
          <p className="page-lede">
            Your real clothes, ready to style. Every piece keeps its photo and unique ID across every trip.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="button button-primary" onClick={openAdd}>
            <Plus size={17} />
            Add a piece
          </button>
        </div>
      </header>

      {state.wardrobe.length === 0 ? (
        <section className="wardrobe-empty-wrap">
          <EmptyState
            icon={<Shirt size={38} strokeWidth={1.2} />}
            eyebrow="Start with what you own"
            title="A wardrobe waiting to be filled"
            copy="Upload photos of your favourite tops, skirts, dresses, shoes and layers. Nothing is invented — every outfit is built from your actual clothes."
            action={
              <button type="button" className="button button-primary" onClick={openAdd}>
                <Plus size={17} />
                Add your first piece
              </button>
            }
          />
          <div className="wardrobe-how-it-works">
            <div>
              <span>01</span>
              <strong>Upload a photo</strong>
              <p>Your image is optimised and stored privately on this device.</p>
            </div>
            <div>
              <span>02</span>
              <strong>Add the details</strong>
              <p>Colour, style, season and warmth help the stylist read each piece.</p>
            </div>
            <div>
              <span>03</span>
              <strong>Style every day</strong>
              <p>Choose independent primary and backup looks for each day of your trip.</p>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="wardrobe-overview">
            <div className="wardrobe-overview-stat">
              <span className="stat-number">{String(state.wardrobe.length).padStart(2, '0')}</span>
              <span className="stat-caption">Pieces in your wardrobe</span>
            </div>
            <div className="wardrobe-overview-divider" />
            <div className="wardrobe-overview-stat">
              <span className="stat-number">{counts.size}</span>
              <span className="stat-caption">Categories filled</span>
            </div>
            <div className="wardrobe-overview-divider" />
            <div className="wardrobe-overview-stat stat-wide">
              <span className="stat-caption">A wardrobe made of</span>
              <span className="stat-note">
                <Sparkles size={14} />
                your real favourites, nothing imagined
              </span>
            </div>
          </section>

          <div className="wardrobe-toolbar">
            <div ref={filterScroller.ref} className={cn('filter-scroller', filterScroller.className)}>
              <FilterChip
                active={filter === 'All'}
                leading={<Grid2X2 size={14} />}
                count={state.wardrobe.length}
                onClick={() => setFilter('All')}
              >
                All
              </FilterChip>
              <FilterChip
                active={favouritesOnly}
                leading={<Star size={14} fill={favouritesOnly ? 'currentColor' : 'none'} />}
                count={favouritesCount}
                onClick={() => setFavouritesOnly((current) => !current)}
              >
                Favourites
              </FilterChip>
              {WARDROBE_CATEGORIES.map((category) => (
                <FilterChip
                  key={category}
                  active={filter === category}
                  leading={<span className="filter-dot" style={{ background: CATEGORY_META[category].color }} />}
                  count={counts.get(category) ?? 0}
                  onClick={() => setFilter(category)}
                >
                  {category}
                </FilterChip>
              ))}
            </div>
            <label className="search-field">
              <Search size={16} />
              <span className="visually-hidden">Search wardrobe</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search your wardrobe"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
                  <X size={14} />
                </button>
              )}
            </label>
          </div>

          <div className="wardrobe-results-head">
            <h2>
              {favouritesOnly
                ? filter === 'All'
                  ? 'Favourites'
                  : `${filter} favourites`
                : filter === 'All'
                  ? 'All pieces'
                  : filter}
              <span>{filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}</span>
            </h2>
            <label className="wardrobe-sort-note">
              <SlidersHorizontal size={13} />
              <span className="visually-hidden">Sort wardrobe</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name A–Z</option>
                <option value="warmth">Warmest first</option>
              </select>
            </label>
          </div>

          {filtered.length > 0 ? (
            <section className="wardrobe-grid">
              {filtered.map((item) => (
                <WardrobeCard
                  key={item.id}
                  item={item}
                  onOpen={() => openEdit(item)}
                  onToggleFavourite={() => toggleFavourite(item)}
                />
              ))}
              <button type="button" className="wardrobe-add-card" onClick={openAdd}>
                <span className="wardrobe-add-icon">
                  <Plus size={24} />
                </span>
                <strong>Add another piece</strong>
                <span>Grow the wardrobe with something you love.</span>
              </button>
            </section>
          ) : (
            <EmptyState
              icon={
                search ? (
                  <Search size={34} strokeWidth={1.2} />
                ) : favouritesOnly ? (
                  <Star size={34} strokeWidth={1.2} />
                ) : (
                  <Shirt size={34} strokeWidth={1.2} />
                )
              }
              title={
                search
                  ? 'No pieces match that search'
                  : favouritesOnly
                    ? filter === 'All'
                      ? 'No favourites yet'
                      : `No favourite ${filter.toLowerCase()}`
                    : `No ${filter.toLowerCase()} yet`
              }
              copy={
                search
                  ? 'Try a different name, colour or style — or clear the search to see everything.'
                  : favouritesOnly
                    ? 'Tap the star on the pieces you reach for most, and they will collect here.'
                    : 'Add a photo and a few details, and this category will come to life.'
              }
              action={
                search ? (
                  <button type="button" className="button button-quiet" onClick={() => setSearch('')}>
                    Clear search
                  </button>
                ) : favouritesOnly ? (
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => {
                      setFavouritesOnly(false)
                      setFilter('All')
                    }}
                  >
                    Show all pieces
                  </button>
                ) : (
                  <button type="button" className="button button-primary" onClick={openAdd}>
                    <Plus size={17} />
                    Add {filter === 'All' ? 'a piece' : filter.toLowerCase()}
                  </button>
                )
              }
            />
          )}
        </>
      )}

      <ItemFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        item={editingItem}
        initialCategory={filter === 'All' ? 'Tops' : filter}
      />
    </div>
  )
}
