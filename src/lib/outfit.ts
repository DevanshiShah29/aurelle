import { SELECTION_CATEGORY_ORDER } from '../data/categories'
import type {
  DaySelections,
  OutfitEvaluation,
  OutfitLook,
  OutfitMetrics,
  SelectionRole,
  TripDay,
  WardrobeItem,
} from '../types'
import { averageTemperature } from './utils'

const clamp = (value: number, min = 1, max = 10) => Math.min(max, Math.max(min, value))
const round = (value: number) => Math.round(value * 10) / 10

const METRIC_LABELS: Record<keyof OutfitMetrics, string> = {
  color: 'Colour',
  weather: 'Weather',
  comfort: 'Comfort',
  walking: 'Walking',
  activity: 'Activity',
  style: 'Style',
}

interface ColourProfile {
  name: string
  hue: number | null
  neutral: boolean
  light: boolean
  dark: boolean
}

const COLOUR_GROUPS: Array<{
  profile: ColourProfile
  words: string[]
}> = [
  { profile: { name: 'ivory', hue: 45, neutral: true, light: true, dark: false }, words: ['ivory', 'off white', 'off-white', 'white', 'pearl', 'ecru'] },
  { profile: { name: 'cream', hue: 42, neutral: true, light: true, dark: false }, words: ['cream', 'buttercream', 'vanilla'] },
  { profile: { name: 'beige', hue: 39, neutral: true, light: true, dark: false }, words: ['beige', 'sand', 'stone', 'taupe', 'nude', 'oatmeal', 'khaki'] },
  { profile: { name: 'camel', hue: 32, neutral: true, light: false, dark: false }, words: ['camel', 'tan', 'caramel'] },
  { profile: { name: 'brown', hue: 28, neutral: true, light: false, dark: true }, words: ['brown', 'chocolate', 'espresso', 'coffee', 'mocha', 'chestnut'] },
  { profile: { name: 'grey', hue: 0, neutral: true, light: false, dark: false }, words: ['grey', 'gray', 'slate', 'ash'] },
  { profile: { name: 'charcoal', hue: 0, neutral: true, light: false, dark: true }, words: ['charcoal', 'graphite'] },
  { profile: { name: 'black', hue: 0, neutral: true, light: false, dark: true }, words: ['black', 'onyx', 'noir'] },
  { profile: { name: 'navy', hue: 222, neutral: true, light: false, dark: true }, words: ['navy', 'midnight'] },
  { profile: { name: 'denim', hue: 212, neutral: false, light: false, dark: false }, words: ['denim', 'indigo', 'steel blue', 'powder blue'] },
  { profile: { name: 'blue', hue: 218, neutral: false, light: false, dark: false }, words: ['blue', 'cobalt', 'sky', 'azure'] },
  { profile: { name: 'blush', hue: 345, neutral: false, light: true, dark: false }, words: ['blush', 'baby pink', 'powder pink', 'nude pink'] },
  { profile: { name: 'pink', hue: 338, neutral: false, light: false, dark: false }, words: ['pink', 'fuchsia', 'hot pink', 'rose pink', 'magenta', 'berry'] },
  { profile: { name: 'rose', hue: 350, neutral: false, light: false, dark: false }, words: ['rose', 'raspberry', 'watermelon'] },
  { profile: { name: 'red', hue: 0, neutral: false, light: false, dark: false }, words: ['red', 'scarlet', 'cherry'] },
  { profile: { name: 'burgundy', hue: 348, neutral: false, light: false, dark: true }, words: ['burgundy', 'maroon', 'wine', 'oxblood'] },
  { profile: { name: 'rust', hue: 20, neutral: false, light: false, dark: false }, words: ['rust', 'terracotta', 'burnt orange'] },
  { profile: { name: 'orange', hue: 28, neutral: false, light: false, dark: false }, words: ['orange', 'apricot', 'peach', 'coral'] },
  { profile: { name: 'mustard', hue: 47, neutral: false, light: false, dark: false }, words: ['mustard', 'gold', 'yellow', 'ochre', 'butter', 'lemon'] },
  { profile: { name: 'olive', hue: 76, neutral: false, light: false, dark: false }, words: ['olive', 'khaki green'] },
  { profile: { name: 'sage', hue: 108, neutral: false, light: true, dark: false }, words: ['sage', 'mint', 'eucalyptus'] },
  { profile: { name: 'green', hue: 132, neutral: false, light: false, dark: false }, words: ['green', 'emerald', 'forest'] },
  { profile: { name: 'teal', hue: 177, neutral: false, light: false, dark: false }, words: ['teal', 'turquoise', 'aqua'] },
  { profile: { name: 'lilac', hue: 272, neutral: false, light: true, dark: false }, words: ['lilac', 'lavender', 'lilac', 'mauve'] },
  { profile: { name: 'purple', hue: 282, neutral: false, light: false, dark: false }, words: ['purple', 'violet', 'plum'] },
]

const FALLBACK_PROFILE: ColourProfile = {
  name: 'neutral',
  hue: null,
  neutral: true,
  light: false,
  dark: false,
}

export function detectColour(input: string): ColourProfile {
  const text = input.toLowerCase()
  const sorted = [...COLOUR_GROUPS].sort(
    (a, b) => Math.max(...b.words.map((word) => word.length)) - Math.max(...a.words.map((word) => word.length)),
  )
  const match = sorted.find((group) => group.words.some((word) => text.includes(word)))
  return match?.profile ?? FALLBACK_PROFILE
}

function hueDistance(a: number, b: number) {
  const difference = Math.abs(a - b)
  return Math.min(difference, 360 - difference)
}

function colourScore(items: WardrobeItem[]) {
  if (items.length === 0) return 6
  const profiles = items.map((item) => detectColour(item.color))
  const colourful = profiles.filter((profile) => !profile.neutral && profile.hue != null)
  const neutralCount = profiles.length - colourful.length

  if (colourful.length === 0) {
    const hasContrast = profiles.some((profile) => profile.dark) && profiles.some((profile) => profile.light)
    return hasContrast ? 9.4 : 9
  }

  if (colourful.length === 1) return neutralCount > 0 ? 9.2 : 8.8

  const hues = colourful.map((profile) => profile.hue as number)
  let maxSpread = 0
  for (let i = 0; i < hues.length; i += 1) {
    for (let j = i + 1; j < hues.length; j += 1) {
      maxSpread = Math.max(maxSpread, hueDistance(hues[i], hues[j]))
    }
  }

  if (colourful.length === 2) {
    if (maxSpread <= 28) return 9.1
    if (maxSpread <= 70) return 8.8
    if (maxSpread >= 150 && maxSpread <= 210) return 8.9
    if (neutralCount > 0) return 8.1
    return 7.4
  }

  if (maxSpread <= 65) return clamp(8.8 + Math.min(neutralCount, 2) * 0.1)
  if (maxSpread <= 120) return neutralCount > 0 ? 7.9 : 7.4
  return neutralCount > 0 ? 7.1 : 6.4
}

function getPieces(selections: DaySelections, role: SelectionRole, wardrobe: WardrobeItem[]) {
  const byId = new Map(wardrobe.map((item) => [item.id, item]))
  const byCategory: Partial<Record<(typeof SELECTION_CATEGORY_ORDER)[number], WardrobeItem>> = {}
  const pieces = SELECTION_CATEGORY_ORDER.flatMap((category) => {
    const itemId = selections[category]?.[role]
    if (!itemId) return []
    const item = byId.get(itemId)
    if (!item) return []
    byCategory[category] = item
    return [{ category, item }]
  })
  return { pieces, byCategory }
}

function isModest(item: WardrobeItem | undefined) {
  if (!item) return false
  const text = `${item.name} ${item.style} ${item.notes} ${item.color}`.toLowerCase()
  return /modest|long|midi|maxi|full[- ]?sleeve|covered|kurta|anarkali|saree|sari|sharara|lehenga|salwar|jeans|trouser|wide[- ]?leg|palazzo|shawl|wrap|layered/.test(text)
}

function selectedDressOf(
  byCategory: Partial<Record<(typeof SELECTION_CATEGORY_ORDER)[number], WardrobeItem>>,
) {
  return byCategory.indianDresses ?? byCategory.westernDresses
}

function hasShortCue(item: WardrobeItem | undefined) {
  if (!item) return false
  const text = `${item.name} ${item.style} ${item.notes}`.toLowerCase()
  return /\b(mini|short|shorts|crop|sleeveless|bodycon)\b|above[- ]?knee/.test(text)
}

function activityScore(
  day: TripDay,
  byCategory: Partial<Record<(typeof SELECTION_CATEGORY_ORDER)[number], WardrobeItem>>,
  metric: { walking: number; comfort: number },
) {
  const text = `${day.title} ${day.destination} ${day.activities.join(' ')} ${day.note}`.toLowerCase()
  const isTempleDay = /temple|aarti|ashram|spiritual|shrine/.test(text)
  const isWalkingDay = /sightseeing|walk|market|garden|falls|tour|trek|hike|street/.test(text)
  const isTravelDay = /drive|road trip|check-out|check out|train|flight/.test(text)
  const isOutdoorDay = /safari|nature|falls|garden|trek|hike|outdoor/.test(text)
  let score = 7.8

  const selectedDress = selectedDressOf(byCategory)

  if (isTempleDay) {
    const base = selectedDress ?? byCategory.bottoms ?? byCategory.skirts
    if (hasShortCue(base)) score -= 2
    else if (isModest(base)) score += 1.1
    if (byCategory.indianDresses) score += 0.5
    if (byCategory.outerwear && (selectedDress || byCategory.skirts)) score += 0.4
    if (byCategory.bottoms && /jeans|trouser|palazzo/i.test(`${byCategory.bottoms.name} ${byCategory.bottoms.notes}`)) score += 0.5
    if (metric.walking >= 7.5) score += 0.3
  }

  if (isWalkingDay) {
    if (byCategory.shoes && byCategory.shoes.walking >= 4) score += 0.8
    if (byCategory.shoes && byCategory.shoes.walking <= 2) score -= 1.4
    if (metric.comfort >= 8) score += 0.4
  }

  if (isTravelDay && metric.comfort >= 8) score += 0.4
  if (isOutdoorDay && byCategory.outerwear) score += 0.3
  if (selectedDress && byCategory.bottoms) score -= 0.6
  if (selectedDress && byCategory.skirts) score -= 0.5
  if (byCategory.indianDresses && byCategory.westernDresses) score -= 0.7

  return clamp(score)
}

function styleScore(
  byCategory: Partial<Record<(typeof SELECTION_CATEGORY_ORDER)[number], WardrobeItem>>,
  day: TripDay,
  colour: number,
  preferences: string[],
) {
  const items = Object.values(byCategory).filter(Boolean) as WardrobeItem[]
  const text = items.map((item) => `${item.style} ${item.name} ${item.notes}`).join(' ').toLowerCase()
  const temp = averageTemperature(day.weather)
  const hasDress = Boolean(selectedDressOf(byCategory))
  let score = 7.2

  if (hasDress || byCategory.skirts) score += 0.7
  if (/feminine|romantic|boho|elegant|chic|pretty|pinterest|classic/.test(text)) score += 0.8
  if (temp != null && temp < 15 && (byCategory.knitwear || byCategory.outerwear)) score += 0.5
  if (colour >= 8.5) score += 0.4
  if (byCategory.accessories) score += 0.2
  if (items.length > 6) score -= 0.3

  const profile = preferences.join(' ').toLowerCase()
  if (/skirt|dress/.test(profile) && (byCategory.skirts || hasDress)) score += 0.35
  if (/layering|cold|winter|cosy|cozy/.test(profile) && temp != null && temp < 15 && (byCategory.knitwear || byCategory.outerwear)) {
    score += 0.3
  }
  if (/pink|cream|pastel|neutral/.test(profile) && colour >= 8.5) score += 0.15
  if (/walk|sightseeing|practical/.test(profile) && (byCategory.shoes?.walking ?? 0) >= 4) score += 0.15

  return clamp(score)
}

function weatherScore(
  day: TripDay,
  byCategory: Partial<Record<(typeof SELECTION_CATEGORY_ORDER)[number], WardrobeItem>>,
) {
  const temp = averageTemperature(day.weather)
  if (temp == null) return 7.5

  let target = 3
  if (temp <= 4) target = 5.5
  else if (temp <= 8) target = 5
  else if (temp <= 12) target = 4.5
  else if (temp <= 16) target = 3.8
  else if (temp <= 20) target = 3.1
  else if (temp <= 24) target = 2.5
  else target = 1.8

  const base = selectedDressOf(byCategory) ?? byCategory.tops
  if (!base) return 5.8

  let load = base.warmth
  if (byCategory.knitwear) load += byCategory.knitwear.warmth * 0.4
  if (byCategory.outerwear) load += byCategory.outerwear.warmth * 0.45
  if (byCategory.accessories) load += 0.1

  let score = 9.7 - Math.abs(load - target) * 1.16
  if (temp < 12 && !byCategory.outerwear) score -= 1.1
  if (temp > 24 && (byCategory.outerwear || byCategory.knitwear)) score -= 0.9
  if (/rain|drizzle|shower|snow/.test(day.weather.condition.toLowerCase()) && byCategory.outerwear) score += 0.3
  return clamp(score)
}

function weightedAverage(
  entries: Array<{ value: number; weight: number }>,
  fallback: number,
) {
  const totalWeight = entries.reduce((total, entry) => total + entry.weight, 0)
  if (totalWeight === 0) return fallback
  return entries.reduce((total, entry) => total + entry.value * entry.weight, 0) / totalWeight
}

function rankedAvailable(
  wardrobe: WardrobeItem[],
  category: WardrobeItem['category'],
  sort: (item: WardrobeItem) => number,
) {
  return wardrobe
    .filter((item) => item.category === category)
    .sort((a, b) => sort(b) - sort(a))[0]
}

function makeSuggestions(
  day: TripDay,
  role: SelectionRole,
  byCategory: Partial<Record<(typeof SELECTION_CATEGORY_ORDER)[number], WardrobeItem>>,
  metrics: OutfitMetrics,
  wardrobe: WardrobeItem[],
): string[] {
  const suggestions: string[] = []
  const selectedDress = selectedDressOf(byCategory)
  const hasDress = Boolean(selectedDress)
  const hasBothDressTypes = Boolean(byCategory.indianDresses && byCategory.westernDresses)
  const hasTop = Boolean(byCategory.tops)
  const hasBottom = Boolean(byCategory.bottoms || byCategory.skirts)
  const temp = averageTemperature(day.weather)
  const text = `${day.title} ${day.activities.join(' ')} ${day.note}`.toLowerCase()
  const isTempleDay = /temple|aarti|ashram|spiritual|shrine/.test(text)

  if (hasBothDressTypes) {
    suggestions.push('You have both an Indian and a Western dress selected — choose one so the silhouette stays clean.')
  } else if (hasDress && (byCategory.bottoms || byCategory.skirts)) {
    suggestions.push('You have a dress plus separates selected — choose one as the base so the silhouette stays clean.')
  }

  if (!hasDress && !hasTop) {
    const dress = wardrobe
      .filter(
        (item) =>
          item.category === 'Indian dresses' ||
          (!isTempleDay && item.category === 'Western dresses'),
      )
      .sort((a, b) => b.comfort + b.warmth - (a.comfort + a.warmth))[0]
    suggestions.push(
      dress
        ? `Try ${dress.name} (${dress.id}) as a one-and-done base, or add a top to your bottoms.`
        : 'Start with a dress or a top so the look has a clear base.',
    )
  } else if (hasTop && !hasBottom) {
    const bottom = rankedAvailable(wardrobe, 'Bottoms', (item) => item.comfort + item.walking)
    const skirt = rankedAvailable(wardrobe, 'Skirts', (item) => item.comfort)
    const option = bottom ?? skirt
    suggestions.push(
      option
        ? `Pair the top with ${option.name} (${option.id}) to finish the base.`
        : 'Add a bottom or skirt to finish the base of this look.',
    )
  }

  if (!byCategory.shoes) {
    const shoes = rankedAvailable(wardrobe, 'Shoes', (item) => item.walking + item.comfort)
    suggestions.push(
      shoes ? `Finish the look with ${shoes.name} (${shoes.id}) — the easiest walking pair you own.` : 'Add shoes to complete the outfit.',
    )
  } else if (metrics.walking < 7) {
    const shoes = rankedAvailable(wardrobe, 'Shoes', (item) => item.walking + item.comfort)
    if (shoes && shoes.id !== byCategory.shoes.id) {
      suggestions.push(`For the day's walking, ${shoes.name} (${shoes.id}) may be kinder on your feet.`)
    } else {
      suggestions.push('Consider your most cushioned shoes if the day involves a lot of walking.')
    }
  }

  if (temp != null && temp < 12 && !byCategory.outerwear) {
    const layer = rankedAvailable(wardrobe, 'Outerwear', (item) => item.warmth)
    suggestions.push(
      layer ? `Add ${layer.name} (${layer.id}) over the top for the cold forecast.` : 'A warm outer layer would make this much more comfortable.',
    )
  }

  if (isTempleDay) {
    const base = selectedDress ?? byCategory.bottoms ?? byCategory.skirts
    if (hasShortCue(base) || (!isModest(base) && hasDress)) {
      const modestOption = wardrobe
        .filter(
          (item) =>
            (item.category === 'Indian dresses' || item.category === 'Bottoms') &&
            isModest(item),
        )
        .sort((a, b) => b.comfort - a.comfort)[0]
      suggestions.push(
        modestOption
          ? `For the temple, ${modestOption.name} (${modestOption.id}) gives you easy, modest coverage.`
          : 'For the temple, choose a longer hemline or add a layer for coverage.',
      )
    }
  }

  if (metrics.color < 7) {
    suggestions.push('If the colours feel busy, a neutral accessory or simpler shoe will settle the palette.')
  }

  if (temp == null) {
    suggestions.push("Add the day's forecast for a more accurate weather and comfort rating.")
  }

  if (suggestions.length === 0) {
    if (role === 'primary') {
      suggestions.push('This look is ready to go. Your backup look can repeat a favourite piece — it is completely fine to rewear it.')
    } else {
      suggestions.push('A lovely backup. Keep it as relaxed or polished as you like — no need to match the primary look.')
    }
  }

  return suggestions.slice(0, 3)
}

export function evaluateOutfit(
  day: TripDay,
  selections: DaySelections,
  role: SelectionRole,
  wardrobe: WardrobeItem[],
  preferences: string[] = [],
): OutfitLook {
  const { pieces, byCategory } = getPieces(selections, role, wardrobe)
  const hasDress = Boolean(selectedDressOf(byCategory))
  const hasBothDressTypes = Boolean(byCategory.indianDresses && byCategory.westernDresses)
  const hasTop = Boolean(byCategory.tops)
  const hasBottom = Boolean(byCategory.bottoms || byCategory.skirts)
  const hasShoes = Boolean(byCategory.shoes)
  const complete = (hasDress || (hasTop && hasBottom)) && hasShoes

  if (pieces.length === 0) {
    return {
      role,
      pieces,
      byCategory,
      evaluation: {
        score: 0,
        metrics: { color: 0, weather: 0, comfort: 0, walking: 0, activity: 0, style: 0 },
        summary: 'Select a few pieces below and your look will come together here.',
        suggestions: [],
        complete: false,
        warnings: ['No pieces selected yet'],
      },
    }
  }

  const allItems = pieces.map((piece) => piece.item)
  const colour = colourScore(allItems)
  const weather = weatherScore(day, byCategory)
  const comfort = clamp(
    weightedAverage(
      pieces.map((piece) => ({
        value: piece.item.comfort,
        weight:
          piece.category === 'shoes'
            ? 1.5
            : piece.category === 'tops' ||
                piece.category === 'bottoms' ||
                piece.category === 'indianDresses' ||
                piece.category === 'westernDresses'
              ? 1.2
              : 0.8,
      })),
      3,
    ) * 2,
  )
  const walkingRaw = weightedAverage(
    pieces.map((piece) => ({
      value: piece.item.walking,
      weight:
        piece.category === 'shoes'
          ? 3
          : piece.category === 'bottoms' ||
              piece.category === 'indianDresses' ||
              piece.category === 'westernDresses'
            ? 1.3
            : 0.6,
    })),
    3,
  )
  let walking = walkingRaw * 2
  if (!hasShoes) walking = Math.min(walking, 4.5)
  const activity = activityScore(day, byCategory, { walking, comfort })
  const style = styleScore(byCategory, day, colour, preferences)

  let score =
    colour * 0.12 +
    weather * 0.24 +
    comfort * 0.16 +
    walking * 0.16 +
    activity * 0.18 +
    style * 0.14

  if (!hasDress && !hasTop) score -= 1.6
  if (!hasBottom && !hasDress) score -= 1.5
  if (!hasShoes) score -= 0.9
  if (hasDress && (byCategory.bottoms || byCategory.skirts)) score -= 0.4
  if (hasBothDressTypes) score -= 0.4
  if (pieces.length === 1) score -= 0.8

  score = round(clamp(score))

  const metrics: OutfitMetrics = {
    color: round(colour),
    weather: round(weather),
    comfort: round(comfort),
    walking: round(walking),
    activity: round(activity),
    style: round(style),
  }

  const warnings: string[] = []
  if (!hasDress && !hasTop) warnings.push('No top or dress')
  if (!hasBottom && !hasDress) warnings.push('No bottom or dress')
  if (!hasShoes) warnings.push('No shoes')
  if (hasBothDressTypes) warnings.push('Indian and Western dresses both selected')
  else if (hasDress && (byCategory.bottoms || byCategory.skirts)) warnings.push('Dress and separates both selected')

  const ranked = (Object.keys(metrics) as Array<keyof OutfitMetrics>).sort((a, b) => metrics[b] - metrics[a])
  const strongest = ranked[0]
  const weakest = ranked[ranked.length - 1]

  const context = /temple|aarti|ashram|spiritual/.test(textFor(day))
    ? 'temple visits'
    : /safari|nature|trek|hike/.test(textFor(day))
      ? 'the outdoors'
      : /drive|road trip|check-out/.test(textFor(day))
        ? 'a travel day'
        : 'a day of sightseeing'

  let summary = ''
  if (!complete) {
    summary = `A lovely start, but this look is missing ${[
      !hasDress && !hasTop ? 'a top or dress' : '',
      !hasBottom && !hasDress ? 'a bottom or skirt' : '',
      !hasShoes ? 'shoes' : '',
    ]
      .filter(Boolean)
      .join(', ')}. The styling suggestions below can help you finish it.`
  } else if (score >= 8.6) {
    summary = `Beautifully balanced for ${context}. ${capitalize(metricPhrase(strongest, metrics[strongest]))}, and ${metricPhrase(weakest, metrics[weakest])}.`
  } else if (score >= 7.2) {
    summary = `This works nicely for ${context}. ${capitalize(metricPhrase(strongest, metrics[strongest]))}; ${metricPhrase(weakest, metrics[weakest])}.`
  } else if (score >= 5.8) {
    summary = `Promising pieces for ${context}, but ${METRIC_LABELS[weakest].toLowerCase()} needs a little attention. ${capitalize(metricPhrase(weakest, metrics[weakest]))}.`
  } else {
    summary = `This combination needs a rethink for ${context}. The main thing to solve is ${METRIC_LABELS[weakest].toLowerCase()} — ${metricPhrase(weakest, metrics[weakest])}.`
  }

  return {
    role,
    pieces,
    byCategory,
    evaluation: {
      score,
      metrics,
      summary,
      suggestions: makeSuggestions(day, role, byCategory, metrics, wardrobe),
      complete,
      warnings,
    },
  }
}

function textFor(day: TripDay) {
  return `${day.title} ${day.destination} ${day.activities.join(' ')} ${day.note}`.toLowerCase()
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function metricPhrase(metric: keyof OutfitMetrics, score: number) {
  const positive = score >= 7.2
  const veryPositive = score >= 8.6
  switch (metric) {
    case 'color':
      return veryPositive
        ? 'the palette feels soft and cohesive'
        : positive
          ? 'the colours sit together nicely'
          : 'the palette feels a little busy'
    case 'weather':
      return veryPositive
        ? 'the warmth is just right for the forecast'
        : positive
          ? 'the layers suit the temperature'
          : 'the warmth level is a little off for the forecast'
    case 'comfort':
      return veryPositive ? 'everything looks genuinely comfortable' : positive ? 'it reads easy to wear' : 'comfort could be improved'
    case 'walking':
      return veryPositive
        ? 'the shoes are made for the day’s walking'
        : positive
          ? 'the footwear should carry you through the day'
          : 'the footwear may not suit the amount of walking'
    case 'activity':
      return veryPositive
        ? 'it is perfectly judged for the itinerary'
        : positive
          ? 'it fits the day’s activities'
          : 'it needs a small tweak for the day’s plans'
    case 'style':
      return veryPositive
        ? 'it feels very you'
        : positive
          ? 'it has a lovely point of view'
          : 'the styling could feel more personal'
  }
}

export function buildLook(
  day: TripDay,
  selections: DaySelections,
  role: SelectionRole,
  wardrobe: WardrobeItem[],
  preferences: string[] = [],
) {
  return evaluateOutfit(day, selections, role, wardrobe, preferences)
}

export function outfitCompletion(daySelections: DaySelections | undefined, wardrobe: WardrobeItem[]) {
  if (!daySelections) {
    return { primary: false, secondary: false, any: false, completedLooks: 0 }
  }
  const primary = buildLook(
    {
      id: '',
      dayNumber: 0,
      date: '',
      title: '',
      destination: '',
      places: [],
      activities: [],
      weather: { low: null, high: null, condition: '', note: '' },
      note: '',
    },
    daySelections,
    'primary',
    wardrobe,
  ).evaluation.complete
  const secondary = buildLook(
    {
      id: '',
      dayNumber: 0,
      date: '',
      title: '',
      destination: '',
      places: [],
      activities: [],
      weather: { low: null, high: null, condition: '', note: '' },
      note: '',
    },
    daySelections,
    'secondary',
    wardrobe,
  ).evaluation.complete
  return { primary, secondary, any: primary || secondary, completedLooks: Number(primary) + Number(secondary) }
}

export function selectionCount(daySelections: DaySelections | undefined, role: SelectionRole) {
  if (!daySelections) return 0
  return SELECTION_CATEGORY_ORDER.filter((category) => Boolean(daySelections[category]?.[role])).length
}
