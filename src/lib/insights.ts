import type { WardrobeItem } from '../types'
import {
  COLOUR_GROUPS,
  needsColour,
  primaryColourGroup,
  type ColourGroupKey,
} from '../data/colourGroups'
import { CATEGORY_META, WARDROBE_CATEGORIES } from '../data/categories'
import { itemMaterials } from '../data/materials'
import { isOwned } from './ownership'

/**
 * Read-only wardrobe composition summary. Every count is derived from owned
 * pieces only and always reconciles to `ownedCount`; nothing here mutates the
 * input or writes state.
 */
export interface ColourInsightRow {
  key: ColourGroupKey
  label: string
  swatch: string
  soft: string
  textColor: string
  gradient?: string
  count: number
  share: number
}

export interface CategoryInsightRow {
  key: string
  label: string
  color: string
  textColor: string
  softColor: string
  count: number
  share: number
}

export interface WardrobeInsightCoverage {
  /** Owned pieces with a blank or unrecognised primary colour (counted under Other). */
  colourMissing: number
  /** Owned pieces with no recorded or inferred material. */
  materialMissing: number
  /** Owned pieces using a category outside WARDROBE_CATEGORIES (counted under Other). */
  categoryMissing: number
}

export interface WardrobeInsights {
  ownedCount: number
  colours: ColourInsightRow[]
  categories: CategoryInsightRow[]
  coverage: WardrobeInsightCoverage
}

/** Display-only fallback for legacy/unexpected categories; not a storage category. */
const OTHER_CATEGORY_ROW = {
  key: 'other',
  label: 'Other',
  color: '#9a948c',
  textColor: '#746e66',
  softColor: '#eeeae5',
}

const SUPPORTED_CATEGORIES = new Set<string>(WARDROBE_CATEGORIES)

export function buildWardrobeInsights(items: readonly WardrobeItem[]): WardrobeInsights {
  const owned = items.filter(isOwned)
  const ownedCount = owned.length

  const colourCounts = new Map<ColourGroupKey, number>()
  const categoryCounts = new Map<string, number>()
  let colourMissing = 0
  let materialMissing = 0
  let categoryMissing = 0

  for (const item of owned) {
    const colourKey = primaryColourGroup(item)
    colourCounts.set(colourKey, (colourCounts.get(colourKey) ?? 0) + 1)
    if (needsColour(item)) colourMissing += 1

    const rawCategory = String(item.category ?? '')
    if (SUPPORTED_CATEGORIES.has(rawCategory)) {
      categoryCounts.set(rawCategory, (categoryCounts.get(rawCategory) ?? 0) + 1)
    } else {
      categoryCounts.set(OTHER_CATEGORY_ROW.key, (categoryCounts.get(OTHER_CATEGORY_ROW.key) ?? 0) + 1)
      categoryMissing += 1
    }

    if (itemMaterials(item).length === 0) materialMissing += 1
  }

  const shareFor = (count: number) => (ownedCount > 0 ? count / ownedCount : 0)

  const colours: ColourInsightRow[] = COLOUR_GROUPS.flatMap((group) => {
    const count = colourCounts.get(group.key) ?? 0
    if (count === 0) return []
    return [
      {
        key: group.key,
        label: group.label,
        swatch: group.swatch,
        soft: group.soft,
        textColor: group.textColor,
        ...(group.gradient ? { gradient: group.gradient } : {}),
        count,
        share: shareFor(count),
      },
    ]
  })

  const categories: CategoryInsightRow[] = WARDROBE_CATEGORIES.flatMap((category) => {
    const count = categoryCounts.get(category) ?? 0
    if (count === 0) return []
    const meta = CATEGORY_META[category]
    return [
      {
        key: category,
        label: category,
        color: meta.color,
        textColor: meta.textColor,
        softColor: meta.softColor,
        count,
        share: shareFor(count),
      },
    ]
  })

  const otherCategoryCount = categoryCounts.get(OTHER_CATEGORY_ROW.key) ?? 0
  if (otherCategoryCount > 0) {
    categories.push({
      ...OTHER_CATEGORY_ROW,
      count: otherCategoryCount,
      share: shareFor(otherCategoryCount),
    })
  }

  return {
    ownedCount,
    colours,
    categories,
    coverage: { colourMissing, materialMissing, categoryMissing },
  }
}

export function colourCoverageNote(colourMissing: number) {
  if (colourMissing === 0) return 'Every owned piece has a recognised colour group.'
  const piece = colourMissing === 1 ? 'piece has' : 'pieces have'
  const pronoun = colourMissing === 1 ? 'It is' : 'They are'
  return `${colourMissing} owned ${piece} no recognised colour group. ${pronoun} already counted in the Other row above — this note is not an additional count.`
}

export function materialCoverageNote(materialMissing: number) {
  if (materialMissing === 0) return 'Every owned piece has a recorded or inferred material.'
  if (materialMissing === 1) {
    return '1 owned piece has no material recorded or inferred from its name or notes.'
  }
  return `${materialMissing} owned pieces have no material recorded or inferred from their names or notes.`
}

export function categoryCoverageNote(categoryMissing: number) {
  if (categoryMissing === 0) return 'Every owned piece uses a standard wardrobe category.'
  const piece = categoryMissing === 1 ? 'piece uses' : 'pieces use'
  const pronoun = categoryMissing === 1 ? 'It is' : 'They are'
  return `${categoryMissing} owned ${piece} a category outside the standard list. ${pronoun} already counted in the Other row above — this note is not an additional count.`
}
