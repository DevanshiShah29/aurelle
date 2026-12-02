import {
  colourNamesInText,
  resolveColourGroup,
  type ColourGroupKey,
  type NamedColour,
} from '../data/colourGroups'
import { ITEM_COLORS } from '../data/categories'
import type { WardrobeCategory } from '../types'

export interface DetectedColour {
  name: string
  hex: string
  group: ColourGroupKey
  confidence: number
}

/**
 * Extra plain colour names that the styling palette does not need, but a
 * detector does. Without these, every bright red would snap to "Burgundy"
 * and every blue to "Navy".
 */
const DETECTION_COLOURS: Array<{ name: string; hex: string }> = [
  { name: 'White', hex: '#f3f1ed' },
  { name: 'Grey', hex: '#9a9a96' },
  { name: 'Silver', hex: '#b8bdc0' },
  { name: 'Gold', hex: '#c3a250' },
  { name: 'Red', hex: '#b33138' },
  { name: 'Orange', hex: '#d47a3f' },
  { name: 'Peach', hex: '#e8b49a' },
  { name: 'Yellow', hex: '#e4c882' },
  { name: 'Mustard', hex: '#c9a04a' },
  { name: 'Green', hex: '#4f7d55' },
  { name: 'Mint', hex: '#a9c7b3' },
  { name: 'Teal', hex: '#3d8a86' },
  { name: 'Blue', hex: '#4a6f9e' },
  { name: 'Sky', hex: '#9bbbd6' },
  { name: 'Purple', hex: '#7d5a8c' },
  { name: 'Pink', hex: '#d98a9e' },
  { name: 'Brown', hex: '#7a5239' },
]

const PALETTE = (() => {
  const byName = new Map<string, { name: string; hex: string }>()
  for (const colour of [...DETECTION_COLOURS, ...ITEM_COLORS]) {
    if ('gradient' in colour && colour.gradient) continue
    byName.set(colour.name.toLowerCase(), colour)
  }
  return [...byName.values()].map((colour) => ({
    ...colour,
    rgb: hexToRgb(colour.hex),
  }))
})()

interface Rgb {
  r: number
  g: number
  b: number
}

function hexToRgb(hex: string): Rgb {
  const value = hex.replace('#', '')
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  }
}

function rgbToHex({ r, g, b }: Rgb) {
  const channel = (value: number) => Math.round(value).toString(16).padStart(2, '0')
  return `#${channel(r)}${channel(g)}${channel(b)}`
}

/** A perceptual-ish distance (redmean approximation) for naming a colour. */
function colourDistance(a: Rgb, b: Rgb) {
  const rMean = (a.r + b.r) / 2
  const r = a.r - b.r
  const g = a.g - b.g
  const bDiff = a.b - b.b
  return (
    (2 + rMean / 256) * r * r +
    4 * g * g +
    (2 + (255 - rMean) / 256) * bDiff * bDiff
  )
}

function nearestColour(rgb: Rgb) {
  let best = PALETTE[0]
  let bestDistance = Number.POSITIVE_INFINITY
  for (const colour of PALETTE) {
    const distance = colourDistance(rgb, colour.rgb)
    if (distance < bestDistance) {
      bestDistance = distance
      best = colour
    }
  }
  return best
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('This photo could not be read for colour detection.'))
    image.src = src
  })
}

interface Region {
  top: number
  bottom: number
  left: number
  right: number
}

/**
 * Photos often include a model, hair, a phone or a second garment. Looking at
 * the part of the frame where this category usually sits keeps detection
 * focused on the piece being added.
 */
const REGION_BY_CATEGORY: Record<WardrobeCategory, Region> = {
  Tops: { top: 0.18, bottom: 0.6, left: 0.15, right: 0.85 },
  'Sweaters & knitwear': { top: 0.18, bottom: 0.62, left: 0.15, right: 0.85 },
  Bottoms: { top: 0.42, bottom: 0.88, left: 0.2, right: 0.8 },
  Skirts: { top: 0.42, bottom: 0.88, left: 0.2, right: 0.8 },
  'Indian dresses': { top: 0.18, bottom: 0.78, left: 0.18, right: 0.82 },
  'Western dresses': { top: 0.18, bottom: 0.78, left: 0.18, right: 0.82 },
  Outerwear: { top: 0.18, bottom: 0.78, left: 0.15, right: 0.85 },
  Shoes: { top: 0.66, bottom: 1, left: 0.2, right: 0.8 },
  Accessories: { top: 0.12, bottom: 0.88, left: 0.15, right: 0.85 },
}

const FULL_REGION: Region = { top: 0, bottom: 1, left: 0, right: 1 }

type Bucket = { weight: number; r: number; g: number; b: number }

function collectBuckets(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  region: Region,
) {
  const left = Math.floor(width * region.left)
  const right = Math.ceil(width * region.right)
  const top = Math.floor(height * region.top)
  const bottom = Math.ceil(height * region.bottom)
  const centreX = (left + right) / 2
  const centreY = (top + bottom) / 2
  const radiusX = Math.max(1, (right - left) / 2)
  const radiusY = Math.max(1, (bottom - top) / 2)
  const buckets = new Map<number, Bucket>()
  let totalWeight = 0

  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const index = (y * width + x) * 4
      const alpha = data[index + 3]
      if (alpha < 40) continue

      // A very gentle centre bias keeps fingers, hair and edges from winning.
      const dx = (x - centreX) / radiusX
      const dy = (y - centreY) / radiusY
      const distance = Math.min(1, dx * dx + dy * dy)
      const weight = (1 - 0.18 * distance) * (alpha / 255)
      const r = data[index]
      const g = data[index + 1]
      const b = data[index + 2]
      // Coarse 24-step buckets keep fabric texture and folds together.
      const key = (Math.round(r / 24) << 16) | (Math.round(g / 24) << 8) | Math.round(b / 24)
      const bucket = buckets.get(key) ?? { weight: 0, r: 0, g: 0, b: 0 }
      bucket.weight += weight
      bucket.r += r * weight
      bucket.g += g * weight
      bucket.b += b * weight
      buckets.set(key, bucket)
      totalWeight += weight
    }
  }

  return { buckets, totalWeight }
}

function dominantBucket(buckets: Map<number, Bucket>) {
  let dominant: Bucket | null = null
  for (const bucket of buckets.values()) {
    if (!dominant || bucket.weight > dominant.weight) dominant = bucket
  }
  return dominant
}

/**
 * Reads the dominant colour of a garment photo entirely on-device. Pixels come
 * from the area where this category usually sits, transparent pixels are
 * ignored, and the winning colour bucket is matched to the closest name in the
 * wardrobe palette. A full-frame pass is used if the category area is empty.
 */
export async function detectDominantColour(
  src: string,
  category?: WardrobeCategory,
  itemName?: string,
): Promise<DetectedColour | null> {
  if (!src) return null

  const image = await loadImage(src)
  const maxSide = 120
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return null

  context.drawImage(image, 0, 0, width, height)
  const { data } = context.getImageData(0, 0, width, height)

  const full = collectBuckets(data, width, height, FULL_REGION)
  const focused = category
    ? collectBuckets(data, width, height, REGION_BY_CATEGORY[category])
    : full
  // If almost nothing opaque sits in the expected area, fall back to the full
  // frame rather than reading a stray bit of hair or background.
  const sample = focused.totalWeight > full.totalWeight * 0.05 ? focused : full
  if (sample.totalWeight <= 0) return null

  const dominant = dominantBucket(sample.buckets)
  if (!dominant || dominant.weight <= 0) return null

  const rgb = {
    r: dominant.r / dominant.weight,
    g: dominant.g / dominant.weight,
    b: dominant.b / dominant.weight,
  }
  const nearest = nearestColour(rgb)
  const detectedGroup = resolveColourGroup(nearest.name) ?? 'other'
  const actualHex = rgbToHex(rgb)

  // A name such as "Navy Mini Skirt" or "Sage-Accent White Sneakers" is a
  // stronger signal than a photo that includes a model, hair and a phone.
  const named = colourNamesInText(itemName)
  let chosen: NamedColour | null = null
  if (named.length > 0) {
    const sameGroup = named.filter((colour) => colour.group === detectedGroup)
    const candidates = sameGroup.length > 0 ? sameGroup : named
    chosen = candidates.reduce((best, colour) =>
      colourDistance(rgb, hexToRgb(colour.hex)) < colourDistance(rgb, hexToRgb(best.hex))
        ? colour
        : best,
    )
  }

  return {
    name: chosen?.name ?? nearest.name,
    hex: chosen?.hex ?? actualHex,
    group: chosen?.group ?? detectedGroup,
    confidence: dominant.weight / sample.totalWeight,
  }
}
