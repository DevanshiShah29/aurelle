import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { suggestLookName } from '../src/lib/lookName.ts'

function piece(category, color, style) {
  return { category, item: { name: `${color} ${style} piece`, color, style } }
}

describe('suggestLookName', () => {
  it('returns an empty name when no pieces are chosen', () => {
    assert.equal(suggestLookName([]), '')
  })

  it('suggests a colour, style and edit for a single piece', () => {
    assert.equal(suggestLookName([piece('tops', 'Ivory', 'Feminine')]), 'Ivory Soft Edit')
  })

  it('uses the dominant style and a look suffix for a dress', () => {
    assert.equal(
      suggestLookName([piece('indianDresses', 'Red', 'Ethnic')]),
      'Red Festive Look',
    )
  })

  it('combines two colours and names the layered look when outerwear is chosen', () => {
    assert.equal(
      suggestLookName([
        piece('tops', 'Ivory', 'Feminine'),
        piece('bottoms', 'Khaki', 'Classic'),
        piece('outerwear', 'Denim', 'Casual'),
      ]),
      'Ivory & Khaki Soft Layered Look',
    )
  })

  it('deduplicates colours and prefers the most frequent style', () => {
    assert.equal(
      suggestLookName([
        piece('tops', 'Black', 'Classic'),
        piece('bottoms', 'Black', 'Classic'),
        piece('outerwear', 'Black', 'Casual'),
      ]),
      'Black Classic Layered Look',
    )
  })

  it('uses a skirt suffix and keeps concrete colours over multicolour', () => {
    assert.equal(
      suggestLookName([
        piece('tops', 'Multicolour', 'Boho'),
        piece('skirts', 'Black', 'Classic'),
      ]),
      'Black Boho Skirt Edit',
    )
  })

  it('falls back to a knit edit when only knitwear anchors the look', () => {
    assert.equal(
      suggestLookName([piece('knitwear', 'Burgundy', 'Casual')]),
      'Burgundy Everyday Knit Edit',
    )
  })
})
