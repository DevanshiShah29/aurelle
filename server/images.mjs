import { createHash } from 'node:crypto'

export const IMAGE_URL_PATTERN = /^\/api\/images\/([a-f0-9]{16,64})$/
export const ALLOWED_IMAGE_MIME = /^image\/(png|jpeg|webp|gif|avif)$/i

/** True for raster image types the API is allowed to store and serve. */
export function isAllowedImageMime(mime) {
  return typeof mime === 'string' && ALLOWED_IMAGE_MIME.test(mime)
}

/** A 1x1 transparent PNG fallback kept only for parsing legacy purged snapshots. */
export const PURGED_IMAGE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

export function hashImageBytes(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

export function parseDataUrl(value) {
  const match = /^data:([^;,]+);base64,(.*)$/s.exec(value)
  if (!match) return null
  try {
    return {
      mime: (match[1] || 'application/octet-stream').toLowerCase(),
      bytes: Buffer.from(match[2], 'base64'),
    }
  } catch {
    return null
  }
}

/**
 * Validates every inline wardrobe image data URL before it can be persisted.
 * Non-data image references (stable API URLs, bundled assets) are left alone.
 */
export function hasValidWardrobeImages(state) {
  if (!Array.isArray(state?.wardrobe)) return true
  for (const item of state.wardrobe) {
    const image = item?.image
    if (typeof image !== 'string' || !image.startsWith('data:')) continue
    const parsed = parseDataUrl(image)
    if (!parsed || !isAllowedImageMime(parsed.mime) || parsed.bytes.length === 0) {
      return false
    }
  }
  return true
}

/**
 * Reads width & height from a WebP container (VP8, VP8L, or VP8X chunks).
 * Returns { width: null, height: null } if the buffer is not a recognized WebP.
 */
export function extractWebpDimensions(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 30) {
    return { width: null, height: null }
  }
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    return { width: null, height: null }
  }

  const chunk = bytes.toString('ascii', 12, 16)
  if (chunk === 'VP8X' && bytes.length >= 30) {
    const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16))
    const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16))
    return { width, height }
  }
  if (chunk === 'VP8 ' && bytes.length >= 30 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
    const width = bytes.readUInt16LE(26) & 0x3fff
    const height = bytes.readUInt16LE(28) & 0x3fff
    return { width, height }
  }
  if (chunk === 'VP8L' && bytes.length >= 25 && bytes[20] === 0x2f) {
    const bits = bytes.readUInt32LE(21)
    const width = (bits & 0x3fff) + 1
    const height = ((bits >> 14) & 0x3fff) + 1
    return { width, height }
  }

  return { width: null, height: null }
}

/**
 * Recursively collects every `/api/images/:hash` ID referenced anywhere in a
 * JSON-serialisable state (wardrobe items, trips, stays, sightseeing, materials).
 */
export function collectImageIds(value, ids = new Set()) {
  const visit = (node) => {
    if (!node) return
    if (typeof node === 'string') {
      const match = IMAGE_URL_PATTERN.exec(node)
      if (match) ids.add(match[1])
      return
    }
    if (Array.isArray(node)) {
      for (const entry of node) visit(entry)
      return
    }
    if (typeof node === 'object') {
      for (const entry of Object.values(node)) visit(entry)
    }
  }

  visit(value)
  return ids
}
