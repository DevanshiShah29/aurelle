import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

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
  deriveTripPackingList,
  itemRewearDays,
  normalizePackedItemIds,
  pruneEmptySelections,
  prunePackedItemId,
} = await import('../src/lib/packing.ts')

function item(id, overrides = {}) {
  return {
    id,
    name: `Piece ${id}`,
    category: 'Tops',
    color: 'Ivory',
    style: 'Classic',
    season: 'All',
    warmth: 2,
    comfort: 4,
    walking: 3,
    notes: '',
    image: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeTrip() {
  return {
    id: 'trip-1',
    name: 'Autumn Escape',
    startDate: '2026-10-01',
    endDate: '2026-10-03',
    destination: 'Mussoorie',
    description: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    days: [
      {
        id: 'day-1',
        dayNumber: 1,
        date: '2026-10-01',
        title: 'Arrival',
        destination: 'Mussoorie',
        places: [],
        activities: [],
        weather: { low: 10, high: 18, condition: 'Clear', note: '' },
        note: '',
      },
      {
        id: 'day-2',
        dayNumber: 2,
        date: '2026-10-02',
        title: 'Walk',
        destination: 'Landour',
        places: [],
        activities: [],
        weather: { low: 9, high: 17, condition: 'Sunny', note: '' },
        note: '',
      },
      {
        id: 'day-3',
        dayNumber: 3,
        date: '2026-10-03',
        title: 'Return',
        destination: 'Dehradun',
        places: [],
        activities: [],
        weather: { low: 12, high: 20, condition: 'Clear', note: '' },
        note: '',
      },
    ],
  }
}

describe('pruneEmptySelections', () => {
  it('removes empty category objects and empty day shells while keeping populated slots', () => {
    const cleaned = pruneEmptySelections({
      'day-1': { tops: {}, bottoms: {} },
      'day-2': { tops: { primary: 'T1' }, shoes: {} },
      'day-3': {},
    })

    assert.deepEqual(cleaned, {
      'day-2': { tops: { primary: 'T1' } },
    })
  })
})

describe('normalizePackedItemIds', () => {
  it('keeps only valid trips and owned item IDs, deduplicated', () => {
    const trip = makeTrip()
    const wardrobe = [
      item('T1', { ownership: 'owned' }),
      item('W1', { ownership: 'wishlist' }),
    ]

    const normalized = normalizePackedItemIds(
      {
        'trip-1': ['T1', 'T1', 'W1', 'MISSING'],
        'unknown-trip': ['T1'],
      },
      [trip],
      wardrobe,
    )

    assert.deepEqual(normalized, {
      'trip-1': ['T1'],
    })
  })
})

describe('prunePackedItemId', () => {
  it('removes an item across trips and drops empty trip arrays', () => {
    const pruned = prunePackedItemId(
      {
        'trip-1': ['T1', 'T2'],
        'trip-2': ['T1'],
      },
      'T1',
    )

    assert.deepEqual(pruned, {
      'trip-1': ['T2'],
    })
  })
})

describe('deriveTripPackingList', () => {
  it('aggregates unique pieces, counts wear days, tracks packed state, and separates wishlist items', () => {
    const trip = makeTrip()
    const wardrobe = [
      item('T1', { name: 'Linen Shirt', category: 'Tops', ownership: 'owned' }),
      item('S1', { name: 'White Sneakers', category: 'Shoes', ownership: 'owned' }),
      item('W1', { name: 'Camel Coat', category: 'Outerwear', ownership: 'wishlist' }),
    ]

    const selections = {
      'day-1': {
        tops: { primary: 'T1' },
        shoes: { primary: 'S1', secondary: 'S1' },
      },
      'day-3': {
        tops: { secondary: 'T1' },
        outerwear: { primary: 'W1' },
        accessories: { primary: 'DELETED_ITEM' },
      },
    }

    const summary = deriveTripPackingList(trip, selections, wardrobe, ['T1', 'W1'])

    assert.equal(summary.ownedCount, 2)
    assert.equal(summary.packedCount, 1)
    assert.equal(summary.percentPacked, 50)
    assert.equal(summary.wishlistCount, 1)

    assert.equal(summary.ownedGroups.length, 2)
    assert.equal(summary.ownedGroups[0].category, 'Tops')
    assert.equal(summary.ownedGroups[0].items[0].item.id, 'T1')
    assert.equal(summary.ownedGroups[0].items[0].dayCount, 2)
    assert.equal(summary.ownedGroups[0].items[0].packed, true)

    assert.equal(summary.ownedGroups[1].category, 'Shoes')
    assert.equal(summary.ownedGroups[1].items[0].dayCount, 1)
    assert.deepEqual(summary.ownedGroups[1].items[0].appearances[0].roles, ['primary', 'secondary'])
    assert.equal(summary.ownedGroups[1].items[0].packed, false)

    assert.equal(summary.wishlistItems[0].item.id, 'W1')
    assert.equal(summary.wishlistItems[0].packed, false)
  })
})

describe('itemRewearDays', () => {
  it('returns sorted other day numbers where each piece is selected', () => {
    const trip = makeTrip()
    const selections = {
      'day-1': { tops: { primary: 'T1' } },
      'day-2': { tops: { primary: 'T1' } },
      'day-3': { tops: { secondary: 'T1' }, bottoms: { primary: 'B1' } },
    }

    const rewear = itemRewearDays(trip, selections, 'day-2')
    assert.deepEqual(rewear.get('T1'), [1, 3])
    assert.deepEqual(rewear.get('B1'), [3])
  })
})
