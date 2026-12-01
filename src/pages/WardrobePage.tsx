import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Grid2X2,
  Heart,
  Layers,
  Palette,
  Pencil,
  Plus,
  ScanSearch,
  Search,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { ItemFormModal } from '../components/ItemFormModal'
import { MaterialGuideModal } from '../components/MaterialGuideModal'
import { EmptyState, FilterChip, OwnershipBadge, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import {
  CATEGORY_META,
  WARDROBE_CATEGORIES,
  WARMTH_LABELS,
} from '../data/categories'
import {
  COLOUR_GROUPS,
  COLOUR_GROUP_META,
  colourHexForName,
  itemColourGroups,
  needsColour,
  normalizeSecondaryColours,
  primaryColourGroup,
  type ColourGroupKey,
} from '../data/colourGroups'
import { MATERIAL_OPTIONS, itemMaterials } from '../data/materials'
import { detectDominantColour } from '../lib/colourDetection'
import { isWishlist } from '../lib/ownership'
import { useScrollFade } from '../lib/useScrollFade'
import { cn } from '../lib/utils'
import {
  matchesMaterial,
  matchesOwnership,
  matchesWardrobeQuery,
} from '../lib/wardrobeFilter'
import type {
  WardrobeCategory,
  WardrobeItem,
  WardrobeMaterial,
  WardrobeOwnership,
} from '../types'

type Filter = 'All' | WardrobeCategory
type Sort = 'newest' | 'oldest' | 'name' | 'warmth' | 'colour'
type ColourFilter = 'All' | ColourGroupKey
type OwnershipFilter = 'All' | WardrobeOwnership

const COLOUR_GROUP_ORDER = new Map(COLOUR_GROUPS.map((group, index) => [group.key, index]))

/** The group swatch uses a gradient for metallics and multi-colour pieces. */
function colourGroupSwatchStyle(group: (typeof COLOUR_GROUPS)[number]) {
  return group.gradient
    ? { backgroundImage: group.gradient, backgroundColor: group.swatch }
    : { backgroundColor: group.swatch }
}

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
  const secondaryColours = item.secondaryColors ?? []
  const colourTitle = [item.color, ...secondaryColours].filter(Boolean).join(' · ')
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
          {isWishlist(item) && <OwnershipBadge className="wardrobe-ownership-badge" />}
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
          <span className="colour-meta" title={colourTitle || undefined}>
            <span className="colour-dot" style={{ background: colourHexForName(item.color) }} />
            {item.color || 'Colour not set'}
            {secondaryColours.length > 0 && (
              <span className="colour-dot-row" aria-label={`Also ${secondaryColours.join(', ')}`}>
                {secondaryColours.map((colour) => (
                  <span
                    key={colour}
                    className="colour-dot colour-dot-secondary"
                    style={{ background: colourHexForName(colour) }}
                    title={colour}
                  />
                ))}
              </span>
            )}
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

function WardrobeAddCard({ onAdd }: { onAdd: () => void }) {
  return (
    <button type="button" className="wardrobe-add-card" onClick={onAdd}>
      <span className="wardrobe-add-icon">
        <Plus size={24} />
      </span>
      <strong>Add another piece</strong>
      <span>Grow the wardrobe with something you love.</span>
    </button>
  )
}

export function WardrobePage() {
  const { state, updateItem, notify } = useWardrobe()
  const [filter, setFilter] = useState<Filter>('All')
  const [colourFilter, setColourFilter] = useState<ColourFilter>('All')
  const [materialFilter, setMaterialFilter] = useState<WardrobeMaterial[]>([])
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('All')
  const [favouritesOnly, setFavouritesOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Sort>('newest')
  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WardrobeItem | null>(null)
  const [materialGuideOpen, setMaterialGuideOpen] = useState(false)
  const [colourBatch, setColourBatch] = useState<{
    running: boolean
    done: number
    total: number
  } | null>(null)
  const filterScroller = useScrollFade<HTMLDivElement>()
  const colourScroller = useScrollFade<HTMLDivElement>()
  const materialScroller = useScrollFade<HTMLDivElement>()

  const filtered = useMemo(() => {
    const matches = state.wardrobe.filter((item) => {
      const matchesFilter = filter === 'All' || item.category === filter
      const matchesFavourite = !favouritesOnly || Boolean(item.favourite)
      const matchesColour =
        colourFilter === 'All' || itemColourGroups(item).includes(colourFilter)
      return (
        matchesFilter &&
        matchesFavourite &&
        matchesColour &&
        matchesMaterial(item, materialFilter) &&
        matchesOwnership(item, ownershipFilter === 'All' ? null : ownershipFilter) &&
        matchesWardrobeQuery(item, search)
      )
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
      case 'colour':
        sorted.sort((a, b) => {
          const groupDifference =
            (COLOUR_GROUP_ORDER.get(primaryColourGroup(a)) ?? 99) -
            (COLOUR_GROUP_ORDER.get(primaryColourGroup(b)) ?? 99)
          return (
            groupDifference ||
            a.color.localeCompare(b.color) ||
            a.name.localeCompare(b.name)
          )
        })
        break
      default:
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }
    return sorted
  }, [state.wardrobe, filter, colourFilter, materialFilter, ownershipFilter, favouritesOnly, search, sort])

  const counts = useMemo(() => {
    const map = new Map<WardrobeCategory, number>()
    state.wardrobe.forEach((item) => map.set(item.category, (map.get(item.category) ?? 0) + 1))
    return map
  }, [state.wardrobe])

  const colourCounts = useMemo(() => {
    const map = new Map<ColourGroupKey, number>()
    state.wardrobe.forEach((item) => {
      const groups = new Set<ColourGroupKey>(itemColourGroups(item))
      // Keep an "Other" filter available even when a legacy piece has a blank
      // colour, so the batch auto-fill can still be reached.
      if (needsColour(item)) groups.add('other')
      groups.forEach((group) => map.set(group, (map.get(group) ?? 0) + 1))
    })
    return map
  }, [state.wardrobe])

  const availableColourGroups = useMemo(
    () => COLOUR_GROUPS.filter((group) => (colourCounts.get(group.key) ?? 0) > 0),
    [colourCounts],
  )

  // Material counts use every other active filter but not the material
  // selection itself, so they answer "how many pieces would remain if I added
  // this material?" Selected materials stay visible even at zero so they can
  // always be removed.
  const materialCounts = useMemo(() => {
    const map = new Map<WardrobeMaterial, number>()
    state.wardrobe.forEach((item) => {
      const matchesOtherFilters =
        (filter === 'All' || item.category === filter) &&
        (!favouritesOnly || Boolean(item.favourite)) &&
        (colourFilter === 'All' || itemColourGroups(item).includes(colourFilter)) &&
        matchesOwnership(item, ownershipFilter === 'All' ? null : ownershipFilter) &&
        matchesWardrobeQuery(item, search)

      if (!matchesOtherFilters) return

      const materials = new Set<WardrobeMaterial>(itemMaterials(item))
      materials.forEach((material) => map.set(material, (map.get(material) ?? 0) + 1))
    })
    return map
  }, [state.wardrobe, filter, colourFilter, ownershipFilter, favouritesOnly, search])

  // Only materials that match the current filters, plus any already selected.
  const availableMaterials = useMemo(
    () =>
      MATERIAL_OPTIONS.filter(
        (material) =>
          (materialCounts.get(material) ?? 0) > 0 || materialFilter.includes(material),
      ),
    [materialCounts, materialFilter],
  )

  const uncategorisedItems = useMemo(
    () => state.wardrobe.filter(needsColour),
    [state.wardrobe],
  )
  const colourBatchRunning = colourBatch?.running ?? false

  const colourSections = useMemo(() => {
    if (sort !== 'colour') return []
    const sections = new Map<ColourGroupKey, WardrobeItem[]>()
    filtered.forEach((item) => {
      const key = primaryColourGroup(item)
      const items = sections.get(key) ?? []
      items.push(item)
      sections.set(key, items)
    })
    return COLOUR_GROUPS.map((group) => ({
      group,
      items: sections.get(group.key) ?? [],
    })).filter((section) => section.items.length > 0)
  }, [filtered, sort])

  const activeColourGroup =
    colourFilter === 'All' ? null : COLOUR_GROUP_META[colourFilter]
  const activeMaterialLabel = materialFilter.length > 0 ? materialFilter.join(' + ') : null

  const ownershipHeading =
    ownershipFilter === 'owned'
      ? 'Owned'
      : ownershipFilter === 'wishlist'
        ? 'Wishlist'
        : null
  const resultHeading = ownershipHeading
    ? filter === 'All'
      ? `${ownershipHeading} ${favouritesOnly ? 'favourites' : 'pieces'}`
      : `${ownershipHeading} ${filter.toLowerCase()}${favouritesOnly ? ' favourites' : ''}`
    : favouritesOnly
      ? filter === 'All'
        ? 'Favourites'
        : `${filter} favourites`
      : filter === 'All'
        ? 'All pieces'
        : filter
  const resultTitle = [resultHeading, activeColourGroup?.label, activeMaterialLabel]
    .filter(Boolean)
    .join(' · ')

  const favouritesCount = useMemo(
    () => state.wardrobe.filter((item) => item.favourite).length,
    [state.wardrobe],
  )

  const ownershipCounts = useMemo(() => {
    let owned = 0
    let wishlist = 0
    state.wardrobe.forEach((item) => {
      if (isWishlist(item)) wishlist += 1
      else owned += 1
    })
    return { owned, wishlist }
  }, [state.wardrobe])

  const toggleFavourite = (item: WardrobeItem) => {
    updateItem({ ...item, favourite: !item.favourite })
  }

  const toggleMaterial = (material: WardrobeMaterial) => {
    setMaterialFilter((current) =>
      current.includes(material)
        ? current.filter((entry) => entry !== material)
        : [...current, material],
    )
  }

  const resetFilters = () => {
    setFilter('All')
    setColourFilter('All')
    setMaterialFilter([])
    setOwnershipFilter('All')
    setFavouritesOnly(false)
  }

  /**
   * Fill only pieces with a blank or unrecognised colour. Known colours are
   * left untouched so a deliberate choice is never overwritten by detection.
   */
  const autoFillMissingColours = async () => {
    if (colourBatchRunning || uncategorisedItems.length === 0) return

    const targets = uncategorisedItems
    setColourBatch({ running: true, done: 0, total: targets.length })
    let filled = 0
    let failed = 0

    for (const item of targets) {
      try {
        const detected = await detectDominantColour(item.image, item.category, item.name)
        if (detected) {
          updateItem({
            ...item,
            color: detected.name,
            secondaryColors: normalizeSecondaryColours(detected.name, item.secondaryColors),
          })
          filled += 1
        } else {
          failed += 1
        }
      } catch {
        failed += 1
      }

      setColourBatch((current) =>
        current ? { ...current, done: current.done + 1 } : current,
      )
    }

    setColourBatch(null)
    if (filled === 0) {
      notify(
        `Could not read a colour for ${failed} ${failed === 1 ? 'piece' : 'pieces'} — add ${failed === 1 ? 'it' : 'them'} manually.`,
      )
    } else if (failed > 0) {
      notify(
        `Filled ${filled} ${filled === 1 ? 'colour' : 'colours'} · ${failed} still need one`,
      )
    } else {
      notify(`Filled the colour for ${filled} ${filled === 1 ? 'piece' : 'pieces'}`)
    }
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
            Your real clothes, plus wishlist pieces for inspiration. Every piece keeps its photo and
            unique ID across every trip.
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
              <span className="stat-caption">Pieces saved</span>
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
                {ownershipCounts.wishlist > 0
                  ? `${ownershipCounts.owned} owned · ${ownershipCounts.wishlist} on your wishlist`
                  : 'your real favourites, nothing imagined'}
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

          <div className="ownership-filter-bar" role="group" aria-label="Availability">
            <span className="colour-filter-title">
              <CheckCircle2 size={13} />
              Availability
            </span>
            <div className="ownership-filter-chips">
              <FilterChip
                active={ownershipFilter === 'All'}
                count={state.wardrobe.length}
                onClick={() => setOwnershipFilter('All')}
              >
                All pieces
              </FilterChip>
              <FilterChip
                active={ownershipFilter === 'owned'}
                leading={<CheckCircle2 size={14} />}
                count={ownershipCounts.owned}
                onClick={() => setOwnershipFilter('owned')}
              >
                I own this
              </FilterChip>
              <FilterChip
                active={ownershipFilter === 'wishlist'}
                leading={
                  <Heart
                    size={14}
                    fill={ownershipFilter === 'wishlist' ? 'currentColor' : 'none'}
                  />
                }
                count={ownershipCounts.wishlist}
                onClick={() => setOwnershipFilter('wishlist')}
              >
                Wishlist
              </FilterChip>
            </div>
          </div>

          {availableColourGroups.length > 0 && (
            <div className="colour-filter-bar">
              <span className="colour-filter-title">
                <Palette size={13} />
                Colour
              </span>
              <div
                ref={colourScroller.ref}
                className={cn('colour-filter-scroller', colourScroller.className)}
              >
                <button
                  type="button"
                  className={cn('colour-chip', colourFilter === 'All' && 'is-active')}
                  aria-pressed={colourFilter === 'All'}
                  onClick={() => setColourFilter('All')}
                >
                  <span className="colour-chip-swatch colour-chip-swatch-all" aria-hidden="true" />
                  <span className="colour-chip-name">All colours</span>
                </button>
                {availableColourGroups.map((group) => (
                  <button
                    key={group.key}
                    type="button"
                    className={cn('colour-chip', colourFilter === group.key && 'is-active')}
                    aria-pressed={colourFilter === group.key}
                    onClick={() =>
                      setColourFilter((current) => (current === group.key ? 'All' : group.key))
                    }
                  >
                    <span
                      className={cn(
                        'colour-chip-swatch',
                        group.key === 'multicolour' && 'is-multi',
                      )}
                      style={colourGroupSwatchStyle(group)}
                      aria-hidden="true"
                    />
                    <span className="colour-chip-name">{group.label}</span>
                    <span className="colour-chip-count">
                      {colourCounts.get(group.key) ?? 0}
                    </span>
                  </button>
                ))}
              </div>
              {(colourBatchRunning || uncategorisedItems.length > 0) && (
                <button
                  type="button"
                  className="colour-autofill-button"
                  onClick={() => void autoFillMissingColours()}
                  disabled={colourBatchRunning}
                  title="Detect a colour for pieces with no recognised colour"
                >
                  {colourBatchRunning ? (
                    <span className="spinner spinner-tiny" />
                  ) : (
                    <Sparkles size={13} />
                  )}
                  {colourBatchRunning
                    ? `Filling ${colourBatch?.done ?? 0}/${colourBatch?.total ?? 0}…`
                    : `Auto-fill ${uncategorisedItems.length} missing ${uncategorisedItems.length === 1 ? 'colour' : 'colours'}`}
                </button>
              )}
            </div>
          )}

          {availableMaterials.length > 0 && (
            <div className="colour-filter-bar material-filter-bar" role="group" aria-label="Material">
              <div className="material-filter-heading">
                <span className="colour-filter-title">
                  <Layers size={13} />
                  Material
                </span>
                <button
                  type="button"
                  className="material-guide-link"
                  onClick={() => setMaterialGuideOpen(true)}
                  title="Open the material guide"
                  aria-label="Identify material — open the material guide"
                >
                  <ScanSearch size={12} />
                  Identify
                </button>
              </div>
              <div
                ref={materialScroller.ref}
                className={cn('colour-filter-scroller', materialScroller.className)}
              >
                <button
                  type="button"
                  className={cn(
                    'colour-chip',
                    'material-chip',
                    materialFilter.length === 0 && 'is-active',
                  )}
                  aria-pressed={materialFilter.length === 0}
                  onClick={() => setMaterialFilter([])}
                >
                  <span className="colour-chip-name">All materials</span>
                </button>
                {availableMaterials.map((material) => {
                  const active = materialFilter.includes(material)
                  const count = materialCounts.get(material) ?? 0
                  return (
                    <button
                      key={material}
                      type="button"
                      className={cn('colour-chip', 'material-chip', active && 'is-active')}
                      aria-pressed={active}
                      title={`${active ? 'Remove' : 'Add'} ${material} filter · ${count} matching ${
                        count === 1 ? 'piece' : 'pieces'
                      } with the current filters`}
                      onClick={() => toggleMaterial(material)}
                    >
                      <span className="colour-chip-name">{material}</span>
                      <span className="colour-chip-count">{count}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="wardrobe-results-head">
            <h2>
              {resultTitle}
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
                <option value="colour">Colour groups</option>
              </select>
            </label>
          </div>

          {sort === 'colour' && (
            <p className="colour-view-hint">
              Grouped by each piece’s primary colour. Colour filters still match every colour a
              piece has.
            </p>
          )}

          {filtered.length > 0 ? (
            sort === 'colour' ? (
              <div className="wardrobe-colour-view">
                {colourSections.map(({ group, items }) => (
                  <section
                    key={group.key}
                    className="wardrobe-colour-group"
                    aria-labelledby={`colour-group-${group.key}`}
                  >
                    <div className="wardrobe-colour-head">
                      <span
                        className={cn(
                          'colour-group-dot',
                          group.key === 'multicolour' && 'is-multi',
                        )}
                        style={colourGroupSwatchStyle(group)}
                        aria-hidden="true"
                      />
                      <h3 id={`colour-group-${group.key}`}>{group.label}</h3>
                      <span className="colour-group-count">
                        {items.length} {items.length === 1 ? 'piece' : 'pieces'}
                      </span>
                    </div>
                    <div className="wardrobe-grid">
                      {items.map((item) => (
                        <WardrobeCard
                          key={item.id}
                          item={item}
                          onOpen={() => openEdit(item)}
                          onToggleFavourite={() => toggleFavourite(item)}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                <div className="wardrobe-grid wardrobe-add-row">
                  <WardrobeAddCard onAdd={openAdd} />
                </div>
              </div>
            ) : (
              <section className="wardrobe-grid">
                {filtered.map((item) => (
                  <WardrobeCard
                    key={item.id}
                    item={item}
                    onOpen={() => openEdit(item)}
                    onToggleFavourite={() => toggleFavourite(item)}
                  />
                ))}
                <WardrobeAddCard onAdd={openAdd} />
              </section>
            )
          ) : (
            <EmptyState
              icon={
                search ? (
                  <Search size={34} strokeWidth={1.2} />
                ) : ownershipFilter === 'wishlist' ? (
                  <Heart size={34} strokeWidth={1.2} />
                ) : ownershipFilter === 'owned' ? (
                  <CheckCircle2 size={34} strokeWidth={1.2} />
                ) : favouritesOnly ? (
                  <Star size={34} strokeWidth={1.2} />
                ) : activeColourGroup ? (
                  <Palette size={34} strokeWidth={1.2} />
                ) : activeMaterialLabel ? (
                  <Layers size={34} strokeWidth={1.2} />
                ) : (
                  <Shirt size={34} strokeWidth={1.2} />
                )
              }
              title={
                search
                  ? 'No pieces match that search'
                  : ownershipFilter === 'wishlist'
                    ? filter === 'All'
                      ? 'No wishlist pieces yet'
                      : `No wishlist ${filter.toLowerCase()} yet`
                    : ownershipFilter === 'owned'
                      ? filter === 'All'
                        ? 'No owned pieces match these filters'
                        : `No owned ${filter.toLowerCase()} here`
                      : favouritesOnly
                        ? filter === 'All'
                          ? 'No favourites yet'
                          : `No favourite ${filter.toLowerCase()}`
                        : activeColourGroup
                          ? filter === 'All'
                            ? `No ${activeColourGroup.label.toLowerCase()} pieces yet`
                            : `No ${filter.toLowerCase()} in ${activeColourGroup.label.toLowerCase()}`
                          : activeMaterialLabel
                            ? filter === 'All'
                              ? `No ${activeMaterialLabel} pieces yet`
                              : `No ${filter.toLowerCase()} in ${activeMaterialLabel}`
                            : `No ${filter.toLowerCase()} yet`
              }
              copy={
                search
                  ? 'Try a different name, colour or style — or clear the search to see everything.'
                  : ownershipFilter === 'wishlist'
                    ? 'Save pieces you are considering as Wishlist when you add or edit them — they stay available for outfit inspiration.'
                    : ownershipFilter === 'owned'
                      ? 'Try another category or colour, or clear the filters to see every piece you own.'
                      : favouritesOnly
                        ? 'Tap the star on the pieces you reach for most, and they will collect here.'
                        : activeColourGroup
                          ? 'Try another colour group, or edit a piece to add this colour to it.'
                          : activeMaterialLabel
                            ? 'Try another material, or edit a piece to add this material to it.'
                            : 'Add a photo and a few details, and this category will come to life.'
              }
              action={
                search ? (
                  <button type="button" className="button button-quiet" onClick={() => setSearch('')}>
                    Clear search
                  </button>
                ) : ownershipFilter !== 'All' || favouritesOnly ? (
                  <button type="button" className="button button-quiet" onClick={resetFilters}>
                    Show all pieces
                  </button>
                ) : activeColourGroup ? (
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => setColourFilter('All')}
                  >
                    Show all colours
                  </button>
                ) : activeMaterialLabel ? (
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => setMaterialFilter([])}
                  >
                    Show all materials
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

      <MaterialGuideModal
        open={materialGuideOpen}
        onClose={() => setMaterialGuideOpen(false)}
        highlighted={materialFilter}
        highlightLabel="Filtering"
      />
    </div>
  )
}
