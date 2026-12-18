/**
 * Occasion tags for the lookbook. These are suggestions, not a closed set: a
 * look can carry any free-text occasion. Phase 1 uses them purely for tagging
 * and filtering; the Occasion Styling engine (a later, separately-approved
 * phase) will build on the same names.
 */
export const OCCASION_PRESETS = [
  'Everyday',
  'Work',
  'Brunch',
  'Date night',
  'Dinner',
  'Wedding guest',
  'Party',
  'Festival',
  'Travel',
  'Loungewear',
] as const

export type OccasionPreset = (typeof OCCASION_PRESETS)[number]

/**
 * Normalise a free-text occasion tag: trim, collapse inner whitespace and
 * title-case the first letter of each word so "date night" and "Date Night"
 * filter as one. Returns an empty string for blank input.
 */
export function normalizeOccasion(value: string): string {
  const words = value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return ''
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** Deduplicate a list of occasion tags case-insensitively, preserving order. */
export function uniqueOccasions(values: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const value of values) {
    const normalized = normalizeOccasion(value)
    if (!normalized) continue
    const key = normalized.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(normalized)
  }
  return out
}
