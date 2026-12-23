import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { CATEGORY_META, WARDROBE_CATEGORIES } from '../src/data/categories.ts'

// Node strips types but does not resolve extensionless relative imports used
// by the Vite app. Resolve them to their .ts files for this helper test.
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
  buildWardrobeInsights,
  colourCoverageNote,
  materialCoverageNote,
  categoryCoverageNote,
  priceCoverageNote,
} = await import('../src/lib/insights.ts')

function item(id, overrides = {}) {
  return {
    id,
    name: `Piece ${id}`,
    category: 'Tops',
    color: 'Ivory',
    style: 'Classic',
    season: 'All seasons',
    warmth: 3,
    comfort: 3,
    walking: 3,
    notes: '',
    image: 'photo',
    materials: ['Cotton'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('wardrobe insights — ownership scope', () => {
  it('excludes wishlist pieces from every count and coverage note', () => {
    const result = buildWardrobeInsights([
      item('O1', { color: 'Red', category: 'Tops', materials: ['Cotton'] }),
      item('W1', { ownership: 'wishlist', color: 'Blue', category: 'Shoes', materials: [] }),
      item('W2', { ownership: 'wishlist', color: '', category: 'Legacy coats', materials: [] }),
    ])

    assert.equal(result.ownedCount, 1)
    assert.deepEqual(result.colours.map((row) => [row.key, row.count]), [['reds', 1]])
    assert.deepEqual(result.categories.map((row) => [row.key, row.count]), [['Tops', 1]])
    assert.deepEqual(result.coverage, {
      colourMissing: 0,
      materialMissing: 0,
      categoryMissing: 0,
    })
  })
})

describe('wardrobe insights — colour distribution', () => {
  it('counts each owned piece once by primary colour group and ignores secondary colours', () => {
    const result = buildWardrobeInsights([
      item('A', { color: 'Ivory', secondaryColors: ['Red', 'Blue'] }),
      item('B', { color: 'Red' }),
      item('C', { color: 'Navy' }),
      item('D', { color: 'Multicolour' }),
    ])

    assert.equal(result.ownedCount, 4)
    assert.deepEqual(
      result.colours.map((row) => [row.key, row.count]),
      [
        ['reds', 1],
        ['blues', 1],
        ['neutrals', 1],
        ['multicolour', 1],
      ],
    )
    const total = result.colours.reduce((sum, row) => sum + row.count, 0)
    assert.equal(total, result.ownedCount)
    assert.ok(result.colours.find((row) => row.key === 'multicolour').gradient)
  })

  it('keeps blank or unrecognised colours under Other and reports them as already counted', () => {
    const result = buildWardrobeInsights([
      item('A', { color: 'Red' }),
      item('B', { color: '' }),
      item('C', { color: 'Chartreuse' }),
    ])

    assert.deepEqual(
      result.colours.map((row) => [row.key, row.count]),
      [
        ['reds', 1],
        ['other', 2],
      ],
    )
    const other = result.colours.find((row) => row.key === 'other')
    assert.equal(result.coverage.colourMissing, 2)
    assert.equal(other.count, result.coverage.colourMissing)
    assert.equal(result.colours.reduce((sum, row) => sum + row.count, 0), result.ownedCount)
    assert.equal(
      colourCoverageNote(result.coverage.colourMissing),
      '2 owned pieces have no recognised colour group. They are already counted in the Other row above — this note is not an additional count.',
    )
    assert.match(colourCoverageNote(1), /It is already counted in the Other row above/)
    assert.equal(
      colourCoverageNote(0),
      'Every owned piece has a recognised colour group.',
    )
  })
})

describe('wardrobe insights — category reconciliation', () => {
  it('maps every supported wardrobe category to its canonical meta and row', () => {
    for (const category of WARDROBE_CATEGORIES) {
      const meta = CATEGORY_META[category]
      assert.ok(meta, `missing CATEGORY_META for ${category}`)
      assert.equal(meta.key, category)
    }

    const items = WARDROBE_CATEGORIES.map((category, index) =>
      item(`C${index}`, { category }),
    )
    const result = buildWardrobeInsights(items)

    assert.deepEqual(
      result.categories.map((row) => row.key),
      WARDROBE_CATEGORIES,
    )
    assert.ok(result.categories.every((row) => row.count === 1))
    assert.equal(result.categories.reduce((sum, row) => sum + row.count, 0), result.ownedCount)
  })

  it('counts unexpected or legacy category values in an explicit Other row instead of dropping them', () => {
    const result = buildWardrobeInsights([
      item('A', { category: 'Tops' }),
      item('B', { category: 'Legacy coats' }),
      item('C', { category: 'Dresses' }),
    ])

    assert.equal(result.ownedCount, 3)
    assert.deepEqual(
      result.categories.map((row) => [row.key, row.label, row.count]),
      [
        ['Tops', 'Tops', 1],
        ['other', 'Other', 2],
      ],
    )
    assert.equal(result.coverage.categoryMissing, 2)
    assert.equal(result.categories.reduce((sum, row) => sum + row.count, 0), result.ownedCount)
    assert.equal(
      categoryCoverageNote(result.coverage.categoryMissing),
      '2 owned pieces use a category outside the standard list. They are already counted in the Other row above — this note is not an additional count.',
    )
    assert.equal(
      categoryCoverageNote(0),
      'Every owned piece uses a standard wardrobe category.',
    )
  })
})

describe('wardrobe insights — material coverage', () => {
  it('treats explicit or inferred materials as covered and reports only when neither exists', () => {
    const result = buildWardrobeInsights([
      item('A', { materials: ['Cotton'] }),
      item('B', { category: 'Tops', name: 'Linen Shirt', notes: '', materials: undefined }),
      item('C', { category: 'Tops', name: 'Plain Mystery Piece', notes: '', materials: [] }),
      item('D', { category: 'Tops', name: 'Plain Mystery Piece Two', notes: '', materials: undefined }),
    ])

    assert.equal(result.ownedCount, 4)
    assert.equal(result.coverage.materialMissing, 2)
    assert.equal(
      materialCoverageNote(result.coverage.materialMissing),
      '2 owned pieces have no material recorded or inferred from their names or notes.',
    )
    assert.equal(
      materialCoverageNote(0),
      'Every owned piece has a recorded or inferred material.',
    )
  })
})

describe('wardrobe insights — shares, empty state and purity', () => {
  it('computes shares that sum to the owned count and handles zero owned pieces', () => {
    const result = buildWardrobeInsights([
      item('A', { color: 'Red', category: 'Tops' }),
      item('B', { color: 'Red', category: 'Tops' }),
      item('C', { color: 'Blue', category: 'Skirts' }),
      item('D', { color: '', category: 'Skirts' }),
    ])

    assert.equal(result.ownedCount, 4)
    assert.equal(result.colours.find((row) => row.key === 'reds').share, 0.5)
    assert.equal(result.colours.find((row) => row.key === 'other').share, 0.25)
    assert.equal(
      result.colours.reduce((sum, row) => sum + row.share, 0),
      1,
    )
    assert.equal(
      result.categories.reduce((sum, row) => sum + row.share, 0),
      1,
    )

    const empty = buildWardrobeInsights([])
    assert.deepEqual(empty, {
      ownedCount: 0,
      colours: [],
      categories: [],
      seasons: [],
      warmth: [],
      materials: [],
      utilisation: {
        mostStyled: [],
        versatileCount: 0,
        neverUsed: [],
      },
      pricing: {
        pricedCount: 0,
        unpricedCount: 0,
        summaries: [],
        primaryCurrency: null,
        highestPrice: [],
        bestValue: [],
      },
      coverage: { colourMissing: 0, materialMissing: 0, categoryMissing: 0 },
    })
  })

  it('does not mutate the input wardrobe array or its pieces', () => {
    const items = [
      item('A', { color: 'Red', secondaryColors: ['Blue'] }),
      item('B', { ownership: 'wishlist', color: '', materials: [] }),
    ]
    const before = JSON.parse(JSON.stringify(items))
    buildWardrobeInsights(items)
    assert.deepEqual(items, before)
  })
})

describe('wardrobe insights — seasons, warmth, materials and utilisation', () => {
  it('separates saved-look usage from trip-day usage and deduplicates Primary/Backup per day', () => {
    const items = [
      item('T1', { name: 'Ivory Top', season: 'Summer', warmth: 1, materials: ['Cotton'] }),
      item('T2', { name: 'Wool Knit', season: 'Winter', warmth: 5, materials: ['Wool', 'Cashmere'] }),
      item('T3', { name: 'Unused Top', season: 'Summer', warmth: 2, materials: ['Linen'] }),
      item('W1', { ownership: 'wishlist', season: 'Winter', warmth: 5, materials: ['Silk'] }),
    ]

    const looks = [
      {
        id: 'look-1',
        name: 'Look 1',
        notes: '',
        picks: { tops: 'T1' },
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'look-2',
        name: 'Look 2',
        notes: '',
        picks: { tops: 'T1', knitwear: 'T2' },
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]

    const selections = {
      'day-1': {
        // T1 appears in both Primary and Backup on day-1 -> must count as 1 trip day.
        tops: { primary: 'T1', secondary: 'T1' },
        knitwear: { primary: 'T2' },
      },
      'day-2': {
        tops: { secondary: 'T1' },
      },
    }

    const result = buildWardrobeInsights(items, looks, selections)

    assert.equal(result.ownedCount, 3)
    assert.equal(result.seasons.find((row) => row.label === 'Summer')?.count, 2)
    assert.equal(result.warmth.find((row) => row.key === 'light')?.count, 2)
    assert.equal(result.warmth.find((row) => row.key === 'warm')?.count, 1)
    assert.equal(result.materials.find((row) => row.label === 'Wool')?.count, 1)

    const t1 = result.utilisation.mostStyled.find((entry) => entry.item.id === 'T1')
    const t2 = result.utilisation.mostStyled.find((entry) => entry.item.id === 'T2')
    assert.equal(t1?.savedLookCount, 2)
    assert.equal(t1?.tripDayCount, 2)
    assert.equal(t2?.savedLookCount, 1)
    assert.equal(t2?.tripDayCount, 1)

    assert.equal(result.utilisation.versatileCount, 2)
    assert.deepEqual(
      result.utilisation.neverUsed.map((entry) => entry.id),
      ['T3'],
    )
  })

  it('ignores selections belonging to deleted trips when trips are provided', () => {
    const items = [
      item('T1', { name: 'Ivory Top' }),
      item('T2', { name: 'Linen Skirt', category: 'Skirts' }),
    ]
    const trips = [
      {
        id: 'trip-1',
        name: 'Active Trip',
        startDate: '2026-10-01',
        endDate: '2026-10-01',
        destination: 'Mussoorie',
        description: '',
        createdAt: '2026-01-01T00:00:00.000Z',
        days: [{ id: 'day-1', dayNumber: 1, date: '2026-10-01', title: 'Day 1', destination: '', places: [], activities: [], weather: { low: null, high: null, condition: '', note: '' }, note: '' }],
      },
    ]
    const selections = {
      'day-1': { tops: { primary: 'T1' } },
      'deleted-trip-day': { skirts: { primary: 'T2' } },
    }

    const result = buildWardrobeInsights(items, [], selections, trips)
    const t1 = result.utilisation.mostStyled.find((entry) => entry.item.id === 'T1')
    assert.equal(t1?.tripDayCount, 1)
    assert.deepEqual(
      result.utilisation.neverUsed.map((entry) => entry.id),
      ['T2'],
    )
  })
})

describe('wardrobe insights — pricing metrics', () => {
  it('summarises owned prices and computes cost per wear from distinct trip days only', () => {
    const items = [
      item('A', { name: 'Silk Saree', price: 2000 }),
      item('B', { name: 'Linen Shirt', price: 1000, priceCurrency: '₹' }),
      item('C', { name: 'Unpriced Skirt', category: 'Skirts' }),
      item('W', { name: 'Wishlist Coat', ownership: 'wishlist', price: 99999, priceCurrency: '₹' }),
    ]
    const looks = [
      {
        id: 'look-1',
        name: 'Look 1',
        notes: '',
        picks: { tops: 'B' },
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]
    const selections = {
      'day-1': {
        // A and B both appear on day-1; A is Primary and Backup -> still 1 wear for A.
        tops: { primary: 'A', secondary: 'A' },
        bottoms: { primary: 'B' },
      },
      'day-2': { tops: { primary: 'A' } },
    }

    const result = buildWardrobeInsights(items, looks, selections)
    const { pricing } = result

    assert.equal(pricing.pricedCount, 2)
    assert.equal(pricing.unpricedCount, 1)
    assert.equal(pricing.primaryCurrency, '₹')
    assert.equal(pricing.summaries.length, 1)
    assert.deepEqual(pricing.summaries[0], {
      currency: '₹',
      totalValue: 3000,
      pricedCount: 2,
      averagePrice: 1500,
      wornCount: 2,
      totalWears: 3,
      averageCostPerWear: 1000,
    })

    const a = pricing.highestPrice.find((entry) => entry.item.id === 'A')
    const b = pricing.highestPrice.find((entry) => entry.item.id === 'B')
    assert.equal(a?.wearCount, 2)
    assert.equal(a?.costPerWear, 1000)
    assert.equal(b?.wearCount, 1)
    assert.equal(b?.costPerWear, 1000)
    assert.deepEqual(
      pricing.highestPrice.map((entry) => entry.item.id),
      ['A', 'B'],
    )
    // Equal cost per wear breaks ties by more wears.
    assert.deepEqual(
      pricing.bestValue.map((entry) => entry.item.id),
      ['A', 'B'],
    )
  })

  it('ignores invalid or missing prices and reports no cost per wear for unworn pieces', () => {
    const result = buildWardrobeInsights([
      item('A', { price: 1500 }),
      item('B', { price: 0 }),
      item('C', { price: -20 }),
      item('D', { price: Number.NaN }),
    ])

    assert.equal(result.pricing.pricedCount, 1)
    assert.equal(result.pricing.unpricedCount, 3)
    assert.equal(result.pricing.summaries[0].averageCostPerWear, null)
    assert.equal(result.pricing.summaries[0].wornCount, 0)
    assert.equal(result.pricing.highestPrice.length, 1)
    assert.equal(result.pricing.highestPrice[0].costPerWear, null)
    assert.deepEqual(result.pricing.bestValue, [])
  })

  it('groups totals by currency and ranks pieces only within the primary currency', () => {
    const result = buildWardrobeInsights([
      item('I1', { name: 'Rupee One', price: 4000, priceCurrency: '₹' }),
      item('I2', { name: 'Rupee Two', price: 2000, priceCurrency: '₹' }),
      item('U1', { name: 'Dollar One', price: 100, priceCurrency: '$' }),
    ])

    assert.deepEqual(
      result.pricing.summaries.map((summary) => [
        summary.currency,
        summary.totalValue,
        summary.pricedCount,
      ]),
      [
        ['₹', 6000, 2],
        ['$', 100, 1],
      ],
    )
    assert.equal(result.pricing.primaryCurrency, '₹')
    assert.deepEqual(
      result.pricing.highestPrice.map((entry) => entry.item.id),
      ['I1', 'I2'],
    )
    assert.equal(priceCoverageNote(0), 'Every owned piece has a recorded purchase price.')
    assert.equal(priceCoverageNote(1), '1 owned piece has no purchase price recorded yet.')
    assert.equal(
      priceCoverageNote(2),
      '2 owned pieces have no purchase price recorded yet.',
    )
  })
})
