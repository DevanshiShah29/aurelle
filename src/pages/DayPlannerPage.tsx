import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CloudSun,
  Flower2,
  Footprints,
  Gem,
  Heart,
  Layers2,
  MapPin,
  Navigation,
  Pencil,
  Plus,
  Search,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Star,
  Wind,
  X,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { DayCopyModal } from '../components/DayCopyModal'
import { DayEditModal } from '../components/DayEditModal'
import { DayLookbookModal } from '../components/DayLookbookModal'
import { ItemFormModal } from '../components/ItemFormModal'
import {
  buildBothLooks,
  OutfitLookCard,
  WeatherIcon,
  type RerollAcceptResult,
} from '../components/OutfitBits'
import { StopPhotoModal, StopPhotosStrip, stopPhotosForDay } from '../components/StopPhotos'
import { StayCard } from '../components/StayCard'
import { ConfirmDialog, EmptyState, FilterChip, OwnershipBadge, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import {
  CATEGORY_META,
  SELECTION_CATEGORY_ORDER,
  SELECTION_SECTIONS,
  SELECTION_TO_WARDROBE,
  WARDROBE_CATEGORIES,
} from '../data/categories'
import {
  COLOUR_GROUPS,
  COLOUR_GROUP_META,
  colourSwatchBackground,
  itemColourGroups,
  type ColourGroupKey,
} from '../data/colourGroups'
import { ROUTE_TRIP_ID, scenesForDay } from '../data/route'
import { stayForDay } from '../data/stays'
import { isWishlist } from '../lib/ownership'
import { selectionCount } from '../lib/outfit'
import { itemRewearDays } from '../lib/packing'
import { findAssignment, roleSelections, samePicks } from '../lib/lookAssignments'
import { SLOT_LABELS, validateSlotAlternative } from '../lib/stylist'
import { useScrollFade } from '../lib/useScrollFade'
import {
  matchesWardrobeFilters,
  normalizeWardrobeQuery,
  SEASON_FILTERS,
  WARMTH_BAND_LABELS,
  type SeasonFilter,
  type WarmthBand,
} from '../lib/wardrobeFilter'
import {
  averageTemperature,
  cn,
  formatDate,
  scrollToId,
  weatherLabel,
} from '../lib/utils'
import type {
  DaySelections,
  LookAssignment,
  LookAssignmentResult,
  SelectionCategory,
  SelectionRole,
  SelectionSectionMeta,
  TripDay,
  WardrobeItem,
  WardrobeOwnership,
} from '../types'

const ADD_LABEL: Record<WardrobeItem['category'], string> = {
  Tops: 'top',
  'Sweaters & knitwear': 'sweater',
  Bottoms: 'bottom piece',
  Skirts: 'skirt',
  'Indian dresses': 'Indian dress',
  'Western dresses': 'Western dress',
  Outerwear: 'layer',
  Shoes: 'pair of shoes',
  Accessories: 'accessory',
}

interface PickerState {
  search: string
  season: SeasonFilter | null
  warmth: WarmthBand | null
  colour: ColourGroupKey | null
  ownership: WardrobeOwnership | null
  favouritesOnly: boolean
  filtersOpen: boolean
}

const EMPTY_PICKER: PickerState = {
  search: '',
  season: null,
  warmth: null,
  colour: null,
  ownership: null,
  favouritesOnly: false,
  filtersOpen: false,
}

interface RerollUndoState {
  dayId: string
  role: SelectionRole
  category: SelectionCategory
  swappedItemId: string
  previousItemId: string
  /** Every other slot at the moment of acceptance. Any difference invalidates undo. */
  otherSelectionsKey: string
}

function selectionsKeyWithoutSlot(
  selections: DaySelections,
  category: SelectionCategory,
  role: SelectionRole,
) {
  const rest: DaySelections = {}
  SELECTION_CATEGORY_ORDER.forEach((key) => {
    const selection = selections[key]
    if (!selection) return
    const copy = { ...selection }
    if (key === category) delete copy[role]
    if (copy.primary || copy.secondary) rest[key] = copy
  })
  return JSON.stringify(rest)
}

function rerollFailureMessage(reason: 'candidate-unavailable' | 'slot-changed' | 'no-change' | 'duplicates-primary') {
  switch (reason) {
    case 'candidate-unavailable':
      return 'That piece is no longer available in your wardrobe, so your look has not changed.'
    case 'slot-changed':
      return 'This slot changed while you were deciding, so the newer choice has been kept.'
    case 'no-change':
      return 'That piece is already selected here, so there is nothing to swap.'
    case 'duplicates-primary':
      return 'Your primary look already uses that piece, so the backup keeps its current choice.'
  }
}

const SECTION_ICONS: Record<SelectionCategory, typeof Shirt> = {
  tops: Shirt,
  knitwear: Layers2,
  bottoms: Layers2,
  skirts: Flower2,
  indianDresses: Sparkles,
  westernDresses: Flower2,
  outerwear: Wind,
  shoes: Footprints,
  accessories: Gem,
}

function isTempleDay(day: TripDay) {
  return /temple|aarti|ashram|spiritual|shrine/i.test(
    `${day.title} ${day.activities.join(' ')} ${day.note}`,
  )
}

function isWalkingDay(day: TripDay) {
  return /sightseeing|walk|market|garden|falls|tour|trek|hike|street/i.test(
    `${day.activities.join(' ')} ${day.note}`,
  )
}

function buildHints(day: TripDay, wardrobe: WardrobeItem[]) {
  const hints: string[] = []
  const temp = averageTemperature(day.weather)
  const temple = isTempleDay(day)
  const walking = isWalkingDay(day)
  const travel = /drive|road trip|check-out|check out|train|flight/i.test(
    `${day.title} ${day.activities.join(' ')}`,
  )

  if (temple) hints.push('Temple day: choose a modest silhouette, easy layers and comfortable shoes.')
  if (temp != null && temp < 12) hints.push('Cold outside — a knit and a warm outer layer will earn their place.')
  if (walking) hints.push('Lots of time on your feet — cushioning comes before a heel today.')
  if (travel) hints.push('A travel day calls for soft pieces that feel good through a long drive.')
  if (/rain|drizzle|shower/i.test(day.weather.condition)) hints.push('Keep a compact umbrella close and favour shoes that handle a little rain.')
  if (
    !temple &&
    wardrobe.some(
      (item) =>
        item.category === 'Skirts' ||
        item.category === 'Indian dresses' ||
        item.category === 'Western dresses',
    )
  ) {
    hints.push('A pretty skirt or dress would photograph beautifully here.')
  }

  return hints.slice(0, 3)
}

function hintStyle(hint: string): { icon: typeof Sparkles; tone: 'weather' | 'walking' | 'scene' | 'travel' } {
  if (/feet|walking|walk/i.test(hint)) return { icon: Footprints, tone: 'walking' }
  if (/temple|modest/i.test(hint)) return { icon: Flower2, tone: 'scene' }
  if (/cold|rain|umbrella|knit|warm/i.test(hint)) return { icon: CloudSun, tone: 'weather' }
  if (/travel|drive/i.test(hint)) return { icon: Navigation, tone: 'travel' }
  return { icon: Sparkles, tone: 'scene' }
}

function suggestionReason(item: WardrobeItem, day: TripDay) {
  const temp = averageTemperature(day.weather)
  const temple = isTempleDay(day)
  const text = `${item.name} ${item.style} ${item.notes}`.toLowerCase()
  const modest = /modest|long|midi|maxi|full[- ]?sleeve|covered|kurta|jeans|trouser|palazzo|shawl|wrap/.test(text)

  if (temple && modest) return 'Temple-friendly'
  if (temp != null && temp < 12 && ['Sweaters & knitwear', 'Outerwear'].includes(item.category) && item.warmth >= 4) {
    return 'Cold-weather layer'
  }
  if (isWalkingDay(day) && item.category === 'Shoes' && item.walking >= 4) return 'Walk-friendly'
  if (item.category === 'Indian dresses') {
    return temple ? 'Temple-friendly' : 'Lovely for today'
  }
  if (item.category === 'Western dresses' || item.category === 'Skirts') {
    return temple ? null : 'Lovely for today'
  }
  if (temp != null && temp >= 22 && item.category === 'Tops' && item.warmth <= 2) return 'Light & breezy'
  if (/drive|road trip|check-out/i.test(`${day.title} ${day.activities.join(' ')}`) && item.comfort >= 4) {
    return 'Travel comfort'
  }
  if (/feminine|romantic|boho|elegant|chic|pretty/i.test(item.style)) return 'Fits your style'
  return null
}

function isSectionRelevant(section: SelectionSectionMeta, day: TripDay) {
  const temp = averageTemperature(day.weather)
  if (section.key === 'outerwear') return temp == null || temp < 18
  if (section.key === 'indianDresses') return true
  if (section.key === 'skirts' || section.key === 'westernDresses') return !isTempleDay(day)
  if (section.key === 'accessories') return true
  return true
}

function ItemSelectionCard({
  item,
  day,
  primary,
  secondary,
  rewearDays,
  onSelect,
  onToggleFavourite,
}: {
  item: WardrobeItem
  day: TripDay
  primary: boolean
  secondary: boolean
  rewearDays?: number[]
  onSelect: (role: 'primary' | 'secondary') => void
  onToggleFavourite: () => void
}) {
  const meta = CATEGORY_META[item.category]
  const reason = suggestionReason(item, day)

  return (
    <article
      className={cn('selection-item-card', primary && 'is-primary', secondary && 'is-secondary', primary && secondary && 'is-both')}
    >
      <div className="selection-item-photo">
        <Photo
          src={item.image}
          alt={item.name}
          className="selection-photo-img"
          fallback={<Shirt size={30} />}
        />
        <span className="item-id-badge" style={{ color: meta.textColor, background: meta.softColor }}>
          {item.id}
        </span>
        <div className="selection-flag-stack">
          {primary && <span className="selection-flag flag-primary">P · Primary</span>}
          {secondary && <span className="selection-flag flag-secondary">B · Backup</span>}
        </div>
        {reason && <span className="suggestion-ribbon">{reason}</span>}
        {isWishlist(item) && (
          <OwnershipBadge compact className="selection-ownership-badge" />
        )}
      </div>
      <div className="selection-item-body">
        <div className="selection-item-title">
          <div className="selection-item-title-row">
            <h3>{item.name}</h3>
            <button
              type="button"
              className={cn('favourite-toggle', item.favourite && 'is-on')}
              aria-pressed={Boolean(item.favourite)}
              aria-label={item.favourite ? 'Remove from favourites' : 'Add to favourites'}
              title={item.favourite ? 'Remove from favourites' : 'Add to favourites'}
              onClick={onToggleFavourite}
            >
              <Star size={15} fill={item.favourite ? 'currentColor' : 'none'} />
            </button>
          </div>
          <span className="selection-item-meta">
            <i style={{ background: colourSwatchBackground(item.color, meta.color) }} />
            {item.color || 'Colour not set'} · {item.style || 'Personal'}
          </span>
          {rewearDays && rewearDays.length > 0 && (
            <span className="selection-rewear-pill" title={`Also planned on Day ${rewearDays.join(', ')}`}>
              Also on {rewearDays.length === 1 ? `Day ${rewearDays[0]}` : `Days ${rewearDays.join(', ')}`}
            </span>
          )}
        </div>
        <div className="selection-roles">
          <button
            type="button"
            className={cn('role-button role-primary', primary && 'is-on')}
            aria-pressed={primary}
            onClick={() => onSelect('primary')}
            title={primary ? 'Remove from primary look' : 'Add to primary look'}
          >
            <span className="role-letter">P</span>
            <span>Primary</span>
          </button>
          <button
            type="button"
            className={cn('role-button role-secondary', secondary && 'is-on')}
            aria-pressed={secondary}
            onClick={() => onSelect('secondary')}
            title={secondary ? 'Remove from backup look' : 'Add to backup look'}
          >
            <span className="role-letter">B</span>
            <span>Backup</span>
          </button>
        </div>
      </div>
    </article>
  )
}

export function DayPlannerPage() {
  const { dayId } = useParams()
  const {
    state,
    activeTrip,
    setSelection,
    clearRoleSelections,
    undoCopyDayLook,
    undoLookAssignment,
    updateItem,
    createLook,
    notify,
  } = useWardrobe()
  const [editDayOpen, setEditDayOpen] = useState(false)
  const [addItemOpen, setAddItemOpen] = useState(false)
  const [addCategory, setAddCategory] = useState<WardrobeItem['category']>('Tops')
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(
    () => new Set(SELECTION_SECTIONS.map((section) => section.key)),
  )
  const [pickerDayId, setPickerDayId] = useState(dayId)
  const [picker, setPicker] = useState<PickerState>(EMPTY_PICKER)
  const [announcedResult, setAnnouncedResult] = useState<string | null>(null)
  const [rerollDayId, setRerollDayId] = useState(dayId)
  const [rerollTarget, setRerollTarget] = useState<{
    role: SelectionRole
    category: SelectionCategory
  } | null>(null)
  const [rerollUndo, setRerollUndo] = useState<RerollUndoState | null>(null)
  const [captureTarget, setCaptureTarget] = useState<{
    role: SelectionRole
    picks: Partial<Record<SelectionCategory, string>>
    duplicateName: string
  } | null>(null)
  const captureLock = useRef(false)
  const [stopModal, setStopModal] = useState<{ sceneNumber: number; imageIndex: number } | null>(null)
  const [toolbarStopsOpen, setToolbarStopsOpen] = useState(false)
  const [lookbookModalRole, setLookbookModalRole] = useState<SelectionRole | null>(null)
  const [copyModalRole, setCopyModalRole] = useState<SelectionRole | null>(null)
  const [copyUndo, setCopyUndo] = useState<{
    dayId: string
    targetRole: SelectionRole
    sourceDayNumber: number
    sourceRole: SelectionRole
    appliedPicks: Partial<Record<SelectionCategory, string>>
    previousPicks: Partial<Record<SelectionCategory, string>>
  } | null>(null)
  const [lookbookUndo, setLookbookUndo] = useState<{
    dayId: string
    role: SelectionRole
    lookName: string
    recordId: string
    appliedPicks: Partial<Record<SelectionCategory, string>>
    previousPicks: Partial<Record<SelectionCategory, string>>
    previousRecord: LookAssignment | null
  } | null>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const categoryJump = useScrollFade<HTMLDivElement>()

  // Picker and reroll state belong to one day. Reset both when the planner
  // moves to another day without waiting for an effect, so the new day never
  // flashes stale results, filters or an open swap tray.
  if (pickerDayId !== dayId) {
    setPickerDayId(dayId)
    setPicker(EMPTY_PICKER)
  }
  if (rerollDayId !== dayId) {
    setRerollDayId(dayId)
    setCollapsedSections(new Set(SELECTION_SECTIONS.map((section) => section.key)))
    setRerollTarget(null)
    setRerollUndo(null)
    setStopModal(null)
    setToolbarStopsOpen(false)
    setLookbookModalRole(null)
    setLookbookUndo(null)
    setCopyModalRole(null)
    setCopyUndo(null)
  }
  const activePicker = pickerDayId === dayId ? picker : EMPTY_PICKER
  const query = normalizeWardrobeQuery(activePicker.search)
  const searching = query.length > 0
  const activeFilterCount =
    (activePicker.season ? 1 : 0) +
    (activePicker.warmth ? 1 : 0) +
    (activePicker.colour ? 1 : 0) +
    (activePicker.ownership ? 1 : 0) +
    (activePicker.favouritesOnly ? 1 : 0)
  const filtering = searching || activeFilterCount > 0
  const filterLabels = [
    activePicker.season,
    activePicker.warmth ? WARMTH_BAND_LABELS[activePicker.warmth] : null,
    activePicker.colour ? COLOUR_GROUP_META[activePicker.colour].label : null,
    activePicker.ownership === 'owned'
      ? 'I own this'
      : activePicker.ownership === 'wishlist'
        ? 'Wishlist'
        : null,
    activePicker.favouritesOnly ? 'Favourites' : null,
  ].filter(Boolean)

  const pickerColourGroups = useMemo(() => {
    const present = new Set<ColourGroupKey>()
    state.wardrobe.forEach((item) => {
      itemColourGroups(item).forEach((group) => present.add(group))
      if (!item.color.trim()) present.add('other')
    })
    return COLOUR_GROUPS.filter((group) => present.has(group.key))
  }, [state.wardrobe])

  const updatePicker = <K extends keyof PickerState>(key: K, value: PickerState[K]) => {
    setPicker((current) => ({ ...current, [key]: value }))
  }

  const day = activeTrip?.days.find((entry) => entry.id === dayId) ?? null
  const daySelections = day ? state.selections[day.id] : undefined

  const rewearByItemId = useMemo(
    () => (activeTrip && day ? itemRewearDays(activeTrip, state.selections, day.id) : new Map<string, number[]>()),
    [activeTrip, state.selections, day],
  )

  useEffect(() => {
    if (!lookbookUndo) return
    if (!day || lookbookUndo.dayId !== day.id) {
      setLookbookUndo(null)
      return
    }
    const record = findAssignment(
      state.lookAssignments ?? [],
      lookbookUndo.dayId,
      lookbookUndo.role,
    )
    const currentPicks = roleSelections(state.selections[lookbookUndo.dayId], lookbookUndo.role)
    if (
      !record ||
      record.id !== lookbookUndo.recordId ||
      !samePicks(currentPicks, lookbookUndo.appliedPicks)
    ) {
      setLookbookUndo(null)
    }
  }, [day, state.lookAssignments, state.selections, lookbookUndo])

  const selectedIds = useMemo(() => {
    const ids = new Set<string>()
    if (!daySelections) return ids
    Object.values(daySelections).forEach((selection) => {
      if (!selection) return
      if (selection.primary) ids.add(selection.primary)
      if (selection.secondary) ids.add(selection.secondary)
    })
    return ids
  }, [daySelections])

  const looks = useMemo(() => {
    if (!day) return null
    return buildBothLooks(day, daySelections, state.wardrobe, state.preferences)
  }, [day, daySelections, state.wardrobe, state.preferences])

  const rerollScenes = useMemo(
    () =>
      activeTrip?.id === ROUTE_TRIP_ID && day ? scenesForDay(day.dayNumber) : [],
    [activeTrip?.id, day?.dayNumber],
  )

  const stopPhotos = useMemo(
    () => (day ? stopPhotosForDay(activeTrip?.id, day.dayNumber, state.sightImages) : []),
    [activeTrip?.id, day?.dayNumber, state.sightImages],
  )

  const dayStay = useMemo(
    () => (day ? stayForDay(activeTrip?.id, day.dayNumber, state.stays) : null),
    [activeTrip?.id, day?.dayNumber, state.stays],
  )

  useEffect(() => {
    if (!rerollTarget) return
    const look = rerollTarget.role === 'primary' ? looks?.primary : looks?.secondary
    if (!look?.pieces.some((piece) => piece.category === rerollTarget.category)) {
      setRerollTarget(null)
    }
  }, [looks, rerollTarget])

  // Undo is valid for one level only, and only while the acceptance is still
  // the newest change. Another slot, the target slot, the day or the wardrobe
  // can all make it unsafe; drop it rather than restoring over a newer choice.
  useEffect(() => {
    if (!rerollUndo) return
    if (!day || rerollUndo.dayId !== day.id) {
      setRerollUndo(null)
      return
    }
    const currentId = daySelections?.[rerollUndo.category]?.[rerollUndo.role]
    if (currentId !== rerollUndo.swappedItemId) {
      setRerollUndo(null)
      return
    }
    const previousItem = state.wardrobe.find((item) => item.id === rerollUndo.previousItemId)
    if (
      !previousItem ||
      !SELECTION_TO_WARDROBE[rerollUndo.category].includes(previousItem.category)
    ) {
      setRerollUndo(null)
      return
    }
    if (
      selectionsKeyWithoutSlot(daySelections ?? {}, rerollUndo.category, rerollUndo.role) !==
      rerollUndo.otherSelectionsKey
    ) {
      setRerollUndo(null)
    }
  }, [day, daySelections, rerollUndo, state.wardrobe])

  const primaryCount = selectionCount(daySelections, 'primary')
  const secondaryCount = selectionCount(daySelections, 'secondary')

  const visibleSections = SELECTION_SECTIONS.map((section) => {
    const visibleBlocks = section.blocks
      .map((block) => {
        const items = state.wardrobe
          .filter((item) => item.category === block.category)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        // Selections always bypass search and filters: a piece that is already
        // chosen must stay visible so it can be removed.
        const visibleItems = filtering
          ? items.filter(
              (item) =>
                selectedIds.has(item.id) ||
                matchesWardrobeFilters(item, {
                  query,
                  season: activePicker.season,
                  warmth: activePicker.warmth,
                  colour: activePicker.colour,
                  ownership: activePicker.ownership,
                  favouritesOnly: activePicker.favouritesOnly,
                }),
            )
          : items
        return { block, items: visibleItems }
      })
      .filter((entry) => entry.items.length > 0)

    const selectedPrimary = section.blocks.reduce(
      (count, block) => count + (daySelections?.[block.key]?.primary ? 1 : 0),
      0,
    )
    const selectedSecondary = section.blocks.reduce(
      (count, block) => count + (daySelections?.[block.key]?.secondary ? 1 : 0),
      0,
    )

    return { section, visibleBlocks, selectedPrimary, selectedSecondary }
  }).filter((entry) => entry.visibleBlocks.length > 0)

  const displayedCount = visibleSections.reduce(
    (total, entry) =>
      total + entry.visibleBlocks.reduce((sum, block) => sum + block.items.length, 0),
    0,
  )

  useEffect(() => {
    if (!filtering) {
      setAnnouncedResult(null)
      return
    }
    const total = state.wardrobe.length
    const timer = window.setTimeout(() => {
      setAnnouncedResult(
        `Showing ${displayedCount} of ${total} ${total === 1 ? 'piece' : 'pieces'}`,
      )
    }, 600)
    return () => window.clearTimeout(timer)
  }, [filtering, displayedCount, state.wardrobe.length])

  if (!activeTrip || !day || !looks) {
    return (
      <div className="page">
        <EmptyState
          icon={<CalendarDays size={34} strokeWidth={1.2} />}
          eyebrow="Day not found"
          title="This day has wandered off"
          copy="Head back to the itinerary and choose a day to style."
          action={
            <Link to="/trip" className="button button-primary">
              Back to the trip
            </Link>
          }
        />
      </div>
    )
  }

  const missingCategories = WARDROBE_CATEGORIES.filter(
    (category) => !state.wardrobe.some((item) => item.category === category),
  )
  const hints = buildHints(day, state.wardrobe)
  const tempAverage = averageTemperature(day.weather)

  const rerollUndoFor = (role: SelectionRole) => {
    if (!rerollUndo || rerollUndo.role !== role || rerollUndo.dayId !== day.id) return undefined
    const currentId = daySelections?.[rerollUndo.category]?.[rerollUndo.role]
    if (currentId !== rerollUndo.swappedItemId) return undefined
    const previousItem = state.wardrobe.find((item) => item.id === rerollUndo.previousItemId)
    const swappedItem = state.wardrobe.find((item) => item.id === rerollUndo.swappedItemId)
    if (
      !previousItem ||
      !swappedItem ||
      !SELECTION_TO_WARDROBE[rerollUndo.category].includes(previousItem.category)
    ) {
      return undefined
    }
    return {
      category: rerollUndo.category,
      swappedItemName: swappedItem.name,
      previousItemName: previousItem.name,
      onUndo: undoReroll,
    }
  }

  const scrollToSelections = () => scrollToId('choose-pieces')

  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const jumpToSection = (key: string) => {
    if (!filtering && collapsedSections.has(key)) {
      setCollapsedSections((prev) => {
        const next = new Set(prev)
        next.delete(key)
        return next
      })
      // Let the section re-render before scrolling to it.
      window.setTimeout(() => scrollToId(`pick-${key}`), 0)
      return
    }
    scrollToId(`pick-${key}`)
  }

  const clearSearch = () => {
    updatePicker('search', '')
    searchInput.current?.focus()
  }

  const clearFilters = () => {
    setPicker((current) => ({
      ...current,
      season: null,
      warmth: null,
      colour: null,
      ownership: null,
      favouritesOnly: false,
    }))
  }

  const clearAll = () => {
    setPicker((current) => ({ ...EMPTY_PICKER, filtersOpen: current.filtersOpen }))
    searchInput.current?.focus()
  }

  const toggleFavourite = (item: WardrobeItem) => {
    updateItem({ ...item, favourite: !item.favourite })
  }

  const openReroll = (role: SelectionRole, category: SelectionCategory) => {
    setRerollTarget((current) =>
      current?.role === role && current.category === category ? null : { role, category },
    )
  }

  const closeReroll = () => setRerollTarget(null)

  const acceptReroll = (
    role: SelectionRole,
    category: SelectionCategory,
    candidateId: string,
    expectedCurrentId: string,
  ): RerollAcceptResult => {
    if (!day) {
      return { ok: false, message: 'This day is no longer available, so your look has not changed.' }
    }

    const currentSelections = state.selections[day.id] ?? {}
    // Re-check against the live state at the click, not the preview snapshot.
    const validation = validateSlotAlternative({
      wardrobe: state.wardrobe,
      category,
      role,
      selections: currentSelections,
      candidateId,
      expectedCurrentId,
    })
    if (!validation.ok) {
      return { ok: false, message: rerollFailureMessage(validation.reason) }
    }

    const previousItemId = currentSelections[category]?.[role] ?? ''
    setSelection(day.id, category, role, validation.item.id)
    setRerollUndo({
      dayId: day.id,
      role,
      category,
      swappedItemId: validation.item.id,
      previousItemId,
      otherSelectionsKey: selectionsKeyWithoutSlot(currentSelections, category, role),
    })

    const roleLabel = role === 'primary' ? 'Primary' : 'Backup'
    notify(
      `${roleLabel} ${SLOT_LABELS[category].toLowerCase()} swapped to ${validation.item.name} (${validation.item.id})`,
    )
    return { ok: true }
  }

  const undoReroll = () => {
    if (!rerollUndo || !day || rerollUndo.dayId !== day.id) {
      setRerollUndo(null)
      return
    }
    const currentId = state.selections[day.id]?.[rerollUndo.category]?.[rerollUndo.role]
    if (currentId !== rerollUndo.swappedItemId) {
      setRerollUndo(null)
      return
    }
    const previousItem = state.wardrobe.find((item) => item.id === rerollUndo.previousItemId)
    if (
      !previousItem ||
      !SELECTION_TO_WARDROBE[rerollUndo.category].includes(previousItem.category)
    ) {
      setRerollUndo(null)
      notify('The previous piece is no longer available in this slot')
      return
    }

    setSelection(day.id, rerollUndo.category, rerollUndo.role, previousItem.id)
    setRerollUndo(null)
    const roleLabel = rerollUndo.role === 'primary' ? 'Primary' : 'Backup'
    notify(
      `${roleLabel} ${SLOT_LABELS[rerollUndo.category].toLowerCase()} restored to ${previousItem.name} (${previousItem.id})`,
    )
  }

  const openAdd = (category: WardrobeItem['category'] = 'Tops') => {
    setAddCategory(category)
    setAddItemOpen(true)
  }

  const saveCapture = (
    role: SelectionRole,
    picks: Partial<Record<SelectionCategory, string>>,
  ) => {
    if (captureLock.current) return
    captureLock.current = true
    const created = createLook({
      name: `Day ${day.dayNumber} · ${day.title}`,
      notes: '',
      picks,
    })
    notify(`Saved “${created.name}” to your lookbook.`)
    // Guard against an accidental double click, not against intentional duplicates.
    window.setTimeout(() => {
      captureLock.current = false
    }, 800)
  }

  const captureLook = (role: SelectionRole) => {
    if (captureLock.current) return
    const picks = roleSelections(daySelections ?? {}, role)
    if (Object.keys(picks).length === 0) return
    const duplicate = (state.looks ?? []).find((look) => samePicks(look.picks, picks))
    if (duplicate) {
      setCaptureTarget({ role, picks, duplicateName: duplicate.name })
      return
    }
    saveCapture(role, picks)
  }

  const clearRole = (role: 'primary' | 'secondary') => {
    clearRoleSelections(day.id, role)
    notify(`Cleared the ${role === 'primary' ? 'primary' : 'backup'} look`)
  }

  const handleLookbookApplied = (
    role: SelectionRole,
    lookName: string,
    picks: Partial<Record<SelectionCategory, string>>,
    result: LookAssignmentResult,
  ) => {
    setCopyUndo(null)
    setLookbookUndo({
      dayId: day.id,
      role,
      lookName,
      recordId: result.record.id,
      appliedPicks: { ...picks },
      previousPicks: result.previousPicks,
      previousRecord: result.previousRecord,
    })
  }

  const handleCopiedDay = (info: {
    targetRole: SelectionRole
    sourceDayNumber: number
    sourceRole: SelectionRole
    appliedPicks: Partial<Record<SelectionCategory, string>>
    previousPicks: Partial<Record<SelectionCategory, string>>
  }) => {
    setLookbookUndo(null)
    setRerollUndo(null)
    setCopyUndo({
      dayId: day.id,
      ...info,
    })
  }

  useEffect(() => {
    if (!copyUndo) return
    if (!day || copyUndo.dayId !== day.id) {
      setCopyUndo(null)
      return
    }
    const currentPicks = roleSelections(state.selections[copyUndo.dayId], copyUndo.targetRole)
    if (!samePicks(currentPicks, copyUndo.appliedPicks)) {
      setCopyUndo(null)
    }
  }, [day, state.selections, copyUndo])

  const handleUndoCopyDay = async () => {
    const undo = copyUndo
    if (!undo) return
    const restored = await undoCopyDayLook(
      undo.dayId,
      undo.targetRole,
      undo.appliedPicks,
      undo.previousPicks,
    )
    setCopyUndo(null)
    if (!restored) {
      notify('That look changed — undo is no longer available.')
      return
    }
    notify('Restored the previous look.')
  }

  const handleUndoLookbook = async () => {
    const undo = lookbookUndo
    if (!undo) return
    const restored = await undoLookAssignment(
      undo.dayId,
      undo.role,
      undo.recordId,
      undo.appliedPicks,
      undo.previousPicks,
      undo.previousRecord,
    )
    setLookbookUndo(null)
    if (!restored) {
      notify('That look changed — undo is no longer available.')
      return
    }
    notify('Restored the previous look.')
  }

  const dayIndex = activeTrip.days.findIndex((entry) => entry.id === day.id)
  const prevDay = dayIndex > 0 ? activeTrip.days[dayIndex - 1] : null
  const nextDay =
    dayIndex >= 0 && dayIndex < activeTrip.days.length - 1
      ? activeTrip.days[dayIndex + 1]
      : null

  return (
    <div className="page day-planner-page">
      <div className="day-breadcrumb">
        <Link to="/trip">
          <ArrowLeft size={15} />
          Back to itinerary
        </Link>
        <span>Day {day.dayNumber} of {activeTrip.days.length}</span>
      </div>

      <section className="day-hero">
        <div className="day-hero-main">
          <div className="day-hero-topline">
            <span className="day-number-badge">Day {String(day.dayNumber).padStart(2, '0')}</span>
            <span className="day-date-label">
              <CalendarDays size={14} />
              {formatDate(day.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
          <h1>{day.title}</h1>
          <p className="day-destination">
            <MapPin size={16} />
            {day.destination || 'Destination not added yet'}
          </p>

          {(day.distanceKm != null || day.travelTime) && (
            <p className="day-travel-meta">
              {day.distanceKm != null && (
                <span>
                  <Navigation size={13} />
                  {day.distanceKm} km
                </span>
              )}
              {day.travelTime && <span>{day.travelTime}</span>}
            </p>
          )}

          <div className="day-hero-actions">
            <button type="button" className="button button-quiet button-small" onClick={() => setEditDayOpen(true)}>
              <Pencil size={14} />
              Edit day details
            </button>
            {state.wardrobe.length > 0 && (
              <button type="button" className="text-link" onClick={scrollToSelections}>
                Choose your pieces
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="day-weather-panel">
          <div className="day-weather-top">
            <span className="day-weather-icon">
              <WeatherIcon condition={day.weather.condition} size={26} />
            </span>
            <div>
              <p className="eyebrow">{day.weather.condition || 'Weather'}</p>
              <strong>{weatherLabel(day)}</strong>
            </div>
          </div>
          <p className="day-weather-note">
            {day.weather.note || 'Add a quick forecast to make the styling ratings more useful.'}
          </p>
          <div className="day-weather-stats">
            <span>
              <Sparkles size={13} />
              {tempAverage != null
                ? tempAverage < 10
                  ? 'Bundle-up weather'
                  : tempAverage < 16
                    ? 'Layer-friendly'
                    : 'Light layers'
                : 'Forecast pending'}
            </span>
          </div>
        </div>
      </section>

      {stopPhotos.length > 0 && (
        <section className="day-stops-section" aria-labelledby="day-stops-title">
          <div className="day-stops-head">
            <span className="day-context-label" id="day-stops-title">
              Stops ({stopPhotos.length})
            </span>
            <span className="day-stops-hint">Tap a stop for photos &amp; style notes</span>
          </div>
          <StopPhotosStrip
            stops={stopPhotos}
            onOpenModal={(sceneNumber, imageIndex) => setStopModal({ sceneNumber, imageIndex })}
          />
        </section>
      )}

      {dayStay && <StayCard entry={dayStay} dayTitle={day.title} />}

      {(day.activities.length > 0 || day.places.length > 0 || day.note) && (
        <section className="day-context" aria-label="Day context">
          <div className="day-context-grid">
            {day.activities.length > 0 && (
              <div className="day-context-block">
                <span className="day-context-label">Activities</span>
                <div className="day-activity-list">
                  {day.activities.map((activity) => (
                    <span key={activity} className="activity-pill">{activity}</span>
                  ))}
                </div>
              </div>
            )}
            {day.places.length > 0 && (
              <div className="day-context-block">
                <span className="day-context-label">On the list</span>
                <p className="day-context-places">{day.places.join(' · ')}</p>
              </div>
            )}
          </div>
          {day.note && <p className="day-context-note">{day.note}</p>}
        </section>
      )}

      {hints.length > 0 && (
        <div className="day-hints">
          {hints.map((hint) => {
            const { icon: HintIcon, tone } = hintStyle(hint)
            return (
              <span key={hint} className={`is-${tone}`}>
                <HintIcon size={13} />
                {hint}
              </span>
            )
          })}
        </div>
      )}

      <section className="look-board-section" id="look-board">
        <div className="section-heading look-board-heading">
          <div>
            <p className="eyebrow">Two ways to wear it</p>
            <h2>Today's looks</h2>
          </div>
          <div className="look-board-side">
            <p className="section-aside">
              Primary and backup are fully independent — choose the same piece in both if you love it.
            </p>
            {(primaryCount > 0 || secondaryCount > 0) && (
              <div className="look-board-actions">
                {primaryCount > 0 && (
                  <button type="button" className="text-link" onClick={() => clearRole('primary')}>
                    Clear primary look
                  </button>
                )}
                {secondaryCount > 0 && (
                  <button type="button" className="text-link" onClick={() => clearRole('secondary')}>
                    Clear backup look
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {lookbookUndo && (
          <div className="looks-undo" role="status">
            <span>
              {Object.keys(lookbookUndo.previousPicks).length > 0 ? (
                <>
                  Replaced {lookbookUndo.role === 'primary' ? 'primary' : 'backup'} look with “
                  {lookbookUndo.lookName}”.
                </>
              ) : (
                <>
                  Applied “{lookbookUndo.lookName}” to{' '}
                  {lookbookUndo.role === 'primary' ? 'primary' : 'backup'} look.
                </>
              )}
            </span>
            <button type="button" className="text-link" onClick={() => void handleUndoLookbook()}>
              Undo
            </button>
          </div>
        )}

        {copyUndo && (
          <div className="looks-undo" role="status">
            <span>
              Copied Day {copyUndo.sourceDayNumber} (
              {copyUndo.sourceRole === 'primary' ? 'Primary' : 'Backup'}) to{' '}
              {copyUndo.targetRole === 'primary' ? 'Primary' : 'Backup'} look.
            </span>
            <button type="button" className="text-link" onClick={() => void handleUndoCopyDay()}>
              Undo
            </button>
          </div>
        )}

        <div className="look-board">
          <OutfitLookCard
            look={looks.primary}
            day={day}
            onJumpToSelections={scrollToSelections}
            onCapture={() => captureLook('primary')}
            onApplyLookbook={() => setLookbookModalRole('primary')}
            onCopyFromDay={() => setCopyModalRole('primary')}
            reroll={{
              openCategory: rerollTarget?.role === 'primary' ? rerollTarget.category : null,
              wardrobe: state.wardrobe,
              selections: daySelections ?? {},
              preferences: state.preferences,
              scenes: rerollScenes,
              onOpen: (category) => openReroll('primary', category),
              onClose: closeReroll,
              onAccept: (category, candidateId, expectedCurrentId) =>
                acceptReroll('primary', category, candidateId, expectedCurrentId),
              undo: rerollUndoFor('primary'),
            }}
          />
          <OutfitLookCard
            look={looks.secondary}
            day={day}
            onJumpToSelections={scrollToSelections}
            onCapture={() => captureLook('secondary')}
            onApplyLookbook={() => setLookbookModalRole('secondary')}
            onCopyFromDay={() => setCopyModalRole('secondary')}
            reroll={{
              openCategory: rerollTarget?.role === 'secondary' ? rerollTarget.category : null,
              wardrobe: state.wardrobe,
              selections: daySelections ?? {},
              preferences: state.preferences,
              scenes: rerollScenes,
              onOpen: (category) => openReroll('secondary', category),
              onClose: closeReroll,
              onAccept: (category, candidateId, expectedCurrentId) =>
                acceptReroll('secondary', category, candidateId, expectedCurrentId),
              undo: rerollUndoFor('secondary'),
            }}
          />
        </div>
      </section>

      <div className="planner-toolbar" id="choose-pieces">
        <div className="planner-toolbar-inner">
          {visibleSections.length > 0 && (
            <div ref={categoryJump.ref} className={cn('category-jump', categoryJump.className)}>
              <span className="category-jump-label">Jump to</span>
              {visibleSections.map(({ section }) => {
                const Icon = SECTION_ICONS[section.key]
                return (
                  <button
                    type="button"
                    key={section.key}
                    onClick={() => jumpToSection(section.key)}
                  >
                    <Icon size={13} />
                    {section.label}
                  </button>
                )
              })}
            </div>
          )}
          <div className="toolbar-look-counts">
            {stopPhotos.length > 0 && (
              <button
                type="button"
                className={cn('toolbar-stops-toggle', toolbarStopsOpen && 'is-open')}
                aria-expanded={toolbarStopsOpen}
                aria-controls="toolbar-stop-photos"
                onClick={() => setToolbarStopsOpen((open) => !open)}
              >
                <span className="toolbar-stops-thumbs" aria-hidden="true">
                  {stopPhotos.slice(0, 2).map(({ scene, images }) => (
                    <Photo key={scene.name} src={images[0].src} alt="" />
                  ))}
                </span>
                <span>Stops ({stopPhotos.length})</span>
              </button>
            )}
            <span><i className="dot-primary" />Primary {primaryCount}</span>
            <span><i className="dot-backup" />Backup {secondaryCount}</span>
            <button type="button" className="toolbar-add" onClick={() => openAdd()}>
              <Plus size={14} />
              Add piece
            </button>
          </div>
        </div>
        {toolbarStopsOpen && stopPhotos.length > 0 && (
          <div id="toolbar-stop-photos" className="toolbar-stops-drawer">
            <StopPhotosStrip
              stops={stopPhotos}
              compact
              onOpenModal={(sceneNumber, imageIndex) => setStopModal({ sceneNumber, imageIndex })}
            />
          </div>
        )}
      </div>

      <section className="selection-area">
        <div className="selection-area-intro">
          <div>
            <p className="eyebrow">Build your looks</p>
            <h2>Choose from your wardrobe</h2>
          </div>
          <p>
            Tap <strong>Primary</strong> or <strong>Backup</strong> on each piece. The two choices are independent — selecting one never changes the other.
          </p>
        </div>

        {state.wardrobe.length > 0 && (
          <div className="selection-filter-bar">
            <div className="selection-search-row">
              <label className="search-field selection-search">
                <Search size={16} />
                <span className="visually-hidden">Search your wardrobe</span>
                <input
                  ref={searchInput}
                  type="text"
                  value={activePicker.search}
                  onChange={(event) => updatePicker('search', event.target.value)}
                  placeholder="Search your wardrobe — try ‘black midi’ or ‘SK3’"
                  autoComplete="off"
                  spellCheck={false}
                />
                {activePicker.search && (
                  <button type="button" onClick={clearSearch} aria-label="Clear search">
                    <X size={14} />
                  </button>
                )}
              </label>
              <button
                type="button"
                className={cn('selection-filter-button', activePicker.filtersOpen && 'is-open')}
                aria-expanded={activePicker.filtersOpen}
                aria-controls={activePicker.filtersOpen ? 'picker-filter-panel' : undefined}
                onClick={() => updatePicker('filtersOpen', !activePicker.filtersOpen)}
              >
                <SlidersHorizontal size={15} />
                Filter
                {activeFilterCount > 0 && (
                  <span
                    className="selection-filter-count"
                    aria-label={`${activeFilterCount} active filter${activeFilterCount === 1 ? '' : 's'}`}
                  >
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {(searching || activeFilterCount > 0) && (
              <div className="selection-filter-summaries">
                {searching && (
                  <p className="selection-search-summary">
                    Showing {displayedCount} of {state.wardrobe.length}{' '}
                    {state.wardrobe.length === 1 ? 'piece' : 'pieces'}
                    <button type="button" className="selection-search-clear" onClick={clearSearch}>
                      Clear
                    </button>
                  </p>
                )}
                {activeFilterCount > 0 && (
                  <p className="selection-filter-summary" role="status" aria-live="polite">
                    {filterLabels.join(' · ')}
                    <button type="button" className="selection-search-clear" onClick={clearFilters}>
                      Clear
                    </button>
                  </p>
                )}
              </div>
            )}

            {activePicker.filtersOpen && (
              <div className="selection-filter-panel" id="picker-filter-panel">
                <div className="selection-filter-groups">
                  <div className="selection-filter-group" role="group" aria-label="Season">
                    <span className="selection-filter-label">Season</span>
                    <div className="selection-filter-chips">
                      <FilterChip
                        active={!activePicker.season}
                        onClick={() => updatePicker('season', null)}
                      >
                        Any
                      </FilterChip>
                      {SEASON_FILTERS.map((season) => (
                        <FilterChip
                          key={season}
                          active={activePicker.season === season}
                          onClick={() => updatePicker('season', season)}
                        >
                          {season}
                        </FilterChip>
                      ))}
                    </div>
                  </div>

                  <div className="selection-filter-group" role="group" aria-label="Warmth">
                    <span className="selection-filter-label">Warmth</span>
                    <div className="selection-filter-chips">
                      <FilterChip
                        active={!activePicker.warmth}
                        onClick={() => updatePicker('warmth', null)}
                      >
                        Any
                      </FilterChip>
                      <FilterChip
                        active={activePicker.warmth === 'light'}
                        onClick={() => updatePicker('warmth', 'light')}
                      >
                        Light 1–2
                      </FilterChip>
                      <FilterChip
                        active={activePicker.warmth === 'medium'}
                        onClick={() => updatePicker('warmth', 'medium')}
                      >
                        Medium 3
                      </FilterChip>
                      <FilterChip
                        active={activePicker.warmth === 'warm'}
                        onClick={() => updatePicker('warmth', 'warm')}
                      >
                        Warm 4–5
                      </FilterChip>
                    </div>
                  </div>

                  <div className="selection-filter-group" role="group" aria-label="Colour">
                    <span className="selection-filter-label">Colour</span>
                    <div className="selection-filter-chips">
                      <FilterChip
                        active={!activePicker.colour}
                        onClick={() => updatePicker('colour', null)}
                      >
                        Any
                      </FilterChip>
                      {pickerColourGroups.map((group) => (
                        <FilterChip
                          key={group.key}
                          active={activePicker.colour === group.key}
                          leading={
                            <i
                              className="filter-dot"
                              style={
                                group.gradient
                                  ? { backgroundImage: group.gradient }
                                  : { background: group.swatch }
                              }
                              aria-hidden="true"
                            />
                          }
                          onClick={() => updatePicker('colour', group.key)}
                        >
                          {group.label}
                        </FilterChip>
                      ))}
                    </div>
                  </div>

                  <div className="selection-filter-group" role="group" aria-label="Availability">
                    <span className="selection-filter-label">Availability</span>
                    <div className="selection-filter-chips">
                      <FilterChip
                        active={!activePicker.ownership}
                        onClick={() => updatePicker('ownership', null)}
                      >
                        Any
                      </FilterChip>
                      <FilterChip
                        active={activePicker.ownership === 'owned'}
                        leading={<CheckCircle2 size={13} />}
                        onClick={() => updatePicker('ownership', 'owned')}
                      >
                        I own this
                      </FilterChip>
                      <FilterChip
                        active={activePicker.ownership === 'wishlist'}
                        leading={
                          <Heart
                            size={13}
                            fill={activePicker.ownership === 'wishlist' ? 'currentColor' : 'none'}
                          />
                        }
                        onClick={() => updatePicker('ownership', 'wishlist')}
                      >
                        Wishlist
                      </FilterChip>
                    </div>
                  </div>

                  <div className="selection-filter-group" role="group" aria-label="Favourites">
                    <span className="selection-filter-label">Show</span>
                    <div className="selection-filter-chips">
                      <FilterChip
                        active={activePicker.favouritesOnly}
                        leading={
                          <Star
                            size={13}
                            fill={activePicker.favouritesOnly ? 'currentColor' : 'none'}
                          />
                        }
                        onClick={() =>
                          updatePicker('favouritesOnly', !activePicker.favouritesOnly)
                        }
                      >
                        Favourites only
                      </FilterChip>
                    </div>
                  </div>
                </div>

                {activeFilterCount > 0 && (
                  <button type="button" className="text-link selection-filter-clear" onClick={clearFilters}>
                    Clear all filters
                  </button>
                )}
              </div>
            )}

            <span className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
              {filtering ? (announcedResult ?? '') : ''}
            </span>
          </div>
        )}

        {state.wardrobe.length === 0 ? (
          <EmptyState
            icon={<Shirt size={36} strokeWidth={1.2} />}
            eyebrow="First, the clothes"
            title="Your outfit board is waiting"
            copy="Add photos of the pieces you own, then this day will fill up with your real wardrobe."
            action={
              <button type="button" className="button button-primary" onClick={() => openAdd()}>
                <Plus size={17} />
                Add your first piece
              </button>
            }
          />
        ) : filtering && visibleSections.length === 0 ? (
          <EmptyState
            icon={<Search size={34} strokeWidth={1.2} />}
            title={
              activeFilterCount > 0
                ? 'No pieces match those filters'
                : 'No pieces match that search'
            }
            copy={
              activeFilterCount > 0
                ? 'Try a different season, availability or warmth — or clear the filters to see everything again.'
                : 'Try a different name, colour, style or ID — or clear the search to see everything again.'
            }
            action={
              <button
                type="button"
                className="button button-quiet"
                onClick={activeFilterCount > 0 ? clearAll : clearSearch}
              >
                {activeFilterCount > 0 ? 'Clear all' : 'Clear search'}
              </button>
            }
          />
        ) : (
          <div className="selection-sections">
            {visibleSections.map(({ section, visibleBlocks, selectedPrimary, selectedSecondary }) => {
              const SectionIcon = SECTION_ICONS[section.key]
              const totalSelected = selectedPrimary + selectedSecondary
              // Search can narrow a two-block section (Tops + knitwear) to one
              // block; keep that block's label so the result is not misread.
              const showBlockTitles =
                visibleBlocks.length > 1 || (filtering && section.blocks.length > 1)
              const isCollapsed = !filtering && collapsedSections.has(section.key)
              const sectionItemCount = visibleBlocks.reduce((sum, block) => sum + block.items.length, 0)
              return (
                <section
                  key={section.key}
                  id={`pick-${section.key}`}
                  className={cn('selection-section', isCollapsed && 'is-collapsed')}
                >
                  <button
                    type="button"
                    className="selection-section-head"
                    aria-expanded={!isCollapsed}
                    aria-controls={`pick-list-${section.key}`}
                    disabled={filtering}
                    title={filtering ? 'Clear the search and filters to collapse sections' : undefined}
                    onClick={() => toggleSection(section.key)}
                  >
                    <span
                      className="selection-section-icon"
                      style={{ background: section.softColor, color: section.color }}
                    >
                      <SectionIcon size={20} strokeWidth={1.6} />
                    </span>
                    <span className="selection-section-title">
                      <span className="selection-section-name-row">
                        <span className="selection-section-heading" role="heading" aria-level={2}>
                          {section.label}
                        </span>
                        {isSectionRelevant(section, day) && section.key !== 'accessories' && (
                          <span className="section-relevant">Good for today</span>
                        )}
                      </span>
                      <span className="selection-section-desc">
                        {section.description} · {sectionItemCount}{' '}
                        {sectionItemCount === 1 ? 'piece' : 'pieces'}
                      </span>
                    </span>
                    <span
                      className={cn('selection-section-toggle', isCollapsed && 'is-collapsed')}
                      aria-hidden="true"
                    >
                      <ChevronDown size={17} />
                    </span>
                    <span className="selection-section-count">
                      {totalSelected > 0 ? (
                        <>
                          <span className="count-primary">{selectedPrimary} primary</span>
                          <span className="count-secondary">{selectedSecondary} backup</span>
                        </>
                      ) : (
                        <span className="count-empty">Nothing selected</span>
                      )}
                    </span>
                  </button>

                  <div
                    id={`pick-list-${section.key}`}
                    className={cn('selection-block-list', isCollapsed && 'is-collapsed')}
                  >
                    {visibleBlocks.map(({ block, items }) => {
                      const blockSelection = daySelections?.[block.key]
                      const hasSelection = Boolean(blockSelection?.primary || blockSelection?.secondary)
                      return (
                        <div className="selection-block" key={block.key}>
                          {(showBlockTitles || block.note) && (
                            <div className="selection-block-head">
                              <div>
                                <h3>{block.label}</h3>
                                {block.note && <p>{block.note}</p>}
                              </div>
                              {hasSelection && (
                                <span className="block-picked">
                                  {blockSelection?.primary && <span className="flag-inline flag-inline-primary">P</span>}
                                  {blockSelection?.secondary && <span className="flag-inline flag-inline-secondary">B</span>}
                                  <span>{Number(Boolean(blockSelection?.primary)) + Number(Boolean(blockSelection?.secondary))} picked</span>
                                </span>
                              )}
                            </div>
                          )}

                          <div className="selection-items-grid">
                            {items.map((item) => (
                              <ItemSelectionCard
                                key={item.id}
                                item={item}
                                day={day}
                                primary={blockSelection?.primary === item.id}
                                secondary={blockSelection?.secondary === item.id}
                                rewearDays={rewearByItemId.get(item.id)}
                                onSelect={(role) => {
                                  setSelection(day.id, block.key, role, item.id)
                                }}
                                onToggleFavourite={() => toggleFavourite(item)}
                              />
                            ))}
                            {!filtering && items.length < 4 && (
                              <button
                                type="button"
                                className="selection-add-tile"
                                onClick={() => openAdd(block.category)}
                              >
                                <span className="selection-add-tile-icon">
                                  <Plus size={18} />
                                </span>
                                <strong>Add another {ADD_LABEL[block.category]}</strong>
                                <span>More choices make mixing and matching easier.</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </section>

      {missingCategories.length > 0 && state.wardrobe.length > 0 && (
        <div className="missing-categories">
          <div>
            <p className="eyebrow">Room to grow</p>
            <p>
              Not in your wardrobe yet: <strong>{missingCategories.join(', ')}</strong>. Add them whenever you like — the planner will show them automatically.
            </p>
          </div>
          <Link to="/wardrobe" className="text-link">
            Open wardrobe
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      <div className="day-bottom-nav">
        <div className="day-bottom-nav-group">
          <Link to="/trip" className="button button-quiet">
            <ArrowLeft size={15} />
            Itinerary
          </Link>
          {prevDay && (
            <Link to={`/trip/day/${prevDay.id}`} className="button button-secondary">
              <ArrowLeft size={15} />
              Previous day
            </Link>
          )}
        </div>
        {nextDay && (
          <Link to={`/trip/day/${nextDay.id}`} className="button button-secondary">
            Next day
            <ArrowRight size={15} />
          </Link>
        )}
      </div>

      <DayLookbookModal
        open={lookbookModalRole !== null}
        onClose={() => setLookbookModalRole(null)}
        day={day}
        initialRole={lookbookModalRole ?? 'primary'}
        onApplied={handleLookbookApplied}
      />

      <DayCopyModal
        open={copyModalRole !== null}
        onClose={() => setCopyModalRole(null)}
        trip={activeTrip}
        day={day}
        initialRole={copyModalRole ?? 'primary'}
        onCopied={handleCopiedDay}
      />

      <DayEditModal
        open={editDayOpen}
        onClose={() => setEditDayOpen(false)}
        day={day}
        tripId={activeTrip.id}
      />
      <ItemFormModal
        open={addItemOpen}
        onClose={() => setAddItemOpen(false)}
        initialCategory={addCategory}
      />
      <StopPhotoModal
        open={stopModal !== null}
        stops={stopPhotos}
        initialSceneNumber={stopModal?.sceneNumber ?? null}
        initialImageIndex={stopModal?.imageIndex ?? 0}
        dayTitle={`Day ${String(day.dayNumber).padStart(2, '0')} · ${day.title}`}
        onClose={() => setStopModal(null)}
      />
      <ConfirmDialog
        open={Boolean(captureTarget)}
        title="Already in your lookbook"
        message={`Same pieces as “${captureTarget?.duplicateName ?? ''}”. Save another look?`}
        confirmLabel="Save anyway"
        cancelLabel="Keep one"
        tone="neutral"
        onClose={() => setCaptureTarget(null)}
        onConfirm={() => {
          if (captureTarget) saveCapture(captureTarget.role, captureTarget.picks)
          setCaptureTarget(null)
        }}
      />
    </div>
  )
}
