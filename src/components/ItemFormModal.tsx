import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Heart,
  ImagePlus,
  Link2,
  Palette,
  Plus,
  ScanSearch,
  Sparkles,
  Star,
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
  CATEGORY_META,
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
import type { ItemDraft, WardrobeCategory, WardrobeItem, WardrobeMaterial, WardrobeOwnership, WishlistPriority } from '../types'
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
      setColourNote(`Detected ${detected.name.toLowerCase()} from the photo — adjust if needed.`)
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
      setColourNote(`Detected ${detected.name.toLowerCase()} from the photo — adjust if needed.`)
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
      if (isWishlistDraft) {
        if (draftPriority === 'must-have') newDraft.wishlistPriority = 'must-have'
        if (trimmedProductUrl) newDraft.productUrl = trimmedProductUrl
      }
      addItem(newDraft)
      notify(`${draft.name.trim()} added to your wardrobe`)
    }
    onClose()
  }

  const categoryColor = CATEGORY_META[draft.category].color
  const primaryKey = draft.color.trim().toLowerCase()
  const secondaryCount = draft.secondaryColors?.length ?? 0
  const selectedMaterials = draft.materials ?? []
  const draftIsMustHave = draft.wishlistPriority === 'must-have'

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={item ? 'Edit this piece' : 'Add to your wardrobe'}
        kicker={item ? 'Wardrobe piece' : 'A new favourite'}
        size="large"
        variant="sheet"
        footer={
          <div className="modal-footer-split">
            {item ? (
              <button
                type="button"
                className="button button-quiet button-danger-text"
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 size={16} />
                Delete item
              </button>
            ) : (
              <span />
            )}
            <div className="modal-footer-actions">
              <button type="button" className="button button-quiet" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" form="item-form" className="button button-primary" disabled={processing}>
                {item ? 'Save changes' : 'Add to wardrobe'}
              </button>
            </div>
          </div>
        }
      >
        <form id="item-form" onSubmit={handleSubmit} className="item-form-layout" noValidate>
          <div className="item-photo-column">
            <div
              className={cn(
                'photo-dropzone',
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
                if (event.key === 'Enter' || event.key === ' ') fileInput.current?.click()
              }}
            >
              {draft.image ? (
                <>
                  <Photo src={draft.image} alt="Wardrobe item preview" className="dropzone-image" />
                  {processing ? (
                    <div className="photo-processing-overlay">
                      <span className="spinner" />
                      <span>{processingLabel}</span>
                    </div>
                  ) : (
                    <span className="photo-replace">
                      <ImagePlus size={15} />
                      Replace photo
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

            <div className="photo-url-separator">
              <span>or paste a link</span>
            </div>
            <div className="photo-url-row">
              <input
                className="text-input"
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
                placeholder="https://…/coat.jpg"
                disabled={processing}
                aria-label="Image URL"
                spellCheck={false}
                autoComplete="off"
              />
              <button
                type="button"
                className="button button-primary button-small photo-url-button"
                onClick={() => void handleUrl()}
                disabled={processing || !urlValue.trim()}
              >
                {processing ? <span className="spinner spinner-light" /> : <Link2 size={15} />}
                Use
              </button>
            </div>
            <p className="field-hint">
              Direct link to a .jpg, .png or .webp image. No photo needed.
            </p>

            <label className="photo-toggle">
              <input
                type="checkbox"
                checked={removeBg}
                onChange={(event) => setRemoveBg(event.target.checked)}
                disabled={processing}
              />
              <span>
                <span className="photo-toggle-label">
                  <Sparkles size={14} />
                  Remove background automatically
                </span>
                <small>
                  Uses an on-device AI model — your photos never leave this device.
                </small>
              </span>
            </label>
            {photoError && <FormError>{photoError}</FormError>}

            <div className="id-card" style={{ borderColor: `${categoryColor}33` }}>
              <div className="id-card-icon" style={{ background: CATEGORY_META[draft.category].softColor, color: categoryColor }}>
                <Link2 size={17} />
              </div>
              <div>
                <span className="field-label">Wardrobe ID</span>
                <strong>{nextId}</strong>
                <p>{item ? 'Kept fixed so your outfit plans stay linked.' : 'Created automatically · links to every outfit.'}</p>
              </div>
            </div>
          </div>

          <div className="item-fields-column">
            <div className="form-grid-two">
              <label className="field">
                <span className="field-label">Item name</span>
                <input
                  ref={nameInputRef}
                  className="text-input"
                  value={draft.name}
                  onChange={(event) => update('name', event.target.value)}
                  placeholder="e.g. Ivory lace blouse"
                />
              </label>
              <label className="field">
                <span className="field-label">Category</span>
                <select
                  className="text-input select-input"
                  value={draft.category}
                  onChange={(event) => update('category', event.target.value as WardrobeCategory)}
                >
                  {WARDROBE_CATEGORIES.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="field ownership-field">
              <span className="field-label">Ownership</span>
              <div className="segmented-control ownership-control" role="group" aria-label="Ownership">
                <button
                  type="button"
                  className={cn('segment', draft.ownership === 'owned' && 'is-active')}
                  aria-pressed={draft.ownership === 'owned'}
                  onClick={() => update('ownership', 'owned')}
                >
                  <CheckCircle2 size={14} />
                  I own this
                </button>
                <button
                  type="button"
                  className={cn('segment', draft.ownership === 'wishlist' && 'is-active')}
                  aria-pressed={draft.ownership === 'wishlist'}
                  onClick={() => update('ownership', 'wishlist')}
                >
                  <Heart
                    size={14}
                    fill={draft.ownership === 'wishlist' ? 'currentColor' : 'none'}
                  />
                  Wishlist
                </button>
              </div>
              <span className="field-hint">
                {draft.ownership === 'wishlist'
                  ? 'Kept for outfit inspiration and clearly marked as not owned. It stays available when you plan looks.'
                  : 'A real piece in your wardrobe, ready to wear and plan with.'}
              </span>
            </div>

            {draft.ownership === 'wishlist' && (
              <div className="wishlist-form-fields">
                <div className="field">
                  <span className="field-label">Wishlist priority</span>
                  <div
                    className="segmented-control wishlist-priority-control"
                    role="group"
                    aria-label="Wishlist priority"
                  >
                    <button
                      type="button"
                      className={cn('segment', !draftIsMustHave && 'is-active')}
                      aria-pressed={!draftIsMustHave}
                      onClick={() => {
                        setPriorityTouched(true)
                        update('wishlistPriority', 'considering')
                      }}
                    >
                      <Heart size={14} fill={!draftIsMustHave ? 'currentColor' : 'none'} />
                      Considering
                    </button>
                    <button
                      type="button"
                      className={cn('segment', draftIsMustHave && 'is-active')}
                      aria-pressed={draftIsMustHave}
                      onClick={() => {
                        setPriorityTouched(true)
                        update('wishlistPriority', 'must-have')
                      }}
                    >
                      <Star size={14} fill={draftIsMustHave ? 'currentColor' : 'none'} />
                      Must-have
                    </button>
                  </div>
                  <span className="field-hint">
                    A light signal for how much you want it. Unset priority reads as Considering.
                  </span>
                </div>

                <label className="field">
                  <span className="field-label">
                    Product link <span className="field-optional">optional</span>
                  </span>
                  <input
                    className={cn('text-input', productError && 'is-invalid')}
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

            <div className="field colour-field">
              <div className="colour-field-head">
                <span className="field-label">
                  <Palette size={14} /> Main colour
                </span>
                <button
                  type="button"
                  className="colour-detect-button"
                  onClick={() => void detectFromPhoto()}
                  disabled={!draft.image || detecting || processing}
                >
                  {detecting ? <span className="spinner spinner-tiny" /> : <Sparkles size={12} />}
                  {detecting ? 'Detecting…' : 'Detect from photo'}
                </button>
              </div>
              <div className="colour-input-wrap">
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
                  className="text-input colour-text-input"
                  value={draft.color}
                  onChange={(event) => update('color', event.target.value)}
                  placeholder="e.g. White, Soft cream, Navy…"
                />
              </div>
              <div className="colour-swatches" aria-label="Main colour suggestions">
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
              {colourNote && <span className="field-hint">{colourNote}</span>}
            </div>

            <div className="field colour-secondary-field">
              <span className="field-label">
                Also has <span className="field-optional">optional</span>
              </span>
              <div
                className="colour-swatches colour-swatches-secondary"
                aria-label="Additional colour suggestions"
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
              <span className="field-hint">
                {secondaryCount >= MAX_SECONDARY_COLOURS
                  ? `${secondaryCount} of ${MAX_SECONDARY_COLOURS} extra colours · tap a selected colour to swap it`
                  : secondaryCount > 0
                    ? `${secondaryCount} of ${MAX_SECONDARY_COLOURS} extra colours · the main colour keeps priority`
                    : 'Tap any extra colours in this piece — useful for prints, stripes and trims.'}
              </span>
            </div>

            <div className="field material-field">
              <div className="material-field-head">
                <span className="field-label">
                  Material <span className="field-optional">optional</span>
                  {selectedMaterials.length >= 2 && (
                    <span className="material-blend-pill">
                      Blend · {selectedMaterials.length}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  className="colour-detect-button material-guide-button"
                  onClick={() => setMaterialGuideOpen(true)}
                >
                  <ScanSearch size={12} />
                  Identify material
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
              <div className="material-custom-row">
                <input
                  className="text-input"
                  value={materialInput}
                  onChange={(event) => setMaterialInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      addCustomMaterial()
                    }
                  }}
                  placeholder="Add custom fabric or blend (e.g. Bamboo, 60% Cotton / 40% Linen…)"
                  aria-label="Add custom fabric or blend"
                />
                <button
                  type="button"
                  className="button button-secondary"
                  disabled={!materialInput.trim()}
                  onClick={addCustomMaterial}
                >
                  <Plus size={15} />
                  Add
                </button>
              </div>
              <span className="field-hint">
                {selectedMaterials.length >= 2
                  ? `Blend: ${selectedMaterials.join(' + ')} · tap any chip to adjust.`
                  : 'Pick every fabric in this piece — tap multiple for blends, or type a custom fabric/blend above.'}
              </span>
            </div>

            <div className="form-grid-two">
              <label className="field">
                <span className="field-label">Style</span>
                <input
                  className="text-input"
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
              <label className="field">
                <span className="field-label">Season</span>
                <select
                  className="text-input select-input"
                  value={draft.season}
                  onChange={(event) => update('season', event.target.value)}
                >
                  {SEASON_OPTIONS.map((season) => (
                    <option key={season}>{season}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="field">
              <span className="field-label">Warmth level</span>
              <div className="segmented-control warmth-control">
                {[1, 2, 3, 4, 5].map((level) => (
                  <button
                    type="button"
                    key={level}
                    className={cn('segment', draft.warmth === level && 'is-active')}
                    onClick={() => update('warmth', level)}
                    title={WARMTH_LABELS[level]}
                  >
                    <span>{level}</span>
                  </button>
                ))}
              </div>
              <span className="field-hint">{WARMTH_LABELS[draft.warmth]} · 1 is featherlight, 5 is extra warm</span>
            </div>

            <div className="sliders-grid">
              <label className="field range-field">
                <span className="field-label">
                  Comfort <em>{COMFORT_LABELS[draft.comfort]}</em>
                </span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={draft.comfort}
                  onChange={(event) => update('comfort', Number(event.target.value))}
                />
                <span className="range-ends">
                  <span>Structured</span>
                  <span>Cloud-like</span>
                </span>
              </label>
              <label className="field range-field">
                <span className="field-label">
                  Walking ease <em>{WALKING_LABELS[draft.walking]}</em>
                </span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={draft.walking}
                  onChange={(event) => update('walking', Number(event.target.value))}
                />
                <span className="range-ends">
                  <span>Dressy</span>
                  <span>All-day</span>
                </span>
              </label>
            </div>

            <label className="field">
              <span className="field-label">
                Notes <span className="field-optional">optional</span>
              </span>
              <textarea
                className="text-input text-area"
                rows={3}
                value={draft.notes}
                onChange={(event) => update('notes', event.target.value)}
                placeholder="Fit, fabric, styling ideas, modesty notes…"
              />
            </label>

            {error && <FormError>{error}</FormError>}
            <div className="form-reassurance">
              <Sparkles size={14} />
              Your photo is saved on this device and stays linked to {nextId}.
            </div>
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
