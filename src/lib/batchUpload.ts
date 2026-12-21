import { createItemId, inferNameFromImageSource } from './utils'
import type {
  AppState,
  ItemDraft,
  WardrobeCategory,
  WardrobeItem,
  WardrobeOwnership,
} from '../types'

/** Maximum number of files allowed in a single batch upload. */
export const MAX_BATCH_FILES = 10

/** Maximum cumulative decoded WebP output across a batch (25 MB). */
export const MAX_BATCH_OUTPUT_BYTES = 25 * 1024 * 1024

/** Maximum single input image file size (matches background remover limit). */
export const MAX_BATCH_INPUT_BYTES = 25 * 1024 * 1024

/**
 * Safe ceiling for the full `/api/state` JSON payload (server limit is 100 MB),
 * leaving headroom for `expectedRevision` and JSON wrapper overhead.
 */
export const MAX_STATE_PAYLOAD_BYTES = 95 * 1024 * 1024

export type BatchItemStatus = 'queued' | 'processing' | 'ready' | 'error' | 'cancelled'
export type BatchProcessingStage = 'preparing' | 'downloading' | 'processing' | 'detecting'

export interface BatchQueueItem {
  localId: string
  fileName: string
  fileSize: number
  status: BatchItemStatus
  stage?: BatchProcessingStage
  progress: number
  error?: string
  outputBytes: number
  draft: ItemDraft
}

export interface BatchDefaults {
  category: WardrobeCategory
  ownership: WardrobeOwnership
  season?: string
  style?: string
}

export interface BatchFileLike {
  name: string
  type: string
  size: number
}

export interface BatchSelectionValidation<T extends BatchFileLike> {
  accepted: T[]
  rejectedCount: number
  limitReached: boolean
  message: string | null
}

/** Infer a clean item name from a file name, returning '' for camera/noise names. */
export function inferBatchItemName(fileName: string): string {
  const trimmed = fileName.trim()
  if (!trimmed) return ''
  return inferNameFromImageSource(`https://local.invalid/${encodeURIComponent(trimmed)}`)
}

/** Create an initial ItemDraft for a queued batch file without inventing colour or wishlist metadata. */
export function createBatchItemDraft(fileName: string, defaults: BatchDefaults): ItemDraft {
  return {
    name: inferBatchItemName(fileName),
    category: defaults.category,
    color: '',
    style: defaults.style ?? 'Feminine',
    season: defaults.season ?? 'All seasons',
    warmth: 3,
    comfort: 4,
    walking: 4,
    notes: '',
    image: '',
    materials: [],
    ownership: defaults.ownership,
  }
}

/** Estimate the decoded byte size of a base64 data URL (or fallback to UTF-8 byte length). */
export function estimateDataUrlBytes(dataUrl: string): number {
  if (!dataUrl) return 0
  const commaIndex = dataUrl.indexOf(',')
  if (commaIndex === -1 || !dataUrl.slice(0, commaIndex).includes(';base64')) {
    return new TextEncoder().encode(dataUrl).length
  }
  const base64 = dataUrl.slice(commaIndex + 1)
  if (!base64) return 0
  let padding = 0
  if (base64.endsWith('==')) padding = 2
  else if (base64.endsWith('=')) padding = 1
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding)
}

/** Estimate UTF-8 JSON byte size for any serializable value. */
export function estimateJsonBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length
}

/** Estimate the full `/api/state` payload size if `drafts` were added to `state`. */
export function estimateBatchStateBytes(
  stateBytes: number,
  drafts: readonly ItemDraft[],
): number {
  if (drafts.length === 0) return stateBytes
  // Account for JSON array commas + generated id/createdAt/updatedAt fields (~120 bytes/item).
  return stateBytes + estimateJsonBytes(drafts) + drafts.length * 120
}

/** Format byte counts cleanly for UI limits and progress indicators. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Validate incoming files against the 10-file batch cap, image MIME type, and per-file limit.
 */
export function validateBatchSelection<T extends BatchFileLike>(
  existingCount: number,
  incomingFiles: readonly T[],
  maxFiles = MAX_BATCH_FILES,
): BatchSelectionValidation<T> {
  const remainingSlots = Math.max(0, maxFiles - existingCount)
  const accepted: T[] = []
  let invalidTypeCount = 0
  let oversizedCount = 0
  let overLimitCount = 0

  for (const file of incomingFiles) {
    if (!file.type.startsWith('image/')) {
      invalidTypeCount += 1
      continue
    }
    if (file.size > MAX_BATCH_INPUT_BYTES) {
      oversizedCount += 1
      continue
    }
    if (accepted.length >= remainingSlots) {
      overLimitCount += 1
      continue
    }
    accepted.push(file)
  }

  const parts: string[] = []
  if (overLimitCount > 0) {
    parts.push(
      remainingSlots === 0
        ? `Batch limit of ${maxFiles} photos reached.`
        : `Up to ${maxFiles} photos per batch — added ${accepted.length} and skipped ${overLimitCount}.`,
    )
  }
  if (invalidTypeCount > 0) {
    parts.push(
      `${invalidTypeCount} ${invalidTypeCount === 1 ? 'file was' : 'files were'} not an image.`,
    )
  }
  if (oversizedCount > 0) {
    parts.push(
      `${oversizedCount} ${oversizedCount === 1 ? 'photo exceeds' : 'photos exceed'} the 25 MB input limit.`,
    )
  }

  return {
    accepted,
    rejectedCount: invalidTypeCount + oversizedCount + overLimitCount,
    limitReached: overLimitCount > 0 || existingCount + accepted.length >= maxFiles,
    message: parts.length > 0 ? parts.join(' ') : null,
  }
}

/** Sum the decoded WebP output bytes of all ready items in the batch. */
export function computeCumulativeOutputBytes(
  items: readonly Pick<BatchQueueItem, 'status' | 'outputBytes'>[],
): number {
  return items.reduce(
    (total, item) => (item.status === 'ready' ? total + item.outputBytes : total),
    0,
  )
}

export function wouldExceedOutputCap(
  currentOutputBytes: number,
  nextItemBytes: number,
  maxOutputBytes = MAX_BATCH_OUTPUT_BYTES,
): boolean {
  return currentOutputBytes + nextItemBytes > maxOutputBytes
}

export function wouldExceedStateCap(
  existingStateBytes: number,
  drafts: readonly ItemDraft[],
  maxStateBytes = MAX_STATE_PAYLOAD_BYTES,
): boolean {
  return estimateBatchStateBytes(existingStateBytes, drafts) > maxStateBytes
}

/**
 * Normalize a batch draft into a WardrobeItem-ready shape without inventing
 * wishlist priorities or product URLs.
 */
function sanitizeDraftForSave(draft: ItemDraft): ItemDraft {
  const isWishlist = draft.ownership === 'wishlist'
  const cleaned: ItemDraft = {
    name: draft.name.trim() || 'Untitled piece',
    category: draft.category,
    color: draft.color.trim(),
    style: draft.style.trim() || 'Personal',
    season: draft.season || 'All seasons',
    warmth: draft.warmth,
    comfort: draft.comfort,
    walking: draft.walking,
    notes: draft.notes.trim(),
    image: draft.image,
    materials: draft.materials && draft.materials.length > 0 ? [...draft.materials] : [],
    ownership: isWishlist ? 'wishlist' : 'owned',
  }

  // Preserve wishlist-specific metadata only when explicitly provided.
  if (isWishlist) {
    if (draft.wishlistPriority === 'must-have') {
      cleaned.wishlistPriority = 'must-have'
    }
    const trimmedProductUrl = draft.productUrl?.trim()
    if (trimmedProductUrl) {
      cleaned.productUrl = trimmedProductUrl
    }
  }

  return cleaned
}

/**
 * Generate unique wardrobe items sequentially against existing wardrobe + removedItemIds
 * so multiple items in the same category receive distinct sequential IDs.
 */
export function buildBatchWardrobeItems(
  drafts: readonly ItemDraft[],
  existingWardrobe: readonly WardrobeItem[],
  removedItemIds: readonly string[] = [],
  timestamp = new Date().toISOString(),
): WardrobeItem[] {
  const accumulated = [...existingWardrobe]
  const created: WardrobeItem[] = []

  for (const rawDraft of drafts) {
    const draft = sanitizeDraftForSave(rawDraft)
    const id = createItemId(draft.category, accumulated, removedItemIds)
    const item: WardrobeItem = {
      ...draft,
      id,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    accumulated.push(item)
    created.push(item)
  }

  return created
}

/**
 * Pure state transition that adds a batch of drafts atomically, preserving all
 * existing wardrobe items, trips, selections, and looks.
 */
export function applyBatchAddItems(
  state: AppState,
  drafts: readonly ItemDraft[],
  timestamp = new Date().toISOString(),
): { nextState: AppState; items: WardrobeItem[] } {
  if (drafts.length === 0) {
    return { nextState: state, items: [] }
  }
  const items = buildBatchWardrobeItems(
    drafts,
    state.wardrobe,
    state.removedItemIds ?? [],
    timestamp,
  )
  return {
    nextState: {
      ...state,
      wardrobe: [...items, ...state.wardrobe],
    },
    items,
  }
}

export interface BatchReadinessSummary {
  readyItems: BatchQueueItem[]
  missingColourItems: BatchQueueItem[]
  missingNameItems: BatchQueueItem[]
  failedItems: BatchQueueItem[]
  processingCount: number
  queuedCount: number
  cumulativeOutputBytes: number
  canConfirm: boolean
}

export function getBatchReadiness(items: readonly BatchQueueItem[]): BatchReadinessSummary {
  const readyItems: BatchQueueItem[] = []
  const missingColourItems: BatchQueueItem[] = []
  const missingNameItems: BatchQueueItem[] = []
  const failedItems: BatchQueueItem[] = []
  let processingCount = 0
  let queuedCount = 0
  let cumulativeOutputBytes = 0

  for (const item of items) {
    if (item.status === 'processing') {
      processingCount += 1
    } else if (item.status === 'queued') {
      queuedCount += 1
    } else if (item.status === 'error' || item.status === 'cancelled') {
      failedItems.push(item)
    } else if (item.status === 'ready') {
      readyItems.push(item)
      cumulativeOutputBytes += item.outputBytes
      if (!item.draft.color.trim()) missingColourItems.push(item)
      if (!item.draft.name.trim()) missingNameItems.push(item)
    }
  }

  return {
    readyItems,
    missingColourItems,
    missingNameItems,
    failedItems,
    processingCount,
    queuedCount,
    cumulativeOutputBytes,
    canConfirm:
      readyItems.length > 0 &&
      missingColourItems.length === 0 &&
      missingNameItems.length === 0 &&
      processingCount === 0,
  }
}
