import type { SelectionCategory, WardrobeItem } from '../types'

export interface LookNamePiece {
  category: SelectionCategory
  item: Pick<WardrobeItem, 'name' | 'style' | 'color'>
}

const CATEGORY_ORDER: SelectionCategory[] = [
  'indianDresses',
  'westernDresses',
  'tops',
  'knitwear',
  'bottoms',
  'skirts',
  'outerwear',
  'shoes',
  'accessories',
]

const STYLE_WORDS: Record<string, string> = {
  feminine: 'Soft',
  casual: 'Everyday',
  'smart casual': 'Smart',
  classic: 'Classic',
  boho: 'Boho',
  minimal: 'Minimal',
  sporty: 'Sporty',
  ethnic: 'Festive',
  loungewear: 'Cozy',
}

function titleWords(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .map((word) =>
      word
        .split('-')
        .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : part))
        .join('-'),
    )
    .join(' ')
}

function colorWord(value: string) {
  const cleaned = value.trim().toLowerCase()
  if (!cleaned) return ''
  if (/^(multicolou?r|multi|assorted)$/.test(cleaned)) return 'Colourful'
  if (cleaned === 'off white' || cleaned === 'off-white') return 'Off-White'
  return titleWords(cleaned)
}

function paletteFor(pieces: LookNamePiece[]) {
  const ordered = CATEGORY_ORDER.flatMap((category) =>
    pieces.filter((piece) => piece.category === category),
  )
  const words: string[] = []
  const seen = new Set<string>()
  for (const piece of ordered) {
    const word = colorWord(piece.item.color)
    if (!word) continue
    const key = word.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    words.push(word)
  }
  // Prefer concrete colours over "Colourful" when both are present.
  const concrete = words.filter((word) => word !== 'Colourful')
  return (concrete.length > 0 ? concrete : words).slice(0, 2)
}

function styleWordFor(pieces: LookNamePiece[]) {
  const ordered = CATEGORY_ORDER.flatMap((category) =>
    pieces.filter((piece) => piece.category === category),
  )
  const counts = new Map<string, number>()
  for (const piece of ordered) {
    const key = piece.item.style.trim().toLowerCase()
    if (!key) continue
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  let best = ''
  let bestCount = 0
  for (const piece of ordered) {
    const key = piece.item.style.trim().toLowerCase()
    const count = counts.get(key) ?? 0
    if (count > bestCount) {
      best = key
      bestCount = count
    }
  }
  return STYLE_WORDS[best] ?? 'Curated'
}

function suffixFor(pieces: LookNamePiece[]) {
  const categories = new Set(pieces.map((piece) => piece.category))
  if (categories.has('outerwear')) return 'Layered Look'
  if (categories.has('indianDresses') || categories.has('westernDresses')) return 'Look'
  if (categories.has('skirts')) return 'Skirt Edit'
  if (categories.has('knitwear') && !categories.has('tops')) return 'Knit Edit'
  return 'Edit'
}

/**
 * Suggest a short editorial look name from the chosen pieces: their dominant
 * colours, style character and the way the outfit is layered.
 */
export function suggestLookName(pieces: LookNamePiece[]): string {
  if (pieces.length === 0) return ''
  const palette = paletteFor(pieces)
  const style = styleWordFor(pieces)
  const suffix = suffixFor(pieces)
  const lead = palette.length > 0 ? palette.join(' & ') : 'New'
  return `${lead} ${style} ${suffix}`
}
