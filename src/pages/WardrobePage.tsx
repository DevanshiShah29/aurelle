import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Grid2X2,
  Images,
  Layers,
  Palette,
  Plus,
  ScanSearch,
  Search,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { BatchUploadModal } from '../components/BatchUploadModal'
import { BulkEditModal } from '../components/BulkEditModal'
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
  colourSwatchBackground,
  itemColourGroups,
  needsColour,
  normalizeSecondaryColours,
  primaryColourGroup,
  type ColourGroupKey,
} from '../data/colourGroups'
import { MATERIAL_OPTIONS, itemMaterials } from '../data/materials'
import {
  canUndoBulkWardrobePatch,
  type BulkEditUndoRecord,
  type BulkWardrobePatch,
} from '../lib/bulkEdit'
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
} from '../types'

type Filter = 'All' | WardrobeCategory
type Sort = 'newest' | 'oldest' | 'name' | 'warmth' | 'colour'
type ColourFilter = 'All' | ColourGroupKey
type OwnershipFilter = 'All' | 'owned'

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
  manageMode = false,
  selected = false,
}: {
  item: WardrobeItem
  onOpen: () => void
  onToggleFavourite: () => void
  manageMode?: boolean
  selected?: boolean
}) {
  const meta = CATEGORY_META[item.category]
  const secondaryColours = item.secondaryColors ?? []
  const colourTitle = [item.color, ...secondaryColours].filter(Boolean).join(' · ')
  return (
    <article className={cn('wardrobe-card', manageMode && 'is-managing', selected && 'is-selected')}>
      <button
        type="button"
        className="wardrobe-photo-button"
        onClick={onOpen}
        aria-pressed={manageMode ? selected : undefined}
        aria-label={
          manageMode
            ? `${selected ? 'Deselect' : 'Select'} ${item.name} (${item.id})`
            : `Edit ${item.name} (${item.id})`
        }
      >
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
          {manageMode ? (
            <span className={cn('wardrobe-select-check', selected && 'is-checked')} aria-hidden="true">
              {selected && <Check size={14} strokeWidth={2.5} />}
            </span>
          ) : (
            isWishlist(item) && <OwnershipBadge className="wardrobe-ownership-badge" />
          )}
        </div>
      </button>
      <div className="wardrobe-card-body">
        <div className="wardrobe-card-title">
          <p className="wardrobe-category">{item.category}</p>
          <h3>{item.name}</h3>
        </div>
        <div className="wardrobe-meta">
          <span className="colour-meta" title={colourTitle || undefined}>
            <span className="colour-dot" style={{ background: colourSwatchBackground(item.color) }} />
            {item.color || 'Colour not set'}
            {secondaryColours.length > 0 && (
              <span className="colour-dot-row" aria-label={`Also ${secondaryColours.join(', ')}`}>
                {secondaryColours.map((colour) => (
                  <span
                    key={colour}
                    className="colour-dot colour-dot-secondary"
                    style={{ background: colourSwatchBackground(colour) }}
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
  const { state, updateItem, bulkUpdateItems, undoBulkUpdate, notify } = useWardrobe()
  const [searchParams, setSearchParams] = useSearchParams()
  const [filter, setFilter] = useState<Filter>('All')
  const [colourFilter, setColourFilter] = useState<ColourFilter>('All')
  const [materialFilter, setMaterialFilter] = useState<WardrobeMaterial[]>([])
  const [missingMaterialOnly, setMissingMaterialOnly] = useState(false)
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('owned')
  const [favouritesOnly, setFavouritesOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Sort>('colour')
  const [formOpen, setFormOpen] = useState(false)
  const [batchOpen, setBatchOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<WardrobeItem | null>(null)
  const [materialGuideOpen, setMaterialGuideOpen] = useState(false)
  const [openPopover, setOpenPopover] = useState<'colour' | 'material' | null>(null)
  const [manageMode, setManageMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [bulkModalOpen, setBulkModalOpen] = useState(false)
  const [bulkUndo, setBulkUndo] = useState<{ count: number; record: BulkEditUndoRecord } | null>(
    null,
  )
  const [colourBatch, setColourBatch] = useState<{
    running: boolean
    done: number
    total: number
  } | null>(null)
  const filterScroller = useScrollFade<HTMLDivElement>()
  const controlsRef = useRef<HTMLDivElement>(null)
  const colourTriggerRef = useRef<HTMLButtonElement>(null)
  const materialTriggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const paramColour = searchParams.get('colour')
    const paramMissing = searchParams.get('missing')
    if (!paramColour && !paramMissing) return

    if (paramColour && COLOUR_GROUPS.some((group) => group.key === paramColour)) {
      setColourFilter(paramColour as ColourGroupKey)
      setOwnershipFilter('owned')
    }
    if (paramMissing === 'material') {
      setMissingMaterialOnly(true)
      setOwnershipFilter('owned')
    }
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    if (!bulkUndo) return
    if (!canUndoBulkWardrobePatch(state, bulkUndo.record)) {
      setBulkUndo(null)
    }
  }, [state, bulkUndo])

  const toggleManageMode = () => {
    setManageMode((current) => {
      if (current) {
        setSelectedIds(new Set())
        setBulkModalOpen(false)
      }
      return !current
    })
  }

  const toggleItemSelected = (itemId: string) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(itemId)) next.delete(itemId)
      else next.add(itemId)
      return next
    })
  }

  const selectAllVisible = () => {
    setSelectedIds(new Set(filtered.map((item) => item.id)))
  }

  const clearSelected = () => {
    setSelectedIds(new Set())
  }

  const handleBulkConfirm = (patch: BulkWardrobePatch) => {
    const { modifiedCount, undoRecord } = bulkUpdateItems(selectedIds, patch)
    setBulkModalOpen(false)
    setManageMode(false)
    setSelectedIds(new Set())
    if (modifiedCount > 0 && undoRecord) {
      setBulkUndo({ count: modifiedCount, record: undoRecord })
      notify(`Updated ${modifiedCount} ${modifiedCount === 1 ? 'piece' : 'pieces'}.`)
    }
  }

  const handleUndoBulk = async () => {
    const active = bulkUndo
    if (!active) return
    const restored = await undoBulkUpdate(active.record)
    setBulkUndo(null)
    if (!restored) {
      notify('Some pieces changed — undo is no longer available.')
      return
    }
    notify('Restored the previous piece details.')
  }

  useEffect(() => {
    if (!openPopover) return
    const handlePointerDown = (event: PointerEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(event.target as Node)) {
        setOpenPopover(null)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const closing = openPopover
        setOpenPopover(null)
        if (closing === 'colour') colourTriggerRef.current?.focus()
        if (closing === 'material') materialTriggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [openPopover])

  const filtered = useMemo(() => {
    const matches = state.wardrobe.filter((item) => {
      const matchesFilter = filter === 'All' || item.category === filter
      const matchesFavourite = !favouritesOnly || Boolean(item.favourite)
      const matchesColour =
        colourFilter === 'All' || itemColourGroups(item).includes(colourFilter)
      const matchesMissingMaterial = !missingMaterialOnly || itemMaterials(item).length === 0
      return (
        matchesFilter &&
        matchesFavourite &&
        matchesColour &&
        matchesMissingMaterial &&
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
  }, [state.wardrobe, filter, colourFilter, materialFilter, missingMaterialOnly, ownershipFilter, favouritesOnly, search, sort])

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
  const availableMaterials = useMemo(() => {
    const presetLower = new Set(MATERIAL_OPTIONS.map((option) => option.toLowerCase()))
    const custom = Array.from(new Set([...materialCounts.keys(), ...materialFilter])).filter(
      (material) => !presetLower.has(material.toLowerCase()),
    )
    return [...MATERIAL_OPTIONS, ...custom].filter(
      (material) =>
        (materialCounts.get(material) ?? 0) > 0 || materialFilter.includes(material),
    )
  }, [materialCounts, materialFilter])

  const uncategorisedItems = useMemo(
    () =>
      state.wardrobe.filter(
        (item) =>
          needsColour(item) &&
          matchesOwnership(item, ownershipFilter === 'All' ? null : ownershipFilter),
      ),
    [state.wardrobe, ownershipFilter],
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

  const ownershipHeading = ownershipFilter === 'owned' ? 'Owned' : null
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
    state.wardrobe.forEach((item) => {
      if (!isWishlist(item)) owned += 1
    })
    return { owned }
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
    setMissingMaterialOnly(false)
    setOwnershipFilter('owned')
    setFavouritesOnly(false)
  }

  const clearAllFilters = () => {
    resetFilters()
    setSearch('')
    setOpenPopover(null)
  }

  const hasActiveFilters =
    filter !== 'All' ||
    favouritesOnly ||
    ownershipFilter !== 'owned' ||
    colourFilter !== 'All' ||
    materialFilter.length > 0 ||
    missingMaterialOnly ||
    search.trim() !== ''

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
          {state.wardrobe.length > 0 && (
            <button
              type="button"
              className={cn('button', manageMode ? 'button-secondary' : 'button-quiet')}
              aria-pressed={manageMode}
              onClick={toggleManageMode}
            >
              {manageMode ? 'Done managing' : 'Manage'}
            </button>
          )}
          <Link to="/wardrobe/insights" className="button button-quiet">
            <Sparkles size={16} aria-hidden="true" />
            Wardrobe insights
          </Link>
          <button type="button" className="button button-quiet" onClick={() => setBatchOpen(true)}>
            <Images size={16} aria-hidden="true" />
            Batch upload
          </button>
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
              <div className="empty-state-actions">
                <button type="button" className="button button-primary" onClick={openAdd}>
                  <Plus size={17} />
                  Add your first piece
                </button>
                <button type="button" className="button button-quiet" onClick={() => setBatchOpen(true)}>
                  <Images size={16} aria-hidden="true" />
                  Batch upload
                </button>
              </div>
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
          <section className="wardrobe-filter-dock" aria-label="Filter and search wardrobe">
            <div ref={filterScroller.ref} className={cn('filter-scroller wardrobe-category-rail', filterScroller.className)}>
              <FilterChip
                active={filter === 'All'}
                leading={<Grid2X2 size={14} />}
                count={state.wardrobe.length}
                onClick={() => setFilter('All')}
              >
                All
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

            <div ref={controlsRef} className="wardrobe-controls-bar">
              <label className="search-field wardrobe-search">
                <Search size={15} />
                <span className="visually-hidden">Search wardrobe</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, ID, colour, style…"
                />
                {search && (
                  <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
                    <X size={14} />
                  </button>
                )}
              </label>

              <div className="wardrobe-controls-group">
                <div className="wardrobe-segmented" role="group" aria-label="Availability">
                  <button
                    type="button"
                    className={cn('wardrobe-segment', ownershipFilter === 'All' && 'is-active')}
                    aria-pressed={ownershipFilter === 'All'}
                    onClick={() => setOwnershipFilter('All')}
                  >
                    <span>All</span>
                    <span className="wardrobe-segment-count">{state.wardrobe.length}</span>
                  </button>
                  <button
                    type="button"
                    className={cn('wardrobe-segment', ownershipFilter === 'owned' && 'is-active')}
                    aria-pressed={ownershipFilter === 'owned'}
                    onClick={() => setOwnershipFilter('owned')}
                  >
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <span>Owned</span>
                    <span className="wardrobe-segment-count">{ownershipCounts.owned}</span>
                  </button>
                </div>

                <button
                  type="button"
                  className={cn('wardrobe-filter-trigger', favouritesOnly && 'is-active is-favourite')}
                  aria-pressed={favouritesOnly}
                  onClick={() => setFavouritesOnly((current) => !current)}
                >
                  <Star size={14} fill={favouritesOnly ? 'currentColor' : 'none'} aria-hidden="true" />
                  <span>Favourites</span>
                  <span className="wardrobe-trigger-count">{favouritesCount}</span>
                </button>

                {availableColourGroups.length > 0 && (
                  <div className="wardrobe-popover-anchor">
                    <button
                      ref={colourTriggerRef}
                      type="button"
                      className={cn(
                        'wardrobe-filter-trigger',
                        (colourFilter !== 'All' || colourBatchRunning) && 'is-active',
                        openPopover === 'colour' && 'is-open',
                      )}
                      aria-expanded={openPopover === 'colour'}
                      aria-controls={openPopover === 'colour' ? 'wardrobe-colour-popover' : undefined}
                      onClick={() =>
                        setOpenPopover((current) => (current === 'colour' ? null : 'colour'))
                      }
                    >
                      {activeColourGroup ? (
                        <span
                          className={cn(
                            'colour-chip-swatch',
                            activeColourGroup.key === 'multicolour' && 'is-multi',
                          )}
                          style={colourGroupSwatchStyle(activeColourGroup)}
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="colour-chip-swatch colour-chip-swatch-all" aria-hidden="true" />
                      )}
                      <span>
                        {colourBatchRunning
                          ? `Filling ${colourBatch?.done ?? 0}/${colourBatch?.total ?? 0}`
                          : activeColourGroup
                            ? activeColourGroup.label
                            : 'Colour'}
                      </span>
                      {uncategorisedItems.length > 0 && !colourBatchRunning && colourFilter === 'All' && (
                        <span
                          className="wardrobe-trigger-dot"
                          title={`${uncategorisedItems.length} ${uncategorisedItems.length === 1 ? 'piece needs' : 'pieces need'} a colour`}
                        />
                      )}
                      <ChevronDown size={14} className="wardrobe-trigger-chevron" aria-hidden="true" />
                    </button>

                    {openPopover === 'colour' && (
                      <div
                        id="wardrobe-colour-popover"
                        className="wardrobe-filter-popover"
                        role="dialog"
                        aria-label="Filter by colour"
                      >
                        <div className="wardrobe-popover-head">
                          <div className="wardrobe-popover-title">
                            <Palette size={13} aria-hidden="true" />
                            <span>Colour family</span>
                          </div>
                          <div className="wardrobe-popover-actions">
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
                                  : `Auto-fill ${uncategorisedItems.length}`}
                              </button>
                            )}
                            {colourFilter !== 'All' && (
                              <button
                                type="button"
                                className="wardrobe-popover-clear"
                                onClick={() => setColourFilter('All')}
                              >
                                Reset
                              </button>
                            )}
                            <button
                              type="button"
                              className="wardrobe-popover-close"
                              onClick={() => setOpenPopover(null)}
                              aria-label="Close colour filter"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="wardrobe-popover-grid">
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
                                setColourFilter((current) =>
                                  current === group.key ? 'All' : group.key,
                                )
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
                      </div>
                    )}
                  </div>
                )}

                {availableMaterials.length > 0 && (
                  <div className="wardrobe-popover-anchor">
                    <button
                      ref={materialTriggerRef}
                      type="button"
                      className={cn(
                        'wardrobe-filter-trigger',
                        materialFilter.length > 0 && 'is-active',
                        openPopover === 'material' && 'is-open',
                      )}
                      aria-expanded={openPopover === 'material'}
                      aria-controls={openPopover === 'material' ? 'wardrobe-material-popover' : undefined}
                      onClick={() =>
                        setOpenPopover((current) => (current === 'material' ? null : 'material'))
                      }
                    >
                      <Layers size={14} aria-hidden="true" />
                      <span>
                        {materialFilter.length === 0
                          ? 'Material'
                          : materialFilter.length === 1
                            ? materialFilter[0]
                            : `${materialFilter[0]} +${materialFilter.length - 1}`}
                      </span>
                      {materialFilter.length > 0 && (
                        <span className="wardrobe-trigger-count">{materialFilter.length}</span>
                      )}
                      <ChevronDown size={14} className="wardrobe-trigger-chevron" aria-hidden="true" />
                    </button>

                    {openPopover === 'material' && (
                      <div
                        id="wardrobe-material-popover"
                        className="wardrobe-filter-popover wardrobe-filter-popover-wide"
                        role="dialog"
                        aria-label="Filter by material"
                      >
                        <div className="wardrobe-popover-head">
                          <div className="wardrobe-popover-title">
                            <Layers size={13} aria-hidden="true" />
                            <span>Material</span>
                            <span className="wardrobe-popover-hint">Multi-select</span>
                          </div>
                          <div className="wardrobe-popover-actions">
                            <button
                              type="button"
                              className="material-guide-link"
                              onClick={() => {
                                setOpenPopover(null)
                                setMaterialGuideOpen(true)
                              }}
                              title="Open the material guide"
                              aria-label="Identify material — open the material guide"
                            >
                              <ScanSearch size={12} />
                              Identify
                            </button>
                            {materialFilter.length > 0 && (
                              <button
                                type="button"
                                className="wardrobe-popover-clear"
                                onClick={() => setMaterialFilter([])}
                              >
                                Reset
                              </button>
                            )}
                            <button
                              type="button"
                              className="wardrobe-popover-close"
                              onClick={() => setOpenPopover(null)}
                              aria-label="Close material filter"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="wardrobe-popover-grid">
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
                  </div>
                )}
              </div>
            </div>

            {hasActiveFilters && (
              <div className="wardrobe-active-filters" aria-label="Active filters">
                <span className="wardrobe-active-label">Filtered by</span>
                <div className="wardrobe-active-pills">
                  {filter !== 'All' && (
                    <button
                      type="button"
                      className="wardrobe-active-pill"
                      onClick={() => setFilter('All')}
                    >
                      <span
                        className="filter-dot"
                        style={{ background: CATEGORY_META[filter].color }}
                        aria-hidden="true"
                      />
                      <span>{filter}</span>
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                  {favouritesOnly && (
                    <button
                      type="button"
                      className="wardrobe-active-pill"
                      onClick={() => setFavouritesOnly(false)}
                    >
                      <Star size={11} fill="currentColor" aria-hidden="true" />
                      <span>Favourites</span>
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                  {activeColourGroup && (
                    <button
                      type="button"
                      className="wardrobe-active-pill"
                      onClick={() => setColourFilter('All')}
                    >
                      <span
                        className={cn(
                          'colour-chip-swatch',
                          activeColourGroup.key === 'multicolour' && 'is-multi',
                        )}
                        style={colourGroupSwatchStyle(activeColourGroup)}
                        aria-hidden="true"
                      />
                      <span>{activeColourGroup.label}</span>
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                  {missingMaterialOnly && (
                    <button
                      type="button"
                      className="wardrobe-active-pill"
                      onClick={() => setMissingMaterialOnly(false)}
                    >
                      <Layers size={11} aria-hidden="true" />
                      <span>Missing material</span>
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                  {materialFilter.map((material) => (
                    <button
                      key={material}
                      type="button"
                      className="wardrobe-active-pill"
                      onClick={() => toggleMaterial(material)}
                    >
                      <span>{material}</span>
                      <X size={12} aria-hidden="true" />
                    </button>
                  ))}
                  {search.trim() !== '' && (
                    <button
                      type="button"
                      className="wardrobe-active-pill"
                      onClick={() => setSearch('')}
                    >
                      <span>“{search.trim()}”</span>
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                </div>
                <button type="button" className="wardrobe-clear-all" onClick={clearAllFilters}>
                  Clear all
                </button>
              </div>
            )}
            {(uncategorisedItems.length > 0 || colourBatchRunning) && (
              <div className="wardrobe-autofill-bar">
                <span>
                  {colourBatchRunning
                    ? `Detecting colours (${colourBatch?.done ?? 0}/${colourBatch?.total ?? 0})…`
                    : `${uncategorisedItems.length} ${uncategorisedItems.length === 1 ? 'piece has' : 'pieces have'} no colour group yet.`}
                </span>
                <button
                  type="button"
                  className="colour-autofill-button"
                  onClick={() => void autoFillMissingColours()}
                  disabled={colourBatchRunning}
                >
                  {colourBatchRunning ? (
                    <span className="spinner spinner-tiny" />
                  ) : (
                    <Sparkles size={13} />
                  )}
                  {colourBatchRunning
                    ? `Filling ${colourBatch?.done ?? 0}/${colourBatch?.total ?? 0}…`
                    : `Auto-fill missing colours (${uncategorisedItems.length})`}
                </button>
              </div>
            )}

          </section>

          {bulkUndo && (
            <div className="looks-undo" role="status">
              <span>
                Updated {bulkUndo.count} {bulkUndo.count === 1 ? 'piece' : 'pieces'}.
              </span>
              <button type="button" className="text-link" onClick={() => void handleUndoBulk()}>
                Undo
              </button>
            </div>
          )}

          {manageMode && (
            <div className="wardrobe-manage-bar" role="region" aria-label="Manage wardrobe selection">
              <div className="wardrobe-manage-summary">
                <strong>
                  {selectedIds.size} {selectedIds.size === 1 ? 'piece' : 'pieces'} selected
                </strong>
                <span>Select pieces below to edit category, ownership, season, warmth, colour, materials or favourite status.</span>
              </div>
              <div className="wardrobe-manage-actions">
                <button
                  type="button"
                  className="button button-quiet button-small"
                  onClick={selectAllVisible}
                  disabled={filtered.length === 0}
                >
                  Select all visible ({filtered.length})
                </button>
                <button
                  type="button"
                  className="button button-quiet button-small"
                  onClick={clearSelected}
                  disabled={selectedIds.size === 0}
                >
                  Clear selection
                </button>
                <button
                  type="button"
                  className="button button-primary button-small"
                  onClick={() => setBulkModalOpen(true)}
                  disabled={selectedIds.size === 0}
                >
                  Edit selected ({selectedIds.size})
                </button>
                <button
                  type="button"
                  className="button button-quiet button-small"
                  onClick={toggleManageMode}
                >
                  Done
                </button>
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
                <option value="colour">Rainbow colour order</option>
              </select>
            </label>
          </div>

          {sort === 'colour' && (
            <p className="colour-view-hint">
              Grouped by each piece’s primary colour in rainbow order — reds, oranges, yellows,
              greens, blues, purples and pinks, then neutrals, browns and extras. Accent colour
              filters match secondary colours too, while Neutrals shows neutral-base pieces.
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
                          manageMode={manageMode}
                          selected={selectedIds.has(item.id)}
                          onOpen={() =>
                            manageMode ? toggleItemSelected(item.id) : openEdit(item)
                          }
                          onToggleFavourite={() => toggleFavourite(item)}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                {!manageMode && (
                  <div className="wardrobe-grid wardrobe-add-row">
                    <WardrobeAddCard onAdd={openAdd} />
                  </div>
                )}
              </div>
            ) : (
              <section className="wardrobe-grid">
                {filtered.map((item) => (
                  <WardrobeCard
                    key={item.id}
                    item={item}
                    manageMode={manageMode}
                    selected={selectedIds.has(item.id)}
                    onOpen={() => (manageMode ? toggleItemSelected(item.id) : openEdit(item))}
                    onToggleFavourite={() => toggleFavourite(item)}
                  />
                ))}
                {!manageMode && <WardrobeAddCard onAdd={openAdd} />}
              </section>
            )
          ) : (
            <EmptyState
              icon={
                search ? (
                  <Search size={34} strokeWidth={1.2} />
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
                ) : ownershipFilter !== 'owned' ? (
                  <button type="button" className="button button-quiet" onClick={resetFilters}>
                    Show owned pieces
                  </button>
                ) : favouritesOnly ? (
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

      <BatchUploadModal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        initialCategory={filter === 'All' ? 'Tops' : filter}
        initialOwnership="owned"
      />

      <MaterialGuideModal
        open={materialGuideOpen}
        onClose={() => setMaterialGuideOpen(false)}
        highlighted={materialFilter}
        highlightLabel="Filtering"
      />

      <BulkEditModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        wardrobe={state.wardrobe}
        selectedIds={selectedIds}
        onConfirm={handleBulkConfirm}
      />
    </div>
  )
}
