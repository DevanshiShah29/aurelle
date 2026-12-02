import { escapeRegExp } from '../lib/utils'
import type { KnownWardrobeMaterial, WardrobeItem, WardrobeMaterial } from '../types'

/** Order used everywhere materials are listed, so chips never jump around. */
export const MATERIAL_OPTIONS: KnownWardrobeMaterial[] = [
  'Cotton',
  'Linen',
  'Silk',
  'Satin',
  'Chiffon',
  'Georgette',
  'Crepe',
  'Organza',
  'Net / Mesh',
  'Denim',
  'Canvas',
  'Corduroy',
  'Tweed',
  'Wool',
  'Cashmere',
  'Knit',
  'Crochet',
  'Fleece',
  'Polyester',
  'Nylon',
  'Rayon / Viscose',
  'Modal / Lyocell',
  'Elastane / Spandex',
  'Acrylic',
  'Velvet',
  'Leather',
  'Faux leather',
  'Suede',
  'Faux fur',
  'Lace',
  'Other',
]

/**
 * Words that suggest a material when a piece predates the `materials` field.
 * These are read from the piece's own name and notes, so the filter reflects
 * the wardrobe that already exists instead of a separate static list.
 */
const MATERIAL_ALIASES: Record<KnownWardrobeMaterial, string[]> = {
  Cotton: ['cotton', 'poplin'],
  Linen: ['linen', 'flax'],
  Silk: ['silk'],
  Satin: ['satin'],
  Chiffon: ['chiffon'],
  Georgette: ['georgette'],
  Crepe: ['crepe'],
  Organza: ['organza'],
  'Net / Mesh': ['net', 'mesh', 'tulle'],
  Denim: ['denim', 'jeans', 'jean', 'chambray'],
  Canvas: ['canvas'],
  Corduroy: ['corduroy'],
  Tweed: ['tweed'],
  Wool: ['wool', 'woolen', 'woollen', 'merino'],
  Cashmere: ['cashmere'],
  Knit: ['knit', 'knitted', 'knitwear', 'sweater', 'jumper', 'cardigan', 'pointelle'],
  Crochet: ['crochet'],
  Fleece: ['fleece', 'sherpa'],
  Polyester: ['polyester', 'poly'],
  Nylon: ['nylon', 'polyamide'],
  'Rayon / Viscose': ['rayon', 'viscose'],
  'Modal / Lyocell': ['modal', 'lyocell', 'tencel'],
  'Elastane / Spandex': ['elastane', 'spandex', 'lycra'],
  Acrylic: ['acrylic'],
  Velvet: ['velvet'],
  Leather: ['leather'],
  'Faux leather': ['faux leather', 'faux-leather', 'vegan leather', 'pu leather'],
  Suede: ['suede'],
  'Faux fur': ['faux fur', 'faux-fur'],
  Lace: ['lace'],
  Other: [],
}

type MaterialSource = Pick<WardrobeItem, 'materials' | 'name' | 'notes' | 'category' | 'color'>

/** Compare labels without punctuation or spacing, e.g. "Rayon/Viscose". */
function materialKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

/** Resolve a stored or typed value to the canonical preset label, or keep custom text. */
export function canonicalMaterial(value: string): WardrobeMaterial | null {
  const trimmed = value.trim()
  const normalized = materialKey(trimmed)
  if (!normalized) return null

  for (const [material, aliases] of Object.entries(MATERIAL_ALIASES) as Array<
    [KnownWardrobeMaterial, string[]]
  >) {
    if (materialKey(material) === normalized) return material
    if (aliases.some((alias) => materialKey(alias) === normalized)) return material
  }

  return trimmed
}

/** Parse a user-typed material or comma-separated blend into clean material labels. */
export function parseMaterialInput(input: string): WardrobeMaterial[] {
  const trimmed = input.trim()
  if (!trimmed) return []

  // Keep percentage strings like "60% Cotton, 40% Linen" together as one blend label.
  const parts = trimmed.includes('%')
    ? [trimmed]
    : trimmed
        .split(/[,+]/)
        .map((part) => part.trim())
        .filter(Boolean)

  const seen = new Set<string>()
  const result: WardrobeMaterial[] = []
  for (const part of parts) {
    const resolved = canonicalMaterial(part)
    if (!resolved) continue
    const key = materialKey(resolved)
    if (seen.has(key)) continue
    seen.add(key)
    result.push(resolved)
  }
  return result
}

function normalizeStoredMaterials(materials: readonly string[]): WardrobeMaterial[] {
  const presetSet = new Set<KnownWardrobeMaterial>()
  const custom: WardrobeMaterial[] = []
  const customKeys = new Set<string>()
  const presetKeys = new Set(MATERIAL_OPTIONS.map((option) => materialKey(option)))

  materials.forEach((value) => {
    const resolved = canonicalMaterial(value)
    if (!resolved) return
    if (presetKeys.has(materialKey(resolved))) {
      presetSet.add(resolved as KnownWardrobeMaterial)
      return
    }
    const key = materialKey(resolved)
    if (!customKeys.has(key)) {
      customKeys.add(key)
      custom.push(resolved)
    }
  })

  return [...MATERIAL_OPTIONS.filter((material) => presetSet.has(material)), ...custom]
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
  const found = new Set<KnownWardrobeMaterial>()

  for (const [material, aliases] of Object.entries(MATERIAL_ALIASES) as Array<
    [KnownWardrobeMaterial, string[]]
  >) {
    if (material === 'Other') continue

    // "Lace" is prone to false positives ("necklace", "lace-up", shoe laces),
    // so only trust it when the piece's own name says lace fabric.
    if (material === 'Lace') {
      if (item.category !== 'Shoes' && /\blace\b(?!-up)/i.test(item.name)) found.add('Lace')
      continue
    }

    // "Faux leather" should not also infer genuine "Leather".
    if (material === 'Leather') {
      if (/(?<!faux[\s-])(?<!vegan[\s-])(?<!pu[\s-])\bleather\b/i.test(text)) found.add('Leather')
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
