import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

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
  buildOccasionSuggestions,
  OCCASION_CONTEXT_OPTIONS,
} = await import('../src/lib/occasionStylist.ts')
const { evaluateOutfit } = await import('../src/lib/outfit.ts')

function item(id, category, overrides = {}) {
  return {
    id,
    name: `Piece ${id}`,
    category,
    color: 'Black',
    style: 'Classic',
    season: 'All seasons',
    warmth: 3,
    comfort: 3,
    walking: 3,
    notes: '',
    image: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function baseWardrobe() {
  return [
    item('T1', 'Tops', { name: 'Ivory Classic Shirt' }),
    item('P1', 'Bottoms', { name: 'Black Trousers' }),
    item('S1', 'Shoes', { name: 'Black Loafers', walking: 4 }),
    item('D1', 'Western dresses', { name: 'Black Midi Dress', notes: 'midi length' }),
  ]
}

function picksKey(picks) {
  if (picks.indianDresses) return `indian:${picks.indianDresses}`
  if (picks.westernDresses) return `western:${picks.westernDresses}`
  return `separates:${picks.tops}|${picks.bottoms ?? picks.skirts}`
}

const EMPTY_DAY = {
  id: 'occasion-context',
  dayNumber: 0,
  date: '',
  title: '',
  destination: '',
  places: [],
  activities: [],
  weather: { low: null, high: null, condition: '', note: '' },
  note: '',
}

function evaluatorComplete(picks, wardrobe) {
  const selections = {}
  for (const [category, id] of Object.entries(picks)) {
    if (id) selections[category] = { primary: id }
  }
  return evaluateOutfit(EMPTY_DAY, selections, 'primary', wardrobe).evaluation.complete
}

describe('occasionStylist — ownership and determinism', () => {
  it('excludes wishlist pieces from suggestions and counts', () => {
    const wardrobe = [
      item('T1', 'Tops'),
      item('P1', 'Bottoms'),
      item('WT', 'Tops', { ownership: 'wishlist' }),
      item('WP', 'Bottoms', { ownership: 'wishlist' }),
      item('WS', 'Shoes', { ownership: 'wishlist' }),
    ]
    const result = buildOccasionSuggestions({ occasion: 'Everyday', wardrobe })
    assert.equal(result.ownedCount, 2)
    assert.equal(result.suggestions.length, 1)
    assert.equal(result.suggestions[0].complete, false)
    assert.deepEqual(result.suggestions[0].missing, ['shoes'])
    assert.ok(result.suggestions[0].pieces.every((piece) => piece.ownership !== 'wishlist'))
  })

  it('is deterministic, does not mutate inputs and returns at most three distinct bases', () => {
    const wardrobe = [
      ...baseWardrobe(),
      item('D2', 'Western dresses', { style: 'Feminine' }),
      item('D3', 'Indian dresses', { style: 'Ethnic' }),
      item('T2', 'Tops', { style: 'Smart casual' }),
      item('SK1', 'Skirts', { style: 'Feminine' }),
      item('S2', 'Shoes', { walking: 5 }),
      item('A1', 'Accessories', { name: 'Gold Chain Necklace' }),
    ]
    const before = JSON.parse(JSON.stringify(wardrobe))
    const first = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe,
      preferences: ['Classic'],
      context: ['walking'],
    })
    const second = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe: [...wardrobe].reverse(),
      preferences: ['Classic'],
      context: ['walking'],
    })

    assert.deepEqual(first, second)
    assert.deepEqual(wardrobe, before)
    assert.equal(first.suggestions.length, 3)
    assert.equal(new Set(first.suggestions.map((entry) => picksKey(entry.picks))).size, 3)
    for (const suggestion of first.suggestions) {
      assert.equal(suggestion.complete, true)
      assert.deepEqual(suggestion.missing, [])
      const ids = suggestion.pieces.map((piece) => piece.id)
      assert.equal(new Set(ids).size, ids.length)
      assert.equal(suggestion.picks.indianDresses && suggestion.picks.westernDresses, undefined)
      if (suggestion.picks.indianDresses || suggestion.picks.westernDresses) {
        assert.equal(suggestion.picks.tops, undefined)
        assert.equal(suggestion.picks.bottoms, undefined)
        assert.equal(suggestion.picks.skirts, undefined)
      }
    }
  })
})

describe('occasionStylist — transparent occasion ordering', () => {
  it('ranks documented style cues ahead of stable ID order', () => {
    const wardrobe = [
      item('A-dress', 'Western dresses', { style: 'Loungewear' }),
      item('Z-dress', 'Western dresses', { style: 'Classic' }),
      item('S1', 'Shoes', { style: 'Classic' }),
    ]
    const result = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe,
      context: [],
    })

    assert.ok(result.suggestions.length >= 1)
    assert.equal(result.suggestions[0].picks.westernDresses, 'Z-dress')
    assert.match(result.suggestions[0].reasons.join(' '), /Work style cue: Classic/)

    const fallback = buildOccasionSuggestions({
      occasion: 'Cosmic gallery opening',
      wardrobe,
    })
    assert.equal(fallback.usedFallback, true)
    assert.equal(fallback.matchedProfile, null)
    assert.ok(fallback.suggestions.length >= 1)

    const freeText = buildOccasionSuggestions({
      occasion: 'date night',
      wardrobe,
    })
    assert.equal(freeText.matchedProfile, 'Date night')
    assert.equal(freeText.usedFallback, false)

    const partialWord = buildOccasionSuggestions({
      occasion: 'Artwork viewing',
      wardrobe,
    })
    assert.equal(partialWord.usedFallback, true)
  })

  it('does not infer modesty from generic style labels', () => {
    const wardrobe = [
      item('D1', 'Western dresses', {
        name: 'Silk Floral Dress',
        style: 'Feminine',
        notes: 'Pretty dress for dinners.',
      }),
      item('S1', 'Shoes'),
    ]
    const result = buildOccasionSuggestions({
      occasion: 'Dinner',
      wardrobe,
      context: ['modest'],
    })

    assert.equal(result.suggestions.length, 1)
    assert.deepEqual(result.suggestions[0].unmetContext, ['modest'])
    assert.doesNotMatch(result.suggestions[0].reasons.join(' '), /modest|coverage/i)
    assert.equal(evaluatorComplete(result.suggestions[0].picks, wardrobe), true)
  })

  it('confirms only explicit name/notes coverage for the modest toggle', () => {
    const covered = item('Z-covered', 'Indian dresses', {
      name: 'Sage Kurta Set',
      notes: 'Modest long sleeves with a covered neckline.',
      style: 'Ethnic',
    })
    const uncovered = item('A-uncovered', 'Indian dresses', {
      name: 'Bright Lehenga',
      notes: 'Festive set with a short blouse.',
      style: 'Ethnic',
    })
    const wardrobe = [covered, uncovered, item('S1', 'Shoes')]
    const result = buildOccasionSuggestions({
      occasion: 'Festival',
      wardrobe,
      context: ['modest'],
    })

    assert.equal(result.suggestions[0].picks.indianDresses, 'Z-covered')
    assert.deepEqual(result.suggestions[0].unmetContext, [])
    assert.match(result.suggestions[0].reasons.join(' '), /coverage/i)
  })

  it('applies walking and cold context only from explicit metadata', () => {
    const walkingWardrobe = [
      item('D1', 'Western dresses'),
      item('S-fast', 'Shoes', { walking: 2 }),
      item('S-walk', 'Shoes', { walking: 5 }),
    ]
    const walking = buildOccasionSuggestions({
      occasion: 'Travel',
      wardrobe: walkingWardrobe,
      context: ['walking'],
    })
    assert.equal(walking.suggestions[0].picks.shoes, 'S-walk')
    assert.match(walking.suggestions[0].reasons.join(' '), /walking 5\/5/)

    const cold = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe: [item('D1', 'Western dresses'), item('S1', 'Shoes')],
      context: ['cold'],
    })
    assert.deepEqual(cold.suggestions[0].unmetContext, ['cold'])
    assert.doesNotMatch(cold.suggestions[0].reasons.join(' '), /cold weather/i)

    const warm = item('K1', 'Sweaters & knitwear', {
      name: 'Wool Coat Layer',
      warmth: 5,
      style: 'Classic',
    })
    const warmed = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe: [item('D1', 'Western dresses'), item('S1', 'Shoes'), warm],
      context: ['cold'],
    })
    assert.deepEqual(warmed.suggestions[0].unmetContext, [])
    assert.equal(warmed.suggestions[0].picks.knitwear, 'K1')
    assert.match(warmed.suggestions[0].reasons.join(' '), /warmth 5\/5/)

    assert.deepEqual(
      OCCASION_CONTEXT_OPTIONS.map((option) => option.key),
      ['walking', 'cold', 'modest'],
    )
  })
})

describe('occasionStylist — completeness, partials and parity', () => {
  it('returns only one meaningful partial when no complete look exists', () => {
    const noShoes = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe: [item('T1', 'Tops'), item('P1', 'Bottoms')],
    })
    assert.equal(noShoes.suggestions.length, 1)
    assert.equal(noShoes.suggestions[0].complete, false)
    assert.deepEqual(noShoes.suggestions[0].missing, ['shoes'])

    const topOnlyWithShoes = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe: [item('T1', 'Tops'), item('S1', 'Shoes')],
    })
    assert.equal(topOnlyWithShoes.suggestions.length, 1)
    assert.equal(topOnlyWithShoes.suggestions[0].complete, false)
    assert.deepEqual(topOnlyWithShoes.suggestions[0].missing, ['a bottom or skirt'])

    const bottomOnlyWithShoes = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe: [item('P1', 'Bottoms'), item('S1', 'Shoes')],
    })
    assert.equal(bottomOnlyWithShoes.suggestions.length, 1)
    assert.equal(bottomOnlyWithShoes.suggestions[0].complete, false)
    assert.deepEqual(bottomOnlyWithShoes.suggestions[0].missing, ['a top'])

    const topAlone = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe: [item('T1', 'Tops')],
    })
    assert.deepEqual(topAlone.suggestions, [])
    assert.equal(topAlone.emptyReason, 'no-suggestions')

    const accessoryOnly = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe: [item('A1', 'Accessories')],
    })
    assert.deepEqual(accessoryOnly.suggestions, [])
    assert.equal(accessoryOnly.emptyReason, 'no-suggestions')

    const empty = buildOccasionSuggestions({ occasion: 'Work', wardrobe: [] })
    assert.equal(empty.emptyReason, 'no-owned-pieces')
    assert.equal(empty.ownedCount, 0)
  })

  it('matches evaluateOutfit completeness for every generated suggestion', () => {
    const full = buildOccasionSuggestions({
      occasion: 'Wedding guest',
      wardrobe: [
        ...baseWardrobe(),
        item('D2', 'Indian dresses', { name: 'Saree', notes: 'saree with covered blouse' }),
        item('S2', 'Shoes', { walking: 5 }),
        item('A1', 'Accessories', { name: 'Silk Stole' }),
      ],
    })
    assert.ok(full.suggestions.length > 0)
    for (const suggestion of full.suggestions) {
      assert.equal(
        suggestion.complete,
        evaluatorComplete(suggestion.picks, [
          ...baseWardrobe(),
          item('D2', 'Indian dresses', { name: 'Saree', notes: 'saree with covered blouse' }),
          item('S2', 'Shoes', { walking: 5 }),
          item('A1', 'Accessories', { name: 'Silk Stole' }),
        ]),
      )
    }

    const partial = buildOccasionSuggestions({
      occasion: 'Work',
      wardrobe: [item('T1', 'Tops'), item('P1', 'Bottoms')],
    })
    assert.equal(
      partial.suggestions[0].complete,
      evaluatorComplete(partial.suggestions[0].picks, [
        item('T1', 'Tops'),
        item('P1', 'Bottoms'),
      ]),
    )
  })
})
