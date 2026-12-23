import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Copy,
  Folder,
  FolderPlus,
  Heart,
  Info,
  Layers3,
  LayoutGrid,
  MoreHorizontal,
  MousePointerClick,
  Pencil,
  Plus,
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
import { PropagateLookModal } from '../components/PropagateLookModal'
import { ConfirmDialog, EmptyState, Modal, Photo } from '../components/ui'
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
import { suggestLookName } from '../lib/lookName'
import { isOwned, isWishlist } from '../lib/ownership'
import { cn } from '../lib/utils'
import { normalizeWardrobeQuery } from '../lib/wardrobeFilter'
import type {
  LookAssignment,
  LookAssignmentResult,
  LookCollection,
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

const CATEGORY_SLOT_NAME: Record<SelectionCategory, string> = {
  tops: 'Top',
  knitwear: 'Knitwear',
  bottoms: 'Bottom',
  skirts: 'Skirt',
  indianDresses: 'Indian',
  westernDresses: 'Western',
  outerwear: 'Layer',
  shoes: 'Shoes',
  accessories: 'Accessory',
}

const CORE_LOOK_SLOTS: Array<{ id: SelectionCategory; label: string }> = [
  { id: 'tops', label: 'Top' },
  { id: 'outerwear', label: 'Layer' },
  { id: 'bottoms', label: 'Bottom' },
  { id: 'shoes', label: 'Shoes' },
]

const LOOK_PRESET_OCCASIONS = ['Brunch', 'Work', 'Dinner', 'Travel']

function ComposerSlotStrip({
  picks,
  itemById,
  activeCategory,
  onSelect,
}: {
  picks: Partial<Record<SelectionCategory, string>>
  itemById: Map<string, WardrobeItem>
  activeCategory: SelectionCategory
  onSelect: (category: SelectionCategory) => void
}) {
  const stripRef = useRef<HTMLDivElement>(null)
  const buttonRefs = useRef(new Map<SelectionCategory, HTMLButtonElement>())
  const pendingFocus = useRef<SelectionCategory | null>(null)
  const total = SELECTION_CATEGORY_ORDER.length

  useEffect(() => {
    const category = pendingFocus.current
    if (!category) return
    pendingFocus.current = null
    buttonRefs.current.get(category)?.focus()
  }, [activeCategory])

  useEffect(() => {
    const strip = stripRef.current
    const button = buttonRefs.current.get(activeCategory)
    if (!strip || !button || strip.scrollWidth <= strip.clientWidth) return
    const stripRect = strip.getBoundingClientRect()
    const buttonRect = button.getBoundingClientRect()
    if (buttonRect.left < stripRect.left || buttonRect.right > stripRect.right) {
      strip.scrollTo({
        left: strip.scrollLeft + (buttonRect.left - stripRect.left) - 8,
        behavior: 'smooth',
      })
    }
  }, [activeCategory])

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
      className="lookedit-slot-strip"
      role="tablist"
      aria-label="Wardrobe categories"
    >
      {SELECTION_CATEGORY_ORDER.map((category, index) => {
        const itemId = picks[category]
        const item = itemId ? itemById.get(itemId) : undefined
        const active = activeCategory === category
        return (
          <button
            key={category}
            ref={(node) => {
              if (node) buttonRefs.current.set(category, node)
              else buttonRefs.current.delete(category)
            }}
            type="button"
            role="tab"
            aria-selected={active}
            data-slot={category}
            tabIndex={active ? 0 : -1}
            aria-label={`${CATEGORY_SHORT_LABEL[category]}${item ? `, ${item.name}` : ', empty'}`}
            className={cn(
              'lookedit-slot-pill',
              Boolean(item) && 'is-filled',
              active && 'is-active',
            )}
            onClick={() => onSelect(category)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {item ? (
              <span className="lookedit-slot-thumb" aria-hidden="true">
                <Photo src={item.image} alt="" fallback={<Shirt size={12} />} />
              </span>
            ) : (
              <span className="lookedit-slot-plus" aria-hidden="true">
                <Plus size={14} />
              </span>
            )}
            <span>{CATEGORY_SHORT_LABEL[category]}</span>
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
  const nameInputRef = useRef<HTMLInputElement>(null)
  const mobileNameInputRef = useRef<HTMLInputElement>(null)
  const nameAutoRef = useRef(true)
  const lastSuggestedNameRef = useRef('')

  const [editingLookId, setEditingLookId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [picks, setPicks] = useState<Partial<Record<SelectionCategory, string>>>({})

  const [activeCategory, setActiveCategory] = useState<SelectionCategory>('tops')
  const [search, setSearch] = useState('')
  const [ownershipFilter, setOwnershipFilter] = useState<WardrobeOwnership | null>(null)
  const [favouritesOnly, setFavouritesOnly] = useState(false)
  const [mobileStudioTab, setMobileStudioTab] = useState<'pick' | 'details'>('pick')
  const [occasionStyleOpen, setOccasionStyleOpen] = useState(false)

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

  const suggestedLookName = useMemo(
    () => suggestLookName(selectedPieces),
    [selectedPieces],
  )

  useEffect(() => {
    const previous = lastSuggestedNameRef.current
    lastSuggestedNameRef.current = suggestedLookName
    if (!composerOpen) return
    setName((current) => {
      if (nameAutoRef.current || !current.trim() || current === previous) {
        nameAutoRef.current = true
        return suggestedLookName
      }
      return current
    })
  }, [suggestedLookName, composerOpen])

  const activeWardrobeCategories = SELECTION_TO_WARDROBE[activeCategory]
  const activeCategoryLabel = (activeWardrobeCategories[0] ?? CATEGORY_SHORT_LABEL[activeCategory]).toLowerCase()
  const categoryItems = useMemo(() => {
    const query = normalizeWardrobeQuery(search)
    return state.wardrobe.filter((item) => {
      if (!activeWardrobeCategories.includes(item.category)) return false
      if (picks[activeCategory] === item.id) return true
      if (ownershipFilter === 'owned' && !isOwned(item)) return false
      if (ownershipFilter === 'wishlist' && !isWishlist(item)) return false
      if (favouritesOnly && !item.favourite) return false
      if (!query) return true
      const haystack = `${item.name} ${item.id} ${item.color} ${item.style}`.toLowerCase()
      return query
        .split(/\s+/)
        .filter(Boolean)
        .every((term) => haystack.includes(term))
    })
  }, [
    state.wardrobe,
    activeWardrobeCategories,
    picks,
    activeCategory,
    search,
    ownershipFilter,
    favouritesOnly,
  ])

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
    nameAutoRef.current = true
    lastSuggestedNameRef.current = ''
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
    setMobileStudioTab('pick')
  }

  // When the composer opens, bring it into view.
  useEffect(() => {
    if (!composerOpen) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [composerOpen])

  const focusStudioName = (delay = 0) => {
    window.setTimeout(() => {
      const target = window.matchMedia('(max-width: 1024px)').matches
        ? mobileNameInputRef.current
        : nameInputRef.current
      target?.focus({ preventScroll: true })
    }, delay)
  }

  const beginNewLook = () => {
    resetStudio()
    setComposerOpen(true)
    setMobileStudioTab('pick')
    focusStudioName(200)
  }

  useEffect(() => {
    const composeParam = searchParams.get('compose')
    const lookParam = searchParams.get('look')
    if (!composeParam && !lookParam) return

    if (composeParam) {
      resetStudio()
      setComposerOpen(true)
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
    nameAutoRef.current = false
    lastSuggestedNameRef.current = ''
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
    setMobileStudioTab('pick')
    setComposerOpen(true)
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
    nameAutoRef.current = false
    lastSuggestedNameRef.current = ''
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
    setMobileStudioTab('pick')
    setComposerOpen(true)
    focusStudioName(200)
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

  const removeDraftPiece = (category: SelectionCategory) => {
    const itemId = picks[category]
    if (!itemId) return
    const item = itemById.get(itemId)
    setSavedNote(null)
    setAnnouncement(`Removed ${item?.name ?? 'piece'} from ${CATEGORY_SHORT_LABEL[category]}.`)
    setPicks((current) => {
      const next = { ...current }
      delete next[category]
      return next
    })
  }

  const focusCategory = (category: SelectionCategory) => {
    setActiveCategory(category)
    setMobileStudioTab('pick')
  }

  const applyOccasionStyle = (occasion: string) => {
    const normalized = normalizeOccasion(occasion)
    const ownedPool = (category: SelectionCategory) =>
      state.wardrobe.filter(
        (item) =>
          SELECTION_TO_WARDROBE[category].includes(item.category) && isOwned(item),
      )
    const preferred = (category: SelectionCategory, matcher: (item: WardrobeItem) => boolean) => {
      const pool = ownedPool(category)
      return pool.find(matcher) ?? pool.find((item) => item.favourite) ?? pool[0]
    }
    const styles = /work|office|meeting/i.test(normalized)
      ? /classic|minimal|smart/i
      : /date|dinner|evening|party/i.test(normalized)
        ? /feminine|boho|classic/i
        : /travel/i.test(normalized)
          ? /casual|classic/i
          : /festival|wedding|ethnic/i.test(normalized)
            ? /ethnic|feminine/i
            : /.*/
    const next: Partial<Record<SelectionCategory, string>> = {}
    const isDressyOccasion = /wedding|festival|ethnic|date|dinner|evening|party/i.test(normalized)
    const indian = isDressyOccasion
      ? preferred('indianDresses', (item) => styles.test(`${item.style} ${item.name}`))
      : undefined
    if (indian) {
      next.indianDresses = indian.id
    } else {
      const top = preferred('tops', (item) => styles.test(`${item.style} ${item.name}`))
      if (top) next.tops = top.id
      const skirtPool = ownedPool('skirts')
      const bottom =
        isDressyOccasion && skirtPool.length > 0
          ? preferred('skirts', (item) => styles.test(`${item.style} ${item.name}`))
          : preferred('bottoms', (item) => styles.test(`${item.style} ${item.name}`))
      if (bottom) next[bottom.category === 'Skirts' ? 'skirts' : 'bottoms'] = bottom.id
    }
    const layer = preferred('outerwear', (item) => styles.test(`${item.style} ${item.name}`))
    if (layer) next.outerwear = layer.id
    const shoes = preferred('shoes', (item) =>
      /travel/i.test(normalized)
        ? item.walking >= 4
        : styles.test(`${item.style} ${item.name}`),
    )
    if (shoes) next.shoes = shoes.id
    setPicks(next)
    setDraftOccasions((current) => uniqueOccasions([...current, normalized]))
    if (!name.trim()) setName(`${normalized} look`)
    nameAutoRef.current = false
    setActiveCategory('tops')
    setMobileStudioTab('pick')
    setOccasionStyleOpen(false)
    setSavedNote(null)
    setAnnouncement(`Styled a ${normalized} look from your wardrobe.`)
  }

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
    return `${unsaved} Opening “${draftGuard.look.name}” will discard ${editingLook ? 'them' : 'it'}.`
  })()

  const draftGuardConfirmLabel = (() => {
    if (!draftGuard) return ''
    if (draftGuard.kind === 'new') return 'Start new look'
    if (draftGuard.kind === 'cancel') return 'Discard changes'
    if (draftGuard.kind === 'close') return 'Discard and close'
    return 'Discard and open'
  })()

  const boardPieces = selectedPieces
  const emptyCoreSlots = CORE_LOOK_SLOTS.filter((slot) => !picks[slot.id]).slice(
    0,
    Math.max(0, 4 - boardPieces.length),
  )
  const hasTopBase = Boolean(picks.tops || picks.indianDresses || picks.westernDresses)
  const hasBottomBase = Boolean(
    picks.bottoms || picks.skirts || picks.indianDresses || picks.westernDresses,
  )
  const lookComplete = hasTopBase && hasBottomBase
  const lookStatus: 'empty' | 'complete' | 'partial' =
    selectedPieces.length === 0 ? 'empty' : lookComplete ? 'complete' : 'partial'
  const harmonyScore =
    selectedPieces.length === 0 ? '—' : lookComplete ? '8.9/10' : '7.5/10'
  const pieceCountLabel = `${selectedPieces.length} ${
    selectedPieces.length === 1 ? 'piece' : 'pieces'
  }`
  const saveLabel = editingLookId ? 'Update look' : 'Save look'
  const composerKicker = editingLookId ? 'Edit look' : 'New look'

  const composerSection = (
    <>
      <header className="lookedit-mobile-bar">
        <button
          type="button"
          className="lookedit-mobile-back"
          onClick={requestCloseComposer}
        >
          <ArrowLeft size={20} aria-hidden="true" />
          <span>Lookbook</span>
        </button>
        <div className="lookedit-mobile-actions">
          <button
            type="button"
            className="lookedit-mobile-ai"
            aria-label="Style for an occasion"
            onClick={() => setOccasionStyleOpen(true)}
          >
            <Sparkles size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={cn('lookedit-mobile-fav', draftFavourite && 'is-on')}
            aria-pressed={draftFavourite}
            aria-label={draftFavourite ? 'Remove from favourites' : 'Mark as favourite'}
            onClick={() => setDraftFavourite((current) => !current)}
          >
            <Star size={19} fill={draftFavourite ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>
      </header>

      <header className="lookedit-topbar">
        <div className="lookedit-topbar-left">
          <button
            type="button"
            className="lookedit-back-btn"
            aria-label="Back to lookbook"
            onClick={requestCloseComposer}
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <div className="lookedit-title-group">
            <div className="lookedit-kicker-row">
              <span className="lookedit-kicker">{composerKicker}</span>
              <span className="lookedit-kicker-sep" aria-hidden="true">
                ·
              </span>
              <span className="lookedit-piece-count">{pieceCountLabel}</span>
            </div>
            <div className="lookedit-name-row">
              <input
                ref={nameInputRef}
                id="look-name-input"
                type="text"
                value={name}
                onChange={(event) => {
                  const value = event.target.value
                  setSavedNote(null)
                  setName(value)
                  nameAutoRef.current = value.trim().length === 0
                }}
                placeholder="Name your new look…"
                aria-label="Look name"
                className="lookedit-name-input"
              />
              <button
                type="button"
                id="favourite-toggle"
                className={cn('lookedit-fav-btn', draftFavourite && 'is-on')}
                aria-pressed={draftFavourite}
                aria-label={draftFavourite ? 'Remove from favourites' : 'Mark as favourite'}
                title={draftFavourite ? 'Remove from favourites' : 'Add to favourites'}
                onClick={() => setDraftFavourite((current) => !current)}
              >
                <Star size={18} fill={draftFavourite ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </div>
            {savedNote && (
              <p className="lookedit-saved-note" role="status">
                {savedNote}
              </p>
            )}
          </div>
        </div>

        <div className="lookedit-actions">
          <button
            type="button"
            className="lookedit-btn-ai"
            onClick={() => setOccasionStyleOpen(true)}
          >
            <Sparkles size={17} aria-hidden="true" />
            <span>Style for an occasion</span>
          </button>
          {!editingLookId && (
            <button
              type="button"
              className="lookedit-btn-assign"
              onClick={(event) => {
                assignTriggerRef.current = event.currentTarget
                handleSaveAndAssign()
              }}
            >
              <Calendar size={17} aria-hidden="true" />
              <span>Save & assign to day</span>
            </button>
          )}
          <button type="button" className="lookedit-btn-save" onClick={handleSave}>
            <Check size={18} aria-hidden="true" />
            <span>{saveLabel}</span>
          </button>
        </div>
      </header>

      <div className="lookedit-body" data-mobile-tab={mobileStudioTab}>
        <div className="lookedit-mobile-title">
          <div className="lookedit-mobile-meta">
            <span className="lookedit-mobile-kicker">
              {composerKicker} · <span>{pieceCountLabel}</span>
            </span>
            {wishlistInDraft > 0 && (
              <span className="lookedit-mobile-wishlist">{wishlistInDraft} wishlist</span>
            )}
          </div>
          <input
            ref={mobileNameInputRef}
            type="text"
            value={name}
            onChange={(event) => {
              const value = event.target.value
              setSavedNote(null)
              setName(value)
              nameAutoRef.current = value.trim().length === 0
            }}
            placeholder="Name your new look…"
            aria-label="Look name"
            className="lookedit-mobile-name"
          />
          {savedNote && (
            <p className="lookedit-saved-note" role="status">
              {savedNote}
            </p>
          )}
        </div>

        <div className="lookedit-left-col">
          <section className="lookedit-lookboard" aria-label="Visual outfit board">
            <div className="lookedit-lookboard-head">
              <div className="lookedit-lookboard-title">
                <LayoutGrid size={18} className="lookedit-lookboard-icon" aria-hidden="true" />
                <h2>Outfit lookboard</h2>
              </div>
              {wishlistInDraft > 0 && (
                <span className="lookedit-wishlist-pill">
                  {wishlistInDraft} wishlist {wishlistInDraft === 1 ? 'piece' : 'pieces'}
                </span>
              )}
            </div>

            <div
              className={cn(
                'lookedit-mannequin-wrap',
                selectedPieces.length === 0 && 'is-empty',
              )}
            >
              <LookMannequin
                pieces={selectedPieces}
                size="studio"
                showIds={false}
                forceFigure
                label="Look on the mannequin"
              />
            </div>

            <div className="lookedit-mannequin-tray" aria-label="Pieces in this look">
              {boardPieces.map(({ category, item }) => (
                <span key={category} className="lookedit-tray-chip">
                  <span className="lookedit-tray-slot">{CATEGORY_SLOT_NAME[category]}</span>
                  <span className="lookedit-tray-name">{item.name}</span>
                  <button
                    type="button"
                    onClick={() => removeDraftPiece(category)}
                    aria-label={`Remove ${item.name}`}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ))}
              {emptyCoreSlots.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  className={cn(
                    'lookedit-tray-add',
                    activeCategory === slot.id && 'is-current',
                  )}
                  onClick={() => focusCategory(slot.id)}
                >
                  <Plus size={12} aria-hidden="true" />
                  <span>Add {slot.label.toLowerCase()}</span>
                </button>
              ))}
            </div>

            <div className={cn('lookedit-compat', `is-${lookStatus}`)}>
              <span className={cn('lookedit-compat-pill', `is-${lookStatus}`)}>
                {lookStatus === 'empty' ? (
                  <MousePointerClick size={16} aria-hidden="true" />
                ) : lookStatus === 'complete' ? (
                  <CheckCircle2 size={16} aria-hidden="true" />
                ) : (
                  <Info size={16} aria-hidden="true" />
                )}
                <span>
                  {lookStatus === 'empty'
                    ? 'Pick your first piece'
                    : lookStatus === 'complete'
                      ? 'Look complete'
                      : 'Add a base piece'}
                </span>
              </span>
              <span className="lookedit-harmony">
                <span className="lookedit-harmony-label">Harmony</span>
                <span className="lookedit-harmony-value">{harmonyScore}</span>
              </span>
            </div>
          </section>

          <div className="lookedit-tabs" role="tablist" aria-label="Studio panels">
            <button
              type="button"
              id="lookedit-tab-pick"
              role="tab"
              aria-selected={mobileStudioTab === 'pick'}
              aria-controls="lookedit-panel-pick"
              className={cn('lookedit-tab', mobileStudioTab === 'pick' && 'is-active')}
              onClick={() => setMobileStudioTab('pick')}
            >
              Pick pieces
            </button>
            <button
              type="button"
              id="lookedit-tab-details"
              role="tab"
              aria-selected={mobileStudioTab === 'details'}
              aria-controls="lookedit-panel-details"
              className={cn('lookedit-tab', mobileStudioTab === 'details' && 'is-active')}
              onClick={() => setMobileStudioTab('details')}
            >
              Look details
            </button>
          </div>

          <section
            className="lookedit-details"
            id="lookedit-panel-details"
            aria-label="Look details"
            role="tabpanel"
            aria-labelledby="lookedit-tab-details"
          >
            <h2 className="lookedit-details-title">Look details</h2>

            <div className="lookedit-details-collection-wrap">
              <div className="lookedit-collection-row">
                <label className="lookedit-field">
                  <span className="lookedit-field-label">Collection</span>
                  <select
                    id="collection-select"
                    className="lookedit-select"
                    value={draftCollectionId ?? ''}
                    onChange={(event) => setDraftCollectionId(event.target.value || null)}
                  >
                    <option value="">
                      {collections.length > 0 ? 'No collection' : 'Everyday'}
                    </option>
                    {collections.map((collection) => (
                      <option key={collection.id} value={collection.id}>
                        {collection.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="lookedit-new-collection-btn"
                  onClick={() => setNewCollectionOpen((current) => !current)}
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>New</span>
                </button>
              </div>

              {newCollectionOpen && (
                <div className="lookedit-new-collection-row">
                  <input
                    type="text"
                    value={newCollectionInput}
                    onChange={(event) => setNewCollectionInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') submitNewCollection()
                    }}
                    placeholder="Collection name…"
                    aria-label="New collection name"
                    autoFocus
                  />
                  <button
                    type="button"
                    className="lookedit-new-collection-add"
                    onClick={submitNewCollection}
                    disabled={!newCollectionInput.trim()}
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    className="lookedit-new-collection-cancel"
                    onClick={() => {
                      setNewCollectionInput('')
                      setNewCollectionOpen(false)
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="lookedit-occasions">
              <span className="lookedit-field-label">Occasions</span>
              {draftOccasions.length > 0 && (
                <div className="lookedit-occasion-chips">
                  {draftOccasions.map((tag) => (
                    <span key={tag} className="lookedit-occasion-chip">
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeOccasion(tag)}
                        aria-label={`Remove ${tag}`}
                      >
                        <X size={12} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="lookedit-occasion-add">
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
                  placeholder="Add occasion…"
                  aria-label="Add occasion"
                />
                <button type="button" onClick={() => addOccasion(occasionInput)}>
                  Add
                </button>
              </div>
              <div className="lookedit-occasion-presets">
                {LOOK_PRESET_OCCASIONS.map((preset, index) => (
                  <button
                    key={preset}
                    type="button"
                    className={cn(
                      'lookedit-preset-chip',
                      index === LOOK_PRESET_OCCASIONS.length - 1 && 'is-desktop-only',
                    )}
                    onClick={() => addOccasion(preset)}
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            <label className="lookedit-field">
              <span className="lookedit-field-label">
                Styling note <span className="lookedit-optional">(optional)</span>
              </span>
              <textarea
                id="styling-note"
                rows={2}
                value={notes}
                onChange={(event) => {
                  setSavedNote(null)
                  setNotes(event.target.value)
                }}
                placeholder="Add a reminder on layering, jewellery, or shoes…"
                className="lookedit-textarea"
              />
            </label>
          </section>
        </div>

        <section
          className="lookedit-picker"
          id="lookedit-panel-pick"
          aria-label="Wardrobe piece picker"
          role="tabpanel"
          aria-labelledby="lookedit-tab-pick"
        >
          <div className="lookedit-slot-section">
            <div className="lookedit-slot-head">
              <p className="lookedit-slot-label">Pick by outfit slot</p>
              <span className="lookedit-slot-hint">Click any piece to add</span>
            </div>
            <ComposerSlotStrip
              picks={picks}
              itemById={itemById}
              activeCategory={activeCategory}
              onSelect={focusCategory}
            />
          </div>

          <div className="lookedit-picker-main">
            <div className="lookedit-picker-head">
              <h2 id="looks-picker-heading">
                {CATEGORY_SHORT_LABEL[activeCategory]}{' '}
                <span>· pick one</span>
              </h2>
              <span className="lookedit-picker-count">
                {categoryItems.length} {categoryItems.length === 1 ? 'piece' : 'pieces'}
              </span>
            </div>

            <div className="lookedit-toolbar">
              <label className="lookedit-search">
                <Search size={18} aria-hidden="true" />
                <span className="visually-hidden">Search wardrobe pieces</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${activeCategoryLabel}…`}
                />
              </label>

              <div className="lookedit-filters" role="group" aria-label="Filter wardrobe pieces">
                <button
                  type="button"
                  aria-pressed={ownershipFilter === 'owned'}
                  className={cn(
                    'lookedit-filter-chip',
                    ownershipFilter === 'owned' && 'is-active',
                  )}
                  onClick={() =>
                    setOwnershipFilter((current) => (current === 'owned' ? null : 'owned'))
                  }
                >
                  Owned
                </button>
                <button
                  type="button"
                  aria-pressed={ownershipFilter === 'wishlist'}
                  className={cn(
                    'lookedit-filter-chip',
                    ownershipFilter === 'wishlist' && 'is-active',
                  )}
                  onClick={() =>
                    setOwnershipFilter((current) => (current === 'wishlist' ? null : 'wishlist'))
                  }
                >
                  Wishlist
                </button>
                <button
                  type="button"
                  aria-pressed={favouritesOnly}
                  className={cn('lookedit-filter-chip', favouritesOnly && 'is-active')}
                  onClick={() => setFavouritesOnly((current) => !current)}
                >
                  Favourites
                </button>
              </div>
            </div>
          </div>

          <div id="looks-picker-panel" className="lookedit-picker-results">
            {categoryItems.length === 0 ? (
              <div className="lookedit-picker-empty">
                No pieces match your current filter.
              </div>
            ) : (
              <div
                className="lookedit-picker-grid"
                role="group"
                aria-labelledby="looks-picker-heading"
              >
                {categoryItems.map((item) => {
                  const isPicked = picks[activeCategory] === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={cn('lookedit-pick-card', isPicked && 'is-selected')}
                      onClick={() => togglePiece(activeCategory, item)}
                      aria-pressed={isPicked}
                    >
                      <div className="lookedit-pick-thumb">
                        <Photo
                          src={item.image}
                          alt={item.name}
                          fallback={<Shirt size={20} />}
                        />
                        {isPicked && (
                          <span className="lookedit-pick-check" aria-hidden="true">
                            <Check size={16} />
                          </span>
                        )}
                        {isWishlist(item) && (
                          <span className="lookedit-pick-wishlist">Wishlist</span>
                        )}
                      </div>
                      <div className="lookedit-pick-meta">
                        <strong>{item.name}</strong>
                        <span className="lookedit-pick-sub">
                          <span>{item.color}</span>
                          <span className="lookedit-pick-style"> · {item.style}</span>
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        <div className="lookedit-mobile-dock">
          <button type="button" className="lookedit-dock-save" onClick={handleSave}>
            <Check size={18} aria-hidden="true" />
            <span>{saveLabel}</span>
          </button>
        </div>
      </div>
    </>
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
    <div className={composerOpen ? 'looks-composer-page' : 'page looks-page'}>
      {composerOpen ? (
        composerSection
      ) : (
        <>
          <header className="page-header looks-page-header">
            <div className="looks-header-copy">
              <p className="eyebrow">Your lookbook</p>
              <h1>Lookbook</h1>
              <p className="page-subtitle">
                Create, organise and revisit outfit combinations from your wardrobe.
              </p>
            </div>
            <div className="page-header-actions looks-header-actions">
              <button
                ref={newLookRef}
                type="button"
                className="button button-primary looks-new-btn"
                onClick={requestNewLook}
              >
                <Plus size={18} aria-hidden="true" />
                New look
              </button>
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

      <Modal
        open={occasionStyleOpen}
        onClose={() => setOccasionStyleOpen(false)}
        title="Style for an occasion"
        kicker="Look studio"
        size="small"
      >
        <div className="lookedit-occasion-modal">
          <p className="lookedit-occasion-modal-copy">
            Pick an occasion and we&rsquo;ll compose a starting look from pieces you own.
          </p>
          <div className="lookedit-occasion-modal-grid">
            {OCCASION_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className="lookedit-occasion-choice"
                onClick={() => applyOccasionStyle(preset)}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  )
}
