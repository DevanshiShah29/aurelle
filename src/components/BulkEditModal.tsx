import { Check } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  ITEM_COLORS,
  SEASON_OPTIONS,
  WARDROBE_CATEGORIES,
  WARMTH_LABELS,
} from '../data/categories'
import { colourSwatchBackground } from '../data/colourGroups'
import { MATERIAL_OPTIONS } from '../data/materials'
import {
  normalizeMaterialList,
  summarizeBulkEdit,
  type BulkMaterialsMode,
  type BulkWardrobePatch,
} from '../lib/bulkEdit'
import { cn } from '../lib/utils'
import type {
  WardrobeCategory,
  WardrobeItem,
  WardrobeMaterial,
  WardrobeOwnership,
} from '../types'
import { Modal } from './ui'

interface BulkEditModalProps {
  open: boolean
  onClose: () => void
  wardrobe: readonly WardrobeItem[]
  selectedIds: ReadonlySet<string>
  onConfirm: (patch: BulkWardrobePatch) => void
}

export function BulkEditModal({
  open,
  onClose,
  wardrobe,
  selectedIds,
  onConfirm,
}: BulkEditModalProps) {
  const [applyCategory, setApplyCategory] = useState(false)
  const [category, setCategory] = useState<WardrobeCategory>('Tops')

  const [applyOwnership, setApplyOwnership] = useState(false)
  const [ownership, setOwnership] = useState<WardrobeOwnership>('owned')

  const [applySeason, setApplySeason] = useState(false)
  const [season, setSeason] = useState<string>('All seasons')

  const [applyWarmth, setApplyWarmth] = useState(false)
  const [warmth, setWarmth] = useState<number>(2)

  const [applyColor, setApplyColor] = useState(false)
  const [color, setColor] = useState<string>('Black')

  const [applyMaterials, setApplyMaterials] = useState(false)
  const [materialsMode, setMaterialsMode] = useState<BulkMaterialsMode>('add')
  const [materials, setMaterials] = useState<WardrobeMaterial[]>([])
  const [materialInput, setMaterialInput] = useState('')

  const [applyFavourite, setApplyFavourite] = useState(false)
  const [favourite, setFavourite] = useState<boolean>(true)

  useEffect(() => {
    if (!open) return
    setApplyCategory(false)
    setCategory('Tops')
    setApplyOwnership(false)
    setOwnership('owned')
    setApplySeason(false)
    setSeason('All seasons')
    setApplyWarmth(false)
    setWarmth(2)
    setApplyColor(false)
    setColor('Black')
    setApplyMaterials(false)
    setMaterialsMode('add')
    setMaterials([])
    setMaterialInput('')
    setApplyFavourite(false)
    setFavourite(true)
  }, [open])

  const toggleMaterial = (material: WardrobeMaterial) => {
    setMaterials((current) =>
      current.includes(material)
        ? current.filter((entry) => entry !== material)
        : normalizeMaterialList([...current, material]),
    )
  }

  const addCustomMaterials = () => {
    if (!materialInput.trim()) return
    setMaterials((current) => normalizeMaterialList([...current, materialInput]))
    setMaterialInput('')
  }

  const patch = useMemo<BulkWardrobePatch>(() => {
    const next: BulkWardrobePatch = {}
    if (applyCategory) next.category = category
    if (applyOwnership) next.ownership = ownership
    if (applySeason) next.season = season
    if (applyWarmth) next.warmth = warmth
    if (applyColor && color.trim()) next.color = color.trim()
    if (applyMaterials) {
      next.materials = normalizeMaterialList([
        ...materials,
        ...(materialInput.trim() ? [materialInput] : []),
      ])
      next.materialsMode = materialsMode
    }
    if (applyFavourite) next.favourite = favourite
    return next
  }, [
    applyCategory,
    category,
    applyOwnership,
    ownership,
    applySeason,
    season,
    applyWarmth,
    warmth,
    applyColor,
    color,
    applyMaterials,
    materials,
    materialInput,
    materialsMode,
    applyFavourite,
    favourite,
  ])

  const summary = useMemo(
    () => summarizeBulkEdit(wardrobe, selectedIds, patch),
    [wardrobe, selectedIds, patch],
  )

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (summary.modifiedCount === 0) return
    onConfirm(patch)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      kicker={`${selectedIds.size} ${selectedIds.size === 1 ? 'piece' : 'pieces'} selected`}
      title="Bulk edit wardrobe pieces"
      size="large"
      variant="sheet"
      footer={
        <div className="modal-footer-split">
          <span className="bulk-footer-note">
            Photos, IDs and wishlist details stay untouched.
          </span>
          <div className="modal-footer-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              form="bulk-edit-form"
              className="button button-primary"
              disabled={summary.modifiedCount === 0}
            >
              <Check size={16} />
              Apply to {summary.modifiedCount}{' '}
              {summary.modifiedCount === 1 ? 'piece' : 'pieces'}
            </button>
          </div>
        </div>
      }
    >
      <form id="bulk-edit-form" className="bulk-edit-form" onSubmit={handleSubmit}>
        <div className="bulk-field-list">
          <div className={cn('bulk-field-row', applyCategory && 'is-active')}>
            <label className="bulk-field-toggle">
              <input
                type="checkbox"
                checked={applyCategory}
                onChange={(event) => setApplyCategory(event.target.checked)}
              />
              <span>Category</span>
            </label>
            {applyCategory && (
              <div className="bulk-field-control">
                <select
                  className="text-input select-input"
                  aria-label="Category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value as WardrobeCategory)}
                >
                  {WARDROBE_CATEGORIES.map((entry) => (
                    <option key={entry} value={entry}>
                      {entry}
                    </option>
                  ))}
                </select>
                <p className="field-hint">
                  Moving categories keeps existing day and look assignments intact without
                  overwriting occupied slots.
                </p>
              </div>
            )}
          </div>

          <div className={cn('bulk-field-row', applyOwnership && 'is-active')}>
            <label className="bulk-field-toggle">
              <input
                type="checkbox"
                checked={applyOwnership}
                onChange={(event) => setApplyOwnership(event.target.checked)}
              />
              <span>Ownership</span>
            </label>
            {applyOwnership && (
              <div className="bulk-field-control">
                <div className="segmented-control" role="group" aria-label="Ownership">
                  <button
                    type="button"
                    className={cn('segment', ownership === 'owned' && 'is-active')}
                    aria-pressed={ownership === 'owned'}
                    onClick={() => setOwnership('owned')}
                  >
                    Owned
                  </button>
                  <button
                    type="button"
                    className={cn('segment', ownership === 'wishlist' && 'is-active')}
                    aria-pressed={ownership === 'wishlist'}
                    onClick={() => setOwnership('wishlist')}
                  >
                    Wishlist
                  </button>
                </div>
                {ownership === 'wishlist' ? (
                  <p className="bulk-warning-note" role="note">
                    Moving selected pieces to Wishlist will remove them from packed items and hide
                    them from the Owned view. Their outfit assignments will remain intact. You can
                    undo this change.
                  </p>
                ) : (
                  <p className="field-hint">
                    Existing wishlist priority and product links are preserved if you move pieces
                    back later.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className={cn('bulk-field-row', applySeason && 'is-active')}>
            <label className="bulk-field-toggle">
              <input
                type="checkbox"
                checked={applySeason}
                onChange={(event) => setApplySeason(event.target.checked)}
              />
              <span>Season</span>
            </label>
            {applySeason && (
              <div className="bulk-field-control">
                <select
                  className="text-input select-input"
                  aria-label="Season"
                  value={season}
                  onChange={(event) => setSeason(event.target.value)}
                >
                  {SEASON_OPTIONS.map((entry) => (
                    <option key={entry} value={entry}>
                      {entry}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className={cn('bulk-field-row', applyWarmth && 'is-active')}>
            <label className="bulk-field-toggle">
              <input
                type="checkbox"
                checked={applyWarmth}
                onChange={(event) => setApplyWarmth(event.target.checked)}
              />
              <span>Warmth</span>
            </label>
            {applyWarmth && (
              <div className="bulk-field-control">
                <div className="segmented-control" role="group" aria-label="Warmth level">
                  {[1, 2, 3, 4, 5].map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={cn('segment', warmth === level && 'is-active')}
                      aria-pressed={warmth === level}
                      onClick={() => setWarmth(level)}
                    >
                      {level} · {WARMTH_LABELS[level]}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={cn('bulk-field-row', applyColor && 'is-active')}>
            <label className="bulk-field-toggle">
              <input
                type="checkbox"
                checked={applyColor}
                onChange={(event) => setApplyColor(event.target.checked)}
              />
              <span>Primary colour</span>
            </label>
            {applyColor && (
              <div className="bulk-field-control">
                <div className="bulk-colour-grid">
                  {ITEM_COLORS.map((entry) => (
                    <button
                      key={entry.name}
                      type="button"
                      className={cn('bulk-colour-chip', color === entry.name && 'is-active')}
                      aria-pressed={color === entry.name}
                      onClick={() => setColor(entry.name)}
                    >
                      <span
                        className="colour-dot"
                        style={{ background: colourSwatchBackground(entry.name) }}
                        aria-hidden="true"
                      />
                      <span>{entry.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={cn('bulk-field-row', applyMaterials && 'is-active')}>
            <label className="bulk-field-toggle">
              <input
                type="checkbox"
                checked={applyMaterials}
                onChange={(event) => setApplyMaterials(event.target.checked)}
              />
              <span>Materials</span>
            </label>
            {applyMaterials && (
              <div className="bulk-field-control">
                <div
                  className="segmented-control"
                  role="group"
                  aria-label="Material update mode"
                >
                  <button
                    type="button"
                    className={cn('segment', materialsMode === 'add' && 'is-active')}
                    aria-pressed={materialsMode === 'add'}
                    onClick={() => setMaterialsMode('add')}
                  >
                    Add to existing
                  </button>
                  <button
                    type="button"
                    className={cn('segment', materialsMode === 'replace' && 'is-active')}
                    aria-pressed={materialsMode === 'replace'}
                    onClick={() => setMaterialsMode('replace')}
                  >
                    Replace existing
                  </button>
                </div>
                <div className="bulk-material-chips">
                  {MATERIAL_OPTIONS.slice(0, 18).map((mat) => {
                    const active = materials.includes(mat)
                    return (
                      <button
                        key={mat}
                        type="button"
                        className={cn('filter-chip', active && 'is-active')}
                        aria-pressed={active}
                        onClick={() => toggleMaterial(mat)}
                      >
                        {mat}
                      </button>
                    )
                  })}
                </div>
                <div className="photo-url-row">
                  <input
                    type="text"
                    className="text-input"
                    aria-label="Custom material"
                    placeholder="Add custom material (e.g. Modal, Poplin)"
                    value={materialInput}
                    onChange={(event) => setMaterialInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        addCustomMaterials()
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="button button-quiet button-small"
                    onClick={addCustomMaterials}
                    disabled={!materialInput.trim()}
                  >
                    Add
                  </button>
                </div>
                {materials.length > 0 && (
                  <p className="field-hint">
                    Normalized selection: {materials.join(', ')}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className={cn('bulk-field-row', applyFavourite && 'is-active')}>
            <label className="bulk-field-toggle">
              <input
                type="checkbox"
                checked={applyFavourite}
                onChange={(event) => setApplyFavourite(event.target.checked)}
              />
              <span>Favourite</span>
            </label>
            {applyFavourite && (
              <div className="bulk-field-control">
                <div className="segmented-control" role="group" aria-label="Favourite status">
                  <button
                    type="button"
                    className={cn('segment', favourite && 'is-active')}
                    aria-pressed={favourite}
                    onClick={() => setFavourite(true)}
                  >
                    Mark as favourite
                  </button>
                  <button
                    type="button"
                    className={cn('segment', !favourite && 'is-active')}
                    aria-pressed={!favourite}
                    onClick={() => setFavourite(false)}
                  >
                    Remove from favourites
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bulk-preview" role="status" aria-live="polite">
          {summary.modifiedCount === 0 ? (
            <p className="bulk-preview-empty">
              Select at least one field with a new value to preview changes.
            </p>
          ) : (
            <>
              <p className="bulk-preview-headline">
                <strong>
                  {summary.modifiedCount} {summary.modifiedCount === 1 ? 'piece' : 'pieces'}
                </strong>{' '}
                will change
                {summary.unchangedCount > 0
                  ? ` (${summary.unchangedCount} already ${summary.unchangedCount === 1 ? 'matches' : 'match'})`
                  : ''}
                .
              </p>
              <ul className="bulk-preview-list">
                {summary.fieldSummaries.map((entry) => (
                  <li key={entry.field}>
                    {entry.label}: {entry.changedCount}{' '}
                    {entry.changedCount === 1 ? 'piece' : 'pieces'}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </form>
    </Modal>
  )
}
