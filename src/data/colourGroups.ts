import type { WardrobeItem } from '../types'
import { escapeRegExp } from '../lib/utils'
import { ITEM_COLORS } from './categories'

/**
 * Calm, wardrobe-sized colour families. The order is the order pieces appear
 * in when the wardrobe is sorted by colour: rainbow order first (reds through
 * purples and pinks), followed by neutrals, browns, metallics, multi-colour
 * pieces and anything unrecognised. Every group has one muted swatch so the
 * palette stays consistent.
 */
export type ColourGroupKey =
  | 'neutrals'
  | 'browns'
  | 'reds'
  | 'pinks'
  | 'oranges'
  | 'yellows'
  | 'greens'
  | 'blues'
  | 'purples'
  | 'metallics'
  | 'multicolour'
  | 'other'

export interface ColourGroupMeta {
  key: ColourGroupKey
  label: string
  /** Solid swatch colour, also used when a free-text colour cannot be named. */
  swatch: string
  soft: string
  textColor: string
  /** Optional gradient for the multi-colour swatch. */
  gradient?: string
}

const MULTICOLOUR_GRADIENT =
  'conic-gradient(from 210deg, #b66b73 0deg 60deg, #c3a250 60deg 120deg, #6f8060 120deg 180deg, #5d7591 180deg 240deg, #88708f 240deg 300deg, #b66b73 300deg 360deg)'

export const COLOUR_GROUPS: ColourGroupMeta[] = [
  {
    key: 'reds',
    label: 'Reds',
    swatch: '#a84f52',
    soft: '#f5e2e1',
    textColor: '#8f3f42',
  },
  {
    key: 'oranges',
    label: 'Oranges',
    swatch: '#c07a4e',
    soft: '#f6e8dd',
    textColor: '#9b5a32',
  },
  {
    key: 'yellows',
    label: 'Yellows',
    swatch: '#c3a250',
    soft: '#f5edd9',
    textColor: '#8f7331',
  },
  {
    key: 'greens',
    label: 'Greens',
    swatch: '#6f8060',
    soft: '#e7ecdf',
    textColor: '#5d6c51',
  },
  {
    key: 'blues',
    label: 'Blues',
    swatch: '#5d7591',
    soft: '#e5ebf1',
    textColor: '#4b627d',
  },
  {
    key: 'purples',
    label: 'Purples',
    swatch: '#88708f',
    soft: '#ede7ef',
    textColor: '#715a78',
  },
  {
    key: 'pinks',
    label: 'Pinks',
    swatch: '#c47f8c',
    soft: '#f7e6e9',
    textColor: '#a35f6d',
  },
  {
    key: 'neutrals',
    label: 'Neutrals',
    swatch: '#c9c0b3',
    soft: '#f0ebe3',
    textColor: '#6f665b',
  },
  {
    key: 'browns',
    label: 'Browns',
    swatch: '#8a6247',
    soft: '#f0e5da',
    textColor: '#76523b',
  },
  {
    key: 'metallics',
    label: 'Metallics',
    swatch: '#b79a5e',
    soft: '#f3ecdd',
    textColor: '#8c753f',
    gradient: 'linear-gradient(135deg, #dcc37f 0%, #b79a5e 48%, #9b8250 100%)',
  },
  {
    key: 'multicolour',
    label: 'Multicolour',
    swatch: '#c9a0a8',
    soft: '#f4e9e7',
    textColor: '#8d676c',
    gradient: MULTICOLOUR_GRADIENT,
  },
  {
    key: 'other',
    label: 'Other',
    swatch: '#9a948c',
    soft: '#eeeae5',
    textColor: '#746e66',
  },
]

export const COLOUR_GROUP_META: Record<ColourGroupKey, ColourGroupMeta> = COLOUR_GROUPS.reduce(
  (map, group) => {
    map[group.key] = group
    return map
  },
  {} as Record<ColourGroupKey, ColourGroupMeta>,
)

const GROUP_KEYWORDS: Record<Exclude<ColourGroupKey, 'other'>, string[]> = {
  neutrals: [
    'off white',
    'off-white',
    'ivory',
    'cream',
    'white',
    'pearl',
    'ecru',
    'bone',
    'beige',
    'sand',
    'stone',
    'taupe',
    'nude',
    'oatmeal',
    'oat',
    'oyster',
    'grey',
    'gray',
    'charcoal',
    'graphite',
    'black',
    'onyx',
    'noir',
    'slate',
    'platinum',
  ],
  browns: [
    'chocolate',
    'espresso',
    'coffee',
    'mocha',
    'chestnut',
    'camel',
    'caramel',
    'cognac',
    'terracotta',
    'tobacco',
    'walnut',
    'mahogany',
    'umber',
    'khaki',
    'rust',
    'tan',
    'brown',
  ],
  reds: [
    'burgundy',
    'maroon',
    'oxblood',
    'scarlet',
    'crimson',
    'vermilion',
    'cherry',
    'brick',
    'ruby',
    'wine',
    'red',
  ],
  pinks: [
    'baby pink',
    'powder pink',
    'nude pink',
    'pearl pink',
    'oyster pink',
    'dusty pink',
    'hot pink',
    'rose pink',
    'fuchsia',
    'magenta',
    'raspberry',
    'watermelon',
    'bubblegum',
    'salmon',
    'coral',
    'berry',
    'blush',
    'rose',
    'pink',
  ],
  oranges: ['burnt orange', 'tangerine', 'apricot', 'peach', 'amber', 'orange'],
  yellows: ['buttercream', 'mustard', 'saffron', 'butter', 'lemon', 'ochre', 'yellow'],
  greens: [
    'eucalyptus',
    'forest green',
    'emerald',
    'forest',
    'mint',
    'sage',
    'olive',
    'moss',
    'jade',
    'green',
  ],
  blues: [
    'powder blue',
    'steel blue',
    'light blue',
    'slate blue',
    'stone blue',
    'dusty blue',
    'sky blue',
    'ice blue',
    'midnight',
    'denim',
    'indigo',
    'cobalt',
    'turquoise',
    'azure',
    'aqua',
    'teal',
    'navy',
    'sky',
    'blue',
  ],
  purples: ['lavender', 'lilac', 'violet', 'mauve', 'orchid', 'grape', 'plum', 'purple'],
  metallics: ['rose gold', 'metallic', 'silver', 'bronze', 'copper', 'brass', 'chrome', 'gold'],
  multicolour: ['multi colour', 'multi color', 'multicolour', 'multicolor', 'rainbow'],
}

// Match the most specific phrase first so "rose gold" is metallic, not pink,
// and "tangerine" is orange, not tan. On equal length, prefer colourful
// families over neutrals so compound shades like "nude pink" stay pink.
const KEYWORD_ENTRIES = (
  Object.entries(GROUP_KEYWORDS) as Array<[Exclude<ColourGroupKey, 'other'>, string[]]>
)
  .flatMap(([group, words]) => words.map((word) => ({ group, word })))
  .sort(
    (a, b) =>
      b.word.length - a.word.length ||
      Number(a.group === 'neutrals') - Number(b.group === 'neutrals'),
  )

/** The colour family for a free-text colour name. Empty input has no group. */
export function resolveColourGroup(name?: string | null): ColourGroupKey | null {
  const normalized = (name ?? '').trim().toLowerCase()
  if (!normalized) return null

  const match = KEYWORD_ENTRIES.find((entry) => normalized.includes(entry.word))
  return match?.group ?? 'other'
}

/** Every colour name on a piece, primary first, without duplicates. */
export function itemColourNames(item: WardrobeItem) {
  const names: string[] = []
  const seen = new Set<string>()
  for (const colour of [item.color, ...(item.secondaryColors ?? [])]) {
    const trimmed = colour?.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    names.push(trimmed)
  }
  return names
}

/**
 * Every colour family a piece belongs to for filtering. Secondary colours let
 * patterned pieces match accent filters (like Pinks, Blues or Gold), while a
 * white or cream trim never turns a coloured piece into a Neutral.
 */
export function itemColourGroups(item: WardrobeItem): ColourGroupKey[] {
  const groups: ColourGroupKey[] = []
  const primary = resolveColourGroup(item.color)
  if (primary) groups.push(primary)

  for (const colour of item.secondaryColors ?? []) {
    const group = resolveColourGroup(colour)
    if (!group || group === 'neutrals' || group === 'other' || groups.includes(group)) {
      continue
    }
    groups.push(group)
  }
  return groups
}

/** The group a piece is filed under when the wardrobe is sorted by colour. */
export function primaryColourGroup(item: WardrobeItem): ColourGroupKey {
  return itemColourGroups(item)[0] ?? 'other'
}

/** True when a piece's primary colour is blank or cannot be placed in a family. */
export function needsColour(item: WardrobeItem): boolean {
  return !item.color.trim() || resolveColourGroup(item.color) === 'other'
}

/**
 * Handy swatches for the plain colour words that are common in item names but
 * not in the stylist's curated palette.
 */
const CORE_COLOUR_HEX: Record<string, string> = {
  white: '#f3f1ed',
  black: '#272321',
  grey: '#9a9a96',
  gray: '#9a9a96',
  red: '#b33138',
  blue: '#4a6f9e',
  green: '#4f7d55',
  yellow: '#e4c882',
  pink: '#d98a9e',
  orange: '#d47a3f',
  purple: '#7d5a8c',
  brown: '#7a5239',
  navy: '#27364e',
  denim: '#55718d',
  teal: '#3d8a86',
  mint: '#a9c7b3',
  sage: '#93a284',
  olive: '#6c7155',
  coral: '#dd8a77',
  peach: '#e8b49a',
  lemon: '#e4c882',
  mustard: '#c9a04a',
  lilac: '#bbabc7',
  lavender: '#bbabc7',
  'rose gold': '#c58b7d',
  gold: '#c3a250',
  silver: '#b8bdc0',
  cream: '#e5d8c2',
  ivory: '#eee7d9',
  champagne: '#e8d9bb',
  khaki: '#a99a78',
  charcoal: '#4a4744',
  burgundy: '#763d47',
  maroon: '#763d47',
  wine: '#763d47',
  rust: '#b26b48',
  terracotta: '#b26b48',
  chocolate: '#5e3d29',
  chestnut: '#5e3d29',
  camel: '#b98d60',
  tan: '#b98d60',
  stone: '#c9c0b3',
  taupe: '#a99d8e',
  oat: '#d8cbb6',
  blush: '#dca4a8',
  rose: '#bd7680',
  magenta: '#a43f73',
  fuchsia: '#a43f73',
  'light blue': '#c2d4e2',
  'powder blue': '#c2d4e2',
  'sky blue': '#9bbbd6',
  'baby pink': '#e8c5cc',
  'hot pink': '#d86f92',
  'forest green': '#3f6745',
  'burnt orange': '#b26b48',
  'off white': '#f3f1ed',
  multicolour: '#c9a0a8',
  multicolor: '#c9a0a8',
  'multi colour': '#c9a0a8',
  'multi color': '#c9a0a8',
}

const SORTED_ITEM_COLORS = [...ITEM_COLORS]
  .sort((a, b) => b.name.length - a.name.length)
  .map((entry) => ({
    ...entry,
    lower: entry.name.toLowerCase(),
    pattern: new RegExp(`\\b${escapeRegExp(entry.name.toLowerCase())}\\b`),
  }))

/** A readable hex colour for any colour name, falling back to its colour family. */
export function colourHexForName(name: string, fallback = COLOUR_GROUP_META.other.swatch) {
  const normalized = name.trim().toLowerCase()
  if (!normalized) return fallback

  const exact = SORTED_ITEM_COLORS.find((entry) => entry.lower === normalized)
  if (exact) return exact.hex

  if (CORE_COLOUR_HEX[normalized]) return CORE_COLOUR_HEX[normalized]

  const wordMatch = SORTED_ITEM_COLORS.find((entry) => entry.pattern.test(normalized))
  if (wordMatch) return wordMatch.hex

  const group = resolveColourGroup(name)
  return group && group !== 'other' ? COLOUR_GROUP_META[group].swatch : fallback
}

/** CSS background value (gradient or solid hex) for a colour swatch. */
export function colourSwatchBackground(name: string, fallback = COLOUR_GROUP_META.other.swatch) {
  const normalized = name.trim().toLowerCase()
  if (!normalized) return fallback

  const exact = SORTED_ITEM_COLORS.find((entry) => entry.lower === normalized)
  if (exact) return exact.gradient ?? exact.hex

  if (resolveColourGroup(name) === 'multicolour') {
    return MULTICOLOUR_GRADIENT
  }

  return colourHexForName(name, fallback)
}

const COLOUR_WORD_PATTERN = new RegExp(
  `\\b(?:${KEYWORD_ENTRIES.map((entry) => escapeRegExp(entry.word)).join('|')})\\b`,
  'g',
)

function colourDisplayName(keyword: string) {
  const paletteName = ITEM_COLORS.find(
    (entry) => entry.name.toLowerCase() === keyword,
  )?.name
  if (paletteName) return paletteName

  const multi = ['multi colour', 'multi color', 'multicolour', 'multicolor']
  if (multi.includes(keyword)) return 'Multicolour'

  return keyword
    .split(/\s+/)
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ')
}

export interface NamedColour {
  name: string
  group: ColourGroupKey
  hex: string
}

/**
 * Find colour words already present in an item name, such as "Navy Mini Skirt"
 * or "Sage-Accent White Sneakers". Detection uses these as a sanity check so a
 * photo of a model or a busy print cannot quietly rename the piece.
 */
export function colourNamesInText(text?: string | null): NamedColour[] {
  const normalized = (text ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
  if (!normalized) return []

  const seen = new Set<string>()
  const result: NamedColour[] = []

  for (const match of normalized.matchAll(COLOUR_WORD_PATTERN)) {
    const keyword = match[0].toLowerCase()
    if (seen.has(keyword)) continue
    seen.add(keyword)

    // "Sage-Accent White Sneakers" should read as white, not sage.
    const after = normalized.slice(match.index + match[0].length).trimStart()
    if (after.startsWith('accent')) continue

    const group = resolveColourGroup(keyword)
    if (!group) continue

    const name = colourDisplayName(keyword)
    result.push({
      name,
      group,
      hex: CORE_COLOUR_HEX[keyword] ?? colourHexForName(name),
    })
  }

  return result
}

/** Keep at most four extra colours, remove blanks and never repeat the primary. */
export const MAX_SECONDARY_COLOURS = 4

export function normalizeSecondaryColours(primary: string, colours?: string[] | null) {
  const primaryKey = primary.trim().toLowerCase()
  const seen = new Set<string>()
  const result: string[] = []

  for (const colour of colours ?? []) {
    const trimmed = colour.trim()
    const key = trimmed.toLowerCase()
    if (!trimmed || key === primaryKey || seen.has(key)) continue
    seen.add(key)
    result.push(trimmed)
    if (result.length === MAX_SECONDARY_COLOURS) break
  }

  return result
}
