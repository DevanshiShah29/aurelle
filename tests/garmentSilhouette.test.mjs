import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  resolveGarmentSilhouette,
  resolveLookSilhouette,
} from '../src/lib/garmentSilhouette.ts'

const WARDROBE_CATEGORY = {
  tops: 'Tops',
  knitwear: 'Sweaters & knitwear',
  bottoms: 'Bottoms',
  skirts: 'Skirts',
  indianDresses: 'Indian dresses',
  westernDresses: 'Western dresses',
  outerwear: 'Outerwear',
  shoes: 'Shoes',
  accessories: 'Accessories',
}

let nextId = 1

function makeItem(category, name, notes = '') {
  return {
    id: `T${nextId++}`,
    name,
    category: WARDROBE_CATEGORY[category],
    color: 'Black',
    style: 'Classic',
    season: 'All seasons',
    warmth: 3,
    comfort: 3,
    walking: 3,
    notes,
    image: '/fixture.webp',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function piece(category, name, notes = '') {
  return { category, item: makeItem(category, name, notes) }
}

function resolve(category, name, notes = '') {
  return resolveGarmentSilhouette(piece(category, name, notes))
}

function look(pieces) {
  return resolveLookSilhouette(pieces)
}

describe('garmentSilhouette — keyword priority', () => {
  it('treats an explicit "crop" as a crop top', () => {
    const result = resolve('tops', 'Magenta Floral Crop Top')
    assert.equal(result.kind, 'top')
    assert.equal(result.length, 'crop')
    assert.equal(result.shape, 'regular')
    assert.equal(result.confidence, 'high')
    assert.equal(result.source, 'name')
    assert.equal(result.matched, 'crop')
  })

  it('treats "cropped hem" in notes as a crop top', () => {
    const result = resolve('tops', 'Pink Linen Shirt', 'Boxy cropped hem shirt.')
    assert.equal(result.kind, 'top')
    assert.equal(result.length, 'crop')
    assert.equal(result.source, 'notes')
  })

  it('prefers tunic/longline before the regular default', () => {
    const result = resolve('tops', 'Linen Tunic', 'A longline tunic top.')
    assert.equal(result.kind, 'top')
    assert.equal(result.length, 'tunic')
    assert.equal(result.confidence, 'high')
  })

  it('keeps an oversized top at regular length but records the shape', () => {
    const result = resolve('tops', 'Oversized Lemon Sweatshirt')
    assert.equal(result.kind, 'top')
    assert.equal(result.length, 'regular')
    assert.equal(result.shape, 'oversized')
    assert.equal(result.confidence, 'high')
  })

  it('keeps a mini dress with "long sleeves" mini', () => {
    const result = resolve(
      'westernDresses',
      'Black Floral Mesh Mini Dress',
      'Black mesh mini dress with sheer long sleeves and a tiered ruffle hem.',
    )
    assert.equal(result.kind, 'dress')
    assert.equal(result.length, 'mini')
    assert.equal(result.confidence, 'high')
  })

  it('keeps a midi dress midi when another length word appears later', () => {
    const result = resolve(
      'westernDresses',
      'Forest Green Floral Chiffon Midi Dress',
      'Deep forest-green midi dress with flutter sleeves and a long, flared skirt.',
    )
    assert.equal(result.kind, 'dress')
    assert.equal(result.length, 'midi')
  })

  it('classifies an anarkali as a medium-confidence maxi', () => {
    const result = resolve('indianDresses', 'Red Gold-Embroidered Anarkali')
    assert.equal(result.kind, 'dress')
    assert.equal(result.length, 'maxi')
    assert.equal(result.confidence, 'medium')
    assert.match(result.reason, /anarkali/)
  })

  it('classifies a plain kurta as a medium-confidence midi', () => {
    const result = resolve(
      'indianDresses',
      'Sage Floral Kurta',
      'Sage-green straight kurta with three-quarter sleeves.',
    )
    assert.equal(result.kind, 'dress')
    assert.equal(result.length, 'midi')
    assert.equal(result.confidence, 'medium')
  })

  it('does not let an inner kurta downgrade a sharara set', () => {
    const result = resolve(
      'indianDresses',
      'Mauve Gold-Embroidered Sharara Set',
      'Dusty-mauve kurta and flared sharara set with scalloped hems.',
    )
    assert.equal(result.kind, 'dress')
    assert.equal(result.length, 'maxi')
    assert.equal(result.composite, 'set')
    assert.equal(result.confidence, 'medium')
  })

  it('classifies ankle-length wide-leg trousers as ankle, not full', () => {
    const result = resolve(
      'bottoms',
      'Charcoal Pressed Wide-Leg Trousers',
      'Charcoal wide-leg trousers that fall to the ankle.',
    )
    assert.equal(result.kind, 'bottom')
    assert.equal(result.length, 'ankle')
    assert.equal(result.confidence, 'high')
    assert.equal(result.source, 'notes')
  })

  it('classifies flared jeans as full length', () => {
    const result = resolve('bottoms', 'Grey Flared Jeans')
    assert.equal(result.kind, 'bottom')
    assert.equal(result.length, 'full')
    assert.equal(result.confidence, 'medium')
  })

  it('prefers blazer over a "long tailored line" note', () => {
    const result = resolve(
      'outerwear',
      'Black Tailored Blazer',
      'Sharp blazer with a long, tailored line.',
    )
    assert.equal(result.kind, 'outer')
    assert.equal(result.length, 'hip')
    assert.equal(result.confidence, 'high')
  })

  it('does not treat "long sleeves" as a long coat', () => {
    const result = resolve(
      'outerwear',
      'Light Wash Denim Jacket',
      'Classic light-wash denim jacket with long sleeves.',
    )
    assert.equal(result.kind, 'outer')
    assert.equal(result.length, 'cropped')
  })

  it('recognises longline coats and overcoats', () => {
    assert.equal(resolve('outerwear', 'Oat Longline Coat').length, 'long')
    assert.equal(resolve('outerwear', 'Beige overcoat').length, 'long')
  })

  it('does not treat an ankle strap on a heel as an ankle boot', () => {
    const result = resolve(
      'shoes',
      'Pink Strappy Heels',
      'Blush-pink strappy sandals on a slim heel with a delicate ankle strap.',
    )
    assert.equal(result.kind, 'shoes')
    assert.equal(result.height, 'shoe')
  })

  it('classifies knee-high boots before generic shoe words', () => {
    const result = resolve('shoes', 'Knee high boots')
    assert.equal(result.kind, 'shoes')
    assert.equal(result.height, 'knee')
    assert.equal(result.confidence, 'high')
  })

  it('classifies high-top sneakers as ankle height', () => {
    const result = resolve('shoes', 'Navy High-Top Sneakers')
    assert.equal(result.kind, 'shoes')
    assert.equal(result.height, 'ankle')
  })

  it('classifies leg-warmer boots as knee-high', () => {
    const result = resolve('shoes', 'Black boots with leg warmer')
    assert.equal(result.kind, 'shoes')
    assert.equal(result.height, 'knee')
    assert.equal(result.confidence, 'medium')
  })

  it('does not treat "layered" necklace styling as a long necklace', () => {
    const result = resolve(
      'accessories',
      'Gold Chain Necklace',
      'Fine gold-tone chain; simple on its own or layered.',
    )
    assert.equal(result.kind, 'accessory')
    assert.equal(result.subtype, 'necklace')
    assert.equal(result.variant, 'short')
  })

  it('recognises crossbody before shoulder bag', () => {
    const result = resolve('accessories', 'Black Crossbody Bag')
    assert.equal(result.kind, 'accessory')
    assert.equal(result.subtype, 'bag')
    assert.equal(result.variant, 'crossbody')
  })
})

describe('garmentSilhouette — missing notes and category defaults', () => {
  it('defaults a signal-free top to regular with low confidence', () => {
    const result = resolve('tops', 'Black/White striped')
    assert.equal(result.kind, 'top')
    assert.equal(result.length, 'regular')
    assert.equal(result.confidence, 'low')
    assert.equal(result.source, 'default')
    assert.equal(result.matched, null)
  })

  it('defaults a signal-free knit to a regular sweater', () => {
    const result = resolve('knitwear', 'Teddy bear Jersey')
    assert.equal(result.kind, 'knit')
    assert.equal(result.detail, 'sweater')
    assert.equal(result.length, 'regular')
    assert.equal(result.confidence, 'low')
  })

  it('uses the name when notes are empty for a known piece', () => {
    assert.equal(resolve('bottoms', 'White jeans').length, 'full')
    assert.equal(resolve('bottoms', 'Grey sweat pants').length, 'full')
    assert.equal(resolve('outerwear', 'Beige overcoat').length, 'long')
    assert.equal(resolve('shoes', 'Knee high boots').height, 'knee')
    assert.equal(resolve('shoes', 'Black boots with leg warmer').height, 'knee')
  })

  it('fails a signal-free skirt to unknown/low', () => {
    const result = resolve('skirts', 'Mystery Skirt')
    assert.equal(result.kind, 'skirt')
    assert.equal(result.length, 'unknown')
    assert.equal(result.confidence, 'low')
  })

  it('fails signal-free trousers to unknown/low', () => {
    const result = resolve('bottoms', 'Mystery Bottoms')
    assert.equal(result.kind, 'bottom')
    assert.equal(result.length, 'unknown')
    assert.equal(result.confidence, 'low')
  })

  it('fails a signal-free dress to unknown/low', () => {
    const result = resolve('westernDresses', 'White Blue-Floral Puff Dress', 'Short puff sleeves.')
    assert.equal(result.kind, 'dress')
    assert.equal(result.length, 'unknown')
    assert.equal(result.confidence, 'low')
  })

  it('fails a signal-free jacket to unknown/low', () => {
    const result = resolve('outerwear', 'Everyday Jacket', 'A simple jacket.')
    assert.equal(result.kind, 'outer')
    assert.equal(result.length, 'unknown')
    assert.equal(result.confidence, 'low')
  })

  it('fails generic boots to unknown/low', () => {
    const result = resolve('shoes', 'Black Boots', 'Comfortable boots.')
    assert.equal(result.kind, 'shoes')
    assert.equal(result.height, 'unknown')
    assert.equal(result.confidence, 'low')
  })

  it('fails an untyped accessory to unknown/low', () => {
    const result = resolve('accessories', 'Mystery Accessory')
    assert.equal(result.kind, 'accessory')
    assert.equal(result.subtype, 'unknown')
    assert.equal(result.confidence, 'low')
  })
})

describe('garmentSilhouette — determinism and explainability', () => {
  it('returns identical results for identical input', () => {
    const first = resolve('skirts', 'Black Pleated Midi Skirt', 'Black pleated midi skirt.')
    const second = resolve('skirts', 'Black Pleated Midi Skirt', 'Black pleated midi skirt.')
    assert.deepEqual(first, second)
  })

  it('always carries confidence, source, matched and reason', () => {
    const result = resolve('skirts', 'Black Pleated Midi Skirt')
    assert.equal(result.confidence, 'high')
    assert.equal(result.source, 'name')
    assert.equal(result.matched, 'midi')
    assert.match(result.reason, /midi/)
  })

  it('marks keyword matches with the matching token', () => {
    const result = resolve('shoes', 'Navy High-Top Sneakers')
    assert.equal(result.matched, 'high-top')
    assert.equal(result.source, 'name')
  })
})

describe('look silhouette — flat-lay decisions', () => {
  it('flat-lays a look with no body anchor', () => {
    const result = look([piece('shoes', 'White Canvas Sneakers')])
    assert.equal(result.requiresFlatLay, true)
    assert.equal(result.flatLayReason, 'no body anchor')
  })

  it('flat-lays a single non-dress piece', () => {
    const result = look([piece('skirts', 'Black Gathered Mermaid Skirt', 'Long midi flare.')])
    assert.equal(result.requiresFlatLay, true)
    assert.equal(result.flatLayReason, 'single non-dress piece')
  })

  it('keeps a single dress on the figure', () => {
    const result = look([piece('westernDresses', 'Burgundy Maxi Dress')])
    assert.equal(result.requiresFlatLay, false)
  })

  it('flat-lays an unknown dress length', () => {
    const result = look([
      piece('indianDresses', 'White Blue-Floral Puff Dress', 'Square-neck dress with short puff sleeves.'),
    ])
    assert.equal(result.requiresFlatLay, true)
    assert.match(result.flatLayReason, /unknown dress length/)
  })

  it('flat-lays Indian and Western dresses together', () => {
    const result = look([
      piece('indianDresses', 'Burgundy Floral Maxi Dress'),
      piece('westernDresses', 'Black Crochet Lace Mini Dress'),
    ])
    assert.equal(result.requiresFlatLay, true)
    assert.match(result.flatLayReason, /Indian and Western/)
  })

  it('flat-lays a dress plus separate bottoms', () => {
    const result = look([
      piece('westernDresses', 'Burgundy Maxi Dress'),
      piece('skirts', 'Navy Mini Skirt'),
    ])
    assert.equal(result.requiresFlatLay, true)
    assert.match(result.flatLayReason, /dress plus separate/)
  })

  it('flat-lays trousers and a skirt together', () => {
    const result = look([
      piece('bottoms', 'Light-Wash Straight Jeans'),
      piece('skirts', 'Navy Mini Skirt'),
    ])
    assert.equal(result.requiresFlatLay, true)
    assert.match(result.flatLayReason, /trousers and skirt/)
  })

  it('keeps a composite set on the figure when it is the only base', () => {
    const result = look([
      piece(
        'indianDresses',
        'Mauve Gold-Embroidered Sharara Set',
        'Kurta and flared sharara set.',
      ),
    ])
    assert.equal(result.requiresFlatLay, false)
  })

  it('flat-lays a composite set when another base is layered', () => {
    const result = look([
      piece(
        'indianDresses',
        'Mauve Gold-Embroidered Sharara Set',
        'Kurta and flared sharara set.',
      ),
      piece('tops', 'Navy Camisole'),
    ])
    assert.equal(result.requiresFlatLay, true)
    assert.match(result.flatLayReason, /composite set layered/)
  })

  it('keeps a jumpsuit alone on the figure and flat-lays it when layered', () => {
    const jumpsuit = piece('westernDresses', 'Burgundy Floral Organza Jumpsuit')
    assert.equal(look([jumpsuit]).requiresFlatLay, false)
    assert.equal(
      look([jumpsuit, piece('tops', 'Navy Camisole')]).requiresFlatLay,
      true,
    )
  })

  it('flat-lays a crossbody bag', () => {
    const result = look([
      piece('tops', 'Navy Camisole'),
      piece('accessories', 'Black Crossbody Bag'),
    ])
    assert.equal(result.requiresFlatLay, true)
    assert.match(result.flatLayReason, /crossbody/)
  })

  it('keeps a watch on the detail rail instead of flat-laying', () => {
    const result = look([
      piece('tops', 'Navy Camisole'),
      piece('bottoms', 'Light-Wash Straight Jeans'),
      piece('accessories', 'Silver Link Watch'),
    ])
    assert.equal(result.requiresFlatLay, false)
    assert.deepEqual(result.detailPieces, ['accessories'])
  })

  it('keeps sunglasses on the detail rail', () => {
    const result = look([
      piece('tops', 'Navy Camisole'),
      piece('accessories', 'Black Wayfarer Sunglasses'),
    ])
    assert.equal(result.requiresFlatLay, false)
    assert.deepEqual(result.detailPieces, ['accessories'])
  })

  it('does not send a necklace to the detail rail', () => {
    const result = look([
      piece('tops', 'Navy Camisole'),
      piece('accessories', 'Gold Chain Necklace'),
    ])
    assert.equal(result.requiresFlatLay, false)
    assert.deepEqual(result.detailPieces, [])
  })

  it('flat-lays a signal-free bottom next to a top', () => {
    const result = look([
      piece('tops', 'Navy Camisole'),
      piece('bottoms', 'Mystery Bottoms'),
    ])
    assert.equal(result.requiresFlatLay, true)
    assert.match(result.flatLayReason, /unknown trouser length/)
  })

  it('flat-lays a signal-free outer layer next to a top', () => {
    const result = look([
      piece('tops', 'Navy Camisole'),
      piece('outerwear', 'Everyday Jacket'),
    ])
    assert.equal(result.requiresFlatLay, true)
    assert.match(result.flatLayReason, /unknown outerwear length/)
  })
})
