import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildWishlistSuggestions,
  filterWishlistItems,
  isValidProductUrl,
  sortWishlistItems,
  toggleWishlistPriority,
  undoWishlistTarget,
  validateProductUrl,
  wishlistPriorityLabel,
  wishlistPriorityOf,
  wishlistStyleNeeds,
} from '../src/lib/wishlist.ts'

function item(id, overrides = {}) {
  return {
    id,
    name: `Piece ${id}`,
    category: 'Tops',
    color: 'Ivory',
    style: 'Classic',
    season: 'Summer',
    warmth: 2,
    comfort: 4,
    walking: 4,
    notes: '',
    image: 'photo',
    ownership: 'owned',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('wishlist priority defaults', () => {
  it('reads a missing priority as considering without writing it', () => {
    const legacy = item('W1', { ownership: 'wishlist' })
    assert.equal(wishlistPriorityOf(legacy), 'considering')
    assert.equal('wishlistPriority' in legacy, false)
    assert.equal(wishlistPriorityLabel('considering'), 'Considering')
    assert.equal(wishlistPriorityLabel('must-have'), 'Must-have')
  })

  it('toggles between the two levels', () => {
    assert.equal(toggleWishlistPriority('considering'), 'must-have')
    assert.equal(toggleWishlistPriority('must-have'), 'considering')
  })
})

describe('validateProductUrl', () => {
  it('clears empty or whitespace-only input', () => {
    assert.deepEqual(validateProductUrl(''), { ok: true, url: null })
    assert.deepEqual(validateProductUrl('   '), { ok: true, url: null })
    assert.deepEqual(validateProductUrl(undefined), { ok: true, url: null })
  })

  it('trims and accepts http and https URLs', () => {
    assert.deepEqual(validateProductUrl('  https://example.com/p/1?x=1  '), {
      ok: true,
      url: 'https://example.com/p/1?x=1',
    })
    assert.deepEqual(validateProductUrl('http://example.com/coat'), {
      ok: true,
      url: 'http://example.com/coat',
    })
    assert.equal(isValidProductUrl(' https://example.com '), true)
  })

  it('rejects non-http(s), malformed and hostless URLs', () => {
    for (const value of [
      'javascript:alert(1)',
      'data:text/html,<h1>x</h1>',
      'ftp://example.com/a',
      'example.com/shop',
      'not a url',
      'https://',
      'mailto:hello@example.com',
    ]) {
      const result = validateProductUrl(value)
      assert.equal(result.ok, false, value)
      assert.equal(isValidProductUrl(value), false, value)
    }
  })
})

describe('filterWishlistItems', () => {
  const items = [
    item('A', { ownership: 'wishlist' }),
    item('B', { ownership: 'wishlist', wishlistPriority: 'must-have' }),
    item('C', { ownership: 'wishlist', wishlistPriority: 'considering' }),
  ]

  it('filters all, must-have and considering, treating missing as considering', () => {
    assert.deepEqual(filterWishlistItems(items, 'all').map((entry) => entry.id), ['A', 'B', 'C'])
    assert.deepEqual(filterWishlistItems(items, 'must-have').map((entry) => entry.id), ['B'])
    assert.deepEqual(filterWishlistItems(items, 'considering').map((entry) => entry.id), ['A', 'C'])
  })
})

describe('sortWishlistItems', () => {
  const items = [
    item('old', {
      ownership: 'wishlist',
      wishlistPriority: 'must-have',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z',
    }),
    item('new', {
      ownership: 'wishlist',
      createdAt: '2026-02-01T00:00:00.000Z',
      updatedAt: '2026-02-02T00:00:00.000Z',
      name: 'Alpha',
    }),
    item('tie-b', {
      ownership: 'wishlist',
      createdAt: '2026-01-15T00:00:00.000Z',
      updatedAt: '2026-01-15T00:00:00.000Z',
      name: 'Zulu',
    }),
    item('tie-a', {
      ownership: 'wishlist',
      createdAt: '2026-01-15T00:00:00.000Z',
      updatedAt: '2026-02-20T00:00:00.000Z',
      name: 'Beta',
    }),
  ]

  it('must-have first, then newest createdAt with stable ID ties', () => {
    assert.deepEqual(
      sortWishlistItems(items, 'must-have').map((entry) => entry.id),
      ['old', 'new', 'tie-a', 'tie-b'],
    )
  })

  it('recently added uses createdAt only and never updatedAt', () => {
    assert.deepEqual(
      sortWishlistItems(items, 'recent').map((entry) => entry.id),
      ['new', 'tie-a', 'tie-b', 'old'],
    )
  })

  it('name sorts A–Z with ID tiebreak', () => {
    assert.deepEqual(
      sortWishlistItems(items, 'name').map((entry) => entry.id),
      ['new', 'tie-a', 'old', 'tie-b'],
    )
  })

  it('a priority change does not move an item within recently added', () => {
    const before = sortWishlistItems(items, 'recent').map((entry) => entry.id)
    const toggled = items.map((entry) =>
      entry.id === 'new' ? { ...entry, wishlistPriority: 'must-have' } : entry,
    )
    const after = sortWishlistItems(toggled, 'recent').map((entry) => entry.id)
    assert.deepEqual(after, before)
  })
})

describe('undoWishlistTarget', () => {
  it('returns the current item only while it still exists and is owned', () => {
    const owned = item('W1', { ownership: 'owned' })
    assert.equal(undoWishlistTarget([owned], { itemId: 'W1', itemName: 'Piece W1' })?.id, 'W1')
    assert.equal(
      undoWishlistTarget([item('W1', { ownership: 'wishlist' })], {
        itemId: 'W1',
        itemName: 'Piece W1',
      }),
      null,
    )
    assert.equal(undoWishlistTarget([], { itemId: 'W1', itemName: 'Piece W1' }), null)
  })
})

describe('buildWishlistSuggestions', () => {
  const anchor = item('W1', {
    name: 'Wishlist blouse',
    category: 'Tops',
    color: 'Blush',
    style: 'Feminine',
    season: 'Summer',
    warmth: 2,
    ownership: 'wishlist',
  })

  const bottom = item('B1', {
    category: 'Bottoms',
    color: 'Cream',
    style: 'Classic',
    season: 'Summer',
    warmth: 2,
  })
  const skirt = item('S1', {
    category: 'Skirts',
    color: 'Navy',
    season: 'Summer',
    warmth: 2,
  })
  const shoes = item('SH1', {
    category: 'Shoes',
    color: 'Tan',
    season: 'Summer',
    warmth: 2,
    walking: 5,
  })
  const outer = item('O1', {
    category: 'Outerwear',
    color: 'Beige',
    season: 'Summer',
    warmth: 3,
  })
  const otherWishlist = item('W2', {
    category: 'Bottoms',
    color: 'Black',
    ownership: 'wishlist',
  })

  it('uses owned pieces only and never includes another wishlist piece', () => {
    const suggestions = buildWishlistSuggestions(anchor, [
      anchor,
      bottom,
      shoes,
      otherWishlist,
    ])
    assert.ok(suggestions.length > 0)
    for (const suggestion of suggestions) {
      for (const piece of suggestion.pieces) {
        assert.equal(piece.ownership === 'wishlist', false)
        assert.notEqual(piece.id, anchor.id)
        assert.notEqual(piece.id, otherWishlist.id)
      }
    }
  })

  it('prefers complete pairings and returns up to three deterministically', () => {
    const wardrobe = [anchor, shoes, bottom, skirt, outer, otherWishlist]
    const first = buildWishlistSuggestions(anchor, wardrobe)
    const second = buildWishlistSuggestions(anchor, [...wardrobe].reverse())

    assert.equal(first.length, 2)
    assert.equal(first.every((suggestion) => suggestion.complete), true)
    assert.deepEqual(
      first.map((suggestion) => suggestion.id),
      second.map((suggestion) => suggestion.id),
    )
    assert.deepEqual(
      first.map((suggestion) => suggestion.pieces.map((piece) => piece.id)),
      second.map((suggestion) => suggestion.pieces.map((piece) => piece.id)),
    )
    assert.ok(first.some((suggestion) => suggestion.reason))
  })

  it('returns one honest partial with missing categories when no complete look exists', () => {
    const suggestions = buildWishlistSuggestions(anchor, [anchor, bottom])
    assert.equal(suggestions.length, 1)
    assert.equal(suggestions[0].complete, false)
    assert.deepEqual(suggestions[0].missing, ['shoes'])
    assert.ok(suggestions[0].reason)
  })

  it('caps incomplete pairings at one even when several bases are available', () => {
    const secondBottom = item('B2', { category: 'Bottoms', color: 'Black' })
    const secondSkirt = item('S2', { category: 'Skirts', color: 'Olive' })
    const suggestions = buildWishlistSuggestions(anchor, [
      anchor,
      bottom,
      secondBottom,
      secondSkirt,
    ])
    assert.equal(suggestions.length, 1)
    assert.equal(suggestions[0].complete, false)
    assert.deepEqual(suggestions[0].missing, ['shoes'])
  })

  it('returns at most three suggestions', () => {
    const extras = [
      item('B2', { category: 'Bottoms' }),
      item('B3', { category: 'Bottoms' }),
      item('S1', { category: 'Skirts' }),
    ]
    const suggestions = buildWishlistSuggestions(anchor, [
      anchor,
      bottom,
      ...extras,
      shoes,
    ])
    assert.equal(suggestions.length, 3)
    assert.equal(suggestions.every((suggestion) => suggestion.complete), true)
  })

  it('returns an honest empty list when no suitable owned pieces exist', () => {
    const accessory = item('AC1', { category: 'Accessories', color: 'Gold' })
    assert.deepEqual(buildWishlistSuggestions(anchor, [anchor]), [])
    assert.deepEqual(buildWishlistSuggestions(anchor, [anchor, accessory]), [])
    assert.equal(wishlistStyleNeeds(anchor), 'a bottom or skirt')
  })

  it('styles a bottom anchor with owned tops', () => {
    const bottomAnchor = item('W2', {
      category: 'Bottoms',
      color: 'Blue',
      ownership: 'wishlist',
    })
    const top = item('T1', { category: 'Tops', color: 'Ivory' })
    const suggestions = buildWishlistSuggestions(bottomAnchor, [bottomAnchor, top, shoes])
    assert.equal(suggestions.length, 1)
    assert.equal(suggestions[0].complete, true)
    assert.deepEqual(
      suggestions[0].pieces.map((piece) => piece.id).sort(),
      ['SH1', 'T1'],
    )
  })

  it('styles a dress anchor with owned supporting pieces', () => {
    const dressAnchor = item('W3', {
      category: 'Western dresses',
      color: 'Sage',
      ownership: 'wishlist',
    })
    const suggestions = buildWishlistSuggestions(dressAnchor, [
      dressAnchor,
      shoes,
      outer,
      otherWishlist,
    ])
    assert.ok(suggestions.length >= 1)
    assert.equal(suggestions.every((suggestion) => suggestion.complete), true)
    assert.equal(
      suggestions.every((suggestion) => suggestion.pieces.every((piece) => piece.ownership === 'owned')),
      true,
    )
  })

  it('styles an outerwear anchor with owned base pieces and shoes', () => {
    const outerAnchor = item('W4', {
      category: 'Outerwear',
      color: 'Camel',
      ownership: 'wishlist',
    })
    const top = item('T1', { category: 'Tops', color: 'Ivory' })
    const suggestions = buildWishlistSuggestions(outerAnchor, [
      outerAnchor,
      top,
      bottom,
      shoes,
    ])
    assert.equal(suggestions.length, 1)
    assert.equal(suggestions[0].complete, true)
    assert.deepEqual(
      suggestions[0].pieces.map((piece) => piece.id).sort(),
      ['B1', 'SH1', 'T1'],
    )
  })
})
