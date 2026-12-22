import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Copy,
  Folder,
  FolderPlus,
  Heart,
  Layers3,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { AssignLookModal } from '../components/AssignLookModal'
import { LookMannequin } from '../components/LookMannequin'
import { OccasionStylingModal } from '../components/OccasionStylingModal'
import { PropagateLookModal } from '../components/PropagateLookModal'
import {
  ConfirmDialog,
  EmptyState,
  FilterChip,
  Modal,
  OwnershipBadge,
  Photo,
} from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import {
  CATEGORY_META,
  SELECTION_CATEGORY_ORDER,
  SELECTION_TO_WARDROBE,
} from '../data/categories'
import { OCCASION_PRESETS, normalizeOccasion, uniqueOccasions } from '../data/occasions'
import {
  assignmentsForLook,
  canUndoLookPropagation,
  findAssignment,
  formatAssignmentDate,
  lookAssignmentState,
  roleSelections,
  samePicks,
  type LookPropagationUndoRecord,
} from '../lib/lookAssignments'
import {
  distinctOccasions,
  duplicateLookName,
  filterLooks,
  nextLookName,
  sortLooks,
  type LookSort,
} from '../lib/lookbook'
import { isOwned, isWishlist } from '../lib/ownership'
import { evaluateOutfit } from '../lib/outfit'
import { buildIncomingSelections } from '../lib/lookAssignments'
import type { OccasionSuggestion } from '../lib/occasionStylist'
import { useScrollFade } from '../lib/useScrollFade'
import { cn } from '../lib/utils'
import {
  matchesWardrobeFilters,
  normalizeWardrobeQuery,
  SEASON_FILTERS,
  WARMTH_BAND_LABELS,
  type SeasonFilter,
  type WarmthBand,
} from '../lib/wardrobeFilter'
import {
  COLOUR_GROUPS,
  itemColourGroups,
  type ColourGroupKey,
} from '../data/colourGroups'
import type {
  LookAssignment,
  LookAssignmentResult,
  LookCollection,
  SavedLook,
  SelectionCategory,
  SelectionRole,
  TripDay,
  WardrobeItem,
  WardrobeOwnership,
} from '../types'

const STUDIO_REFERENCE_DAY: TripDay = {
  id: 'studio-preview',
  dayNumber: 1,
  date: '',
  title: '',
  destination: '',
  places: [],
  activities: [],
  weather: { low: null, high: null, condition: '', note: '' },
  note: '',
}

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
  const stripFade = useScrollFade<HTMLDivElement>()
  const setStripRef = useCallback(
    (node: HTMLDivElement | null) => {
      stripRef.current = node
      stripFade.ref(node)
    },
    [stripFade.ref],
  )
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
      ref={setStripRef}
      className={cn(isDraft ? 'looks-draft-strip' : 'looks-slot-strip', stripFade.className)}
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
  | { kind: 'close' }
  | { kind: 'edit'; look: SavedLook }
  | { kind: 'occasion'; suggestion: OccasionSuggestion; occasion: string }

type LookbookUndo =
  | {
      kind: 'assign'
      dayId: string
      dayNumber: number
      role: SelectionRole
      lookName: string
      recordId: string
      appliedPicks: Partial<Record<SelectionCategory, string>>
      previousPicks: Partial<Record<SelectionCategory, string>>
      previousRecord: LookAssignment | null
    }
  | {
      kind: 'propagate'
      lookName: string
      updatedCount: number
      record: LookPropagationUndoRecord
    }

export function LooksPage() {
  const {
    state,
    createLook,
    updateLook,
    deleteLook,
    createCollection,
    updateCollection,
    deleteCollection,
    undoLookAssignment,
    undoLookPropagation,
    notify,
  } = useWardrobe()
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
  const [seasonFilter, setSeasonFilter] = useState<SeasonFilter | null>(null)
  const [warmthFilter, setWarmthFilter] = useState<WarmthBand | null>(null)
  const [colourFilter, setColourFilter] = useState<ColourGroupKey | null>(null)
  const [pickerFiltersOpen, setPickerFiltersOpen] = useState(false)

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
  const [lookbookUndo, setLookbookUndo] = useState<LookbookUndo | null>(null)
  const [propagateTarget, setPropagateTarget] = useState<SavedLook | null>(null)
  const assignedInModalRef = useRef(false)
  const assignTriggerRef = useRef<HTMLElement | null>(null)
  const newLookRef = useRef<HTMLButtonElement>(null)

  // Composer mode: the studio is a focused view, not a permanent section.
  const [composerOpen, setComposerOpen] = useState(false)
  const [draftCollectionId, setDraftCollectionId] = useState<string | null>(null)
  const [draftOccasions, setDraftOccasions] = useState<string[]>([])
  const [draftFavourite, setDraftFavourite] = useState(false)
  const [occasionInput, setOccasionInput] = useState('')
  const [newCollectionInput, setNewCollectionInput] = useState('')
  const [newCollectionOpen, setNewCollectionOpen] = useState(false)
  const [occasionStylingOpen, setOccasionStylingOpen] = useState(false)

  // Lookbook browsing state.
  const [collectionFilter, setCollectionFilter] = useState<string | 'all'>('all')
  const [lookFavOnly, setLookFavOnly] = useState(false)
  const [lookAssignedOnly, setLookAssignedOnly] = useState(false)
  const [occasionFilter, setOccasionFilter] = useState('')
  const [occasionMenuOpen, setOccasionMenuOpen] = useState(false)
  const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null)
  const [lookSearch, setLookSearch] = useState('')
  const [lookSort, setLookSort] = useState<LookSort>('updated')
  const occasionMenuRef = useRef<HTMLDivElement>(null)

  const [searchParams, setSearchParams] = useSearchParams()

  // Collection management.
  const [collectionsOpen, setCollectionsOpen] = useState(false)
  const [editingCollection, setEditingCollection] = useState<LookCollection | null>(null)
  const [collectionNameInput, setCollectionNameInput] = useState('')
  const [collectionDeleteTarget, setCollectionDeleteTarget] = useState<LookCollection | null>(null)
  const [sheetCollectionInput, setSheetCollectionInput] = useState('')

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
  const studioColourGroups = useMemo(() => {
    const present = new Set<ColourGroupKey>()
    state.wardrobe.forEach((item) => {
      itemColourGroups(item).forEach((group) => present.add(group))
      if (!item.color.trim()) present.add('other')
    })
    return COLOUR_GROUPS.filter((group) => present.has(group.key))
  }, [state.wardrobe])

  const extraFilterCount =
    (seasonFilter ? 1 : 0) + (warmthFilter ? 1 : 0) + (colourFilter ? 1 : 0)

  const categoryItems = useMemo(() => {
    const query = normalizeWardrobeQuery(search)
    return state.wardrobe.filter((item) => {
      if (!activeWardrobeCategories.includes(item.category)) return false
      if (picks[activeCategory] === item.id) return true
      return matchesWardrobeFilters(item, {
        query,
        ownership: ownershipFilter,
        favouritesOnly,
        season: seasonFilter,
        warmth: warmthFilter,
        colour: colourFilter,
      })
    })
  }, [
    state.wardrobe,
    activeWardrobeCategories,
    picks,
    activeCategory,
    search,
    ownershipFilter,
    favouritesOnly,
    seasonFilter,
    warmthFilter,
    colourFilter,
  ])

  const studioEvaluation = useMemo(() => {
    if (selectedPieces.length === 0) return null
    const selections = buildIncomingSelections(picks, 'primary')
    return evaluateOutfit(
      STUDIO_REFERENCE_DAY,
      selections,
      'primary',
      state.wardrobe,
      state.preferences,
    ).evaluation
  }, [selectedPieces.length, picks, state.wardrobe, state.preferences])

  const studioConflictNote = useMemo(() => {
    const hasIndian = Boolean(picks.indianDresses)
    const hasWestern = Boolean(picks.westernDresses)
    if (hasIndian && hasWestern) {
      return 'Both an Indian and a Western dress are selected — choose one for a cleaner silhouette.'
    }
    if ((hasIndian || hasWestern) && (picks.bottoms || picks.skirts)) {
      return 'A dress plus separate bottoms are selected — choose one as the base.'
    }
    return null
  }, [picks])

  const collections = state.lookCollections ?? []
  const collectionById = useMemo(
    () => new Map(collections.map((collection) => [collection.id, collection])),
    [collections],
  )
  const occasionsAvailable = useMemo(() => distinctOccasions(savedLooks), [savedLooks])
  const assignedLookIds = useMemo(() => {
    const set = new Set<string>()
    for (const record of state.lookAssignments ?? []) {
      if (dayById.has(record.dayId)) set.add(record.lookId)
    }
    return set
  }, [state.lookAssignments, dayById])

  const favouriteLooksCount = useMemo(
    () => savedLooks.filter((look) => Boolean(look.favourite)).length,
    [savedLooks],
  )
  const assignedLooksCount = useMemo(
    () => savedLooks.filter((look) => assignedLookIds.has(look.id)).length,
    [savedLooks, assignedLookIds],
  )
  const collectionCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const look of savedLooks) {
      if (look.collectionId && collectionById.has(look.collectionId)) {
        counts.set(look.collectionId, (counts.get(look.collectionId) ?? 0) + 1)
      }
    }
    return counts
  }, [savedLooks, collectionById])

  useEffect(() => {
    if (!occasionMenuOpen && !openCardMenuId) return
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (occasionMenuOpen && occasionMenuRef.current && !occasionMenuRef.current.contains(target)) {
        setOccasionMenuOpen(false)
      }
      if (openCardMenuId && !target?.closest('[data-card-menu]')) {
        setOpenCardMenuId(null)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOccasionMenuOpen(false)
        setOpenCardMenuId(null)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [occasionMenuOpen, openCardMenuId])

  const visibleLooks = useMemo(() => {
    const filtered = filterLooks(
      savedLooks,
      {
        collectionId: collectionFilter === 'all' ? undefined : collectionFilter,
        favouritesOnly: lookFavOnly,
        occasion: occasionFilter || undefined,
        query: lookSearch.trim() || undefined,
      },
      itemById,
      collectionById,
    ).filter((look) => !lookAssignedOnly || assignedLookIds.has(look.id))
    return sortLooks(filtered, lookSort)
  }, [
    savedLooks,
    collectionFilter,
    lookFavOnly,
    lookAssignedOnly,
    assignedLookIds,
    occasionFilter,
    lookSearch,
    lookSort,
    itemById,
    collectionById,
  ])

  const resultsHeading = useMemo(() => {
    if (collectionFilter !== 'all') {
      return collectionById.get(collectionFilter)?.name ?? 'All looks'
    }
    if (lookFavOnly && lookAssignedOnly) return 'Favourite assigned looks'
    if (lookFavOnly) return 'Favourite looks'
    if (lookAssignedOnly) return 'Assigned looks'
    return 'All looks'
  }, [collectionFilter, collectionById, lookFavOnly, lookAssignedOnly])

  const editingLook = editingLookId
    ? savedLooks.find((look) => look.id === editingLookId)
    : undefined
  const hasUnsavedChanges = (() => {
    const occasionsMatch = (a: string[], b: string[]) =>
      a.length === b.length && a.every((tag, index) => tag === b[index])
    if (editingLook) {
      return (
        name !== editingLook.name ||
        notes !== editingLook.notes ||
        !samePicks(picks, editingLook.picks) ||
        (editingLook.collectionId ?? null) !== draftCollectionId ||
        !occasionsMatch(editingLook.occasions ?? [], draftOccasions) ||
        (editingLook.favourite ?? false) !== draftFavourite
      )
    }
    return Boolean(
      name.trim() ||
        notes.trim() ||
        Object.keys(picks).length > 0 ||
        draftCollectionId != null ||
        draftOccasions.length > 0 ||
        draftFavourite,
    )
  })()

  const resetStudio = () => {
    setEditingLookId(null)
    setName('')
    setNotes('')
    setPicks({})
    setDraftCollectionId(null)
    setDraftOccasions([])
    setDraftFavourite(false)
    setOccasionInput('')
    setNewCollectionInput('')
    setNewCollectionOpen(false)
    setSavedNote(null)
    setAnnouncement('')
  }

  // When the composer opens, bring it into view. Runs after the studio renders.
  useEffect(() => {
    if (!composerOpen) return
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [composerOpen])

  const beginNewLook = () => {
    resetStudio()
    setComposerOpen(true)
    window.setTimeout(() => nameInputRef.current?.focus(), 200)
  }

  useEffect(() => {
    const composeParam = searchParams.get('compose')
    const occasionParam = searchParams.get('occasion')
    const lookParam = searchParams.get('look')
    if (!composeParam && !occasionParam && !lookParam) return

    if (composeParam) {
      resetStudio()
      setComposerOpen(true)
    } else if (occasionParam) {
      setOccasionStylingOpen(true)
    } else if (lookParam) {
      const target = (state.looks ?? []).find((l) => l.id === lookParam)
      if (target) applyLookToStudio(target)
    }

    const next = new URLSearchParams(searchParams)
    next.delete('compose')
    next.delete('occasion')
    next.delete('look')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams, state.looks])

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

  const requestCloseComposer = () => {
    if (hasUnsavedChanges) {
      setDraftGuard({ kind: 'close' })
      return
    }
    resetStudio()
    setComposerOpen(false)
  }

  const applyLookToStudio = (look: SavedLook) => {
    setEditingLookId(look.id)
    setName(look.name)
    setNotes(look.notes)
    setPicks({ ...look.picks })
    setDraftCollectionId(look.collectionId ?? null)
    setDraftOccasions(look.occasions ?? [])
    setDraftFavourite(look.favourite ?? false)
    setOccasionInput('')
    setNewCollectionInput('')
    setNewCollectionOpen(false)
    setSavedNote(null)
    const firstCategory = SELECTION_CATEGORY_ORDER.find((category) =>
      Boolean(look.picks[category]),
    )
    if (firstCategory) setActiveCategory(firstCategory)
    setComposerOpen(true)
  }

  const applyOccasionSuggestion = (suggestion: OccasionSuggestion, occasion: string) => {
    const nextPicks: Partial<Record<SelectionCategory, string>> = {}
    for (const category of SELECTION_CATEGORY_ORDER) {
      const itemId = suggestion.picks[category]
      if (itemId && itemById.has(itemId)) nextPicks[category] = itemId
    }

    setEditingLookId(null)
    setName('')
    setNotes('')
    setPicks(nextPicks)
    setDraftCollectionId(null)
    const normalized = normalizeOccasion(occasion)
    setDraftOccasions(normalized ? [normalized] : [])
    setDraftFavourite(false)
    setOccasionInput('')
    setNewCollectionInput('')
    setNewCollectionOpen(false)
    setSavedNote(null)
    setAnnouncement('')
    const firstCategory = SELECTION_CATEGORY_ORDER.find((category) =>
      Boolean(nextPicks[category]),
    )
    if (firstCategory) setActiveCategory(firstCategory)
    setComposerOpen(true)
    window.setTimeout(() => nameInputRef.current?.focus(), 200)
  }

  const handleOccasionSuggestion = (
    suggestion: OccasionSuggestion,
    occasion: string,
  ): string | null => {
    const liveById = new Map(state.wardrobe.map((item) => [item.id, item]))
    const picks = SELECTION_CATEGORY_ORDER.flatMap((category) => {
      const itemId = suggestion.picks[category]
      return itemId ? [itemId] : []
    })
    if (picks.length === 0) {
      return 'This suggestion no longer has any available pieces. Try another occasion.'
    }
    for (const itemId of picks) {
      const item = liveById.get(itemId)
      if (!item || !isOwned(item)) {
        return 'Some pieces in this suggestion are no longer available in your owned wardrobe. Nothing was opened — try the occasion again.'
      }
    }

    if (hasUnsavedChanges) {
      setDraftGuard({ kind: 'occasion', suggestion, occasion })
      return null
    }

    applyOccasionSuggestion(suggestion, occasion)
    setOccasionStylingOpen(false)
    return null
  }

  const requestEditLook = (look: SavedLook) => {
    if (hasUnsavedChanges) {
      setDraftGuard({ kind: 'edit', look })
      return
    }
    applyLookToStudio(look)
  }

  const requestDuplicateLook = (look: SavedLook) => {
    // Cards only offer Duplicate from the lookbook view, where the composer is
    // already clean, so there is no draft to discard.
    const copiedName = duplicateLookName(look.name, savedLooks.map((entry) => entry.name))
    setEditingLookId(null)
    setName(copiedName)
    setNotes(look.notes)
    setPicks({ ...look.picks })
    setDraftCollectionId(look.collectionId ?? null)
    setDraftOccasions(uniqueOccasions(look.occasions ?? []))
    setDraftFavourite(false)
    setOccasionInput('')
    setNewCollectionInput('')
    setNewCollectionOpen(false)
    setSavedNote(null)
    setComposerOpen(true)
    window.setTimeout(() => nameInputRef.current?.focus(), 200)
  }

  const addOccasion = (value: string) => {
    const normalized = normalizeOccasion(value)
    if (!normalized) {
      setOccasionInput('')
      return
    }
    setDraftOccasions((current) => uniqueOccasions([...current, normalized]))
    setOccasionInput('')
  }

  const removeOccasion = (value: string) => {
    setDraftOccasions((current) => current.filter((tag) => tag !== value))
  }

  const suggestedOccasions = OCCASION_PRESETS.filter(
    (preset) => !draftOccasions.some((tag) => tag.toLowerCase() === preset.toLowerCase()),
  )

  const submitNewCollection = () => {
    const trimmed = newCollectionInput.trim()
    if (!trimmed) return
    const created = createCollection(trimmed)
    setDraftCollectionId(created.id)
    setNewCollectionInput('')
    setNewCollectionOpen(false)
    notify(`Created “${created.name}”.`)
  }

  const submitSheetCollection = () => {
    const trimmed = sheetCollectionInput.trim()
    if (!trimmed) return
    createCollection(trimmed)
    setSheetCollectionInput('')
    notify(`Created “${trimmed}”.`)
  }

  const openCollectionEditor = (collection: LookCollection) => {
    setEditingCollection(collection)
    setCollectionNameInput(collection.name)
  }

  const saveCollectionRename = () => {
    if (!editingCollection) return
    const trimmed = collectionNameInput.trim()
    if (!trimmed || trimmed === editingCollection.name) {
      setEditingCollection(null)
      setCollectionNameInput('')
      return
    }
    updateCollection({ ...editingCollection, name: trimmed })
    notify(`Renamed to “${trimmed}”.`)
    setEditingCollection(null)
    setCollectionNameInput('')
  }

  const confirmDeleteCollection = () => {
    if (!collectionDeleteTarget) return
    deleteCollection(collectionDeleteTarget.id)
    if (collectionFilter === collectionDeleteTarget.id) setCollectionFilter('all')
    if (draftCollectionId === collectionDeleteTarget.id) setDraftCollectionId(null)
    notify(`Deleted “${collectionDeleteTarget.name}”.`)
    setCollectionDeleteTarget(null)
  }

  const toggleLookFavourite = (look: SavedLook) => {
    updateLook({ ...look, favourite: !look.favourite })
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
    const resolvedName =
      name.trim() || nextLookName(savedLooks.map((look) => look.name))
    const resolvedOccasions = uniqueOccasions(draftOccasions)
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
        // Only write the new organisation fields when they are set or when an
        // existing value is being cleared. Editing a pre-Phase-1 look without
        // touching these fields leaves its stored object free of new defaults.
        if (draftCollectionId !== null) {
          updated.collectionId = draftCollectionId
        } else if (existing.collectionId != null) {
          updated.collectionId = null
        }
        if (resolvedOccasions.length > 0) {
          updated.occasions = resolvedOccasions
        } else if ((existing.occasions?.length ?? 0) > 0) {
          updated.occasions = []
        }
        if (draftFavourite) {
          updated.favourite = true
        } else if (existing.favourite) {
          updated.favourite = false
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
      collectionId: draftCollectionId ?? null,
      occasions: resolvedOccasions,
      favourite: draftFavourite,
    })
    setSavedNote(null)
    notify(`Saved “${created.name}” to your lookbook.`)
    return created
  }

  const handleSave = () => {
    const saved = persistLook()
    if (saved) {
      resetStudio()
      setComposerOpen(false)
    }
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
    setLookbookUndo({
      kind: 'assign',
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

  const handlePropagated = (
    lookName: string,
    updatedCount: number,
    record: LookPropagationUndoRecord,
  ) => {
    setLookbookUndo({
      kind: 'propagate',
      lookName,
      updatedCount,
      record,
    })
  }

  const handleUndoLookbook = async () => {
    const undo = lookbookUndo
    if (!undo) return
    const restored =
      undo.kind === 'assign'
        ? await undoLookAssignment(
            undo.dayId,
            undo.role,
            undo.recordId,
            undo.appliedPicks,
            undo.previousPicks,
            undo.previousRecord,
          )
        : await undoLookPropagation(undo.record)
    setLookbookUndo(null)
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

  // Undo survives only while all affected roles still hold exactly what was written.
  // Cross-tab or manual edits invalidate it automatically.
  useEffect(() => {
    if (!lookbookUndo) return
    if (lookbookUndo.kind === 'assign') {
      const record = findAssignment(
        state.lookAssignments ?? [],
        lookbookUndo.dayId,
        lookbookUndo.role,
      )
      const currentPicks = roleSelections(
        state.selections[lookbookUndo.dayId],
        lookbookUndo.role,
      )
      if (
        !record ||
        record.id !== lookbookUndo.recordId ||
        !samePicks(currentPicks, lookbookUndo.appliedPicks)
      ) {
        setLookbookUndo(null)
      }
      return
    }
    if (!canUndoLookPropagation(state, lookbookUndo.record)) {
      setLookbookUndo(null)
    }
  }, [state, lookbookUndo])

  const wishlistInDraft = selectedPieces.filter((p) => isWishlist(p.item)).length

  const draftGuardTitle = (() => {
    if (!draftGuard) return ''
    if (draftGuard.kind === 'new') return 'Start a new look?'
    if (draftGuard.kind === 'cancel') return 'Discard your changes?'
    if (draftGuard.kind === 'close') return 'Close the composer?'
    if (draftGuard.kind === 'occasion') return 'Open this occasion look?'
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
    if (draftGuard.kind === 'close') {
      return editingLook
        ? `Your changes to “${editingLook.name}” aren’t saved.`
        : 'Your current draft isn’t saved yet.'
    }
    const unsaved = editingLook
      ? `Your changes to “${editingLook.name}” aren’t saved yet.`
      : 'Your current draft isn’t saved yet.'
    if (draftGuard.kind === 'occasion') {
      return `${unsaved} Opening this occasion suggestion will discard ${editingLook ? 'them' : 'it'}.`
    }
    return `${unsaved} Opening “${draftGuard.look.name}” will discard ${editingLook ? 'them' : 'it'}.`
  })()

  const draftGuardConfirmLabel = (() => {
    if (!draftGuard) return ''
    if (draftGuard.kind === 'new') return 'Start new look'
    if (draftGuard.kind === 'cancel') return 'Discard changes'
    if (draftGuard.kind === 'close') return 'Discard and close'
    if (draftGuard.kind === 'occasion') return 'Discard and open'
    return 'Discard and open'
  })()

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

          <div className="looks-meta-fields">
            <div className="looks-collection-row">
              <label className="looks-field looks-collection-select">
                <span>Collection</span>
                <select
                  value={draftCollectionId ?? ''}
                  onChange={(event) => setDraftCollectionId(event.target.value || null)}
                >
                  <option value="">No collection</option>
                  {collections.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="looks-new-collection-button"
                onClick={() => setNewCollectionOpen((current) => !current)}
              >
                <FolderPlus size={14} />
                New collection
              </button>
              <button
                type="button"
                className={cn('looks-favourite-toggle', draftFavourite && 'is-on')}
                aria-pressed={draftFavourite}
                onClick={() => setDraftFavourite((current) => !current)}
                title={draftFavourite ? 'Remove from favourites' : 'Add to favourites'}
              >
                <Star size={15} fill={draftFavourite ? 'currentColor' : 'none'} />
                Favourite
              </button>
            </div>

            {newCollectionOpen && (
              <div className="looks-new-collection">
                <input
                  type="text"
                  value={newCollectionInput}
                  onChange={(event) => setNewCollectionInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitNewCollection()
                  }}
                  placeholder="Collection name"
                  autoFocus
                />
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={submitNewCollection}
                  disabled={!newCollectionInput.trim()}
                >
                  Add
                </button>
                <button
                  type="button"
                  className="button button-ghost button-small"
                  onClick={() => {
                    setNewCollectionInput('')
                    setNewCollectionOpen(false)
                  }}
                >
                  Cancel
                </button>
              </div>
            )}

            <div className="looks-occasions">
              <span className="looks-occasions-label">
                <Tag size={14} />
                Occasions
              </span>
              {draftOccasions.length > 0 && (
                <div className="looks-occasion-chips">
                  {draftOccasions.map((tag) => (
                    <span key={tag} className="looks-occasion-chip">
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeOccasion(tag)}
                        aria-label={`Remove ${tag}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="looks-occasion-add">
                <input
                  type="text"
                  value={occasionInput}
                  onChange={(event) => setOccasionInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      addOccasion(occasionInput)
                    }
                  }}
                  placeholder="e.g. Work, Brunch"
                />
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={() => addOccasion(occasionInput)}
                  disabled={!occasionInput.trim()}
                >
                  Add
                </button>
              </div>
              {suggestedOccasions.length > 0 && (
                <div className="looks-occasion-suggestions">
                  {suggestedOccasions.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className="looks-suggestion-chip"
                      onClick={() => addOccasion(preset)}
                    >
                      <Plus size={12} />
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>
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

          {studioEvaluation && (
            <div className="studio-compatibility" aria-label="Outfit compatibility">
              <div className="studio-compatibility-row">
                <span
                  className={cn(
                    'studio-compat-status',
                    studioEvaluation.complete && !studioConflictNote ? 'is-complete' : 'is-partial',
                  )}
                >
                  {studioConflictNote
                    ? 'Silhouette conflict'
                    : studioEvaluation.complete
                      ? 'Look complete'
                      : (studioEvaluation.warnings[0] ?? 'Add a base and shoes to complete')}
                </span>
                {selectedPieces.length >= 2 && (
                  <span className="studio-compat-colour">
                    Colour harmony: <strong>{studioEvaluation.metrics.color.toFixed(1)}</strong>/10
                  </span>
                )}
              </div>
              {studioConflictNote && (
                <p className="studio-compat-conflict">{studioConflictNote}</p>
              )}
            </div>
          )}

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
              <FilterChip
                active={pickerFiltersOpen || extraFilterCount > 0}
                onClick={() => setPickerFiltersOpen((cur) => !cur)}
              >
                <SlidersHorizontal size={12} aria-hidden="true" />
                More{extraFilterCount > 0 ? ` (${extraFilterCount})` : ''}
              </FilterChip>
            </div>
          </div>

          {pickerFiltersOpen && (
            <div className="looks-picker-extra-filters" aria-label="Season, warmth and colour filters">
              <div className="looks-extra-filter-group">
                <span>Season</span>
                <div className="looks-extra-filter-chips">
                  <FilterChip active={!seasonFilter} onClick={() => setSeasonFilter(null)}>
                    Any
                  </FilterChip>
                  {SEASON_FILTERS.map((season) => (
                    <FilterChip
                      key={season}
                      active={seasonFilter === season}
                      onClick={() => setSeasonFilter((cur) => (cur === season ? null : season))}
                    >
                      {season}
                    </FilterChip>
                  ))}
                </div>
              </div>

              <div className="looks-extra-filter-group">
                <span>Warmth</span>
                <div className="looks-extra-filter-chips">
                  <FilterChip active={!warmthFilter} onClick={() => setWarmthFilter(null)}>
                    Any
                  </FilterChip>
                  {(['light', 'medium', 'warm'] as const).map((band) => (
                    <FilterChip
                      key={band}
                      active={warmthFilter === band}
                      onClick={() => setWarmthFilter((cur) => (cur === band ? null : band))}
                    >
                      {WARMTH_BAND_LABELS[band]}
                    </FilterChip>
                  ))}
                </div>
              </div>

              {studioColourGroups.length > 0 && (
                <div className="looks-extra-filter-group">
                  <span>Colour</span>
                  <div className="looks-extra-filter-chips">
                    <FilterChip active={!colourFilter} onClick={() => setColourFilter(null)}>
                      Any
                    </FilterChip>
                    {studioColourGroups.map((group) => (
                      <FilterChip
                        key={group.key}
                        active={colourFilter === group.key}
                        onClick={() =>
                          setColourFilter((cur) => (cur === group.key ? null : group.key))
                        }
                      >
                        {group.label}
                      </FilterChip>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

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
        {savedLooks.length > 0 && (
          <section className="looks-dock" aria-label="Filter and search lookbook">
            <div className="looks-dock-top">
              <label className="looks-search-pill">
                <Search size={18} aria-hidden="true" />
                <span className="visually-hidden">Search lookbook</span>
                <input
                  type="search"
                  value={lookSearch}
                  onChange={(event) => setLookSearch(event.target.value)}
                  placeholder="Search looks by name, occasion, or piece…"
                />
              </label>

              <div className="looks-quick-filters">
                <div className="looks-quick-left">
                  <button
                    type="button"
                    aria-pressed={lookFavOnly}
                    className={cn('looks-quick-pill', 'is-fav', lookFavOnly && 'is-active')}
                    onClick={() => setLookFavOnly((current) => !current)}
                  >
                    <Star size={16} fill={lookFavOnly ? 'currentColor' : 'none'} aria-hidden="true" />
                    <span>Favourites</span>
                    <span className="looks-quick-count">{favouriteLooksCount}</span>
                  </button>

                  <div className="looks-occasion-wrap" ref={occasionMenuRef}>
                    <button
                      type="button"
                      aria-expanded={occasionMenuOpen}
                      aria-haspopup="listbox"
                      className={cn(
                        'looks-quick-pill',
                        'looks-occasion-trigger',
                        Boolean(occasionFilter) && 'is-active',
                      )}
                      onClick={() => setOccasionMenuOpen((open) => !open)}
                    >
                      <Tag size={16} aria-hidden="true" />
                      <span>{occasionFilter || 'Occasion'}</span>
                      <ChevronDown size={16} className="looks-occasion-chevron" aria-hidden="true" />
                    </button>

                    {occasionMenuOpen && (
                      <div className="looks-occasion-menu" role="listbox" aria-label="Filter by occasion">
                        <button
                          type="button"
                          role="option"
                          aria-selected={!occasionFilter}
                          className={cn('looks-occasion-option', !occasionFilter && 'is-selected')}
                          onClick={() => {
                            setOccasionFilter('')
                            setOccasionMenuOpen(false)
                          }}
                        >
                          <span>All occasions</span>
                          {!occasionFilter && <Check size={14} aria-hidden="true" />}
                        </button>
                        {occasionsAvailable.length === 0 ? (
                          <p className="looks-occasion-empty">No occasion tags yet</p>
                        ) : (
                          occasionsAvailable.map((occasion) => {
                            const selected = occasionFilter === occasion
                            return (
                              <button
                                key={occasion}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                className={cn('looks-occasion-option', selected && 'is-selected')}
                                onClick={() => {
                                  setOccasionFilter(selected ? '' : occasion)
                                  setOccasionMenuOpen(false)
                                }}
                              >
                                <span>{occasion}</span>
                                {selected && <Check size={14} aria-hidden="true" />}
                              </button>
                            )
                          })
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-pressed={lookAssignedOnly}
                    className={cn('looks-quick-pill', 'is-assigned', lookAssignedOnly && 'is-active')}
                    onClick={() => setLookAssignedOnly((current) => !current)}
                  >
                    <CalendarCheck size={16} aria-hidden="true" />
                    <span>Assigned</span>
                    <span className="looks-quick-count looks-assigned-count">{assignedLooksCount}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="looks-collections-rail" role="group" aria-label="Collections">
              <button
                type="button"
                aria-pressed={collectionFilter === 'all'}
                className={cn('looks-collection-pill', collectionFilter === 'all' && 'is-active')}
                onClick={() => setCollectionFilter('all')}
              >
                <span>All looks</span>
                <span className="looks-collection-count">{savedLooks.length}</span>
              </button>

              {collections.map((collection) => {
                const active = collectionFilter === collection.id
                return (
                  <button
                    key={collection.id}
                    type="button"
                    aria-pressed={active}
                    className={cn('looks-collection-pill', active && 'is-active')}
                    onClick={() => setCollectionFilter(active ? 'all' : collection.id)}
                  >
                    <Folder size={15} className="looks-collection-icon" aria-hidden="true" />
                    <span>{collection.name}</span>
                    <span className="looks-collection-count">{collectionCounts.get(collection.id) ?? 0}</span>
                  </button>
                )
              })}

              <button
                type="button"
                className="looks-new-collection-btn"
                onClick={() => setCollectionsOpen(true)}
              >
                <FolderPlus size={15} aria-hidden="true" />
                <span>New collection</span>
              </button>
            </div>
          </section>
        )}

        {savedLooks.length > 0 && (
          <div className="looks-results-bar">
            <div className="looks-results-title">
              <h2>{resultsHeading}</h2>
              <span className="looks-results-count">{visibleLooks.length} saved</span>
            </div>

            <label className="looks-sort-pill">
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span className="visually-hidden">Sort lookbook</span>
              <select
                aria-label="Sort lookbook"
                value={lookSort}
                onChange={(event) => setLookSort(event.target.value as LookSort)}
              >
                <option value="updated">Recently updated</option>
                <option value="name">Name A–Z</option>
                <option value="pieces">Most pieces</option>
                <option value="newest">Newest first</option>
              </select>
            </label>
          </div>
        )}

        {savedLooks.length === 0 ? (
          <EmptyState
            icon={<Layers3 size={28} />}
            eyebrow="Start with an outfit"
            title="No saved looks yet"
            copy="Create your first outfit from your wardrobe, then revisit and reuse it any time."
            action={
              <button type="button" className="button button-primary" onClick={requestNewLook}>
                <Plus size={16} />
                Create your first look
              </button>
            }
          />
        ) : visibleLooks.length === 0 ? (
          <EmptyState
            icon={<Search size={28} />}
            title="No looks match"
            copy="Try a different search, occasion, filter or collection."
            action={
              <button
                type="button"
                className="button button-quiet"
                onClick={() => {
                  setLookSearch('')
                  setOccasionFilter('')
                  setCollectionFilter('all')
                  setLookFavOnly(false)
                  setLookAssignedOnly(false)
                }}
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <div className="looks-grid">
            {visibleLooks.map((look) => {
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
              const collection = look.collectionId
                ? collectionById.get(look.collectionId)
                : undefined
              const occasions = look.occasions ?? []
              const wishlistCount = pieces.filter((piece) => isWishlist(piece.item)).length
              const previewPieces = pieces.slice(0, 4)
              const primaryAssignment = assignments[0]
              const primaryPlace = primaryAssignment
                ? primaryAssignment.day.title || primaryAssignment.day.tripName
                : ''
              const isMenuOpen = openCardMenuId === look.id

              const firstTag = occasions[0] ?? collection?.name ?? null
              const firstTagTone =
                occasions[0]?.toLowerCase().includes('temple') ||
                occasions[0]?.toLowerCase().includes('modest')
                  ? 'is-secondary'
                  : occasions[0]?.toLowerCase().includes('dinner') ||
                      occasions[0]?.toLowerCase().includes('winter')
                    ? 'is-tertiary'
                    : 'is-primary'
              const secondaryTags = occasions[0]
                ? [
                    ...occasions.slice(1, 2),
                    ...(collection && occasions.length < 2 ? [collection.name] : []),
                  ]
                : []

              return (
                <article key={look.id} className="looks-card">
                  <div className="looks-card-top">
                    <div className="looks-card-media">
                      <button
                        type="button"
                        className="looks-card-media-btn"
                        onClick={() => requestEditLook(look)}
                        aria-label={`Open ${look.name}`}
                      >
                        {previewPieces.length > 0 ? (
                          <div
                            className="looks-card-collage"
                            data-count={previewPieces.length}
                          >
                            {previewPieces.map((piece) => (
                              <div
                                key={`${piece.category}-${piece.item.id}`}
                                className="looks-card-collage-tile"
                                style={{ background: CATEGORY_META[piece.item.category].softColor }}
                              >
                                <Photo
                                  src={piece.item.image}
                                  alt={piece.item.name}
                                  fallback={<Shirt size={22} />}
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="looks-card-empty-media">
                            <Shirt size={22} aria-hidden="true" />
                            <span>Pieces removed</span>
                          </div>
                        )}
                      </button>

                      <span className="looks-card-count">
                        {pieces.length} {pieces.length === 1 ? 'piece' : 'pieces'}
                      </span>

                      <button
                        type="button"
                        className={cn('looks-card-fav', look.favourite && 'is-on')}
                        onClick={() => toggleLookFavourite(look)}
                        aria-pressed={Boolean(look.favourite)}
                        aria-label={look.favourite ? 'Remove from favourites' : 'Add to favourites'}
                        title={look.favourite ? 'Remove from favourites' : 'Add to favourites'}
                      >
                        <Star size={18} fill={look.favourite ? 'currentColor' : 'none'} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="looks-card-body">
                      {(firstTag || secondaryTags.length > 0 || wishlistCount > 0) && (
                        <div className="looks-card-tags">
                          {firstTag && (
                            <span className={cn('looks-tag-pill', firstTagTone)}>{firstTag}</span>
                          )}
                          {secondaryTags.map((tag) => (
                            <span key={tag} className="looks-tag-pill is-neutral">
                              {tag}
                            </span>
                          ))}
                          {wishlistCount > 0 && (
                            <span className="looks-tag-pill is-wishlist">
                              <Heart size={11} fill="currentColor" aria-hidden="true" />
                              {wishlistCount} wishlist
                            </span>
                          )}
                        </div>
                      )}

                      <h3 className="looks-card-title">{look.name}</h3>

                      <div className="looks-card-status-block">
                        {primaryAssignment ? (
                          <Link
                            to={`/trip/day/${primaryAssignment.record.dayId}`}
                            className="looks-card-status is-assigned"
                            title={`${primaryAssignment.day.tripName} · Day ${primaryAssignment.day.dayNumber}${primaryPlace ? ` · ${primaryPlace}` : ''}`}
                          >
                            <CheckCircle2 size={15} aria-hidden="true" />
                            <span>
                              Day {primaryAssignment.day.dayNumber}
                              {primaryPlace ? ` · ${primaryPlace}` : ''}
                              {assignments.length > 1 ? ` (+${assignments.length - 1})` : ''}
                            </span>
                          </Link>
                        ) : (
                          <p className="looks-card-status is-ready">
                            <Clock3 size={15} aria-hidden="true" />
                            <span>Ready to assign</span>
                          </p>
                        )}

                        {editedAssignments.length > 0 && pieces.length > 0 && (
                          <button
                            type="button"
                            className="text-link looks-card-propagate"
                            onClick={(event) => {
                              assignTriggerRef.current = event.currentTarget
                              setPropagateTarget(look)
                            }}
                          >
                            Update {editedAssignments.length}{' '}
                            {editedAssignments.length === 1 ? 'assigned day' : 'assigned days'}…
                          </button>
                        )}
                      </div>

                      <div className="looks-card-mobile-row">
                        {primaryAssignment ? (
                          <Link
                            to={`/trip/day/${primaryAssignment.record.dayId}`}
                            className="looks-card-status is-assigned"
                          >
                            <CheckCircle2 size={15} aria-hidden="true" />
                            <span>
                              Day {primaryAssignment.day.dayNumber}
                              {primaryPlace ? ` · ${primaryPlace}` : ''}
                            </span>
                          </Link>
                        ) : (
                          <span className="looks-card-status is-ready">
                            <Clock3 size={15} aria-hidden="true" />
                            <span>Ready to assign</span>
                          </span>
                        )}
                        <button
                          type="button"
                          className="looks-card-open-mobile"
                          onClick={() => requestEditLook(look)}
                        >
                          Open look
                        </button>
                      </div>
                    </div>
                  </div>

                  <footer className="looks-card-foot">
                    <button
                      type="button"
                      className="looks-card-open"
                      onClick={() => requestEditLook(look)}
                    >
                      Open look
                    </button>

                    <div className="looks-card-foot-right">
                      <button
                        type="button"
                        className="looks-card-assign"
                        disabled={pieces.length === 0}
                        onClick={(event) => {
                          assignTriggerRef.current = event.currentTarget
                          setAssignTarget({ id: look.id, name: look.name, picks: look.picks })
                        }}
                      >
                        {primaryAssignment ? (
                          <>
                            <Calendar size={16} aria-hidden="true" />
                            <span>Reassign</span>
                          </>
                        ) : (
                          <>
                            <CalendarCheck size={16} aria-hidden="true" />
                            <span>Assign to day</span>
                          </>
                        )}
                      </button>

                      <div className="looks-card-menu-wrap" data-card-menu>
                        <button
                          type="button"
                          className="looks-card-more-btn"
                          aria-label={`More actions for ${look.name}`}
                          aria-expanded={isMenuOpen}
                          onClick={() =>
                            setOpenCardMenuId((current) => (current === look.id ? null : look.id))
                          }
                        >
                          <MoreHorizontal size={16} aria-hidden="true" />
                        </button>
                        {isMenuOpen && (
                          <div className="looks-card-menu" role="menu">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenCardMenuId(null)
                                requestDuplicateLook(look)
                              }}
                            >
                              <Copy size={14} aria-hidden="true" />
                              <span>Duplicate look</span>
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              className="is-danger"
                              onClick={() => {
                                setOpenCardMenuId(null)
                                setDeleteTarget(look)
                              }}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              <span>Delete look</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </footer>
                </article>
              )
            })}

            <button
              type="button"
              className="looks-compose-card"
              onClick={requestNewLook}
            >
              <span className="looks-compose-icon" aria-hidden="true">
                <Plus size={24} />
              </span>
              <span className="looks-compose-copy">
                <strong>Compose a new look</strong>
                <span>Mix tops, bottoms, layers, and shoes from your closet.</span>
              </span>
            </button>
          </div>
        )}
      </section>
  )

  return (
    <div className="page looks-page">
      <header className="page-header looks-page-header">
        <div className="looks-header-copy">
          <p className="eyebrow">{composerOpen ? 'Lookbook studio' : 'Your lookbook'}</p>
          <h1>{composerOpen ? (editingLookId ? 'Edit look' : 'New look') : 'Lookbook'}</h1>
          <p className="page-subtitle">
            {composerOpen
              ? 'Compose an outfit from your wardrobe, then save it to your lookbook.'
              : 'Create, organise and revisit outfit combinations from your wardrobe.'}
          </p>
        </div>
        <div className="page-header-actions looks-header-actions">
          <button
            type="button"
            className="button button-secondary looks-occasion-btn"
            onClick={() => setOccasionStylingOpen(true)}
          >
            <Sparkles size={18} className="looks-occasion-sparkle" aria-hidden="true" />
            <span className="looks-occasion-label-full">Style for an occasion</span>
            <span className="looks-occasion-label-short">For an occasion</span>
          </button>
          {composerOpen ? (
            <button
              type="button"
              className="button button-secondary"
              onClick={requestCloseComposer}
            >
              <X size={18} aria-hidden="true" />
              Back to lookbook
            </button>
          ) : (
            <button
              ref={newLookRef}
              type="button"
              className="button button-primary looks-new-btn"
              onClick={requestNewLook}
            >
              <Plus size={18} aria-hidden="true" />
              New look
            </button>
          )}
        </div>
      </header>

      {lookbookUndo && (
        <div className="looks-undo" role="status">
          <span>
            {lookbookUndo.kind === 'assign' ? (
              Object.keys(lookbookUndo.previousPicks).length > 0 ? (
                <>
                  Replaced Day {lookbookUndo.dayNumber} {lookbookUndo.role} with “
                  {lookbookUndo.lookName}”.
                </>
              ) : (
                <>
                  Assigned “{lookbookUndo.lookName}” to Day {lookbookUndo.dayNumber}{' '}
                  {lookbookUndo.role}.
                </>
              )
            ) : (
              <>
                Updated {lookbookUndo.updatedCount}{' '}
                {lookbookUndo.updatedCount === 1 ? 'assigned day' : 'assigned days'} to match “
                {lookbookUndo.lookName}”.
              </>
            )}
          </span>
          <button type="button" className="text-link" onClick={handleUndoLookbook}>
            Undo
          </button>
        </div>
      )}

      {composerOpen ? studioSection : lookbookSection}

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
              setComposerOpen(false)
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

      <PropagateLookModal
        open={Boolean(propagateTarget)}
        onClose={() => setPropagateTarget(null)}
        look={propagateTarget}
        onPropagated={(updatedCount, record) => {
          if (propagateTarget) {
            handlePropagated(propagateTarget.name, updatedCount, record)
          }
        }}
      />

      <OccasionStylingModal
        open={occasionStylingOpen}
        onClose={() => setOccasionStylingOpen(false)}
        onUseSuggestion={handleOccasionSuggestion}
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
          } else if (draftGuard.kind === 'close') {
            resetStudio()
            setComposerOpen(false)
          } else if (draftGuard.kind === 'occasion') {
            applyOccasionSuggestion(draftGuard.suggestion, draftGuard.occasion)
            setOccasionStylingOpen(false)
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

      <Modal
        open={collectionsOpen}
        onClose={() => {
          setCollectionsOpen(false)
          setEditingCollection(null)
          setCollectionNameInput('')
          setSheetCollectionInput('')
        }}
        title="Collections"
        kicker="Organise your lookbook"
        size="small"
      >
        <div className="collections-manager">
          <div className="collections-create">
            <input
              type="text"
              value={sheetCollectionInput}
              onChange={(event) => setSheetCollectionInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submitSheetCollection()
              }}
              placeholder="New collection name"
            />
            <button
              type="button"
              className="button button-primary button-small"
              onClick={submitSheetCollection}
              disabled={!sheetCollectionInput.trim()}
            >
              <Plus size={14} />
              Create
            </button>
          </div>

          {collections.length === 0 ? (
            <p className="collections-empty">
              No collections yet — create one to group your looks.
            </p>
          ) : (
            <ul className="collections-list">
              {collections.map((collection) => (
                <li key={collection.id} className="collections-row">
                  {editingCollection?.id === collection.id ? (
                    <>
                      <input
                        type="text"
                        value={collectionNameInput}
                        onChange={(event) => setCollectionNameInput(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') saveCollectionRename()
                          if (event.key === 'Escape') setEditingCollection(null)
                        }}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="button button-secondary button-small"
                        onClick={saveCollectionRename}
                        disabled={!collectionNameInput.trim()}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => setEditingCollection(null)}
                        aria-label="Cancel rename"
                      >
                        <X size={14} />
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="collections-name">
                        <Folder size={14} />
                        {collection.name}
                      </span>
                      <div className="collections-actions">
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => openCollectionEditor(collection)}
                          aria-label={`Rename ${collection.name}`}
                          title="Rename"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => setCollectionDeleteTarget(collection)}
                          aria-label={`Delete ${collection.name}`}
                          title="Delete collection"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(collectionDeleteTarget)}
        title={`Delete “${collectionDeleteTarget?.name ?? ''}”?`}
        message="Looks in this collection stay in your lookbook — they'll just be un-filed."
        confirmLabel="Delete collection"
        tone="danger"
        onClose={() => setCollectionDeleteTarget(null)}
        onConfirm={confirmDeleteCollection}
      />
    </div>
  )
}
