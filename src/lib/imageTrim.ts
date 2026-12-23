/**
 * Crops transparent padding off an image before it is positioned on the
 * mannequin. Product cut-outs arrive at different aspect ratios and with
 * different amounts of transparent margin; trimming lets the figure place the
 * visible garment itself, so shoes (heels, sneakers, boots) come out at a
 * consistent scale instead of depending on how much empty canvas surrounded
 * the product photo.
 *
 * Results are cached per source URL for the session so repeated cards and
 * look previews reuse the same trimmed object URL.
 */

const MAX_OUTPUT_EDGE = 720
const ALPHA_THRESHOLD = 12

const resolvedCache = new Map<string, string | null>()
const pendingCache = new Map<string, Promise<string | null>>()

export function getTrimmedImageUrl(src: string): Promise<string | null> {
  if (!src) return Promise.resolve(null)
  if (resolvedCache.has(src)) return Promise.resolve(resolvedCache.get(src) ?? null)
  const pending = pendingCache.get(src)
  if (pending) return pending

  const task = new Promise<string | null>((resolve) => {
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      resolvedCache.set(src, null)
      resolve(null)
      return
    }

    const image = new Image()
    image.decoding = 'async'
    image.crossOrigin = 'anonymous'

    const finish = (value: string | null) => {
      resolvedCache.set(src, value)
      pendingCache.delete(src)
      resolve(value)
    }

    image.onerror = () => finish(null)
    image.onload = () => {
      try {
        const width = image.naturalWidth
        const height = image.naturalHeight
        if (!width || !height) {
          finish(null)
          return
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (!context) {
          finish(null)
          return
        }
        context.drawImage(image, 0, 0)
        const pixels = context.getImageData(0, 0, width, height).data

        let minX = width
        let minY = height
        let maxX = -1
        let maxY = -1
        for (let y = 0; y < height; y += 1) {
          const row = y * width * 4
          for (let x = 0; x < width; x += 1) {
            if (pixels[row + x * 4 + 3] > ALPHA_THRESHOLD) {
              if (x < minX) minX = x
              if (x > maxX) maxX = x
              if (y < minY) minY = y
              if (y > maxY) maxY = y
            }
          }
        }

        if (maxX < minX || maxY < minY) {
          finish(null)
          return
        }

        const pad = Math.max(2, Math.round(Math.max(width, height) * 0.008))
        const sx = Math.max(0, minX - pad)
        const sy = Math.max(0, minY - pad)
        const ex = Math.min(width, maxX + 1 + pad)
        const ey = Math.min(height, maxY + 1 + pad)
        const sw = ex - sx
        const sh = ey - sy
        const scale = Math.min(1, MAX_OUTPUT_EDGE / Math.max(sw, sh))
        const outW = Math.max(1, Math.round(sw * scale))
        const outH = Math.max(1, Math.round(sh * scale))

        const out = document.createElement('canvas')
        out.width = outW
        out.height = outH
        const outContext = out.getContext('2d')
        if (!outContext) {
          finish(null)
          return
        }
        outContext.drawImage(image, sx, sy, sw, sh, 0, 0, outW, outH)
        out.toBlob((blob) => {
          if (!blob) {
            finish(null)
            return
          }
          finish(URL.createObjectURL(blob))
        }, 'image/png')
      } catch {
        finish(null)
      }
    }

    image.src = src
  })

  pendingCache.set(src, task)
  return task
}
