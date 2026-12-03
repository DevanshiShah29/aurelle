import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  CalendarPlus,
  Check,
  Clock3,
  Heart,
  Layers3,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shirt,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AssignLookModal } from '../components/AssignLookModal'
import { LookMannequin } from '../components/LookMannequin'
import { ConfirmDialog, EmptyState, FilterChip, OwnershipBadge, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import {
  CATEGORY_META,
  SELECTION_CATEGORY_ORDER,
  SELECTION_TO_WARDROBE,
} from '../data/categories'
import {
  assignmentsForLook,
  findAssignment,
  formatAssignmentDate,
  lookAssignmentState,
  roleSelections,
  samePicks,
} from '../lib/lookAssignments'
import { isWishlist } from '../lib/ownership'
import { cn } from '../lib/utils'
import { matchesWardrobeFilters, normalizeWardrobeQuery } from '../lib/wardrobeFilter'
import type {
  LookAssignment,
  LookAssignmentResult,
  SavedLook,
  SelectionCategory,
  SelectionRole,
  WardrobeItem,
  WardrobeOwnership,
} from '../types'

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

function LookSlotNavigator({
  variant,
  picks,
  itemById,
  activeCategory,
  onSelect,
}: {
  variant: 'canvas' | 'draft'
  picks: Partial<Record<SelectionCategory, string>>
  itemById: Map<string, WardrobeItem>
  activeCategory: SelectionCategory
  onSelect: (category: SelectionCategory) => void
}) {
  const refs = useRef(new Map<SelectionCategory, HTMLButtonElement>())
  const stripRef = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<SelectionCategory | null>(null)
  const isDraft = variant === 'draft'
  const total = SELECTION_CATEGORY_ORDER.length

  useEffect(() => {
    const category = pendingFocus.current
    if (!category) return
    pendingFocus.current = null
    refs.current.get(category)?.focus()
  }, [activeCategory])

  useEffect(() => {
    if (!isDraft) return
    const strip = stripRef.current
    const button = refs.current.get(activeCategory)
    if (!strip || !button) return
    const stripRect = strip.getBoundingClientRect()
    const buttonRect = button.getBoundingClientRect()
    if (buttonRect.left < stripRect.left || buttonRect.right > stripRect.right) {
      strip.scrollTo({
        left: strip.scrollLeft + (buttonRect.left - stripRect.left) - 8,
        behavior: 'smooth',
      })
    }
  }, [activeCategory, isDraft])

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const { key } = event
    if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(key)) return
    event.preventDefault()

    let nextIndex = index
    if (key === 'Home') nextIndex = 0
    else if (key === 'End') nextIndex = total - 1
    else if (key === 'ArrowRight' || key === 'ArrowDown') nextIndex = (index + 1) % total
    else nextIndex = (index - 1 + total) % total

    const nextCategory = SELECTION_CATEGORY_ORDER[nextIndex]
    pendingFocus.current = nextCategory
    onSelect(nextCategory)
  }

  return (
    <div
      ref={stripRef}
      className={isDraft ? 'looks-draft-strip' : 'looks-slot-strip'}
      role="group"
      aria-label={isDraft ? 'Draft categories' : 'Look categories'}
    >
      {SELECTION_CATEGORY_ORDER.map((category, index) => {
        const itemId = picks[category]
        const item = itemId ? itemById.get(itemId) : undefined
        const active = activeCategory === category
        return (
          <button
            key={category}
            ref={(node) => {
              if (node) refs.current.set(category, node)
              else refs.current.delete(category)
            }}
            type="button"
            tabIndex={active ? 0 : -1}
            aria-current={active ? 'true' : undefined}
            aria-controls="looks-picker-panel"
            aria-label={`${CATEGORY_SHORT_LABEL[category]}${item ? `, ${item.name}` : ', empty'}`}
            className={cn(
              isDraft ? 'looks-draft-pill' : 'looks-slot-pill',
              Boolean(item) && 'is-filled',
              active && 'is-active',
            )}
            onClick={() => onSelect(category)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {isDraft && (
              <span className="looks-draft-thumb" aria-hidden="true">
                {item ? (
                  <Photo src={item.image} alt="" fallback={<Shirt size={12} />} />
                ) : (
                  <span className="looks-draft-dot" />
                )}
              </span>
            )}
            <span>{CATEGORY_SHORT_LABEL[category]}</span>
            {item && <Check size={12} aria-hidden="true" />}
          </button>
        )
      })}
    </div>
  )
}

type DraftGuard =
  | { kind: 'new' }
  | { kind: 'cancel' }
  | { kind: 'edit'; look: SavedLook }

type AssignmentUndo = {
  dayId: string
  dayNumber: number
  role: SelectionRole
  lookName: string
  recordId: string
  appliedPicks: Partial<Record<SelectionCategory, string>>
  previousPicks: Partial<Record<SelectionCategory, string>>
  previousRecord: LookAssignment | null
}

export function LooksPage() {
  const { state, createLook, updateLook, deleteLook, undoLookAssignment, notify } = useWardrobe()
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
    id: string
    name: string
    picks: Partial<Record<SelectionCategory, string>>
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SavedLook | null>(null)
  const [draftGuard, setDraftGuard] = useState<DraftGuard | null>(null)
  const [savedNote, setSavedNote] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [assignFromStudio, setAssignFromStudio] = useState(false)
  const [assignmentUndo, setAssignmentUndo] = useState<AssignmentUndo | null>(null)
  const assignedInModalRef = useRef(false)
  const assignTriggerRef = useRef<HTMLElement | null>(null)
  const newLookRef = useRef<HTMLButtonElement>(null)

  const dayById = useMemo(() => {
    const map = new Map<string, { dayNumber: number; title: string; tripName: string }>()
    for (const trip of state.trips) {
      for (const day of trip.days) {
        map.set(day.id, { dayNumber: day.dayNumber, title: day.title, tripName: trip.name })
      }
    }
    return map
  }, [state.trips])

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

  const editingLook = editingLookId
    ? savedLooks.find((look) => look.id === editingLookId)
    : undefined
  const hasUnsavedChanges = editingLook
    ? name !== editingLook.name ||
      notes !== editingLook.notes ||
      !samePicks(picks, editingLook.picks)
    : Boolean(name.trim() || notes.trim() || Object.keys(picks).length > 0)

  const resetStudio = () => {
    setEditingLookId(null)
    setName('')
    setNotes('')
    setPicks({})
    setSavedNote(null)
    setAnnouncement('')
  }

  const beginNewLook = () => {
    resetStudio()
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => nameInputRef.current?.focus(), 200)
  }

  // Keep focus in the studio when the control that opened a guard unmounts
  // (e.g. "Cancel edit"), so focus never drops to the document body.
  const focusStudioName = () => {
    window.setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 0)
  }

  const requestNewLook = () => {
    if (hasUnsavedChanges) {
      setDraftGuard({ kind: 'new' })
      return
    }
    beginNewLook()
  }

  const requestCancelEdit = () => {
    if (hasUnsavedChanges) {
      setDraftGuard({ kind: 'cancel' })
      return
    }
    resetStudio()
    focusStudioName()
  }

  const applyLookToStudio = (look: SavedLook) => {
    setEditingLookId(look.id)
    setName(look.name)
    setNotes(look.notes)
    setPicks({ ...look.picks })
    setSavedNote(null)
    const firstCategory = SELECTION_CATEGORY_ORDER.find((category) =>
      Boolean(look.picks[category]),
    )
    if (firstCategory) setActiveCategory(firstCategory)
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const requestEditLook = (look: SavedLook) => {
    if (hasUnsavedChanges) {
      setDraftGuard({ kind: 'edit', look })
      return
    }
    applyLookToStudio(look)
  }

  const togglePiece = (category: SelectionCategory, item: WardrobeItem) => {
    setSavedNote(null)
    const label = CATEGORY_SHORT_LABEL[category]
    const currentId = picks[category]
    const currentItem = currentId ? itemById.get(currentId) : undefined

    if (currentId === item.id) {
      setAnnouncement(`Removed ${item.name} from ${label}.`)
    } else if (currentItem) {
      setAnnouncement(`Replaced ${currentItem.name} with ${item.name} in ${label}.`)
    } else {
      setAnnouncement(`Added ${item.name} to ${label}.`)
    }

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
        setSavedNote(null)
        notify(`Updated “${resolvedName}”.`)
        return updated
      }
    }
    const created = createLook({
      name: resolvedName,
      notes: notes.trim(),
      picks,
    })
    setSavedNote(null)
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
    // Keep the studio in editing mode until the assignment resolves, so a
    // cancelled modal never drops the draft (Track 0).
    setEditingLookId(saved.id)
    setName(saved.name)
    setNotes(saved.notes)
    setAssignTarget({ id: saved.id, name: saved.name, picks: saved.picks })
    setAssignFromStudio(true)
  }

  const handleAssigned = (
    dayId: string,
    role: SelectionRole,
    result: LookAssignmentResult,
  ) => {
    const day = dayById.get(dayId)
    setAssignmentUndo({
      dayId,
      dayNumber: day?.dayNumber ?? 0,
      role,
      lookName: assignTarget?.name ?? '',
      recordId: result.record.id,
      appliedPicks: { ...(assignTarget?.picks ?? {}) },
      previousPicks: result.previousPicks,
      previousRecord: result.previousRecord,
    })
  }

  const handleUndoAssignment = async () => {
    const undo = assignmentUndo
    if (!undo) return
    const restored = await undoLookAssignment(
      undo.dayId,
      undo.role,
      undo.recordId,
      undo.appliedPicks,
      undo.previousPicks,
      undo.previousRecord,
    )
    setAssignmentUndo(null)
    if (!restored) {
      notify('That assignment changed — undo is no longer available.')
      return
    }
    notify('Restored the previous look.')
    window.setTimeout(() => {
      const trigger = assignTriggerRef.current
      if (trigger?.isConnected) trigger.focus()
      else newLookRef.current?.focus()
    }, 0)
  }

  // Undo survives only while the role still holds exactly what was assigned.
  // Cross-tab edits arrive through the server subscription and invalidate it.
  useEffect(() => {
    if (!assignmentUndo) return
    const record = findAssignment(
      state.lookAssignments ?? [],
      assignmentUndo.dayId,
      assignmentUndo.role,
    )
    const currentPicks = roleSelections(
      state.selections[assignmentUndo.dayId],
      assignmentUndo.role,
    )
    if (
      !record ||
      record.id !== assignmentUndo.recordId ||
      !samePicks(currentPicks, assignmentUndo.appliedPicks)
    ) {
      setAssignmentUndo(null)
    }
  }, [state.lookAssignments, state.selections, assignmentUndo])

  const wishlistInDraft = selectedPieces.filter((p) => isWishlist(p.item)).length

  const draftGuardTitle = (() => {
    if (!draftGuard) return ''
    if (draftGuard.kind === 'new') return 'Start a new look?'
    if (draftGuard.kind === 'cancel') return 'Discard your changes?'
    return `Open “${draftGuard.look.name}”?`
  })()

  const draftGuardMessage = (() => {
    if (!draftGuard) return ''
    if (draftGuard.kind === 'new') {
      return editingLook
        ? `Your changes to “${editingLook.name}” aren’t saved yet.`
        : 'Your current draft isn’t saved yet.'
    }
    if (draftGuard.kind === 'cancel') {
      return `Your edits to “${editingLook?.name ?? 'this look'}” aren’t saved.`
    }
    const unsaved = editingLook
      ? `Your changes to “${editingLook.name}” aren’t saved yet.`
      : 'Your current draft isn’t saved yet.'
    return `${unsaved} Opening “${draftGuard.look.name}” will discard ${editingLook ? 'them' : 'it'}.`
  })()

  const draftGuardConfirmLabel = (() => {
    if (!draftGuard) return ''
    if (draftGuard.kind === 'new') return 'Start new look'
    if (draftGuard.kind === 'cancel') return 'Discard changes'
    return 'Discard and open'
  })()

  const hasSavedLooks = savedLooks.length > 0

  const studioSection = (
      <section ref={studioRef} className="looks-studio" aria-label="Look builder">
        <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>
        <div className="looks-canvas-card">
          <div className="looks-canvas-head">
            <div>
              <p className="eyebrow">
                {editingLookId ? 'Editing saved look' : 'Look studio'}
              </p>
              <h2>{editingLookId ? name || 'Edit look' : 'Compose a look'}</h2>
              {savedNote && (
                <p className="looks-saved-note" role="status">
                  {savedNote}
                </p>
              )}
            </div>
            {editingLookId && (
              <button
                type="button"
                className="button button-ghost button-small"
                onClick={requestCancelEdit}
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
                onChange={(event) => {
                  setSavedNote(null)
                  setName(event.target.value)
                }}
                placeholder={`e.g. Lakeside Linen & Knit`}
              />
            </label>
            <label className="looks-field">
              <span>Styling note (optional)</span>
              <input
                type="text"
                value={notes}
                onChange={(event) => {
                  setSavedNote(null)
                  setNotes(event.target.value)
                }}
                placeholder="e.g. Great for breezy temple mornings or café stops"
              />
            </label>
          </div>

          {selectedPieces.length > 0 ? (
            <LookMannequin
              pieces={selectedPieces}
              size="studio"
              onRemove={togglePiece}
              label="Draft look on the figure"
            />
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

          <LookSlotNavigator
            variant="canvas"
            picks={picks}
            itemById={itemById}
            activeCategory={activeCategory}
            onSelect={setActiveCategory}
          />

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
              onClick={(event) => {
                assignTriggerRef.current = event.currentTarget
                handleSaveAndAssign()
              }}
            >
              <CalendarPlus size={16} />
              {editingLookId ? 'Update & assign to day' : 'Save & assign to day'}
            </button>
            {selectedPieces.length > 0 && (
              <button
                type="button"
                className="button button-ghost"
                onClick={() => {
                  setAnnouncement('Cleared the draft look.')
                  setPicks({})
                }}
              >
                <RotateCcw size={15} />
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="looks-picker-card">
          <LookSlotNavigator
            variant="draft"
            picks={picks}
            itemById={itemById}
            activeCategory={activeCategory}
            onSelect={setActiveCategory}
          />
          <div className="looks-picker-head">
            <h3 id="looks-picker-heading">
              {CATEGORY_SHORT_LABEL[activeCategory]}
              <span> · pick one</span>
            </h3>
            <span className="looks-picker-count">
              {categoryItems.length} {categoryItems.length === 1 ? 'piece' : 'pieces'}
            </span>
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

          <div id="looks-picker-panel" className="looks-picker-results">
            {categoryItems.length === 0 ? (
              <div className="looks-picker-empty">
                <Shirt size={24} />
                <p>No {activeCategoryLabel} match your current filter.</p>
              </div>
            ) : (
              <div className="looks-picker-grid" role="group" aria-labelledby="looks-picker-heading">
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
        </div>
      </section>
  )

  const lookbookSection = (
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
              const assignments = assignmentsForLook(state.lookAssignments ?? [], look.id)
                .map((record) => {
                  const day = dayById.get(record.dayId)
                  if (!day) return null
                  return {
                    record,
                    day,
                    state: lookAssignmentState(
                      record,
                      look.picks,
                      state.selections[record.dayId],
                      record.role,
                    ),
                  }
                })
                .filter(
                  (
                    entry,
                  ): entry is {
                    record: LookAssignment
                    day: { dayNumber: number; title: string; tripName: string }
                    state: 'wearing' | 'edited'
                  } => Boolean(entry),
                )
              const editedAssignments = assignments.filter((entry) => entry.state === 'edited')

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
                        onClick={() => requestEditLook(look)}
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

                  {assignments.length > 0 && (
                    <div className="saved-look-assigned">
                      {assignments.map((entry) => (
                        <Link
                          key={entry.record.id}
                          to={`/trip/day/${entry.record.dayId}`}
                          className={cn(
                            'saved-look-day-pill',
                            entry.state === 'edited' && 'is-edited',
                          )}
                          title={`${entry.day.tripName} · Day ${entry.day.dayNumber} · ${entry.day.title}`}
                        >
                          {entry.state === 'wearing' ? (
                            <Check size={11} />
                          ) : (
                            <Clock3 size={11} />
                          )}
                          {entry.state === 'wearing'
                            ? `Wearing now · Day ${entry.day.dayNumber} ${entry.record.role}`
                            : `Last worn Day ${entry.day.dayNumber} · assigned ${formatAssignmentDate(entry.record.assignedAt)}`}
                        </Link>
                      ))}
                    </div>
                  )}

                  {editedAssignments.length > 0 && (
                    <p className="saved-look-edited-note">
                      Edited since —{' '}
                      {editedAssignments.length === 1
                        ? `Day ${editedAssignments[0].day.dayNumber} still wears`
                        : `Days ${editedAssignments
                            .map((entry) => entry.day.dayNumber)
                            .join(', ')} still wear`}{' '}
                      the earlier version.
                    </p>
                  )}

                  {pieces.length > 0 ? (
                    <LookMannequin
                      pieces={pieces}
                      size="saved"
                      label={`${look.name} on the figure`}
                    />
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
                      onClick={(event) => {
                        assignTriggerRef.current = event.currentTarget
                        setAssignTarget({ id: look.id, name: look.name, picks: look.picks })
                      }}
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
  )

  return (
    <div className="page looks-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Lookbook studio</p>
          <h1>Create &amp; assign looks</h1>
          <p className="page-subtitle">
            Compose complete outfits from your wardrobe and assign any saved look straight to a trip day.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            ref={newLookRef}
            type="button"
            className="button button-primary"
            onClick={requestNewLook}
          >
            <Plus size={16} />
            New look
          </button>
        </div>
      </header>

      {assignmentUndo && (
        <div className="looks-undo" role="status">
          <span>
            {Object.keys(assignmentUndo.previousPicks).length > 0 ? (
              <>
                Replaced Day {assignmentUndo.dayNumber} {assignmentUndo.role} with “
                {assignmentUndo.lookName}”.
              </>
            ) : (
              <>
                Assigned “{assignmentUndo.lookName}” to Day {assignmentUndo.dayNumber}{' '}
                {assignmentUndo.role}.
              </>
            )}
          </span>
          <button type="button" className="text-link" onClick={handleUndoAssignment}>
            Undo
          </button>
        </div>
      )}

      {hasSavedLooks ? (
        <>
          {lookbookSection}
          {studioSection}
        </>
      ) : (
        <>
          {studioSection}
          {lookbookSection}
        </>
      )}

      <AssignLookModal
        open={Boolean(assignTarget)}
        onClose={() => {
          if (assignedInModalRef.current) {
            assignedInModalRef.current = false
            // Only clear the studio when this assignment started there; a
            // card-initiated assign must leave an unrelated draft alone.
            if (assignFromStudio) {
              setAssignFromStudio(false)
              resetStudio()
            }
          } else if (assignFromStudio) {
            setSavedNote('Saved to your lookbook — assign it any time.')
            setAssignFromStudio(false)
          }
          setAssignTarget(null)
        }}
        onAssigned={(dayId, role, result) => {
          assignedInModalRef.current = true
          handleAssigned(dayId, role, result)
        }}
        lookId={assignTarget?.id ?? ''}
        lookName={assignTarget?.name ?? ''}
        picks={assignTarget?.picks ?? {}}
      />

      <ConfirmDialog
        open={Boolean(draftGuard)}
        title={draftGuardTitle}
        message={draftGuardMessage}
        confirmLabel={draftGuardConfirmLabel}
        cancelLabel="Keep editing"
        tone="danger"
        onClose={() => setDraftGuard(null)}
        onConfirm={() => {
          if (!draftGuard) return
          if (draftGuard.kind === 'new') {
            beginNewLook()
          } else if (draftGuard.kind === 'cancel') {
            resetStudio()
            focusStudioName()
          } else {
            applyLookToStudio(draftGuard.look)
            focusStudioName()
          }
          setDraftGuard(null)
        }}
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
