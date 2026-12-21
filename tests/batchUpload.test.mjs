import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { describe, it } from 'node:test'

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context)
    } catch (error) {
      if (
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        !/\.[a-z0-9]+$/i.test(specifier)
      ) {
        return nextResolve(`${specifier}.ts`, context)
      }
      throw error
    }
  },
})

const {
  MAX_BATCH_FILES,
  MAX_BATCH_INPUT_BYTES,
  MAX_BATCH_OUTPUT_BYTES,
  MAX_STATE_PAYLOAD_BYTES,
  applyBatchAddItems,
  buildBatchWardrobeItems,
  computeCumulativeOutputBytes,
  createBatchItemDraft,
  estimateBatchStateBytes,
  estimateDataUrlBytes,
  getBatchReadiness,
  inferBatchItemName,
  validateBatchSelection,
  wouldExceedOutputCap,
  wouldExceedStateCap,
} = await import('../src/lib/batchUpload.ts')

function makeItem(overrides = {}) {
  return {
    id: 'T1',
    name: 'Ivory Blouse',
    category: 'Tops',
    color: 'Ivory',
    style: 'Feminine',
    season: 'All seasons',
    warmth: 2,
    comfort: 4,
    walking: 4,
    notes: '',
    image: 'https://example.com/t1.webp',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeState(overrides = {}) {
  return {
    version: 1,
    wardrobe: [makeItem()],
    removedItemIds: [],
    trips: [],
    activeTripId: null,
    selections: {},
    preferences: [],
    ...overrides,
  }
}

describe('batchUpload — selection limits and size estimation', () => {
  it('enforces a maximum of 10 files per batch and rejects non-images or oversized inputs', () => {
    assert.equal(MAX_BATCH_FILES, 10)
    const files = Array.from({ length: 12 }, (_, index) => ({
      name: `linen-top-${index + 1}.jpg`,
      type: 'image/jpeg',
      size: 500_000,
    }))

    const result = validateBatchSelection(2, files)
    assert.equal(result.accepted.length, 8)
    assert.equal(result.rejectedCount, 4)
    assert.equal(result.limitReached, true)
    assert.match(result.message ?? '', /10 photos per batch/i)

    const invalid = validateBatchSelection(0, [
      { name: 'notes.pdf', type: 'application/pdf', size: 1000 },
      { name: 'huge.png', type: 'image/png', size: MAX_BATCH_INPUT_BYTES + 1 },
      { name: 'ok.webp', type: 'image/webp', size: 2048 },
    ])
    assert.equal(invalid.accepted.length, 1)
    assert.equal(invalid.accepted[0].name, 'ok.webp')
    assert.equal(invalid.rejectedCount, 2)
    assert.match(invalid.message ?? '', /not an image/i)
    assert.match(invalid.message ?? '', /25 MB input limit/i)
  })

  it('computes decoded WebP data URL bytes and enforces 25 MB output and 95 MB state caps', () => {
    // 6 base64 chars with '==' -> 4 decoded bytes
    assert.equal(estimateDataUrlBytes('data:image/webp;base64,QUJDRA=='), 4)
    assert.equal(estimateDataUrlBytes(''), 0)

    const items = [
      { status: 'ready', outputBytes: 15 * 1024 * 1024 },
      { status: 'ready', outputBytes: 10 * 1024 * 1024 },
      { status: 'error', outputBytes: 5 * 1024 * 1024 },
    ]
    const total = computeCumulativeOutputBytes(items)
    assert.equal(total, MAX_BATCH_OUTPUT_BYTES)
    assert.equal(wouldExceedOutputCap(total, 1), true)
    assert.equal(wouldExceedOutputCap(total - 1024, 1024), false)

    const draft = {
      ...createBatchItemDraft('silk-scarf.jpg', { category: 'Accessories', ownership: 'owned' }),
      color: 'Navy',
      image: 'data:image/webp;base64,QUJDRA==',
    }
    const existingBytes = MAX_STATE_PAYLOAD_BYTES - 100
    assert.equal(estimateBatchStateBytes(existingBytes, [draft]) > MAX_STATE_PAYLOAD_BYTES, true)
    assert.equal(wouldExceedStateCap(existingBytes, [draft]), true)
    assert.equal(wouldExceedStateCap(10_000, [draft]), false)
  })
})

describe('batchUpload — drafts, ownership defaults, and colour handling', () => {
  it('defaults to owned, leaves missing colour empty, and does not invent wishlist metadata', () => {
    assert.equal(inferBatchItemName('IMG_2043.jpg'), '')
    assert.equal(inferBatchItemName('navy-linen-blazer.jpg'), 'Navy Linen Blazer')

    const ownedDraft = createBatchItemDraft('navy-linen-blazer.jpg', {
      category: 'Outerwear',
      ownership: 'owned',
    })
    assert.equal(ownedDraft.ownership, 'owned')
    assert.equal(ownedDraft.color, '')
    assert.equal(ownedDraft.name, 'Navy Linen Blazer')
    assert.equal('wishlistPriority' in ownedDraft, false)
    assert.equal('productUrl' in ownedDraft, false)

    const wishlistDraft = createBatchItemDraft('IMG_2043.jpg', {
      category: 'Tops',
      ownership: 'wishlist',
    })
    assert.equal(wishlistDraft.ownership, 'wishlist')
    assert.equal(wishlistDraft.color, '')
    assert.equal(wishlistDraft.name, '')
    assert.equal('wishlistPriority' in wishlistDraft, false)
    assert.equal('productUrl' in wishlistDraft, false)
  })

  it('flags missing colours and blocks confirmation until resolved or removed', () => {
    const readyWithColour = {
      localId: '1',
      fileName: 'top.jpg',
      fileSize: 1000,
      status: 'ready',
      progress: 100,
      outputBytes: 1000,
      draft: {
        ...createBatchItemDraft('silk-top.jpg', { category: 'Tops', ownership: 'owned' }),
        color: 'Ivory',
        image: 'data:image/webp;base64,QUJDRA==',
      },
    }
    const readyMissingColour = {
      localId: '2',
      fileName: 'skirt.jpg',
      fileSize: 1000,
      status: 'ready',
      progress: 100,
      outputBytes: 1000,
      draft: {
        ...createBatchItemDraft('pleated-skirt.jpg', { category: 'Skirts', ownership: 'owned' }),
        color: '',
        image: 'data:image/webp;base64,QUJDRA==',
      },
    }
    const failedItem = {
      localId: '3',
      fileName: 'bad.jpg',
      fileSize: 1000,
      status: 'error',
      progress: 0,
      outputBytes: 0,
      error: 'Could not open image',
      draft: createBatchItemDraft('bad.jpg', { category: 'Shoes', ownership: 'owned' }),
    }

    const blocked = getBatchReadiness([readyWithColour, readyMissingColour, failedItem])
    assert.equal(blocked.missingColourItems.length, 1)
    assert.equal(blocked.failedItems.length, 1)
    assert.equal(blocked.canConfirm, false)

    const resolved = getBatchReadiness([readyWithColour, failedItem])
    assert.equal(resolved.missingColourItems.length, 0)
    assert.equal(resolved.readyItems.length, 1)
    assert.equal(resolved.canConfirm, true)
  })
})

describe('batchUpload — atomic state transition and retry safety', () => {
  it('generates sequential unique IDs within a single transition and preserves existing state', () => {
    const initialState = makeState({
      wardrobe: [
        makeItem({ id: 'T1', category: 'Tops' }),
        makeItem({ id: 'T2', category: 'Tops' }),
      ],
      removedItemIds: ['T3'],
      preferences: ['Breathable fabrics'],
    })

    const drafts = [
      {
        ...createBatchItemDraft('linen-shirt.jpg', { category: 'Tops', ownership: 'owned' }),
        color: 'White',
        image: 'data:image/webp;base64,QUJDRA==',
      },
      {
        ...createBatchItemDraft('silk-cami.jpg', { category: 'Tops', ownership: 'owned' }),
        color: 'Navy',
        image: 'data:image/webp;base64,QUJDRA==',
      },
      {
        ...createBatchItemDraft('wish-bag.jpg', { category: 'Accessories', ownership: 'wishlist' }),
        color: 'Tan',
        image: 'data:image/webp;base64,QUJDRA==',
      },
    ]

    const { nextState, items } = applyBatchAddItems(
      initialState,
      drafts,
      '2026-12-21T10:00:00.000Z',
    )

    assert.deepEqual(
      items.map((item) => item.id),
      ['T4', 'T5', 'A1'],
    )
    assert.equal(nextState.wardrobe.length, 5)
    assert.deepEqual(nextState.removedItemIds, ['T3'])
    assert.deepEqual(nextState.preferences, ['Breathable fabrics'])
    assert.equal(items[2].ownership, 'wishlist')
    assert.equal('wishlistPriority' in items[2], false)
    assert.equal('productUrl' in items[2], false)

    // Original state was not mutated.
    assert.equal(initialState.wardrobe.length, 2)

    // Retrying against the un-persisted initialState produces the exact same IDs with no duplicates.
    const retry = applyBatchAddItems(initialState, drafts, '2026-12-21T10:01:00.000Z')
    assert.deepEqual(
      retry.items.map((item) => item.id),
      ['T4', 'T5', 'A1'],
    )
    assert.equal(retry.nextState.wardrobe.length, 5)

    // Empty batch is a no-op.
    const empty = applyBatchAddItems(initialState, [])
    assert.equal(empty.nextState, initialState)
    assert.equal(empty.items.length, 0)
  })
})
