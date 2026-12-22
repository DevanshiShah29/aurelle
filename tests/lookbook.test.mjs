import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  distinctOccasions,
  duplicateLookName,
  filterLooks,
  lookHaystack,
  nextLookName,
  normalizeLookCollections,
  sortLooks,
} from '../src/lib/lookbook.ts'

function look(overrides = {}) {
  return {
    id: 'look-1',
    name: 'Lakeside linen',
    notes: 'Breezy and calm',
    picks: { tops: 'T1', bottoms: 'P2', shoes: 'SH1' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    ...overrides,
  }
}

function item(id, name, color = 'Black', style = 'Classic') {
  return { id, name, color, style }
}

const items = new Map([
  ['T1', item('T1', 'Ivory silk top', 'Ivory')],
  ['P2', item('P2', 'Blue linen trousers', 'Blue')],
  ['SH1', item('SH1', 'Brown ankle boots', 'Brown')],
])

describe('nextLookName', () => {
  it('returns "Untitled look" first and skips collisions', () => {
    assert.equal(nextLookName([]), 'Untitled look')
    assert.equal(nextLookName(['Untitled look']), 'Untitled look 2')
    assert.equal(nextLookName(['Untitled look', 'Untitled look 2']), 'Untitled look 3')
  })

  it('ignores case and whitespace when detecting collisions', () => {
    assert.equal(nextLookName(['  untitled look  ']), 'Untitled look 2')
  })
})

describe('duplicateLookName', () => {
  it('suffixes "(copy)" and stays unique', () => {
    assert.equal(duplicateLookName('Brunch', []), 'Brunch (copy)')
    assert.equal(duplicateLookName('Brunch', ['brunch (copy)']), 'Brunch (copy 1)')
    assert.equal(
      duplicateLookName('Brunch', ['brunch (copy)', 'brunch (copy 1)']),
      'Brunch (copy 2)',
    )
  })
})

describe('normalizeLookCollections', () => {
  it('keeps valid collections, drops invalid and de-duplicates by id', () => {
    const result = normalizeLookCollections([
      { id: 'a', name: 'Work', createdAt: 'x', updatedAt: 'x' },
      { id: 'a', name: 'Work (dupe)', createdAt: 'x', updatedAt: 'x' },
      { id: 'b', name: '   ' },
      { id: 42, name: 'Not a string' },
      null,
    ])
    assert.equal(result.length, 1)
    assert.equal(result[0].name, 'Work')
  })
})

describe('lookHaystack', () => {
  it('includes the look and its pieces', () => {
    const haystack = lookHaystack(
      look({ occasions: ['Brunch'] }),
      items,
      'Weekend',
    )
    assert.match(haystack, /lakeside/)
    assert.match(haystack, /brunch/)
    assert.match(haystack, /weekend/)
    assert.match(haystack, /ivory silk top/)
    assert.match(haystack, /p2/)
  })
})

describe('filterLooks', () => {
  const looks = [
    look({ id: 'a', name: 'Brunch dress', favourite: true, collectionId: 'c1', occasions: ['Brunch'] }),
    look({ id: 'b', name: 'Workday blazer', favourite: false, collectionId: 'c2', occasions: ['Work'] }),
    look({ id: 'c', name: 'Unfiled look', favourite: false, occasions: ['Everyday'] }),
  ]
  const collections = new Map([
    ['c1', { id: 'c1', name: 'Weekend', createdAt: 'x', updatedAt: 'x' }],
    ['c2', { id: 'c2', name: 'Office', createdAt: 'x', updatedAt: 'x' }],
  ])

  it('filters by favourites', () => {
    const result = filterLooks(looks, { favouritesOnly: true }, items, collections)
    assert.deepEqual(result.map((l) => l.id), ['a'])
  })

  it('filters by collection', () => {
    const result = filterLooks(looks, { collectionId: 'c2' }, items, collections)
    assert.deepEqual(result.map((l) => l.id), ['b'])
  })

  it('filters by occasion (case-insensitive)', () => {
    const result = filterLooks(looks, { occasion: 'brunch' }, items, collections)
    assert.deepEqual(result.map((l) => l.id), ['a'])
  })

  it('filters by query across name and pieces', () => {
    const result = filterLooks(looks, { query: 'blazer' }, items, collections)
    assert.deepEqual(result.map((l) => l.id), ['b'])
  })

  it('an unknown collectionId reads as unfiled and never matches a collection filter', () => {
    const result = filterLooks(looks, { collectionId: 'missing' }, items, collections)
    assert.deepEqual(result, [])
  })
})

describe('sortLooks', () => {
  const looks = [
    look({ id: 'old', name: 'Zulu', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-03T00:00:00.000Z' }),
    look({ id: 'new', name: 'Alpha', createdAt: '2026-01-05T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }),
  ]

  it('sorts by recently updated (default)', () => {
    assert.deepEqual(sortLooks(looks, 'updated').map((l) => l.id), ['old', 'new'])
  })

  it('sorts by newest', () => {
    assert.deepEqual(sortLooks(looks, 'newest').map((l) => l.id), ['new', 'old'])
  })

  it('sorts by name', () => {
    assert.deepEqual(sortLooks(looks, 'name').map((l) => l.id), ['new', 'old'])
  })

  it('sorts by most pieces', () => {
    const withPieces = [
      look({ id: 'one', picks: { tops: 't1' }, updatedAt: '2026-01-03T00:00:00.000Z' }),
      look({ id: 'three', picks: { tops: 't1', bottoms: 'b1', shoes: 's1' }, updatedAt: '2026-01-01T00:00:00.000Z' }),
    ]
    assert.deepEqual(sortLooks(withPieces, 'pieces').map((l) => l.id), ['three', 'one'])
  })
})

describe('distinctOccasions', () => {
  it('collects unique occasion tags in first-seen order', () => {
    const result = distinctOccasions([
      look({ occasions: ['Work', 'Brunch'] }),
      look({ occasions: ['brunch', 'Dinner'] }),
    ])
    assert.deepEqual(result, ['Work', 'Brunch', 'Dinner'])
  })
})
