import type { WardrobeItem, WardrobeMaterial } from '../types'

/** Order used everywhere materials are listed, so chips never jump around. */
export const MATERIAL_OPTIONS: WardrobeMaterial[] = [
  'Cotton',
  'Linen',
  'Silk',
  'Satin',
  'Chiffon',
  'Georgette',
  'Denim',
  'Wool',
  'Knit',
  'Polyester',
  'Rayon / Viscose',
  'Velvet',
  'Leather',
  'Lace',
  'Other',
]

/**
 * Words that suggest a material when a piece predates the `materials` field.
 * These are read from the piece's own name and notes, so the filter reflects
 * the wardrobe that already exists instead of a separate static list.
 */
const MATERIAL_ALIASES: Record<WardrobeMaterial, string[]> = {
  Cotton: ['cotton', 'canvas'],
  Linen: ['linen'],
  Silk: ['silk'],
  Satin: ['satin'],
  Chiffon: ['chiffon'],
  Georgette: ['georgette'],
  Denim: ['denim', 'jeans', 'jean'],
  Wool: ['wool', 'woolen', 'woollen', 'merino', 'cashmere'],
  Knit: ['knit', 'knitted', 'knitwear', 'crochet', 'sweater', 'jumper', 'cardigan', 'pointelle'],
  Polyester: ['polyester'],
  'Rayon / Viscose': ['rayon', 'viscose', 'modal'],
  Velvet: ['velvet'],
  Leather: ['leather', 'suede'],
  Lace: ['lace'],
  Other: [],
}

type MaterialSource = Pick<WardrobeItem, 'materials' | 'name' | 'notes' | 'category' | 'color'>

/** Compare labels without punctuation or spacing, e.g. "Rayon/Viscose". */
function materialKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

/** Resolve a stored or typed value to the canonical material label. */
export function canonicalMaterial(value: string): WardrobeMaterial | null {
  const normalized = materialKey(value)
  if (!normalized) return null

  for (const [material, aliases] of Object.entries(MATERIAL_ALIASES) as Array<
    [WardrobeMaterial, string[]]
  >) {
    if (materialKey(material) === normalized) return material
    if (aliases.some((alias) => materialKey(alias) === normalized)) return material
  }

  return null
}

function normalizeStoredMaterials(materials: readonly string[]): WardrobeMaterial[] {
  const resolved = new Set<WardrobeMaterial>()
  materials.forEach((value) => {
    if (!value.trim()) return
    const material = canonicalMaterial(value)
    resolved.add(material ?? 'Other')
  })
  return MATERIAL_OPTIONS.filter((material) => resolved.has(material))
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Whole-word check so "necklace" never counts as "lace". */
function textHasWord(text: string, word: string) {
  return new RegExp(`\\b${escapeRegExp(word)}(?:s|es)?\\b`, 'i').test(text)
}

/**
 * The materials a piece carries. Explicit values win; pieces saved before the
 * field existed fall back to the material words already in their name/notes so
 * the filter is useful without a migration.
 */
export function itemMaterials(item: MaterialSource): WardrobeMaterial[] {
  if (Array.isArray(item.materials)) {
    return normalizeStoredMaterials(item.materials)
  }

  const text = `${item.name} ${item.notes ?? ''}`.toLowerCase()
  const found = new Set<WardrobeMaterial>()

  for (const [material, aliases] of Object.entries(MATERIAL_ALIASES) as Array<
    [WardrobeMaterial, string[]]
  >) {
    if (material === 'Other') continue

    // "Lace" is prone to false positives ("necklace", "lace-up", shoe laces),
    // so only trust it when the piece's own name says lace fabric.
    if (material === 'Lace') {
      if (item.category !== 'Shoes' && /\blace\b(?!-up)/i.test(item.name)) found.add('Lace')
      continue
    }

    if (aliases.some((alias) => textHasWord(text, alias))) found.add(material)
  }

  // Category and colour are reliable cues for these two families.
  if (item.category === 'Sweaters & knitwear') found.add('Knit')
  if (item.color.trim().toLowerCase() === 'denim') found.add('Denim')

  return MATERIAL_OPTIONS.filter((material) => found.has(material))
}

function sameMaterialSet(a: readonly WardrobeMaterial[], b: readonly WardrobeMaterial[]) {
  if (a.length !== b.length) return false
  const set = new Set(a)
  return b.every((material) => set.has(material))
}

/**
 * Decide what to store when an item is saved. An older piece whose materials
 * are still inferred keeps that derived state unless the person actually
 * changes the selection; an explicit value (including `[]`) always wins.
 */
export function materialsForSave(
  existing: readonly WardrobeMaterial[] | undefined,
  draft: readonly WardrobeMaterial[],
  inferred: readonly WardrobeMaterial[],
): WardrobeMaterial[] | undefined {
  if (existing !== undefined) return [...draft]
  return sameMaterialSet(draft, inferred) ? undefined : [...draft]
}
