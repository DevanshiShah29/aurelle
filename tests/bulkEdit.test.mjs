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
