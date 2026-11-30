import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ImagePlus,
  Link2,
  Palette,
  Sparkles,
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
import { useWardrobe } from '../context/WardrobeContext'
import { cn, createItemId, fileToImageDataUrl, inferNameFromImageSource } from '../lib/utils'
import { imageUrlToDataUrl, removeImageBackground, type RemovalProgress } from '../lib/background'
import type { ItemDraft, WardrobeCategory, WardrobeItem } from '../types'
import { ConfirmDialog, FormError, Modal, Photo } from './ui'

interface ItemFormModalProps {
  open: boolean
  onClose: () => void
  item?: WardrobeItem | null
  initialCategory?: WardrobeCategory
}

const emptyDraft = (category: WardrobeCategory): ItemDraft => ({
  name: '',
  category,
  color: '',
  style: 'Feminine',
  season: 'All seasons',
  warmth: 3,
  comfort: 4,
  walking: 4,
  notes: '',
  image: '',
  imageUrl: '',
})

export function ItemFormModal({ open, onClose, item, initialCategory = 'Tops' }: ItemFormModalProps) {
  const { state, addItem, updateItem, deleteItem, notify } = useWardrobe()
  const [draft, setDraft] = useState<ItemDraft>(() => emptyDraft(initialCategory))
  const [error, setError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [photoStage, setPhotoStage] = useState<
    'idle' | 'preparing' | 'downloading' | 'processing'
  >('idle')
  const [photoProgress, setPhotoProgress] = useState(0)
  const [urlValue, setUrlValue] = useState('')
  const [removeBg, setRemoveBg] = useState(true)
  const [dragging, setDragging] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const suggestedName = useRef('')
  const processing = photoStage !== 'idle'

  useEffect(() => {
    if (!open) return
    if (item) {
      setDraft({
        name: item.name,
        category: item.category,
        color: item.color,
        style: item.style,
        season: item.season,
        warmth: item.warmth,
        comfort: item.comfort,
        walking: item.walking,
        notes: item.notes,
        image: item.image,
        imageUrl: item.imageUrl ?? '',
      })
    } else {
      setDraft(emptyDraft(initialCategory))
    }
    setError('')
    setPhotoError('')
    setPhotoStage('idle')
    setPhotoProgress(0)
    setUrlValue(item?.imageUrl ?? '')
    setRemoveBg(true)
    setDragging(false)
    setConfirmDeleteOpen(false)
    suggestedName.current = ''
  }, [open, item, initialCategory])

  const nextId = item?.id ?? createItemId(draft.category, state.wardrobe)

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
    if (!suggestion) return
    setDraft((current) => {
      // Never overwrite a name the user typed; only fill an empty field or
      // replace a name that we suggested from an earlier photo.
      if (current.name.trim() && current.name !== suggestedName.current) return current
      suggestedName.current = suggestion
      return { ...current, name: suggestion }
    })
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
      applySuggestedName(source)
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

    if (item) {
      updateItem({
        ...item,
        ...draft,
        name: draft.name.trim(),
        color: draft.color.trim(),
        style: draft.style.trim(),
        season: draft.season,
        notes: draft.notes.trim(),
        imageUrl: draft.imageUrl?.trim() || undefined,
      })
      notify(`${draft.name.trim()} updated`)
    } else {
      addItem({
        ...draft,
        name: draft.name.trim(),
        color: draft.color.trim(),
        style: draft.style.trim() || 'Personal',
        notes: draft.notes.trim(),
        imageUrl: draft.imageUrl?.trim() || undefined,
      })
      notify(`${draft.name.trim()} added to your wardrobe`)
    }
    onClose()
  }

  const categoryColor = CATEGORY_META[draft.category].color

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={item ? 'Edit this piece' : 'Add to your wardrobe'}
        kicker={item ? 'Wardrobe piece' : 'A new favourite'}
        size="large"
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
        <form id="item-form" onSubmit={handleSubmit} className="item-form-layout">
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
              onChange={(event) => {
                void handleFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
            {draft.image && (
              <button
                type="button"
                className="photo-change-link"
                onClick={() => fileInput.current?.click()}
                disabled={processing}
              >
                <UploadCloud size={15} />
                Choose a different photo
              </button>
            )}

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
                  className="text-input"
                  value={draft.name}
                  onChange={(event) => update('name', event.target.value)}
                  placeholder="e.g. Ivory lace blouse"
                  autoFocus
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

            <div className="field">
              <span className="field-label">
                <Palette size={14} /> Main colour
              </span>
              <input
                className="text-input"
                value={draft.color}
                onChange={(event) => update('color', event.target.value)}
                placeholder="e.g. Soft cream"
              />
              <div className="colour-swatches" aria-label="Colour suggestions">
                {ITEM_COLORS.map((colour) => (
                  <button
                    key={colour.name}
                    type="button"
                    className={cn(
                      'colour-swatch',
                      draft.color.toLowerCase() === colour.name.toLowerCase() && 'is-selected',
                    )}
                    style={{ backgroundColor: colour.hex }}
                    title={colour.name}
                    aria-label={`Use ${colour.name}`}
                    onClick={() => update('color', colour.name)}
                  />
                ))}
              </div>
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
        onClose={() => setConfirmDeleteOpen(false)}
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
    </>
  )
}
