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
  applyBulkWardrobePatch,
  canUndoBulkWardrobePatch,
  migrateItemCategoryInState,
  normalizeMaterialList,
  summarizeBulkEdit,
  undoBulkWardrobePatch,
} = await import('../src/lib/bulkEdit.ts')
const { resolveLatestState } = await import('../src/lib/storage.ts')

function makeItem(overrides = {}) {
  return {
    id: 'T1',
    name: 'Ivory Blouse',
    category: 'Tops',
    color: 'Ivory',
    secondaryColors: ['Gold'],
    style: 'Classic',
    season: 'All seasons',
    warmth: 2,
    comfort: 4,
    walking: 4,
    notes: '',
    image: 'img-1',
    imageUrl: 'https://example.com/1.jpg',
    ownership: 'owned',
    wishlistPriority: 'must-have',
    productUrl: 'https://example.com/p1',
    materials: ['Cotton'],
    favourite: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeState(overrides = {}) {
  return {
    version: 1,
    wardrobe: [
      makeItem({ id: 'T1', category: 'Tops' }),
      makeItem({ id: 'SK1', name: 'Silk Skirt', category: 'Skirts', season: 'Summer' }),
      makeItem({ id: 'P1', name: 'Denim Jeans', category: 'Bottoms', season: 'Winter' }),
    ],
    trips: [],
    activeTripId: 'trip-1',
    selections: {},
    looks: [],
    preferences: [],
    ...overrides,
  }
}

describe('bulkEdit — actual-difference preview and material normalization', () => {
  it('excludes unchanged items and fields from modifiedCount and fieldSummaries', () => {
    const wardrobe = [
      makeItem({ id: 'T1', season: 'All seasons', warmth: 2 }),
      makeItem({ id: 'T2', season: 'Winter', warmth: 4 }),
    ]
    const summary = summarizeBulkEdit(wardrobe, new Set(['T1', 'T2']), {
      season: 'All seasons',
      warmth: 2,
    })

    assert.equal(summary.totalSelected, 2)
    assert.equal(summary.modifiedCount, 1)
    assert.equal(summary.unchangedCount, 1)
    assert.deepEqual(summary.affectedIds, ['T2'])
    assert.deepEqual(summary.fieldSummaries, [
      { field: 'season', label: 'Season', changedCount: 1 },
      { field: 'warmth', label: 'Warmth', changedCount: 1 },
    ])
  })

  it('normalizes and deduplicates materials for both replace and add modes', () => {
    assert.deepEqual(normalizeMaterialList(['viscose', 'Rayon/Viscose', 'cotton']), [
      'Rayon / Viscose',
      'Cotton',
    ])

    const state = makeState({
      wardrobe: [makeItem({ id: 'T1', materials: ['Cotton'] })],
    })

    const added = applyBulkWardrobePatch(
      state,
      new Set(['T1']),
      { materials: ['cotton', 'poplin', 'Linen'], materialsMode: 'add' },
      '2026-12-21T08:00:00.000Z',
    )
    assert.deepEqual(added.nextState.wardrobe[0].materials, ['Cotton', 'Linen'])

    const replaced = applyBulkWardrobePatch(
      state,
      new Set(['T1']),
      { materials: ['silk', 'Silk'], materialsMode: 'replace' },
      '2026-12-21T08:00:00.000Z',
    )
    assert.deepEqual(replaced.nextState.wardrobe[0].materials, ['Silk'])
  })

  it('preserves ownership, wishlist metadata, photos, IDs, and createdAt', () => {
    const state = makeState({
      wardrobe: [
        makeItem({
          id: 'W1',
          ownership: 'wishlist',
          wishlistPriority: 'must-have',
          productUrl: 'https://shop.example/w1',
          imageUrl: 'https://img.example/w1.jpg',
        }),
      ],
    })

    const { nextState } = applyBulkWardrobePatch(
      state,
      new Set(['W1']),
      { season: 'Winter', warmth: 5, color: 'Navy', favourite: true },
      '2026-12-21T08:00:00.000Z',
    )

    const updated = nextState.wardrobe[0]
    assert.equal(updated.id, 'W1')
    assert.equal(updated.ownership, 'wishlist')
    assert.equal(updated.wishlistPriority, 'must-have')
    assert.equal(updated.productUrl, 'https://shop.example/w1')
    assert.equal(updated.imageUrl, 'https://img.example/w1.jpg')
    assert.equal(updated.createdAt, '2026-12-01T00:00:00.000Z')
    assert.equal(updated.favourite, true)
  })
})

describe('bulkEdit — deterministic category migration and exact atomic undo', () => {
  it('never overwrites an occupied destination slot and resolves multi-item collisions deterministically', () => {
    const state = makeState({
      wardrobe: [
        makeItem({ id: 'T1', category: 'Tops' }),
        makeItem({ id: 'SK1', category: 'Skirts' }),
        makeItem({ id: 'P_EXISTING', category: 'Bottoms' }),
      ],
      selections: {
        // Day 1 has an existing Bottoms primary (must NOT be overwritten),
        // while Bottoms secondary is empty (first moving item T1 claims it, SK1 does not overwrite T1).
        'day-1': {
          tops: { primary: 'T1', secondary: 'T1' },
          skirts: { primary: 'SK1', secondary: 'SK1' },
          bottoms: { primary: 'P_EXISTING' },
        },
        // Unrelated day must remain untouched.
        'day-2': {
          tops: { primary: 'T99' },
        },
      },
      looks: [
        {
          id: 'look-occupied',
          name: 'Occupied',
          notes: '',
          picks: { tops: 'T1', bottoms: 'P_EXISTING' },
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
        {
          id: 'look-empty-dest',
          name: 'Empty dest',
          notes: '',
          picks: { tops: 'T1', skirts: 'SK1' },
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    })

    const { nextState, undoRecord } = applyBulkWardrobePatch(
      state,
      new Set(['T1', 'SK1']),
      { category: 'Bottoms' },
      '2026-12-21T08:00:00.000Z',
    )

    assert.ok(undoRecord)
    // Existing manual selection P_EXISTING is preserved; T1 claims empty secondary; SK1 does not overwrite T1.
    assert.deepEqual(nextState.selections['day-1'], {
      bottoms: { primary: 'P_EXISTING', secondary: 'T1' },
    })
    assert.deepEqual(nextState.selections['day-2'], { tops: { primary: 'T99' } })

    // Look with occupied bottoms keeps P_EXISTING; look with empty bottoms gets T1 (first in wardrobe order).
    assert.deepEqual(nextState.looks[0].picks, { bottoms: 'P_EXISTING' })
    assert.deepEqual(nextState.looks[1].picks, { bottoms: 'T1' })

    // Exact atomic undo restores items, day-1 selections, and both looks.
    const restored = undoBulkWardrobePatch(nextState, undoRecord)
    assert.ok(restored)
    assert.deepEqual(restored.wardrobe, state.wardrobe)
    assert.deepEqual(restored.selections, state.selections)
    assert.deepEqual(restored.looks, state.looks)
  })

  it('refuses undo if an affected item, selection, or look was edited after the bulk update, while allowing unrelated edits', () => {
    const state = makeState({
      selections: {
        'day-1': { tops: { primary: 'T1' } },
        'day-2': { bottoms: { primary: 'P1' } },
      },
      looks: [
        {
          id: 'look-1',
          name: 'Look 1',
          notes: '',
          picks: { tops: 'T1' },
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    })

    const { nextState, undoRecord } = applyBulkWardrobePatch(
      state,
      new Set(['T1']),
      { category: 'Bottoms' },
      '2026-12-21T08:00:00.000Z',
    )
    assert.ok(undoRecord)

    // Unrelated edit to day-2 or P1 still allows undo and preserves day-2.
    const withUnrelatedEdit = {
      ...nextState,
      selections: {
        ...nextState.selections,
        'day-2': { bottoms: { primary: 'P1', secondary: 'P1' } },
      },
    }
    assert.equal(canUndoBulkWardrobePatch(withUnrelatedEdit, undoRecord), true)
    const undone = undoBulkWardrobePatch(withUnrelatedEdit, undoRecord)
    assert.ok(undone)
    assert.deepEqual(undone.selections['day-2'], { bottoms: { primary: 'P1', secondary: 'P1' } })

    // Subsequent edit to affected item T1 refuses undo.
    const editedItem = {
      ...nextState,
      wardrobe: nextState.wardrobe.map((item) =>
        item.id === 'T1' ? { ...item, name: 'Renamed' } : item,
      ),
    }
    assert.equal(canUndoBulkWardrobePatch(editedItem, undoRecord), false)
    assert.equal(undoBulkWardrobePatch(editedItem, undoRecord), null)

    // Subsequent edit to affected day-1 selection refuses undo.
    const editedSelection = {
      ...nextState,
      selections: {
        ...nextState.selections,
        'day-1': { bottoms: { primary: 'P1' } },
      },
    }
    assert.equal(canUndoBulkWardrobePatch(editedSelection, undoRecord), false)

    // Subsequent edit to affected look-1 refuses undo.
    const editedLook = {
      ...nextState,
      looks: [{ ...nextState.looks[0], picks: { bottoms: 'P1' } }],
    }
    assert.equal(canUndoBulkWardrobePatch(editedLook, undoRecord), false)
  })

  it('supports single-item migrateItemCategoryInState with identical collision and pruning semantics', () => {
    const state = makeState({
      selections: {
        'day-1': {
          tops: { primary: 'T1', secondary: 'T1' },
          bottoms: { primary: 'P_EXISTING' },
        },
        'day-2': {
          tops: { primary: 'T1' },
        },
      },
      looks: [
        {
          id: 'look-1',
          name: 'Look 1',
          notes: '',
          picks: { tops: 'T1', bottoms: 'P_EXISTING' },
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
        {
          id: 'look-2',
          name: 'Look 2',
          notes: '',
          picks: { tops: 'T1' },
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    })

    const migrated = migrateItemCategoryInState(state, [
      { id: 'T1', from: 'tops', to: 'bottoms' },
    ])

    assert.deepEqual(migrated.selections['day-1'], {
      bottoms: { primary: 'P_EXISTING', secondary: 'T1' },
    })
    assert.deepEqual(migrated.selections['day-2'], {
      bottoms: { primary: 'T1' },
    })
    assert.deepEqual(migrated.looks[0].picks, { bottoms: 'P_EXISTING' })
    assert.deepEqual(migrated.looks[1].picks, { bottoms: 'T1' })
  })
})

describe('bulkEdit — bulk ownership transitions and packing undo', () => {
  it('transitions wishlist -> owned, skips already-owned items, preserves wishlist metadata, and supports undo', () => {
    const ownedItem = makeItem({ id: 'T1', ownership: 'owned', updatedAt: '2026-12-01T00:00:00.000Z' })
    const wishlistItem = makeItem({
      id: 'T2',
      ownership: 'wishlist',
      wishlistPriority: 'must-have',
      productUrl: 'https://example.com/silk-shirt',
      updatedAt: '2026-12-01T00:00:00.000Z',
    })
    const state = makeState({ wardrobe: [ownedItem, wishlistItem] })
    const selected = new Set(['T1', 'T2'])

    const summary = summarizeBulkEdit(state.wardrobe, selected, { ownership: 'owned' })
    assert.equal(summary.modifiedCount, 1)
    assert.equal(summary.unchangedCount, 1)
    assert.deepEqual(summary.affectedIds, ['T2'])
    assert.deepEqual(summary.fieldSummaries, [
      { field: 'ownership', label: 'Ownership', changedCount: 1 },
    ])

    const { nextState, undoRecord } = applyBulkWardrobePatch(
      state,
      selected,
      { ownership: 'owned' },
      '2026-12-21T14:00:00.000Z',
    )
    assert.ok(undoRecord)
    const updatedT1 = nextState.wardrobe.find((i) => i.id === 'T1')
    const updatedT2 = nextState.wardrobe.find((i) => i.id === 'T2')
    assert.equal(updatedT1.updatedAt, '2026-12-01T00:00:00.000Z')
    assert.equal(updatedT2.ownership, 'owned')
    assert.equal(updatedT2.wishlistPriority, 'must-have')
    assert.equal(updatedT2.productUrl, 'https://example.com/silk-shirt')
    assert.equal(updatedT2.updatedAt, '2026-12-21T14:00:00.000Z')

    const restored = undoBulkWardrobePatch(nextState, undoRecord)
    assert.ok(restored)
    const restoredT2 = restored.wardrobe.find((i) => i.id === 'T2')
    assert.equal(restoredT2.ownership, 'wishlist')
    assert.equal(restoredT2.wishlistPriority, 'must-have')
    assert.equal(restoredT2.productUrl, 'https://example.com/silk-shirt')
  })

  it('transitions owned -> wishlist, prunes packedItemIds, preserves selections/looks, and restores packing without overwriting unrelated trips', () => {
    const t1 = makeItem({
      id: 'T1',
      ownership: 'owned',
      wishlistPriority: undefined,
      productUrl: undefined,
    })
    const t2 = makeItem({ id: 'T2', ownership: 'owned' })
    const b1 = makeItem({ id: 'B1', category: 'Bottoms', ownership: 'owned' })
    const w1 = makeItem({ id: 'W1', ownership: 'wishlist' })

    const state = makeState({
      wardrobe: [t1, t2, b1, w1],
      trips: [
        {
          id: 'trip-1',
          name: 'Trip 1',
          startDate: '2026-12-01',
          endDate: '2026-12-02',
          destination: 'Goa',
          description: '',
          days: [],
          createdAt: '2026-11-01T00:00:00.000Z',
        },
        {
          id: 'trip-2',
          name: 'Trip 2',
          startDate: '2026-12-10',
          endDate: '2026-12-11',
          destination: 'Jaipur',
          description: '',
          days: [],
          createdAt: '2026-11-02T00:00:00.000Z',
        },
      ],
      selections: {
        'day-1': { tops: { primary: 'T1' }, bottoms: { primary: 'B1' } },
      },
      looks: [
        {
          id: 'look-1',
          name: 'Day Look',
          notes: '',
          picks: { tops: 'T1', bottoms: 'B1' },
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      packedItemIds: {
        'trip-1': ['T1', 'B1'],
        'trip-2': ['T1', 'T2'],
      },
    })

    const { nextState, undoRecord } = applyBulkWardrobePatch(
      state,
      new Set(['T1', 'W1']),
      { ownership: 'wishlist' },
      '2026-12-21T14:05:00.000Z',
    )

    assert.ok(undoRecord)
    const nextT1 = nextState.wardrobe.find((i) => i.id === 'T1')
    assert.equal(nextT1.ownership, 'wishlist')
    assert.equal(nextT1.wishlistPriority, undefined)
    assert.equal(nextT1.productUrl, undefined)
    // Day selections and looks stay intact.
    assert.deepEqual(nextState.selections['day-1'], {
      tops: { primary: 'T1' },
      bottoms: { primary: 'B1' },
    })
    assert.deepEqual(nextState.looks[0].picks, { tops: 'T1', bottoms: 'B1' })
    // T1 is pruned from both trips' packedItemIds while B1 and T2 stay packed.
    assert.deepEqual(nextState.packedItemIds, {
      'trip-1': ['B1'],
      'trip-2': ['T2'],
    })

    // Simulate an unrelated packing change on trip-1 (unpack B1) and an unrelated trip-2 edit (pack B1)
    const withUnrelatedPacking = {
      ...nextState,
      packedItemIds: {
        'trip-2': ['T2', 'B1'],
      },
    }

    // Undo restores T1 to owned and restores T1 into trip-1 and trip-2 without overwriting trip-2's B1.
    const restored = undoBulkWardrobePatch(withUnrelatedPacking, undoRecord)
    assert.ok(restored)
    assert.equal(restored.wardrobe.find((i) => i.id === 'T1').ownership, 'owned')
    assert.deepEqual(restored.packedItemIds['trip-1'], ['T1'])
    assert.deepEqual(restored.packedItemIds['trip-2'], ['T2', 'B1', 'T1'])

    // If an affected item was edited after the bulk update, undo is refused (all-or-nothing).
    const mutatedItemState = {
      ...nextState,
      wardrobe: nextState.wardrobe.map((item) =>
        item.id === 'T1' ? { ...item, name: 'Edited Shirt' } : item,
      ),
    }
    assert.equal(undoBulkWardrobePatch(mutatedItemState, undoRecord), null)
  })
})

describe('bulkEdit — resolveLatestState and dirty-local undo safety', () => {
  it('prefers dirty local state over an older server snapshot and preserves unrelated edits', async () => {
    const initial = makeState({
      wardrobe: [
        makeItem({ id: 'T1', ownership: 'owned' }),
        makeItem({ id: 'T2', name: 'Original T2', ownership: 'owned' }),
      ],
    })
    const { nextState, undoRecord } = applyBulkWardrobePatch(
      initial,
      new Set(['T1']),
      { ownership: 'wishlist' },
      '2026-12-21T14:25:00.000Z',
    )
    const dirtyLocalState = {
      ...nextState,
      wardrobe: nextState.wardrobe.map((item) =>
        item.id === 'T2' ? { ...item, name: 'Unrelated Edit T2' } : item,
      ),
    }

    let serverReadCalled = false
    const latest = await resolveLatestState(
      async () => ({ state: dirtyLocalState, dirty: true }),
      async () => {
        serverReadCalled = true
        return { state: initial }
      },
    )

    assert.equal(serverReadCalled, false)
    assert.equal(latest, dirtyLocalState)
    const restored = undoBulkWardrobePatch(latest, undoRecord)
    assert.ok(restored)
    assert.equal(restored.wardrobe.find((i) => i.id === 'T1').ownership, 'owned')
    assert.equal(restored.wardrobe.find((i) => i.id === 'T2').name, 'Unrelated Edit T2')
  })

  it('revalidates against the server when local state is synced and rejects stale server edits', async () => {
    const initial = makeState({
      wardrobe: [makeItem({ id: 'T1', ownership: 'owned' })],
    })
    const { nextState, undoRecord } = applyBulkWardrobePatch(
      initial,
      new Set(['T1']),
      { ownership: 'wishlist' },
      '2026-12-21T14:25:00.000Z',
    )

    // Synced local + matching server -> undo succeeds
    const syncedLatest = await resolveLatestState(
      async () => ({ state: nextState, dirty: false }),
      async () => ({ state: nextState }),
    )
    assert.ok(undoBulkWardrobePatch(syncedLatest, undoRecord))

    // Synced local + stale/modified server -> server snapshot wins and undo is rejected
    const modifiedServerState = {
      ...nextState,
      wardrobe: nextState.wardrobe.map((item) =>
        item.id === 'T1' ? { ...item, name: 'Changed on another device' } : item,
      ),
    }
    const staleLatest = await resolveLatestState(
      async () => ({ state: nextState, dirty: false }),
      async () => ({ state: modifiedServerState }),
    )
    assert.equal(undoBulkWardrobePatch(staleLatest, undoRecord), null)
  })

  it('returns null (allowing in-memory fallback) when local is synced and server is unavailable', async () => {
    const initial = makeState({
      wardrobe: [makeItem({ id: 'T1', ownership: 'owned' })],
    })
    const { nextState, undoRecord } = applyBulkWardrobePatch(
      initial,
      new Set(['T1']),
      { ownership: 'wishlist' },
      '2026-12-21T14:25:00.000Z',
    )

    const latest = await resolveLatestState(
      async () => ({ state: nextState, dirty: false }),
      async () => null,
    )
    assert.equal(latest, null)
    const fallback = latest ?? nextState
    assert.ok(undoBulkWardrobePatch(fallback, undoRecord))
  })
})
