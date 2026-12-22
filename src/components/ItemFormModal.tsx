import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Heart,
  ImagePlus,
  Link2,
  Palette,
  Plus,
  ScanSearch,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import {
  COMFORT_LABELS,
  ITEM_COLORS,
  SEASON_OPTIONS,
  STYLE_PRESETS,
  WALKING_LABELS,
  WARMTH_LABELS,
  WARDROBE_CATEGORIES,
} from '../data/categories'
import {
  MAX_SECONDARY_COLOURS,
  colourSwatchBackground,
  normalizeSecondaryColours,
} from '../data/colourGroups'
import { materialThumb } from '../data/materialGuide'
import { MATERIAL_OPTIONS, itemMaterials, materialsForSave, parseMaterialInput } from '../data/materials'
import { useWardrobe } from '../context/WardrobeContext'
import { detectDominantColour } from '../lib/colourDetection'
import { ownershipOf } from '../lib/ownership'
import { cn, createItemId, inferNameFromImageSource } from '../lib/utils'
import { validateProductUrl, wishlistPriorityOf } from '../lib/wishlist'
import {
  fileToImageDataUrl,
  imageUrlToDataUrl,
  removeImageBackground,
  type RemovalProgress,
} from '../lib/background'
import type {
  ItemDraft,
  WardrobeCategory,
  WardrobeItem,
  WardrobeMaterial,
  WardrobeOwnership,
  WishlistPriority,
} from '../types'
import { MaterialGuideModal } from './MaterialGuideModal'
import { ConfirmDialog, FormError, Modal, Photo } from './ui'

interface ItemFormModalProps {
  open: boolean
  onClose: () => void
  item?: WardrobeItem | null
  initialCategory?: WardrobeCategory
  initialOwnership?: WardrobeOwnership
  /** Open the existing delete confirmation immediately (used by Wishlist cards). */
  confirmDeleteOnOpen?: boolean
}

const CURRENCY_OPTIONS = [
  { symbol: '₹', label: '₹ INR' },
  { symbol: '$', label: '$ USD' },
  { symbol: '€', label: '€ EUR' },
  { symbol: '£', label: '£ GBP' },
] as const

const emptyDraft = (
  category: WardrobeCategory,
  ownership: WardrobeOwnership = 'owned',
): ItemDraft => ({
  name: '',
  category,
  color: '',
  secondaryColors: [],
  style: 'Feminine',
  season: 'All seasons',
  warmth: 3,
  comfort: 4,
  walking: 4,
  notes: '',
  image: '',
  imageUrl: '',
  materials: [],
  // Most pieces are clothes you already own, so adding one stays effortless.
  ownership,
  wishlistPriority: 'considering',
  productUrl: '',
  price: undefined,
  priceCurrency: '₹',
})

export function ItemFormModal({
  open,
  onClose,
  item,
  initialCategory = 'Tops',
  initialOwnership = 'owned',
  confirmDeleteOnOpen = false,
}: ItemFormModalProps) {
  const { state, addItem, updateItem, deleteItem, notify } = useWardrobe()
  const [draft, setDraft] = useState<ItemDraft>(() => emptyDraft(initialCategory, initialOwnership))
  const [error, setError] = useState('')
  const [productError, setProductError] = useState('')
  const [priorityTouched, setPriorityTouched] = useState(false)
  const [productTouched, setProductTouched] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [photoStage, setPhotoStage] = useState<
    'idle' | 'preparing' | 'downloading' | 'processing'
  >('idle')
  const [photoProgress, setPhotoProgress] = useState(0)
  const [urlValue, setUrlValue] = useState('')
  const [removeBg, setRemoveBg] = useState(true)
  const [dragging, setDragging] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [colourNote, setColourNote] = useState('')
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [materialGuideOpen, setMaterialGuideOpen] = useState(false)
  const [materialInput, setMaterialInput] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const suggestedName = useRef('')
  const processing = photoStage !== 'idle'

  useEffect(() => {
    if (!open) return
    if (item) {
      setDraft({
        name: item.name,
        category: item.category,
        color: item.color,
        secondaryColors: normalizeSecondaryColours(item.color, item.secondaryColors),
        style: item.style,
        season: item.season,
        warmth: item.warmth,
        comfort: item.comfort,
        walking: item.walking,
        notes: item.notes,
        image: item.image,
        imageUrl: item.imageUrl ?? '',
        materials: itemMaterials(item),
        ownership: ownershipOf(item),
        wishlistPriority: wishlistPriorityOf(item),
        productUrl: item.productUrl ?? '',
        price: item.price,
        priceCurrency: item.priceCurrency ?? '₹',
      })
    } else {
      setDraft(emptyDraft(initialCategory, initialOwnership))
    }
    setError('')
    setProductError('')
    setPriorityTouched(false)
    setProductTouched(false)
    setPhotoError('')
    setPhotoStage('idle')
    setPhotoProgress(0)
    setUrlValue(item?.imageUrl ?? '')
    setRemoveBg(true)
    setDragging(false)
    setDetecting(false)
    setColourNote('')
    setConfirmDeleteOpen(Boolean(item && confirmDeleteOnOpen))
    setMaterialGuideOpen(false)
    setMaterialInput('')
    suggestedName.current = ''

    if (confirmDeleteOnOpen) return
    // Defer focus by one frame so opening the modal with Enter never submits the form.
    const focusFrame = window.requestAnimationFrame(() => {
      nameInputRef.current?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(focusFrame)
  }, [open, item, initialCategory, initialOwnership, confirmDeleteOnOpen])

  const nextId = item?.id ?? createItemId(draft.category, state.wardrobe, state.removedItemIds)

  // Find every planned day that uses this piece, so deleting it can warn the
  // person exactly what will be cleared instead of silently changing outfits.
  const itemUsage = useMemo(() => {
    if (!item) return []
    const usage: Array<{ dayId: string; tripName: string; dayLabel: string; roles: string[] }> = []

    for (const trip of state.trips) {
      for (const day of trip.days) {
        const selections = state.selections[day.id]
        if (!selections) continue

        let primary = false
        let secondary = false
        for (const selection of Object.values(selections)) {
          if (!selection) continue
          if (selection.primary === item.id) primary = true
          if (selection.secondary === item.id) secondary = true
        }
        if (!primary && !secondary) continue

        const roles: string[] = []
        if (primary) roles.push('primary')
        if (secondary) roles.push('backup')
        usage.push({
          dayId: day.id,
          tripName: trip.name,
          dayLabel: `Day ${day.dayNumber} · ${day.destination || day.title}`,
          roles,
        })
      }
    }

    return usage
  }, [item, state.selections, state.trips])

  const looksCount = useMemo(() => {
    if (!item) return 0
    return (state.looks ?? []).filter((look) => Object.values(look.picks).includes(item.id)).length
  }, [item, state.looks])

  const wearsCount = itemUsage.length

  const update = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  const applySuggestedName = (source: File | string) => {
    const suggestion = inferNameFromImageSource(source)
    if (!suggestion) return ''
    setDraft((current) => {
      // Never overwrite a name the user typed; only fill an empty field or
      // replace a name that we suggested from an earlier photo.
      if (current.name.trim() && current.name !== suggestedName.current) return current
      suggestedName.current = suggestion
      return { ...current, name: suggestion }
    })
    return suggestion
  }

  // Fill an empty colour field from the photo without ever overwriting a
  // colour the person has typed themselves.
  const maybeDetectColour = async (image: string, itemName: string) => {
    if (draft.color.trim()) return
    setDetecting(true)
    try {
      const detected = await detectDominantColour(image, draft.category, itemName)
      if (!detected) return
      setDraft((current) => (current.color.trim() ? current : { ...current, color: detected.name }))
      setColourNote(`Detected ${detected.name} from photo`)
    } catch {
      // Detection is a convenience; choosing a swatch always works.
    } finally {
      setDetecting(false)
    }
  }

  const detectFromPhoto = async () => {
    if (!draft.image || detecting || processing) return
    setDetecting(true)
    setColourNote('')
    try {
      const detected = await detectDominantColour(draft.image, draft.category, draft.name)
      if (!detected) {
        setColourNote('Could not read a colour from this photo — choose one below.')
        return
      }
      setDraft((current) => ({
        ...current,
        color: detected.name,
        secondaryColors: (current.secondaryColors ?? []).filter(
          (colour) => colour.toLowerCase() !== detected.name.toLowerCase(),
        ),
      }))
      setColourNote(`Detected ${detected.name} from photo`)
    } catch {
      setColourNote('Could not read a colour from this photo — choose one below.')
    } finally {
      setDetecting(false)
    }
  }

  const setPrimaryColour = (name: string) => {
    setColourNote('')
    setDraft((current) => ({
      ...current,
      color: name,
      secondaryColors: (current.secondaryColors ?? []).filter(
        (colour) => colour.toLowerCase() !== name.toLowerCase(),
      ),
    }))
  }

  const toggleSecondaryColour = (name: string) => {
    if (name.trim().toLowerCase() === draft.color.trim().toLowerCase()) return
    setColourNote('')
    setDraft((current) => {
      const existing = current.secondaryColors ?? []
      const key = name.toLowerCase()
      if (existing.some((colour) => colour.toLowerCase() === key)) {
        return { ...current, secondaryColors: existing.filter((colour) => colour.toLowerCase() !== key) }
      }
      if (existing.length >= MAX_SECONDARY_COLOURS) return current
      return { ...current, secondaryColors: [...existing, name] }
    })
  }

  const toggleMaterial = (material: WardrobeMaterial) => {
    setDraft((current) => {
      const existing = current.materials ?? []
      return {
        ...current,
        materials: existing.some((entry) => entry.toLowerCase() === material.toLowerCase())
          ? existing.filter((entry) => entry.toLowerCase() !== material.toLowerCase())
          : [...existing, material],
      }
    })
  }

  const addCustomMaterial = () => {
    const parsed = parseMaterialInput(materialInput)
    if (parsed.length === 0) return
    setDraft((current) => {
      const existing = current.materials ?? []
      const seen = new Set(existing.map((entry) => entry.toLowerCase()))
      const additions = parsed.filter((entry) => !seen.has(entry.toLowerCase()))
      return {
        ...current,
        materials: [...existing, ...additions],
      }
    })
    setMaterialInput('')
  }

  const attachImage = async (source: File | string) => {
    if (photoStage !== 'idle') return
    setPhotoError('')
    setError('')
    setPhotoProgress(0)
    setPhotoStage('preparing')
    try {
      let image: string
      if (removeBg) {
        image = await removeImageBackground(source, (progress: RemovalProgress) => {
          setPhotoStage(progress.stage === 'downloading' ? 'downloading' : 'processing')
          setPhotoProgress(progress.percent)
        })
      } else {
        image =
          source instanceof File
            ? await fileToImageDataUrl(source)
            : await imageUrlToDataUrl(source)
      }
      setDraft((current) => ({
        ...current,
        image,
        // Remember the pasted link so it can be shown again when the item is
        // reopened. Uploaded files have no source link to keep.
        imageUrl: source instanceof File ? '' : source.trim(),
      }))
      if (source instanceof File) setUrlValue('')
      const suggested = applySuggestedName(source)
      void maybeDetectColour(image, draft.name.trim() || suggested)
      notify(removeBg ? 'Background removed — ready to save' : 'Photo ready to save')
    } catch (caught) {
      setPhotoError(caught instanceof Error ? caught.message : 'That photo could not be added.')
    } finally {
      setPhotoStage('idle')
      setPhotoProgress(0)
    }
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    await attachImage(file)
  }

  const handleUrl = async () => {
    if (!urlValue.trim()) {
      setPhotoError('Paste an image link first.')
      return
    }
    await attachImage(urlValue.trim())
  }

  const processingLabel =
    photoStage === 'preparing'
      ? 'Preparing your photo…'
      : photoStage === 'downloading'
        ? `Downloading AI model… ${photoProgress}%`
        : photoStage === 'processing'
          ? `Removing background… ${photoProgress}%`
          : ''

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft.name.trim()) return setError('Add a name for this piece.')
    if (!draft.image) return setError('Add a photo so it can appear in your outfits.')
    if (!draft.color.trim()) return setError('Add the main colour.')

    const isWishlistDraft = draft.ownership === 'wishlist'
    const trimmedProductUrl = (draft.productUrl ?? '').trim()
    if (isWishlistDraft && trimmedProductUrl) {
      const productResult = validateProductUrl(trimmedProductUrl)
      if (!productResult.ok) {
        setProductError(productResult.error)
        return
      }
    }
    setProductError('')

    const secondaryColors = normalizeSecondaryColours(draft.color, draft.secondaryColors)
    const draftMaterials = draft.materials ?? []

    // Opening an older piece pre-fills its inferred materials so the form
    // reflects the filter. Saving without changing them must not promote that
    // inference into stored data; only a real edit becomes explicit.
    const materials = materialsForSave(
      item?.materials,
      draftMaterials,
      item ? itemMaterials(item) : [],
    )

    // Keep wishlist-only fields out of the shared spread so untouched legacy
    // records never gain optional keys just because the form was opened.
    const baseDraft = { ...draft }
    delete baseDraft.wishlistPriority
    delete baseDraft.productUrl
    delete baseDraft.price
    delete baseDraft.priceCurrency

    const validPrice =
      typeof draft.price === 'number' && Number.isFinite(draft.price) && draft.price > 0
        ? Math.round(draft.price)
        : undefined
    const currencySymbol = draft.priceCurrency || '₹'

    const draftPriority: WishlistPriority =
      draft.wishlistPriority === 'must-have' ? 'must-have' : 'considering'

    if (item) {
      const next: WardrobeItem = {
        ...item,
        ...baseDraft,
        name: draft.name.trim(),
        color: draft.color.trim(),
        secondaryColors,
        materials,
        style: draft.style.trim(),
        season: draft.season,
        notes: draft.notes.trim(),
        imageUrl: draft.imageUrl?.trim() || undefined,
      }
      if (validPrice !== undefined) {
        next.price = validPrice
        next.priceCurrency = currencySymbol
      } else {
        delete next.price
        delete next.priceCurrency
      }
      // Wishlist fields are only written while the piece is on the wishlist.
      // Changing ownership to owned preserves any stored priority/product link.
      if (isWishlistDraft) {
        if (draftPriority === 'must-have') next.wishlistPriority = 'must-have'
        else if (priorityTouched) delete next.wishlistPriority

        if (trimmedProductUrl) next.productUrl = trimmedProductUrl
        else if (productTouched) delete next.productUrl
      }
      updateItem(next)
      notify(`${draft.name.trim()} updated`)
    } else {
      const newDraft: ItemDraft = {
        ...baseDraft,
        name: draft.name.trim(),
        color: draft.color.trim(),
        secondaryColors,
        style: draft.style.trim() || 'Personal',
        notes: draft.notes.trim(),
        imageUrl: draft.imageUrl?.trim() || undefined,
        materials,
      }
      if (validPrice !== undefined) {
        newDraft.price = validPrice
        newDraft.priceCurrency = currencySymbol
      }
      if (isWishlistDraft) {
        if (draftPriority === 'must-have') newDraft.wishlistPriority = 'must-have'
        if (trimmedProductUrl) newDraft.productUrl = trimmedProductUrl
      }
      addItem(newDraft)
      notify(`${draft.name.trim()} added to your wardrobe`)
    }
    onClose()
  }

  const primaryKey = draft.color.trim().toLowerCase()
  const secondaryCount = draft.secondaryColors?.length ?? 0
  const selectedMaterials = draft.materials ?? []
  const draftIsMustHave = draft.wishlistPriority === 'must-have'
  const currencySymbol = draft.priceCurrency || '₹'
  const priceAmount = typeof draft.price === 'number' && draft.price > 0 ? draft.price : 0

  const costPerWearPill = useMemo(() => {
    if (draft.ownership === 'wishlist') {
      return {
        tone: 'wishlist' as const,
        text: priceAmount > 0 ? `Budget · ${currencySymbol}${priceAmount.toLocaleString()}` : 'Wishlist item',
      }
    }
    if (priceAmount > 0 && wearsCount > 0) {
      const cpw = Math.round(priceAmount / wearsCount)
      return {
        tone: 'owned' as const,
        text: `~ ${currencySymbol}${cpw.toLocaleString()} / wear · ${wearsCount} ${wearsCount === 1 ? 'wear' : 'wears'}`,
      }
    }
    if (priceAmount > 0) {
      return {
        tone: 'owned' as const,
        text: `${currencySymbol}${priceAmount.toLocaleString()}`,
      }
    }
    if (wearsCount > 0) {
      return {
        tone: 'owned' as const,
        text: `${wearsCount} ${wearsCount === 1 ? 'wear' : 'wears'} logged`,
      }
    }
    return null
  }, [currencySymbol, draft.ownership, priceAmount, wearsCount])

  const mobilePriceSummary = useMemo(() => {
    const prefix = draft.ownership === 'wishlist' ? 'Wishlist' : 'Owned'
    return priceAmount > 0 ? `${prefix} · ${currencySymbol}${priceAmount.toLocaleString()}` : prefix
  }, [currencySymbol, draft.ownership, priceAmount])

  const mobileColourMaterialSummary = useMemo(() => {
    const parts: string[] = []
    if (draft.color.trim()) parts.push(draft.color.trim())
    if (selectedMaterials.length > 0) parts.push(selectedMaterials.slice(0, 2).join(', '))
    return parts.join(' · ') || 'Unset'
  }, [draft.color, selectedMaterials])

  const mobileFitSummary = `Warmth ${draft.warmth} · ${COMFORT_LABELS[draft.comfort]}`

  const kickerContent = item ? (
    <span className="edit-piece-kicker">
      <span>Wardrobe piece</span>
      <span className="edit-piece-kicker-mobile-id">· {nextId}</span>
      <span aria-hidden="true">·</span>
      <span className="edit-piece-kicker-meta">
        In {looksCount} {looksCount === 1 ? 'look' : 'looks'}
        {wearsCount > 0 && (
          <span className="edit-piece-kicker-wears">
            {' '}
            · {wearsCount} {wearsCount === 1 ? 'wear' : 'wears'}
          </span>
        )}
      </span>
    </span>
  ) : (
    'A new favourite'
  )

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        className="edit-piece-modal"
        title={item ? 'Edit this piece' : 'Add to your wardrobe'}
        kicker={kickerContent}
        headerLeading={
          <span className="edit-piece-header-badge" aria-hidden="true">
            {nextId}
          </span>
        }
        size="large"
        variant="sheet"
        footer={
          <div className="edit-piece-footer">
            {item ? (
              <button
                type="button"
                className="edit-piece-delete-btn"
                onClick={() => setConfirmDeleteOpen(true)}
                aria-label="Delete piece"
              >
                <Trash2 size={16} />
                <span className="edit-piece-delete-label">Delete piece</span>
              </button>
            ) : (
              <span />
            )}
            <div className="edit-piece-footer-actions">
              <button type="button" className="edit-piece-cancel-btn" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                form="item-form"
                className="edit-piece-save-btn"
                disabled={processing}
              >
                {item ? 'Save changes' : 'Add to wardrobe'}
              </button>
            </div>
          </div>
        }
      >
        <form id="item-form" onSubmit={handleSubmit} className="edit-piece-grid" noValidate>
          {/* Left Column (4 cols on desktop): Photo, Link, Background Removal & Linked ID */}
          <div className="edit-piece-left-col">
            <div className="edit-piece-photo-card">
              <div className="edit-piece-photo-top">
                <div
                  className={cn(
                    'edit-piece-dropzone',
                    dragging && 'is-dragging',
                    draft.image && 'has-photo',
                  )}
                  onDragOver={(event) => {
                    event.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault()
                    setDragging(false)
                    void handleFile(event.dataTransfer.files[0])
                  }}
                  onClick={() => {
                    if (!processing) fileInput.current?.click()
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={draft.image ? 'Replace photo' : 'Add a photo'}
                  onKeyDown={(event) => {
                    if (processing) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      fileInput.current?.click()
                    }
                  }}
                >
                  {draft.image ? (
                    <>
                      <Photo src={draft.image} alt="Wardrobe item preview" className="edit-piece-preview-img" />
                      <span className="edit-piece-photo-id-pill">
                        {nextId} · {draft.category}
                      </span>
                      {processing ? (
                        <div className="photo-processing-overlay">
                          <span className="spinner" />
                          <span>{processingLabel}</span>
                        </div>
                      ) : (
                        <span className="edit-piece-replace-pill">
                          <ImagePlus size={14} />
                          <span>Replace photo</span>
                        </span>
                      )}
                    </>
                  ) : (
                    <div className="dropzone-empty">
                      <span className="dropzone-icon">
                        {processing ? <span className="spinner" /> : <UploadCloud size={26} />}
                      </span>
                      <strong>{processing ? processingLabel : 'Drop a photo here'}</strong>
                      <span>or click to browse</span>
                      <small>JPG, PNG or WebP · stored on this device</small>
                    </div>
                  )}
                </div>

                {/* Mobile compact photo controls beside the thumbnail */}
                <div className="edit-piece-mobile-photo-actions">
                  <button
                    type="button"
                    className="edit-piece-mobile-replace-btn"
                    onClick={() => {
                      if (!processing) fileInput.current?.click()
                    }}
                    disabled={processing}
                  >
                    <ImagePlus size={15} />
                    <span>{draft.image ? 'Replace photo' : 'Add photo'}</span>
                  </button>
                  <label className="edit-piece-mobile-bg-toggle">
                    <input
                      type="checkbox"
                      checked={removeBg}
                      onChange={(event) => setRemoveBg(event.target.checked)}
                      disabled={processing}
                    />
                    <span>Remove background</span>
                  </label>
                </div>
              </div>

              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="visually-hidden"
                tabIndex={-1}
                onChange={(event) => {
                  void handleFile(event.target.files?.[0])
                  event.target.value = ''
                }}
              />

              {/* Image URL Input */}
              <div className="edit-piece-url-block">
                <span className="edit-piece-micro-label">Or paste an image link</span>
                <div className="edit-piece-url-row">
                  <input
                    className="edit-piece-url-input"
                    type="url"
                    inputMode="url"
                    value={urlValue}
                    onChange={(event) => setUrlValue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        void handleUrl()
                      }
                    }}
                    placeholder="https://…/blouse.jpg"
                    disabled={processing}
                    aria-label="Image URL"
                    spellCheck={false}
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    className="edit-piece-url-btn"
                    onClick={() => void handleUrl()}
                    disabled={processing || !urlValue.trim()}
                  >
                    {processing ? <span className="spinner spinner-tiny" /> : null}
                    Use
                  </button>
                </div>
              </div>

              {/* Desktop Background Removal Toggle */}
              <label className="edit-piece-bg-card">
                <input
                  type="checkbox"
                  checked={removeBg}
                  onChange={(event) => setRemoveBg(event.target.checked)}
                  disabled={processing}
                />
                <span className="edit-piece-bg-copy">
                  <span className="edit-piece-bg-title">
                    <Sparkles size={14} className="edit-piece-primary-icon" />
                    <span>Remove background</span>
                  </span>
                  <span className="edit-piece-bg-sub">
                    Processed on-device; photos stay private.
                  </span>
                </span>
              </label>

              {photoError && <FormError>{photoError}</FormError>}
            </div>

            {/* Fixed Wardrobe ID Card */}
            <div className="edit-piece-id-card">
              <div className="edit-piece-id-left">
                <span className="edit-piece-id-circle">{nextId}</span>
                <div className="edit-piece-id-text">
                  <strong>Wardrobe ID · {nextId}</strong>
                  <span>
                    {item
                      ? 'Kept fixed so outfit plans stay linked.'
                      : 'Created automatically · links to every outfit.'}
                  </span>
                </div>
              </div>
              {item && (
                <span className="edit-piece-looks-pill">
                  <Shirt size={13} className="edit-piece-primary-icon" />
                  <span>
                    In {looksCount} {looksCount === 1 ? 'look' : 'looks'}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Right Column (8 cols on desktop): 3 Scannable Editorial Group Cards */}
          <div className="edit-piece-right-col">
            {/* Card 1: Basics, Ownership & Price */}
            <details open className="edit-piece-section-card">
              <summary className="edit-piece-section-summary">
                <div className="edit-piece-section-heading">
                  <Tag size={17} className="edit-piece-primary-icon edit-piece-desktop-icon" />
                  <span className="edit-piece-desktop-title">Basics, ownership &amp; price</span>
                  <span className="edit-piece-mobile-title">Basics &amp; Price</span>
                </div>
                <div className="edit-piece-summary-right">
                  {costPerWearPill && (
                    <span
                      className={cn(
                        'edit-piece-cpw-pill edit-piece-desktop-pill',
                        costPerWearPill.tone === 'wishlist' && 'is-wishlist',
                      )}
                    >
                      {costPerWearPill.text}
                    </span>
                  )}
                  <span
                    className={cn(
                      'edit-piece-cpw-pill edit-piece-mobile-pill',
                      draft.ownership === 'wishlist' && 'is-wishlist',
                    )}
                  >
                    {mobilePriceSummary}
                  </span>
                  <ChevronDown size={18} className="edit-piece-chevron" aria-hidden="true" />
                </div>
              </summary>

              <div className="edit-piece-section-body">
                <div className="edit-piece-two-col">
                  <label className="edit-piece-field">
                    <span className="edit-piece-label">Item name</span>
                    <input
                      ref={nameInputRef}
                      className="edit-piece-input"
                      value={draft.name}
                      onChange={(event) => update('name', event.target.value)}
                      placeholder="e.g. Ivory lace blouse"
                    />
                  </label>
                  <label className="edit-piece-field">
                    <span className="edit-piece-label">Category</span>
                    <select
                      className="edit-piece-input edit-piece-select"
                      value={draft.category}
                      onChange={(event) => update('category', event.target.value as WardrobeCategory)}
                    >
                      {WARDROBE_CATEGORIES.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="edit-piece-two-col edit-piece-align-end">
                  <div className="edit-piece-field">
                    <span className="edit-piece-label">Ownership</span>
                    <div className="edit-piece-pill-switch" role="group" aria-label="Ownership">
                      <button
                        type="button"
                        className={cn(
                          'edit-piece-pill-opt',
                          draft.ownership === 'owned' && 'is-active',
                        )}
                        aria-pressed={draft.ownership === 'owned'}
                        onClick={() => update('ownership', 'owned')}
                      >
                        <CheckCircle2 size={15} />
                        <span>I own this</span>
                      </button>
                      <button
                        type="button"
                        className={cn(
                          'edit-piece-pill-opt',
                          draft.ownership === 'wishlist' && 'is-active',
                        )}
                        aria-pressed={draft.ownership === 'wishlist'}
                        onClick={() => update('ownership', 'wishlist')}
                      >
                        <Heart
                          size={15}
                          fill={draft.ownership === 'wishlist' ? 'currentColor' : 'none'}
                        />
                        <span>Wishlist</span>
                      </button>
                    </div>
                  </div>

                  <div className="edit-piece-field">
                    <div className="edit-piece-label-row">
                      <span className="edit-piece-label">
                        {draft.ownership === 'wishlist' ? 'Target price' : 'Purchase price'}{' '}
                        <span className="edit-piece-optional">(optional)</span>
                      </span>
                      {draft.ownership === 'owned' && priceAmount > 0 && wearsCount > 0 && (
                        <span className="edit-piece-mobile-cpw">
                          ~ {currencySymbol}
                          {Math.round(priceAmount / wearsCount).toLocaleString()} / wear
                        </span>
                      )}
                    </div>
                    <div className="edit-piece-price-box">
                      <select
                        aria-label="Currency"
                        className="edit-piece-currency-select"
                        value={currencySymbol}
                        onChange={(event) => update('priceCurrency', event.target.value)}
                      >
                        {CURRENCY_OPTIONS.map((opt) => (
                          <option key={opt.symbol} value={opt.symbol}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={draft.price ?? ''}
                        onChange={(event) => {
                          const raw = event.target.value
                          if (!raw) {
                            update('price', undefined)
                          } else {
                            const num = Number(raw)
                            update('price', Number.isFinite(num) && num >= 0 ? num : undefined)
                          }
                        }}
                        placeholder="e.g. 2450"
                        aria-label="Price amount"
                        className="edit-piece-price-input"
                      />
                    </div>
                  </div>
                </div>

                {draft.ownership === 'wishlist' && (
                  <div className="edit-piece-wishlist-box">
                    <div className="edit-piece-field">
                      <span className="edit-piece-label">Priority</span>
                      <div
                        className="edit-piece-priority-switch"
                        role="group"
                        aria-label="Wishlist priority"
                      >
                        <button
                          type="button"
                          className={cn(
                            'edit-piece-priority-opt',
                            !draftIsMustHave && 'is-active',
                          )}
                          aria-pressed={!draftIsMustHave}
                          onClick={() => {
                            setPriorityTouched(true)
                            update('wishlistPriority', 'considering')
                          }}
                        >
                          <Heart size={13} fill={!draftIsMustHave ? 'currentColor' : 'none'} />
                          <span>Considering</span>
                        </button>
                        <button
                          type="button"
                          className={cn(
                            'edit-piece-priority-opt',
                            draftIsMustHave && 'is-active',
                          )}
                          aria-pressed={draftIsMustHave}
                          onClick={() => {
                            setPriorityTouched(true)
                            update('wishlistPriority', 'must-have')
                          }}
                        >
                          <Star size={13} fill={draftIsMustHave ? 'currentColor' : 'none'} />
                          <span>Must-have</span>
                        </button>
                      </div>
                    </div>

                    <label className="edit-piece-field">
                      <span className="edit-piece-label">
                        Product link <span className="edit-piece-optional">(optional)</span>
                      </span>
                      <input
                        className={cn('edit-piece-input edit-piece-input-surface', productError && 'is-invalid')}
                        type="url"
                        inputMode="url"
                        value={draft.productUrl ?? ''}
                        onChange={(event) => {
                          setProductTouched(true)
                          setProductError('')
                          update('productUrl', event.target.value)
                        }}
                        placeholder="https://…"
                        spellCheck={false}
                        autoComplete="off"
                        aria-invalid={productError ? true : undefined}
                        aria-describedby={productError ? 'product-url-error' : 'product-url-hint'}
                      />
                      {productError ? (
                        <span className="field-error" id="product-url-error" role="alert">
                          {productError}
                        </span>
                      ) : (
                        <span className="field-hint" id="product-url-hint">
                          Opens in a new tab. Never fetched, previewed or used as the photo.
                        </span>
                      )}
                    </label>
                  </div>
                )}
              </div>
            </details>

            {/* Card 2: Colour & Material */}
            <details open className="edit-piece-section-card">
              <summary className="edit-piece-section-summary">
                <div className="edit-piece-section-heading">
                  <Palette size={17} className="edit-piece-primary-icon edit-piece-desktop-icon" />
                  <span className="edit-piece-desktop-title">Colour &amp; material</span>
                  <span className="edit-piece-mobile-title">Colour &amp; Material</span>
                </div>
                <div className="edit-piece-summary-right">
                  <span className="edit-piece-summary-chip edit-piece-mobile-pill">
                    {mobileColourMaterialSummary}
                  </span>
                  <ChevronDown size={18} className="edit-piece-chevron" aria-hidden="true" />
                </div>
              </summary>

              <div className="edit-piece-section-body edit-piece-section-body-spacious">
                {/* Main Colour */}
                <div className="edit-piece-subsection">
                  <div className="edit-piece-label-row">
                    <span className="edit-piece-label">Main colour</span>
                    <button
                      type="button"
                      className="edit-piece-inline-action"
                      onClick={() => void detectFromPhoto()}
                      disabled={!draft.image || detecting || processing}
                    >
                      {detecting ? <span className="spinner spinner-tiny" /> : <Sparkles size={13} />}
                      <span>{detecting ? 'Detecting…' : 'Detect from photo'}</span>
                    </button>
                  </div>

                  {colourNote && (
                    <p className="edit-piece-detect-status">
                      <CheckCircle2 size={14} />
                      <span>{colourNote}</span>
                    </p>
                  )}

                  <div className="edit-piece-colour-input-box">
                    <span
                      className={cn('colour-input-dot', !draft.color.trim() && 'is-empty')}
                      style={
                        draft.color.trim()
                          ? { background: colourSwatchBackground(draft.color) }
                          : undefined
                      }
                      aria-hidden="true"
                    />
                    <input
                      className="edit-piece-colour-text"
                      value={draft.color}
                      onChange={(event) => update('color', event.target.value)}
                      placeholder="e.g. Ivory, Soft cream, Navy…"
                      aria-label="Main colour name"
                    />
                  </div>

                  <div className="colour-swatches" role="group" aria-label="Main colours">
                    {ITEM_COLORS.map((colour) => {
                      const selected = primaryKey === colour.name.toLowerCase()
                      return (
                        <button
                          key={colour.name}
                          type="button"
                          className={cn('colour-swatch-chip', selected && 'is-selected')}
                          title={colour.name}
                          aria-label={`Use ${colour.name} as the main colour`}
                          aria-pressed={selected}
                          onClick={() => setPrimaryColour(colour.name)}
                        >
                          <span
                            className="colour-swatch-chip-dot"
                            style={{ background: colour.gradient ?? colour.hex }}
                            aria-hidden="true"
                          />
                          <span>{colour.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Secondary Colours ("Also has") */}
                <div className="edit-piece-subsection edit-piece-subsection-divider">
                  <div className="edit-piece-label-row">
                    <span className="edit-piece-label-sm">
                      Also has{' '}
                      <span className="edit-piece-optional">
                        (optional · up to {MAX_SECONDARY_COLOURS} for prints, stripes &amp; trims)
                      </span>
                    </span>
                    <span className="edit-piece-counter">
                      {secondaryCount}/{MAX_SECONDARY_COLOURS}
                    </span>
                  </div>

                  <div
                    className="colour-swatches colour-swatches-secondary"
                    role="group"
                    aria-label="Secondary colours"
                  >
                    {(draft.secondaryColors ?? [])
                      .filter(
                        (entry) =>
                          !ITEM_COLORS.some(
                            (colour) => colour.name.toLowerCase() === entry.toLowerCase(),
                          ),
                      )
                      .map((customColour) => (
                        <button
                          key={`custom-${customColour}`}
                          type="button"
                          className="colour-swatch-chip colour-swatch-chip-small is-selected"
                          title={`Remove ${customColour}`}
                          aria-label={`Remove ${customColour} as an extra colour`}
                          aria-pressed={true}
                          onClick={() => toggleSecondaryColour(customColour)}
                        >
                          <span
                            className="colour-swatch-chip-dot"
                            style={{ background: colourSwatchBackground(customColour) }}
                            aria-hidden="true"
                          />
                          <span>{customColour}</span>
                        </button>
                      ))}
                    {ITEM_COLORS.map((colour) => {
                      const isPrimary = primaryKey === colour.name.toLowerCase()
                      const selected = (draft.secondaryColors ?? []).some(
                        (entry) => entry.toLowerCase() === colour.name.toLowerCase(),
                      )
                      const maxed = secondaryCount >= MAX_SECONDARY_COLOURS && !selected
                      return (
                        <button
                          key={colour.name}
                          type="button"
                          className={cn(
                            'colour-swatch-chip',
                            'colour-swatch-chip-small',
                            selected && 'is-selected',
                            isPrimary && 'is-primary',
                          )}
                          title={
                            isPrimary
                              ? `${colour.name} is already the main colour`
                              : selected
                                ? `Remove ${colour.name}`
                                : `Also add ${colour.name}`
                          }
                          aria-label={
                            isPrimary
                              ? `${colour.name} is already the main colour`
                              : `${selected ? 'Remove' : 'Add'} ${colour.name} as an extra colour`
                          }
                          aria-pressed={selected}
                          disabled={isPrimary || maxed}
                          onClick={() => toggleSecondaryColour(colour.name)}
                        >
                          <span
                            className="colour-swatch-chip-dot"
                            style={{ background: colour.gradient ?? colour.hex }}
                            aria-hidden="true"
                          />
                          <span>{colour.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Material Section */}
                <div className="edit-piece-subsection edit-piece-subsection-divider">
                  <div className="edit-piece-label-row">
                    <div className="edit-piece-material-title-wrap">
                      <span className="edit-piece-label">
                        Material{' '}
                        <span className="edit-piece-optional">
                          (optional · tap multiple for blends)
                        </span>
                      </span>
                      {selectedMaterials.length >= 2 && (
                        <span className="edit-piece-blend-pill">
                          Blend · {selectedMaterials.length}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="edit-piece-inline-action"
                      onClick={() => setMaterialGuideOpen(true)}
                    >
                      <ScanSearch size={13} />
                      <span>Identify material</span>
                    </button>
                  </div>

                  <div className="material-options" role="group" aria-label="Materials">
                    <button
                      type="button"
                      className={cn(
                        'material-option',
                        'material-option-unsure',
                        selectedMaterials.length === 0 && 'is-selected',
                      )}
                      aria-pressed={selectedMaterials.length === 0}
                      title="Leave material blank — you can add it later"
                      onClick={() => update('materials', [])}
                    >
                      <span className="material-option-thumb is-unsure" aria-hidden="true">
                        ?
                      </span>
                      Not sure
                    </button>
                    {MATERIAL_OPTIONS.map((material) => {
                      const selected = selectedMaterials.some(
                        (entry) => entry.toLowerCase() === material.toLowerCase(),
                      )
                      const thumb = materialThumb(material, state.materialImages)
                      return (
                        <button
                          key={material}
                          type="button"
                          className={cn('material-option', selected && 'is-selected')}
                          aria-pressed={selected}
                          onClick={() => toggleMaterial(material)}
                        >
                          <span
                            className={cn('material-option-thumb', !thumb && 'is-other')}
                            aria-hidden="true"
                          >
                            {thumb && <Photo src={thumb} alt="" className="material-option-thumb-img" />}
                          </span>
                          {material}
                        </button>
                      )
                    })}
                    {selectedMaterials
                      .filter(
                        (entry) =>
                          !MATERIAL_OPTIONS.some(
                            (option) => option.toLowerCase() === entry.toLowerCase(),
                          ),
                      )
                      .map((customMaterial) => (
                        <button
                          key={`custom-${customMaterial}`}
                          type="button"
                          className="material-option is-selected"
                          aria-pressed={true}
                          title={`Remove ${customMaterial}`}
                          onClick={() => toggleMaterial(customMaterial)}
                        >
                          <span className="material-option-thumb is-other" aria-hidden="true" />
                          {customMaterial}
                        </button>
                      ))}
                  </div>

                  <div className="edit-piece-custom-material-row">
                    <input
                      className="edit-piece-input edit-piece-input-sm"
                      value={materialInput}
                      onChange={(event) => setMaterialInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          addCustomMaterial()
                        }
                      }}
                      placeholder="Add custom fabric or blend (e.g. Bamboo, 60% Cotton / 40% Linen…)"
                      aria-label="Custom fabric or blend"
                    />
                    <button
                      type="button"
                      className="edit-piece-add-material-btn"
                      disabled={!materialInput.trim()}
                      onClick={addCustomMaterial}
                    >
                      <Plus size={14} />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>
            </details>

            {/* Card 3: Fit, Season & Notes */}
            <details open className="edit-piece-section-card">
              <summary className="edit-piece-section-summary">
                <div className="edit-piece-section-heading">
                  <SlidersHorizontal size={17} className="edit-piece-primary-icon edit-piece-desktop-icon" />
                  <span className="edit-piece-desktop-title">Fit, season &amp; notes</span>
                  <span className="edit-piece-mobile-title">Fit, Warmth &amp; Notes</span>
                </div>
                <div className="edit-piece-summary-right">
                  <span className="edit-piece-summary-chip edit-piece-mobile-pill">
                    {mobileFitSummary}
                  </span>
                  <ChevronDown size={18} className="edit-piece-chevron" aria-hidden="true" />
                </div>
              </summary>

              <div className="edit-piece-section-body edit-piece-section-body-spacious">
                <div className="edit-piece-fit-top-grid">
                  <label className="edit-piece-field">
                    <span className="edit-piece-label">Style</span>
                    <input
                      className="edit-piece-input"
                      list="style-presets"
                      value={draft.style}
                      onChange={(event) => update('style', event.target.value)}
                      placeholder="Feminine, classic…"
                    />
                    <datalist id="style-presets">
                      {STYLE_PRESETS.map((style) => (
                        <option key={style} value={style} />
                      ))}
                    </datalist>
                  </label>

                  <label className="edit-piece-field">
                    <span className="edit-piece-label">Season</span>
                    <select
                      className="edit-piece-input edit-piece-select"
                      value={draft.season}
                      onChange={(event) => update('season', event.target.value)}
                    >
                      {SEASON_OPTIONS.map((season) => (
                        <option key={season}>{season}</option>
                      ))}
                    </select>
                  </label>

                  <div className="edit-piece-field edit-piece-warmth-field">
                    <div className="edit-piece-label-row">
                      <span className="edit-piece-label">Warmth</span>
                      <span className="edit-piece-live-value">
                        {draft.warmth} · {WARMTH_LABELS[draft.warmth]}
                      </span>
                    </div>
                    <div className="edit-piece-warmth-group" role="group" aria-label="Warmth level">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <button
                          type="button"
                          key={level}
                          className={cn(
                            'edit-piece-warmth-btn',
                            draft.warmth === level && 'is-active',
                          )}
                          aria-pressed={draft.warmth === level}
                          onClick={() => update('warmth', level)}
                          title={WARMTH_LABELS[level]}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="edit-piece-two-col">
                  <label className="edit-piece-slider-card">
                    <span className="edit-piece-label-row">
                      <span className="edit-piece-label">Comfort</span>
                      <span className="edit-piece-live-value">
                        {draft.comfort} · {COMFORT_LABELS[draft.comfort]}
                      </span>
                    </span>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="1"
                      value={draft.comfort}
                      onChange={(event) => update('comfort', Number(event.target.value))}
                      className="edit-piece-range"
                    />
                    <span className="edit-piece-range-ends">
                      <span>Structured</span>
                      <span>Cloud-like</span>
                    </span>
                  </label>

                  <label className="edit-piece-slider-card">
                    <span className="edit-piece-label-row">
                      <span className="edit-piece-label">Walking ease</span>
                      <span className="edit-piece-live-value">
                        {draft.walking} · {WALKING_LABELS[draft.walking]}
                      </span>
                    </span>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="1"
                      value={draft.walking}
                      onChange={(event) => update('walking', Number(event.target.value))}
                      className="edit-piece-range"
                    />
                    <span className="edit-piece-range-ends">
                      <span>Dressy</span>
                      <span>All-day</span>
                    </span>
                  </label>
                </div>

                <label className="edit-piece-field">
                  <span className="edit-piece-label">
                    Notes <span className="edit-piece-optional">(optional)</span>
                  </span>
                  <textarea
                    className="edit-piece-textarea"
                    rows={2}
                    value={draft.notes}
                    onChange={(event) => update('notes', event.target.value)}
                    placeholder="Fit, fabric, styling ideas, modesty notes…"
                  />
                </label>

                {error && <FormError>{error}</FormError>}
              </div>
            </details>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => {
          setConfirmDeleteOpen(false)
          // The Wishlist card's Delete action opens this confirmation straight
          // from the card, so cancelling should dismiss the rest of the stack.
          if (confirmDeleteOnOpen) onClose()
        }}
        title={`Remove ${item?.name ?? 'this item'}?`}
        message={
          itemUsage.length > 0
            ? `This piece is used on ${itemUsage.length} planned ${itemUsage.length === 1 ? 'day' : 'days'}. Removing it will also clear it from ${itemUsage.length === 1 ? 'that day' : 'those days'}. Your other wardrobe pieces are untouched.`
            : 'It is not used in any outfit plans yet. Your other wardrobe pieces are untouched.'
        }
        details={
          itemUsage.length > 0 ? (
            <div className="confirm-usage">
              <p className="confirm-usage-title">
                <AlertTriangle size={15} />
                Used on {itemUsage.length} planned {itemUsage.length === 1 ? 'day' : 'days'}
              </p>
              <ul>
                {itemUsage.map((usage) => (
                  <li key={usage.dayId}>
                    <span>{usage.dayLabel}</span>
                    <span className="confirm-usage-meta">
                      {usage.tripName} · {usage.roles.join(' + ')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null
        }
        confirmLabel="Remove item"
        onConfirm={() => {
          if (!item) return
          deleteItem(item.id)
          notify(`${item.name} removed`)
          onClose()
        }}
      />

      <MaterialGuideModal
        open={materialGuideOpen}
        onClose={() => setMaterialGuideOpen(false)}
        highlighted={selectedMaterials}
        highlightLabel="In this piece"
      />
    </>
  )
}
