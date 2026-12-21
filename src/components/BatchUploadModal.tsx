import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Heart,
  ImagePlus,
  RotateCcw,
  Shirt,
  Square,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { ITEM_COLORS, WARDROBE_CATEGORIES } from '../data/categories'
import { colourSwatchBackground } from '../data/colourGroups'
import { useWardrobe } from '../context/WardrobeContext'
import {
  MAX_BATCH_FILES,
  MAX_BATCH_OUTPUT_BYTES,
  MAX_STATE_PAYLOAD_BYTES,
  computeCumulativeOutputBytes,
  createBatchItemDraft,
  estimateDataUrlBytes,
  estimateJsonBytes,
  formatBytes,
  getBatchReadiness,
  validateBatchSelection,
  wouldExceedOutputCap,
  wouldExceedStateCap,
  type BatchQueueItem,
} from '../lib/batchUpload'
import {
  fileToImageDataUrl,
  removeImageBackground,
  type RemovalProgress,
} from '../lib/background'
import { detectDominantColour } from '../lib/colourDetection'
import { cn } from '../lib/utils'
import type { WardrobeCategory, WardrobeOwnership } from '../types'
import { ConfirmDialog, FormError, Modal } from './ui'

interface BatchUploadModalProps {
  open: boolean
  onClose: () => void
  initialCategory?: WardrobeCategory
  initialOwnership?: WardrobeOwnership
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 0)
  })
}

export function BatchUploadModal({
  open,
  onClose,
  initialCategory = 'Tops',
  initialOwnership = 'owned',
}: BatchUploadModalProps) {
  const { state, addItems, notify } = useWardrobe()
  const [items, setItems] = useState<BatchQueueItem[]>([])
  const [defaultCategory, setDefaultCategory] = useState<WardrobeCategory>(initialCategory)
  const [defaultOwnership, setDefaultOwnership] = useState<WardrobeOwnership>(initialOwnership)
  const [removeBg, setRemoveBg] = useState(true)
  const [dragging, setDragging] = useState(false)
  const [selectionNotice, setSelectionNotice] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({})

  const fileInputRef = useRef<HTMLInputElement>(null)
  const filesByIdRef = useRef<Map<string, File>>(new Map())
  const previewUrlsRef = useRef<Record<string, string>>({})
  const itemsRef = useRef<BatchQueueItem[]>([])
  const isProcessingRef = useRef(false)
  const cancelRequestedRef = useRef(false)
  const runIdRef = useRef(0)
  const nextSeqRef = useRef(1)

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    previewUrlsRef.current = previewUrls
  }, [previewUrls])

  const revokePreviewUrl = useCallback((localId: string) => {
    const existing = previewUrlsRef.current[localId]
    if (existing) {
      URL.revokeObjectURL(existing)
      setPreviewUrls((current) => {
        if (!(localId in current)) return current
        const next = { ...current }
        delete next[localId]
        return next
      })
    }
  }, [])

  const revokeAllResources = useCallback(() => {
    for (const url of Object.values(previewUrlsRef.current)) {
      URL.revokeObjectURL(url)
    }
    previewUrlsRef.current = {}
    setPreviewUrls({})
    filesByIdRef.current.clear()
  }, [])

  useEffect(() => {
    if (!open) return
    runIdRef.current += 1
    isProcessingRef.current = false
    cancelRequestedRef.current = false
    revokeAllResources()
    setItems([])
    setDefaultCategory(initialCategory)
    setDefaultOwnership(initialOwnership)
    setRemoveBg(true)
    setDragging(false)
    setSelectionNotice('')
    setSaveError('')
    setSaving(false)
    setConfirmDiscardOpen(false)
  }, [open, initialCategory, initialOwnership, revokeAllResources])

  useEffect(() => {
    return () => {
      runIdRef.current += 1
      for (const url of Object.values(previewUrlsRef.current)) {
        URL.revokeObjectURL(url)
      }
      filesByIdRef.current.clear()
    }
  }, [])

  const existingStateBytes = useMemo(() => {
    if (!open) return 0
    return estimateJsonBytes(state)
  }, [open, state])

  const readiness = useMemo(() => getBatchReadiness(items), [items])

  const stateCapExceeded = useMemo(() => {
    if (readiness.readyItems.length === 0) return false
    return wouldExceedStateCap(
      existingStateBytes,
      readiness.readyItems.map((entry) => entry.draft),
      MAX_STATE_PAYLOAD_BYTES,
    )
  }, [existingStateBytes, readiness.readyItems])

  const processQueue = useCallback(async () => {
    if (isProcessingRef.current) return
    isProcessingRef.current = true
    cancelRequestedRef.current = false
    const runId = ++runIdRef.current

    try {
      while (true) {
        if (cancelRequestedRef.current || runIdRef.current !== runId) {
          setItems((current) =>
            current.map((entry) =>
              entry.status === 'queued'
                ? { ...entry, status: 'cancelled', stage: undefined, error: 'Processing stopped' }
                : entry,
            ),
          )
          break
        }

        const nextQueued = itemsRef.current.find((entry) => entry.status === 'queued')
        if (!nextQueued) break

        const file = filesByIdRef.current.get(nextQueued.localId)
        if (!file) {
          setItems((current) =>
            current.map((entry) =>
              entry.localId === nextQueued.localId
                ? {
                    ...entry,
                    status: 'error',
                    stage: undefined,
                    error: 'Original file is no longer available.',
                  }
                : entry,
            ),
          )
          continue
        }

        setItems((current) =>
          current.map((entry) =>
            entry.localId === nextQueued.localId
              ? { ...entry, status: 'processing', stage: 'preparing', progress: 0, error: undefined }
              : entry,
          ),
        )

        try {
          const image = removeBg
            ? await removeImageBackground(file, (progress: RemovalProgress) => {
                if (runIdRef.current !== runId) return
                setItems((current) =>
                  current.map((entry) =>
                    entry.localId === nextQueued.localId
                      ? {
                          ...entry,
                          stage: progress.stage === 'downloading' ? 'downloading' : 'processing',
                          progress: progress.percent,
                        }
                      : entry,
                  ),
                )
              })
            : await fileToImageDataUrl(file)

          if (cancelRequestedRef.current || runIdRef.current !== runId) {
            setItems((current) =>
              current.map((entry) =>
                entry.localId === nextQueued.localId
                  ? {
                      ...entry,
                      status: 'cancelled',
                      stage: undefined,
                      progress: 0,
                      error: 'Processing stopped',
                    }
                  : entry,
              ),
            )
            continue
          }

          const outputBytes = estimateDataUrlBytes(image)
          const currentOutputBytes = computeCumulativeOutputBytes(itemsRef.current)
          if (wouldExceedOutputCap(currentOutputBytes, outputBytes, MAX_BATCH_OUTPUT_BYTES)) {
            setItems((current) =>
              current.map((entry) =>
                entry.localId === nextQueued.localId
                  ? {
                      ...entry,
                      status: 'error',
                      stage: undefined,
                      progress: 0,
                      error: 'Batch output limit (25 MB) reached — remove a piece or add these first.',
                    }
                  : entry,
              ),
            )
            continue
          }

          const currentReadyDrafts = itemsRef.current
            .filter((entry) => entry.status === 'ready')
            .map((entry) => entry.draft)
          const candidateDraft = { ...nextQueued.draft, image }
          if (
            wouldExceedStateCap(
              existingStateBytes,
              [...currentReadyDrafts, candidateDraft],
              MAX_STATE_PAYLOAD_BYTES,
            )
          ) {
            setItems((current) =>
              current.map((entry) =>
                entry.localId === nextQueued.localId
                  ? {
                      ...entry,
                      status: 'error',
                      stage: undefined,
                      progress: 0,
                      error: 'Total wardrobe save size would exceed the 100 MB limit.',
                    }
                  : entry,
              ),
            )
            continue
          }

          setItems((current) =>
            current.map((entry) =>
              entry.localId === nextQueued.localId
                ? { ...entry, stage: 'detecting', progress: 100 }
                : entry,
            ),
          )

          let detectedColor = ''
          try {
            const latestItem =
              itemsRef.current.find((entry) => entry.localId === nextQueued.localId) ?? nextQueued
            const detected = await detectDominantColour(
              image,
              latestItem.draft.category,
              latestItem.draft.name.trim(),
            )
            if (detected?.name) {
              detectedColor = detected.name
            }
          } catch {
            // Leave colour empty so the UI visibly flags it for manual selection.
          }

          if (runIdRef.current !== runId) break

          setItems((current) =>
            current.map((entry) => {
              if (entry.localId !== nextQueued.localId) return entry
              const existingColor = entry.draft.color.trim()
              return {
                ...entry,
                status: 'ready',
                stage: undefined,
                progress: 100,
                outputBytes,
                error: undefined,
                draft: {
                  ...entry.draft,
                  image,
                  color: existingColor || detectedColor,
                },
              }
            }),
          )
        } catch (caught) {
          if (runIdRef.current !== runId) break
          const message =
            caught instanceof Error ? caught.message : 'That photo could not be processed.'
          setItems((current) =>
            current.map((entry) =>
              entry.localId === nextQueued.localId
                ? {
                    ...entry,
                    status: 'error',
                    stage: undefined,
                    progress: 0,
                    error: message,
                  }
                : entry,
            ),
          )
        } finally {
          revokePreviewUrl(nextQueued.localId)
        }

        await yieldToMainThread()
      }
    } finally {
      if (runIdRef.current === runId) {
        isProcessingRef.current = false
      }
    }
  }, [existingStateBytes, removeBg, revokePreviewUrl])

  const enqueueFiles = useCallback(
    (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList)
      if (incoming.length === 0) return

      setSaveError('')
      const validation = validateBatchSelection(itemsRef.current.length, incoming, MAX_BATCH_FILES)
      setSelectionNotice(validation.message ?? '')
      if (validation.accepted.length === 0) return

      const newPreviews: Record<string, string> = {}
      const newItems: BatchQueueItem[] = validation.accepted.map((file) => {
        const localId = `batch-${nextSeqRef.current++}`
        filesByIdRef.current.set(localId, file)
        try {
          newPreviews[localId] = URL.createObjectURL(file)
        } catch {
          // Ignore preview failures in restricted environments.
        }
        return {
          localId,
          fileName: file.name,
          fileSize: file.size,
          status: 'queued',
          progress: 0,
          outputBytes: 0,
          draft: createBatchItemDraft(file.name, {
            category: defaultCategory,
            ownership: defaultOwnership,
          }),
        }
      })

      setPreviewUrls((current) => ({ ...current, ...newPreviews }))
      const combined = [...itemsRef.current, ...newItems]
      itemsRef.current = combined
      setItems(combined)
      void processQueue()
    },
    [defaultCategory, defaultOwnership, processQueue],
  )

  const handleStopProcessing = () => {
    cancelRequestedRef.current = true
  }

  const handleRetryItem = (localId: string) => {
    setSaveError('')
    const updated = itemsRef.current.map((entry) =>
      entry.localId === localId
        ? { ...entry, status: 'queued' as const, stage: undefined, progress: 0, error: undefined }
        : entry,
    )
    itemsRef.current = updated
    setItems(updated)
    void processQueue()
  }

  const handleRetryAllFailed = () => {
    setSaveError('')
    const updated = itemsRef.current.map((entry) =>
      entry.status === 'error' || entry.status === 'cancelled'
        ? { ...entry, status: 'queued' as const, stage: undefined, progress: 0, error: undefined }
        : entry,
    )
    itemsRef.current = updated
    setItems(updated)
    void processQueue()
  }

  const handleRemoveItem = (localId: string) => {
    setSaveError('')
    revokePreviewUrl(localId)
    filesByIdRef.current.delete(localId)
    const updated = itemsRef.current.filter((entry) => entry.localId !== localId)
    itemsRef.current = updated
    setItems(updated)
  }

  const handleOwnershipDefaultChange = (ownership: WardrobeOwnership) => {
    setDefaultOwnership(ownership)
    setItems((current) =>
      current.map((entry) => ({
        ...entry,
        draft: {
          ...entry.draft,
          ownership,
        },
      })),
    )
  }

  const handleCategoryDefaultChange = (category: WardrobeCategory) => {
    setDefaultCategory(category)
    setItems((current) =>
      current.map((entry) =>
        entry.status === 'queued'
          ? {
              ...entry,
              draft: {
                ...entry.draft,
                category,
              },
            }
          : entry,
      ),
    )
  }

  const updateItemDraft = (
    localId: string,
    patch: Partial<Pick<BatchQueueItem['draft'], 'name' | 'category' | 'color'>>,
  ) => {
    setSaveError('')
    setItems((current) =>
      current.map((entry) =>
        entry.localId === localId
          ? {
              ...entry,
              draft: {
                ...entry.draft,
                ...patch,
              },
            }
          : entry,
      ),
    )
  }

  const handleRequestClose = () => {
    if (saving) return
    if (itemsRef.current.length === 0) {
      revokeAllResources()
      onClose()
      return
    }
    setConfirmDiscardOpen(true)
  }

  const handleConfirmDiscard = () => {
    cancelRequestedRef.current = true
    runIdRef.current += 1
    isProcessingRef.current = false
    revokeAllResources()
    itemsRef.current = []
    setItems([])
    setConfirmDiscardOpen(false)
    onClose()
  }

  const handleConfirmAdd = async () => {
    if (!readiness.canConfirm || stateCapExceeded || saving) return
    setSaving(true)
    setSaveError('')

    const drafts = readiness.readyItems.map((entry) => entry.draft)
    const result = await addItems(drafts)

    if (result.ok) {
      setSaving(false)
      revokeAllResources()
      itemsRef.current = []
      setItems([])
      notify(
        `Added ${result.items.length} ${result.items.length === 1 ? 'piece' : 'pieces'} to your wardrobe`,
      )
      onClose()
      return
    }

    setSaving(false)
    setSaveError(
      result.error ?? 'Could not save these pieces. Your batch is still here — try again.',
    )
  }

  const isProcessing = readiness.processingCount > 0 || readiness.queuedCount > 0
  const atFileLimit = items.length >= MAX_BATCH_FILES

  return (
    <>
      <Modal
        open={open}
        onClose={handleRequestClose}
        title="Batch upload"
        kicker="Add up to 10 pieces"
        size="large"
        variant="sheet"
        footer={
          <div className="modal-footer-split batch-modal-footer">
            <div className="batch-footer-status">
              {items.length > 0 ? (
                <span>
                  {readiness.readyItems.length} ready ·{' '}
                  {formatBytes(readiness.cumulativeOutputBytes)} /{' '}
                  {formatBytes(MAX_BATCH_OUTPUT_BYTES)}
                  {readiness.missingColourItems.length > 0 && (
                    <strong className="batch-status-warn">
                      {' '}
                      · {readiness.missingColourItems.length}{' '}
                      {readiness.missingColourItems.length === 1 ? 'needs' : 'need'} colour
                    </strong>
                  )}
                </span>
              ) : (
                <span>Nothing added to your wardrobe until you confirm.</span>
              )}
            </div>
            <div className="modal-footer-actions">
              {isProcessing && (
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={handleStopProcessing}
                >
                  <Square size={14} aria-hidden="true" />
                  Stop processing
                </button>
              )}
              <button
                type="button"
                className="button button-quiet"
                onClick={handleRequestClose}
                disabled={saving}
              >
                {items.length > 0 ? 'Discard' : 'Cancel'}
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => void handleConfirmAdd()}
                disabled={!readiness.canConfirm || stateCapExceeded || saving}
              >
                {saving
                  ? 'Saving…'
                  : saveError
                    ? `Retry save (${readiness.readyItems.length})`
                    : `Add ${readiness.readyItems.length || ''} ${readiness.readyItems.length === 1 ? 'piece' : 'pieces'}`.trim()}
              </button>
            </div>
          </div>
        }
      >
        <div className="batch-upload-shell">
          <div className="batch-defaults-bar">
            <div className="batch-default-field">
              <span className="batch-default-label">Save as</span>
              <div className="ownership-toggle batch-ownership-toggle" role="group" aria-label="Batch ownership">
                <button
                  type="button"
                  className={cn('ownership-option', defaultOwnership === 'owned' && 'is-active')}
                  aria-pressed={defaultOwnership === 'owned'}
                  onClick={() => handleOwnershipDefaultChange('owned')}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Owned
                </button>
                <button
                  type="button"
                  className={cn('ownership-option', defaultOwnership === 'wishlist' && 'is-active')}
                  aria-pressed={defaultOwnership === 'wishlist'}
                  onClick={() => handleOwnershipDefaultChange('wishlist')}
                >
                  <Heart size={14} aria-hidden="true" />
                  Wishlist
                </button>
              </div>
            </div>

            <label className="batch-default-field">
              <span className="batch-default-label">Default category</span>
              <select
                value={defaultCategory}
                onChange={(event) =>
                  handleCategoryDefaultChange(event.target.value as WardrobeCategory)
                }
              >
                {WARDROBE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="batch-bg-toggle">
              <input
                type="checkbox"
                checked={removeBg}
                onChange={(event) => setRemoveBg(event.target.checked)}
                disabled={isProcessing}
              />
              <span>Remove backgrounds automatically</span>
            </label>
          </div>

          <div
            className={cn(
              'batch-dropzone',
              dragging && 'is-dragging',
              atFileLimit && 'is-disabled',
            )}
            onDragOver={(event) => {
              event.preventDefault()
              if (!atFileLimit) setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDragging(false)
              if (!atFileLimit && event.dataTransfer.files.length > 0) {
                enqueueFiles(event.dataTransfer.files)
              }
            }}
            onClick={() => {
              if (!atFileLimit) fileInputRef.current?.click()
            }}
            role="button"
            tabIndex={atFileLimit ? -1 : 0}
            aria-disabled={atFileLimit}
            onKeyDown={(event) => {
              if (atFileLimit) return
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                fileInputRef.current?.click()
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="visually-hidden"
              onChange={(event) => {
                if (event.target.files) enqueueFiles(event.target.files)
                event.target.value = ''
              }}
            />
            <div className="batch-dropzone-icon">
              {atFileLimit ? <ImagePlus size={22} /> : <UploadCloud size={22} />}
            </div>
            <div className="batch-dropzone-copy">
              <strong>
                {atFileLimit
                  ? `Batch limit reached (${MAX_BATCH_FILES}/${MAX_BATCH_FILES} photos)`
                  : 'Choose or drop up to 10 garment photos'}
              </strong>
              <span>
                Processed one at a time on your device · {items.length}/{MAX_BATCH_FILES} queued ·{' '}
                {formatBytes(readiness.cumulativeOutputBytes)} / {formatBytes(MAX_BATCH_OUTPUT_BYTES)}{' '}
                WebP output
              </span>
            </div>
          </div>

          {selectionNotice && <p className="batch-notice">{selectionNotice}</p>}

          {stateCapExceeded && (
            <FormError>
              Adding all ready pieces would exceed the 100 MB wardrobe save limit. Remove one or more items before saving.
            </FormError>
          )}

          {saveError && <FormError>{saveError}</FormError>}

          {readiness.failedItems.length > 0 && !isProcessing && (
            <div className="batch-retry-banner">
              <span>
                {readiness.failedItems.length}{' '}
                {readiness.failedItems.length === 1 ? 'photo was' : 'photos were'} not processed.
              </span>
              <button
                type="button"
                className="button button-quiet button-small"
                onClick={handleRetryAllFailed}
              >
                <RotateCcw size={13} aria-hidden="true" />
                Retry failed
              </button>
            </div>
          )}

          {items.length > 0 && (
            <ul className="batch-queue-list" aria-label="Batch upload queue">
              {items.map((item) => {
                const thumbSrc = item.draft.image || previewUrls[item.localId] || ''
                const missingColour = item.status === 'ready' && !item.draft.color.trim()
                const missingName = item.status === 'ready' && !item.draft.name.trim()
                const stageText =
                  item.stage === 'downloading'
                    ? `Downloading AI model… ${item.progress}%`
                    : item.stage === 'processing'
                      ? `Removing background… ${item.progress}%`
                      : item.stage === 'detecting'
                        ? 'Detecting colour…'
                        : 'Preparing photo…'

                return (
                  <li
                    key={item.localId}
                    className={cn(
                      'batch-queue-item',
                      item.status === 'error' && 'is-error',
                      item.status === 'cancelled' && 'is-cancelled',
                      missingColour && 'is-warning',
                    )}
                  >
                    <div className="batch-item-thumb">
                      {thumbSrc ? (
                        <img src={thumbSrc} alt={item.draft.name || item.fileName} />
                      ) : (
                        <Shirt size={22} aria-hidden="true" />
                      )}
                    </div>

                    <div className="batch-item-body">
                      <div className="batch-item-head">
                        <span className="batch-item-filename" title={item.fileName}>
                          {item.fileName}
                        </span>
                        <div className="batch-item-badges">
                          {item.status === 'queued' && (
                            <span className="batch-badge is-queued">Queued</span>
                          )}
                          {item.status === 'processing' && (
                            <span className="batch-badge is-processing">{stageText}</span>
                          )}
                          {item.status === 'ready' && !missingColour && !missingName && (
                            <span className="batch-badge is-ready">
                              Ready · {formatBytes(item.outputBytes)}
                            </span>
                          )}
                          {missingColour && (
                            <span className="batch-badge is-warning">
                              <AlertTriangle size={12} aria-hidden="true" />
                              Colour needed
                            </span>
                          )}
                          {missingName && (
                            <span className="batch-badge is-warning">Name needed</span>
                          )}
                          {(item.status === 'error' || item.status === 'cancelled') && (
                            <span className="batch-badge is-error">
                              {item.status === 'cancelled' ? 'Stopped' : 'Failed'}
                            </span>
                          )}
                        </div>
                      </div>

                      {(item.status === 'error' || item.status === 'cancelled') && item.error && (
                        <p className="batch-item-error">{item.error}</p>
                      )}

                      <div className="batch-item-fields">
                        <label className="batch-field">
                          <span className="visually-hidden">Piece name</span>
                          <input
                            type="text"
                            value={item.draft.name}
                            placeholder="Piece name (required)"
                            aria-invalid={missingName}
                            onChange={(event) =>
                              updateItemDraft(item.localId, { name: event.target.value })
                            }
                          />
                        </label>

                        <label className="batch-field">
                          <span className="visually-hidden">Category</span>
                          <select
                            value={item.draft.category}
                            onChange={(event) =>
                              updateItemDraft(item.localId, {
                                category: event.target.value as WardrobeCategory,
                              })
                            }
                          >
                            {WARDROBE_CATEGORIES.map((category) => (
                              <option key={category} value={category}>
                                {category}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className={cn('batch-field batch-colour-field', missingColour && 'is-missing')}>
                          <span
                            className="colour-dot"
                            style={{ background: colourSwatchBackground(item.draft.color) }}
                            aria-hidden="true"
                          />
                          <span className="visually-hidden">Main colour</span>
                          <select
                            value={item.draft.color}
                            aria-invalid={missingColour}
                            onChange={(event) =>
                              updateItemDraft(item.localId, { color: event.target.value })
                            }
                          >
                            <option value="">Choose colour…</option>
                            {ITEM_COLORS.map((colour) => (
                              <option key={colour.name} value={colour.name}>
                                {colour.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>

                    <div className="batch-item-actions">
                      {(item.status === 'error' || item.status === 'cancelled') && (
                        <button
                          type="button"
                          className="batch-icon-button"
                          onClick={() => handleRetryItem(item.localId)}
                          aria-label={`Retry ${item.fileName}`}
                          title="Retry"
                        >
                          <RotateCcw size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="batch-icon-button is-danger"
                        onClick={() => handleRemoveItem(item.localId)}
                        disabled={saving}
                        aria-label={`Remove ${item.fileName}`}
                        title="Remove from batch"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Discard this batch?"
        message={`You have ${items.length} ${items.length === 1 ? 'piece' : 'pieces'} in the batch queue. Closing now will discard them without changing your wardrobe.`}
        confirmLabel="Discard batch"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={handleConfirmDiscard}
        onClose={() => setConfirmDiscardOpen(false)}
      />
    </>
  )
}
