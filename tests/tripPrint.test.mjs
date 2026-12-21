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

const { buildTripPrintData } = await import('../src/lib/tripPrint.ts')

function item(id, name, category = 'Tops', ownership = 'owned') {
  return {
    id,
    name,
    category,
    color: 'Ivory',
    style: 'Classic',
    season: 'All',
    warmth: 2,
    comfort: 4,
    walking: 3,
    notes: '',
    image: '',
    ownership,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('tripPrint — buildTripPrintData', () => {
  it('includes all days (even unstyled), distinguishes Primary/Backup, separates wishlist, and omits IDs from print pieces', () => {
    const trip = {
      id: 'trip-1',
      name: 'Mountain Trip',
      startDate: '2026-10-01',
      endDate: '2026-10-02',
      destination: 'Almora',
      description: 'Quiet hills',
      createdAt: '2026-01-01T00:00:00.000Z',
      days: [
        {
          id: 'day-2',
          dayNumber: 2,
          date: '2026-10-02',
          title: 'Unstyled Day',
          destination: 'Kausani',
          places: [],
          activities: [],
          weather: { low: 10, high: 18, condition: 'Clear', note: '' },
          note: '',
        },
        {
          id: 'day-1',
          dayNumber: 1,
          date: '2026-10-01',
          title: 'Arrival',
          destination: 'Almora',
          places: [],
          activities: [],
          weather: { low: 12, high: 20, condition: 'Sunny', note: '' },
          note: 'Light layers',
        },
      ],
    }

    const wardrobe = [
      item('T1', 'Cream Knit', 'Tops', 'owned'),
      item('B1', 'Wool Trousers', 'Bottoms', 'owned'),
      item('O1', 'Cashmere Coat', 'Outerwear', 'wishlist'),
    ]

    const selections = {
      'day-1': {
        tops: { primary: 'T1' },
        bottoms: { secondary: 'B1' },
        outerwear: { primary: 'O1' },
      },
    }

    const data = buildTripPrintData(trip, selections, wardrobe, ['T1'])

    // Sorted by dayNumber and includes unstyled Day 2.
    assert.deepEqual(
      data.days.map((entry) => entry.day.dayNumber),
      [1, 2],
    )
    assert.deepEqual(data.days[0].primary, [
      { category: 'Tops', name: 'Cream Knit', wishlist: false },
      { category: 'Outerwear', name: 'Cashmere Coat', wishlist: true },
    ])
    assert.deepEqual(data.days[0].secondary, [
      { category: 'Bottoms', name: 'Wool Trousers', wishlist: false },
    ])
    assert.deepEqual(data.days[1].primary, [])
    assert.deepEqual(data.days[1].secondary, [])

    // Packing list separates owned vs wishlist and preserves packed status.
    assert.equal(data.packing.ownedCount, 2)
    assert.equal(data.packing.packedCount, 1)
    assert.equal(data.packing.wishlistCount, 1)
    assert.equal(data.packing.wishlistItems[0].item.name, 'Cashmere Coat')
  })
})
