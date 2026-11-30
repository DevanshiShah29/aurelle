import { CATEGORY_META, ITEM_COLORS } from '../data/categories'
import type { Trip, WardrobeCategory, WardrobeItem } from '../types'

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/** Smooth-scroll to an element, falling back to an instant jump for reduced-motion users. */
export function scrollToId(id: string, options: ScrollIntoViewOptions = {}) {
  if (typeof document === 'undefined') return
  const element = document.getElementById(id)
  if (!element) return
  element.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
    ...options,
  })
}

const DATE_LOCALE =
  typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en-US'

export function parseLocalDate(iso: string) {
  return new Date(`${iso}T12:00:00`)
}

export function toIsoDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(iso: string, amount: number) {
  const date = parseLocalDate(iso)
  date.setDate(date.getDate() + amount)
  return toIsoDate(date)
}

export function formatDate(
  iso: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
) {
  return new Intl.DateTimeFormat(DATE_LOCALE, options).format(parseLocalDate(iso))
}

export function formatDateRange(start: string, end: string) {
  const startDate = parseLocalDate(start)
  const endDate = parseLocalDate(end)
  const sameMonth = startDate.getMonth() === endDate.getMonth()
  const sameYear = startDate.getFullYear() === endDate.getFullYear()

  if (sameMonth && sameYear) {
    return `${new Intl.DateTimeFormat(DATE_LOCALE, { month: 'long' }).format(startDate)} ${startDate.getDate()}–${endDate.getDate()}, ${endDate.getFullYear()}`
  }

  if (sameYear) {
    return `${new Intl.DateTimeFormat(DATE_LOCALE, { month: 'short' }).format(startDate)} ${startDate.getDate()} – ${new Intl.DateTimeFormat(DATE_LOCALE, { month: 'short' }).format(endDate)} ${endDate.getDate()}, ${endDate.getFullYear()}`
  }

  return `${formatDate(start, { month: 'short', day: 'numeric', year: 'numeric' })} – ${formatDate(end, { month: 'short', day: 'numeric', year: 'numeric' })}`
}

export function getInclusiveDates(start: string, end: string, limit = 60) {
  if (!start || !end) return []
  const dates: string[] = []
  let cursor = start
  let guard = 0
  while (cursor <= end && guard < limit) {
    dates.push(cursor)
    cursor = addDays(cursor, 1)
    guard += 1
  }
  return dates
}

export function tripNightCount(trip: Trip) {
  return Math.max(trip.days.length - 1, 0)
}

export function daysUntil(iso: string) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(`${iso}T00:00:00`)
  return Math.round((target.getTime() - today.getTime()) / 86_400_000)
}

export function getColourHex(color: string, fallback: string) {
  const normalized = color.trim().toLowerCase()
  if (!normalized) return fallback
  const sorted = [...ITEM_COLORS].sort((a, b) => b.name.length - a.name.length)
  return sorted.find((entry) => normalized.includes(entry.name.toLowerCase()))?.hex ?? fallback
}

export function itemIdPrefix(category: WardrobeCategory) {
  return CATEGORY_META[category].prefix
}

export function createItemId(category: WardrobeCategory, items: WardrobeItem[]) {
  const prefix = itemIdPrefix(category)
  const matcher = new RegExp(`^${prefix}(\\d+)$`)
  const highest = items.reduce((max, item) => {
    const match = item.id.match(matcher)
    return match ? Math.max(max, Number(match[1])) : max
  }, 0)
  let number = highest + 1
  let candidate = `${prefix}${number}`
  const existing = new Set(items.map((item) => item.id))
  while (existing.has(candidate)) {
    number += 1
    candidate = `${prefix}${number}`
  }
  return candidate
}

export function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

export function titleCase(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => (word.length > 2 ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word.toLowerCase()))
    .join(' ')
}

const IMAGE_EXTENSION = /\.(?:avif|bmp|gif|heic|heif|jpe?g|png|tiff?|webp)$/i
const SMALL_NAME_WORDS = new Set([
  'a',
  'an',
  'and',
  'as',
  'at',
  'but',
  'by',
  'for',
  'in',
  'of',
  'on',
  'or',
  'the',
  'to',
  'with',
])
// Filenames that give us no useful description, e.g. "IMG_2043.jpg" or
// Shopify's "product-image-1_large.jpg". These are only stripped from the
// edges so words such as "large" inside a real product name survive.
const GENERIC_NAME_PARTS = new Set([
  'asset',
  'blob',
  'cdn',
  'compressed',
  'copy',
  'dji',
  'download',
  'downloads',
  'dsc',
  'ecommerce',
  'export',
  'file',
  'files',
  'final',
  'gopro',
  'image',
  'images',
  'img',
  'large',
  'media',
  'medium',
  'optimised',
  'optimized',
  'original',
  'photo',
  'photos',
  'pic',
  'pics',
  'picture',
  'preview',
  'product',
  'products',
  'pxl',
  'render',
  'resized',
  'scaled',
  'screen',
  'screenshot',
  'shot',
  'small',
  'static',
  'thumb',
  'thumbnail',
  'untitled',
  'upload',
  'uploaded',
  'uploads',
  'whatsapp',
])

function decodePathSegment(segment: string) {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

function looksLikeNoiseWord(word: string) {
  const lower = word.toLowerCase()
  return (
    GENERIC_NAME_PARTS.has(lower) ||
    /^\d+$/.test(lower) ||
    /^\d{2,4}x\d{2,4}$/.test(lower) ||
    /^v\d+$/.test(lower) ||
    /^\d{4}[-_.]\d{2}[-_.]\d{2}$/.test(lower) ||
    /^[a-z]{1,3}\d{1,4}$/i.test(lower) ||
    (/^(?=.*\d)[a-z0-9]{12,}$/i.test(lower) && /[a-z]/i.test(lower))
  )
}

function formatItemName(value: string) {
  const words = value.trim().split(/\s+/).filter(Boolean)
  return words
    .map((word, index) => {
      const lower = word.toLowerCase()
      if (index > 0 && index < words.length - 1 && SMALL_NAME_WORDS.has(lower)) return lower
      return lower
        .split('-')
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
        .join('-')
    })
    .join(' ')
}

function nameFromStem(stem: string) {
  const words = stem
    .replace(IMAGE_EXTENSION, '')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/@\d+x/gi, ' ')
    .replace(/[._\-+~]+/g, ' ')
    .replace(/[^\p{L}\p{N}&'’]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  while (words.length > 1 && looksLikeNoiseWord(words[0])) words.shift()
  while (words.length > 1 && looksLikeNoiseWord(words[words.length - 1])) words.pop()

  // A single generic word ("Images", "Large", "12345") is not an item name.
  if (words.length === 1 && looksLikeNoiseWord(words[0])) return ''

  const meaningful = words.filter((word) => /[a-z]{2,}/i.test(word) || word === '&')
  if (meaningful.length === 0 || meaningful.join(' ').length < 3) return ''

  return formatItemName(words.join(' '))
}

/**
 * Suggests a readable item name from an uploaded file name or a direct image
 * URL. Returns an empty string for camera-style names such as "IMG_2043.jpg".
 */
export function inferNameFromImageSource(source: File | string): string {
  if (source instanceof File) return nameFromStem(source.name)

  let url: URL
  try {
    url = new URL(source.trim())
  } catch {
    return ''
  }

  const candidates = url.pathname
    .split('/')
    .filter(Boolean)
    .map(decodePathSegment)
    .reverse()
    .slice(0, 4)

  for (const candidate of candidates) {
    const name = nameFromStem(candidate)
    if (name) return name
  }

  return ''
}

export function splitList(value: string) {
  return value
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function weatherLabel(day: { weather: { low: number | null; high: number | null } }) {
  if (day.weather.low == null || day.weather.high == null) return 'Weather not added'
  return `${day.weather.low}° / ${day.weather.high}°`
}

export function averageTemperature(weather: { low: number | null; high: number | null }) {
  if (weather.low == null && weather.high == null) return null
  if (weather.low == null) return weather.high
  if (weather.high == null) return weather.low
  return (weather.low + weather.high) / 2
}

export async function fileToImageDataUrl(file: File, maxSize = 1500): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.')
  }

  if (file.size > 25 * 1024 * 1024) {
    throw new Error('That image is larger than 25 MB. Please choose a smaller photo.')
  }

  const objectUrl = URL.createObjectURL(file)

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('This photo could not be opened. Try a JPG, PNG or WebP image.'))
      img.src = objectUrl
    })

    const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight))
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')

    if (!context) throw new Error('Your browser could not process the image.')
    context.drawImage(image, 0, 0, width, height)

    return canvas.toDataURL('image/webp', 0.86)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
