import { IMAGE_STORE_NAME, openAurelleDb } from './indexedDb'

const API_IMAGE_RE = /^\/api\/images\/([a-f0-9]{16,64})$/

interface CachedImageRecord {
  id: string
  mime: string
  blob: Blob
  cachedAt: number
}

const objectUrlByHash = new Map<string, string>()
const inFlightCacheWrites = new Map<string, Promise<void>>()

export function extractApiImageHash(src: string | null | undefined): string | null {
  if (!src) return null
  const match = API_IMAGE_RE.exec(src.trim())
  return match ? match[1] : null
}

/**
 * Reads a cached image blob from IndexedDB and returns a stable browser
 * Object URL for offline rendering.
 */
export async function getOfflineImageObjectUrl(src: string): Promise<string | null> {
  const hash = extractApiImageHash(src)
  if (!hash) return null

  const existingUrl = objectUrlByHash.get(hash)
  if (existingUrl) return existingUrl

  try {
    const db = await openAurelleDb()
    const record = await new Promise<CachedImageRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE_NAME, 'readonly')
      const req = tx.objectStore(IMAGE_STORE_NAME).get(hash)
      tx.oncomplete = () => resolve(req.result as CachedImageRecord | undefined)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
    db.close()

    if (!record?.blob) return null
    const objectUrl = URL.createObjectURL(record.blob)
    objectUrlByHash.set(hash, objectUrl)
    return objectUrl
  } catch {
    return null
  }
}

export async function putOfflineImageBlob(hash: string, blob: Blob): Promise<void> {
  try {
    const db = await openAurelleDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE_NAME, 'readwrite')
      tx.objectStore(IMAGE_STORE_NAME).put({
        id: hash,
        mime: blob.type || 'image/webp',
        blob,
        cachedAt: Date.now(),
      } satisfies CachedImageRecord)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
    db.close()
  } catch {
    // Offline image caching is best-effort; ignore storage quota errors.
  }
}

async function hasOfflineImage(hash: string): Promise<boolean> {
  try {
    const db = await openAurelleDb()
    const count = await new Promise<number>((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE_NAME, 'readonly')
      const req = tx.objectStore(IMAGE_STORE_NAME).count(hash)
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
    db.close()
    return count > 0
  } catch {
    return false
  }
}

/**
 * Persists an `/api/images/:hash` asset into IndexedDB after the browser has
 * fetched it (uses `force-cache` so it reads from the HTTP immutable cache
 * rather than hitting Neon again).
 */
export function cacheImageOffline(src: string): Promise<void> {
  const hash = extractApiImageHash(src)
  if (!hash) return Promise.resolve()

  const pending = inFlightCacheWrites.get(hash)
  if (pending) return pending

  const task = (async () => {
    if (await hasOfflineImage(hash)) return
    const response = await fetch(src, { cache: 'force-cache' })
    if (!response.ok) return
    const blob = await response.blob()
    if (blob.size > 0) {
      await putOfflineImageBlob(hash, blob)
    }
  })()
    .catch(() => {})
    .finally(() => {
      inFlightCacheWrites.delete(hash)
    })

  inFlightCacheWrites.set(hash, task)
  return task
}

/**
 * Warms the IndexedDB image cache in small idle batches for a list of image
 * URLs (wardrobe items, material textures, etc.) so offline mode works even
 * for photos that haven't scrolled into view yet.
 */
export function warmOfflineImageCache(urls: Iterable<string>): () => void {
  const queue = Array.from(
    new Set(
      Array.from(urls).filter((url) => extractApiImageHash(url) !== null),
    ),
  )
  if (queue.length === 0 || typeof window === 'undefined') return () => {}

  let cancelled = false
  let index = 0

  const pump = async () => {
    while (!cancelled && index < queue.length) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return
      const batch = queue.slice(index, index + 4)
      index += 4
      await Promise.all(batch.map((url) => cacheImageOffline(url)))
      await new Promise((resolve) => window.setTimeout(resolve, 120))
    }
  }

  const timer = window.setTimeout(() => {
    void pump()
  }, 1500)

  return () => {
    cancelled = true
    window.clearTimeout(timer)
  }
}
