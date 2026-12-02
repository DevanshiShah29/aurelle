import { useMemo, useRef, useState } from 'react'
import {
  CalendarPlus,
  Check,
  Heart,
  Layers3,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shirt,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { AssignLookModal } from '../components/AssignLookModal'
import { ConfirmDialog, EmptyState, FilterChip, OwnershipBadge, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import {
  CATEGORY_META,
  SELECTION_CATEGORY_ORDER,
  SELECTION_TO_WARDROBE,
} from '../data/categories'
import { isWishlist } from '../lib/ownership'
import { cn } from '../lib/utils'
import { matchesWardrobeFilters, normalizeWardrobeQuery } from '../lib/wardrobeFilter'
import type { SavedLook, SelectionCategory, WardrobeItem, WardrobeOwnership } from '../types'

const CATEGORY_SHORT_LABEL: Record<SelectionCategory, string> = {
  tops: 'Tops',
  knitwear: 'Knitwear',
  bottoms: 'Bottoms',
  skirts: 'Skirts',
  indianDresses: 'Indian',
  westernDresses: 'Western',
  outerwear: 'Layers',
  shoes: 'Shoes',
  accessories: 'Accessories',
}

function getAssignedDayLabels(
  picks: Partial<Record<SelectionCategory, string>>,
  tripDays: Array<{ id: string; dayNumber: number; title: string }>,
  selections: Record<string, Record<string, { primary?: string; secondary?: string }>>,
) {
  const activeCategories = SELECTION_CATEGORY_ORDER.filter((cat) => Boolean(picks[cat]))
  if (activeCategories.length === 0) return []

  const labels: Array<{ dayId: string; label: string }> = []
  for (const day of tripDays) {
    const daySel = selections[day.id]
    if (!daySel) continue
    for (const role of ['primary', 'secondary'] as const) {
      const matches = SELECTION_CATEGORY_ORDER.every(
        (cat) => (picks[cat] ?? undefined) === (daySel[cat]?.[role] ?? undefined),
      )
      if (matches) {
        labels.push({
          dayId: day.id,
          label: `Day ${day.dayNumber} · ${role === 'primary' ? 'Primary' : 'Backup'}`,
        })
      }
    }
  }
  return labels
}

export function LooksPage() {
  const { state, activeTrip, createLook, updateLook, deleteLook, notify } = useWardrobe()
  const savedLooks = state.looks ?? []
  const studioRef = useRef<HTMLElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const [editingLookId, setEditingLookId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [picks, setPicks] = useState<Partial<Record<SelectionCategory, string>>>({})

  const [activeCategory, setActiveCategory] = useState<SelectionCategory>('tops')
  const [search, setSearch] = useState('')
  const [ownershipFilter, setOwnershipFilter] = useState<WardrobeOwnership | null>(null)
  const [favouritesOnly, setFavouritesOnly] = useState(false)

  const [assignTarget, setAssignTarget] = useState<{
    name: string
    picks: Partial<Record<SelectionCategory, string>>
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SavedLook | null>(null)

  const itemById = useMemo(
    () => new Map(state.wardrobe.map((item) => [item.id, item])),
    [state.wardrobe],
  )

  const selectedPieces = useMemo(
    () =>
      SELECTION_CATEGORY_ORDER.flatMap((category) => {
        const itemId = picks[category]
        const item = itemId ? itemById.get(itemId) : undefined
        return item ? [{ category, item }] : []
      }),
    [picks, itemById],
  )

  const activeWardrobeCategories = SELECTION_TO_WARDROBE[activeCategory]
  const activeCategoryLabel = (activeWardrobeCategories[0] ?? CATEGORY_SHORT_LABEL[activeCategory]).toLowerCase()
  const categoryItems = useMemo(() => {
    const query = normalizeWardrobeQuery(search)
    return state.wardrobe.filter((item) => {
      if (!activeWardrobeCategories.includes(item.category)) return false
      return matchesWardrobeFilters(item, {
        query,
        ownership: ownershipFilter,
        favouritesOnly,
      })
    })
  }, [state.wardrobe, activeWardrobeCategories, search, ownershipFilter, favouritesOnly])

  const resetStudio = () => {
    setEditingLookId(null)
    setName('')
    setNotes('')
    setPicks({})
  }

  const startNewLook = () => {
    resetStudio()
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => nameInputRef.current?.focus(), 200)
  }

  const togglePiece = (category: SelectionCategory, item: WardrobeItem) => {
    setPicks((current) => {
      const next = { ...current }
      if (next[category] === item.id) {
        delete next[category]
      } else {
        next[category] = item.id
      }
      return next
    })
  }

  const persistLook = (): SavedLook | null => {
    if (selectedPieces.length === 0) {
      notify('Pick at least one piece from your wardrobe before saving.')
      return null
    }
    const resolvedName = name.trim() || `Look ${savedLooks.length + 1}`
    if (editingLookId) {
      const existing = savedLooks.find((l) => l.id === editingLookId)
      if (existing) {
        const updated: SavedLook = {
          ...existing,
          name: resolvedName,
          notes: notes.trim(),
          picks: { ...picks },
          updatedAt: new Date().toISOString(),
        }
        updateLook(updated)
        notify(`Updated “${resolvedName}”.`)
        return updated
      }
    }
    const created = createLook({
      name: resolvedName,
      notes: notes.trim(),
      picks,
    })
    notify(`Saved “${created.name}” to your lookbook.`)
    return created
  }

  const handleSave = () => {
    const saved = persistLook()
    if (saved) resetStudio()
  }

  const handleSaveAndAssign = () => {
    const saved = persistLook()
    if (!saved) return
    setAssignTarget({ name: saved.name, picks: saved.picks })
    resetStudio()
  }

  const handleEditLook = (look: SavedLook) => {
    setEditingLookId(look.id)
    setName(look.name)
    setNotes(look.notes)
    setPicks({ ...look.picks })
    const firstCat = SELECTION_CATEGORY_ORDER.find((cat) => Boolean(look.picks[cat]))
    if (firstCat) setActiveCategory(firstCat)
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const wishlistInDraft = selectedPieces.filter((p) => isWishlist(p.item)).length

  return (
    <div className="looks-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Lookbook studio</p>
          <h1>Create &amp; assign looks</h1>
          <p className="page-subtitle">
            Compose complete outfits from your wardrobe and assign any saved look straight to a trip day.
          </p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="button button-primary" onClick={startNewLook}>
            <Plus size={16} />
            New look
          </button>
        </div>
      </header>

      <section ref={studioRef} className="looks-studio" aria-label="Look builder">
        <div className="looks-canvas-card">
          <div className="looks-canvas-head">
            <div>
              <p className="eyebrow">
                {editingLookId ? 'Editing saved look' : 'Look studio'}
              </p>
              <h2>{editingLookId ? name || 'Edit look' : 'Compose a look'}</h2>
            </div>
            {editingLookId && (
              <button
                type="button"
                className="button button-ghost button-small"
                onClick={resetStudio}
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="looks-form-fields">
            <label className="looks-field">
              <span>Look name</span>
              <input
                ref={nameInputRef}
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={`e.g. Lakeside Linen & Knit`}
              />
            </label>
            <label className="looks-field">
              <span>Styling note (optional)</span>
              <input
                type="text"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="e.g. Great for breezy temple mornings or café stops"
              />
            </label>
          </div>

          {selectedPieces.length > 0 ? (
            <div className={cn('outfit-collage', `collage-${Math.min(selectedPieces.length, 8)}`)}>
              {selectedPieces.map(({ category, item }, index) => {
                const meta = CATEGORY_META[item.category]
                return (
                  <figure
                    key={`${category}-${item.id}`}
                    className={cn('collage-piece', index === 0 && 'collage-feature')}
                    style={{ background: meta.softColor }}
                  >
                    <Photo
                      src={item.image}
                      alt={item.name}
                      className="collage-image"
                      fallback={<Shirt size={26} />}
                    />
                    <button
                      type="button"
                      className="looks-piece-remove"
                      onClick={() => togglePiece(category, item)}
                      aria-label={`Remove ${item.name}`}
                      title={`Remove ${item.name}`}
                    >
                      <X size={13} />
                    </button>
                    {isWishlist(item) && (
                      <OwnershipBadge compact className="collage-ownership-badge" />
                    )}
                    <figcaption>
                      <span style={{ color: meta.softColor }}>{item.id}</span>
                      <strong>{item.name}</strong>
                      <small>{item.category}</small>
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          ) : (
            <div className="looks-empty-canvas">
              <span className="look-empty-icon">
                <Layers3 size={26} strokeWidth={1.3} />
              </span>
              <strong>Your look canvas is ready</strong>
              <span>Pick pieces from your wardrobe to build an outfit.</span>
            </div>
          )}

          {wishlistInDraft > 0 && (
            <p className="look-ownership-note">
              <Heart size={12} fill="currentColor" aria-hidden="true" />
              Includes {wishlistInDraft} wishlist {wishlistInDraft === 1 ? 'piece' : 'pieces'}.
            </p>
          )}

          <div className="looks-slot-strip" aria-label="Selected categories">
            {SELECTION_CATEGORY_ORDER.map((category) => {
              const itemId = picks[category]
              const item = itemId ? itemById.get(itemId) : undefined
              return (
                <button
                  key={category}
                  type="button"
                  className={cn(
                    'looks-slot-pill',
                    Boolean(item) && 'is-filled',
                    activeCategory === category && 'is-active',
                  )}
                  onClick={() => setActiveCategory(category)}
                >
                  <span>{CATEGORY_SHORT_LABEL[category]}</span>
                  {item && <Check size={12} />}
                </button>
              )
            })}
          </div>

          <div className="looks-canvas-actions">
            <button
              type="button"
              className="button button-primary"
              disabled={selectedPieces.length === 0}
              onClick={handleSave}
            >
              <Sparkles size={16} />
              {editingLookId ? 'Update look' : 'Save look'}
            </button>
            <button
              type="button"
              className="button button-secondary"
              disabled={selectedPieces.length === 0}
              onClick={handleSaveAndAssign}
            >
              <CalendarPlus size={16} />
              {editingLookId ? 'Update & assign to day' : 'Save & assign to day'}
            </button>
            {selectedPieces.length > 0 && (
              <button
                type="button"
                className="button button-ghost"
                onClick={() => setPicks({})}
              >
                <RotateCcw size={15} />
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="looks-picker-card">
          <div className="looks-picker-tabs" role="tablist" aria-label="Wardrobe categories">
            {SELECTION_CATEGORY_ORDER.map((category) => {
              const isSelected = Boolean(picks[category])
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === category}
                  className={cn(
                    'looks-category-tab',
                    activeCategory === category && 'is-active',
                    isSelected && 'has-pick',
                  )}
                  onClick={() => setActiveCategory(category)}
                >
                  <span>{CATEGORY_SHORT_LABEL[category]}</span>
                  {isSelected && <span className="looks-tab-dot" aria-hidden="true" />}
                </button>
              )
            })}
          </div>

          <div className="looks-picker-toolbar">
            <label className="looks-picker-search">
              <Search size={15} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${activeCategoryLabel}…`}
              />
            </label>
            <div className="looks-picker-filters">
              <FilterChip
                active={ownershipFilter === 'owned'}
                onClick={() =>
                  setOwnershipFilter((cur) => (cur === 'owned' ? null : 'owned'))
                }
              >
                Owned
              </FilterChip>
              <FilterChip
                active={ownershipFilter === 'wishlist'}
                onClick={() =>
                  setOwnershipFilter((cur) => (cur === 'wishlist' ? null : 'wishlist'))
                }
              >
                Wishlist
              </FilterChip>
              <FilterChip
                active={favouritesOnly}
                onClick={() => setFavouritesOnly((cur) => !cur)}
              >
                Favourites
              </FilterChip>
            </div>
          </div>

          {categoryItems.length === 0 ? (
            <div className="looks-picker-empty">
              <Shirt size={24} />
              <p>No {activeCategoryLabel} match your current filter.</p>
            </div>
          ) : (
            <div className="looks-picker-grid">
              {categoryItems.map((item) => {
                const isPicked = picks[activeCategory] === item.id
                const meta = CATEGORY_META[item.category]
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={cn('looks-pick-item', isPicked && 'is-selected')}
                    onClick={() => togglePiece(activeCategory, item)}
                    aria-pressed={isPicked}
                  >
                    <div className="looks-pick-thumb" style={{ background: meta.softColor }}>
                      <Photo
                        src={item.image}
                        alt={item.name}
                        fallback={<Shirt size={20} />}
                      />
                      {isPicked && (
                        <span className="looks-pick-check" aria-hidden="true">
                          <Check size={13} />
                        </span>
                      )}
                      {isWishlist(item) && (
                        <OwnershipBadge compact className="looks-pick-wishlist" />
                      )}
                    </div>
                    <div className="looks-pick-meta">
                      <strong>{item.name}</strong>
                      <span>{item.color} · {item.style}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <section className="looks-saved-section" aria-label="Saved looks">
        <div className="looks-saved-head">
          <div>
            <p className="eyebrow">Your lookbook</p>
            <h2>
              Saved looks
              {savedLooks.length > 0 && <span className="looks-count">{savedLooks.length}</span>}
            </h2>
          </div>
        </div>

        {savedLooks.length === 0 ? (
          <EmptyState
            icon={<Layers3 size={28} />}
            title="No saved looks yet"
            copy="Build your first outfit in the studio above, save it here, and assign it directly to any day of your trip."
          />
        ) : (
          <div className="looks-grid">
            {savedLooks.map((look) => {
              const pieces = SELECTION_CATEGORY_ORDER.flatMap((category) => {
                const itemId = look.picks[category]
                const item = itemId ? itemById.get(itemId) : undefined
                return item ? [{ category, item }] : []
              })
              const assignedDays = activeTrip
                ? getAssignedDayLabels(look.picks, activeTrip.days, state.selections)
                : []

              return (
                <article key={look.id} className="saved-look-card">
                  <div className="saved-look-head">
                    <div>
                      <h3>{look.name}</h3>
                      <span className="saved-look-count">
                        {pieces.length} {pieces.length === 1 ? 'piece' : 'pieces'}
                      </span>
                    </div>
                    <div className="saved-look-icon-actions">
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => handleEditLook(look)}
                        aria-label={`Edit ${look.name}`}
                        title="Edit in studio"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => setDeleteTarget(look)}
                        aria-label={`Delete ${look.name}`}
                        title="Delete look"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {look.notes && <p className="saved-look-notes">{look.notes}</p>}

                  {assignedDays.length > 0 && (
                    <div className="saved-look-assigned">
                      {assignedDays.map((entry) => (
                        <span key={`${entry.dayId}-${entry.label}`} className="saved-look-day-pill">
                          <Check size={11} />
                          {entry.label}
                        </span>
                      ))}
                    </div>
                  )}

                  {pieces.length > 0 ? (
                    <div className={cn('outfit-collage saved-look-collage', `collage-${Math.min(pieces.length, 8)}`)}>
                      {pieces.map(({ category, item }, index) => {
                        const meta = CATEGORY_META[item.category]
                        return (
                          <figure
                            key={`${category}-${item.id}`}
                            className={cn('collage-piece', index === 0 && 'collage-feature')}
                            style={{ background: meta.softColor }}
                          >
                            <Photo
                              src={item.image}
                              alt={item.name}
                              className="collage-image"
                              fallback={<Shirt size={22} />}
                            />
                            {isWishlist(item) && (
                              <OwnershipBadge compact className="collage-ownership-badge" />
                            )}
                            <figcaption>
                              <span style={{ color: meta.softColor }}>{item.id}</span>
                              <strong>{item.name}</strong>
                            </figcaption>
                          </figure>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="saved-look-empty">
                      <Shirt size={18} />
                      <span>All pieces in this look were removed from your wardrobe.</span>
                    </div>
                  )}

                  <div className="saved-look-footer">
                    <button
                      type="button"
                      className="button button-primary button-small"
                      disabled={pieces.length === 0}
                      onClick={() => setAssignTarget({ name: look.name, picks: look.picks })}
                    >
                      <CalendarPlus size={15} />
                      Assign to day
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <AssignLookModal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        lookName={assignTarget?.name ?? ''}
        picks={assignTarget?.picks ?? {}}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete “${deleteTarget?.name ?? ''}”?`}
        message="This removes the saved look from your lookbook. Any days you already assigned it to will keep their current outfits."
        confirmLabel="Delete look"
        tone="danger"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteLook(deleteTarget.id)
            if (editingLookId === deleteTarget.id) resetStudio()
            notify(`Deleted “${deleteTarget.name}”.`)
          }
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
