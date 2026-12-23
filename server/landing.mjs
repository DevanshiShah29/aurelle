import { extractWebpDimensions, hashImageBytes, parseDataUrl } from './images.mjs'

/**
 * Public landing-page CMS helpers shared by the local Node API and the Vercel
 * serverless functions. Content lives in its own table so publishing the
 * landing page never touches (or conflicts with) wardrobe state.
 */

export const LANDING_ID = 'main'
export const MAX_LANDING_CONTENT_BYTES = 2 * 1024 * 1024
export const MAX_LANDING_IMAGE_BYTES = 6 * 1024 * 1024
export const LANDING_URL_PREFIX = '/api/landing/images/'
export const LANDING_URL_PATTERN = /^\/api\/landing\/images\/([a-f0-9]{16,64})$/
export const LANDING_IMAGE_CACHE_CONTROL = 'public, max-age=31536000, immutable'

const ALLOWED_IMAGE_MIME = /^image\/(png|jpeg|webp|gif|avif)$/i

/** True for a plain JSON object (the landing content document). */
export function isLandingContent(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Accepts `{ content, expectedRevision }` or a bare content object. Returns
 * `{ content, expectedRevision }` or null when the payload is unusable.
 */
export function parseLandingWriteBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null

  if ('content' in body) {
    if (!isLandingContent(body.content)) return null
    const rawExpected = body.expectedRevision
    const expectedRevision =
      typeof rawExpected === 'number' && Number.isFinite(rawExpected) ? rawExpected : undefined
    return { content: body.content, expectedRevision }
  }

  if (!isLandingContent(body)) return null
  return { content: body, expectedRevision: undefined }
}

/**
 * Validates and decodes an uploaded landing image data URL.
 * Returns `{ ok: true, image }` or `{ ok: false, error }`.
 */
export function parseLandingUploadBody(body) {
  const dataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl : ''
  if (!dataUrl.startsWith('data:image/')) {
    return { ok: false, error: 'Choose an image file to upload.' }
  }

  const parsed = parseDataUrl(dataUrl)
  if (!parsed || !ALLOWED_IMAGE_MIME.test(parsed.mime)) {
    return { ok: false, error: 'Upload a PNG, JPEG, WebP, GIF or AVIF image.' }
  }
  if (parsed.bytes.length === 0) {
    return { ok: false, error: 'That image file is empty.' }
  }
  if (parsed.bytes.length > MAX_LANDING_IMAGE_BYTES) {
    return { ok: false, error: 'That image is too large. Please choose an image under 6 MB.' }
  }

  const rawLabel = typeof body?.label === 'string' ? body.label.trim() : ''
  const label = rawLabel ? rawLabel.slice(0, 160) : null
  const { width, height } = extractWebpDimensions(parsed.bytes)
  const id = hashImageBytes(parsed.bytes)

  return {
    ok: true,
    image: {
      id,
      mime: parsed.mime,
      bytes: parsed.bytes,
      byteSize: parsed.bytes.length,
      label,
      width,
      height,
    },
  }
}

/** Collects every `/api/landing/images/:hash` id referenced in content. */
export function collectLandingImageIds(value, ids = new Set()) {
  const visit = (node) => {
    if (!node) return
    if (typeof node === 'string') {
      const match = LANDING_URL_PATTERN.exec(node)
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

export function landingContentBytes(content) {
  return Buffer.byteLength(JSON.stringify(content))
}
