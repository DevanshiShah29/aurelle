import { getNeonStore } from '../../server/neon.mjs'
import { isAuthenticated } from '../../server/auth.mjs'

const CACHE_CONTROL = 'public, max-age=31536000, immutable'

export default async function handler(request, response) {
  response.setHeader('X-Content-Type-Options', 'nosniff')

  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!isAuthenticated(request)) {
    response.status(401).json({ error: 'Unauthorized' })
    return
  }

  const id = Array.isArray(request.query?.id) ? request.query.id[0] : request.query?.id
  if (typeof id !== 'string' || !/^[a-f0-9]{16,64}$/.test(id)) {
    response.status(400).json({ error: 'Invalid image id' })
    return
  }

  // Image bytes are content-addressed and immutable, so a matching ETag can
  // be answered with 304 without touching the database at all.
  const etag = `"${id}"`
  if (request.headers['if-none-match'] === etag) {
    response.setHeader('ETag', etag)
    response.setHeader('Cache-Control', CACHE_CONTROL)
    response.status(304).end()
    return
  }

  try {
    const store = await getNeonStore()
    const image = await store.readImage(id)
    if (!image) {
      response.status(404).json({ error: 'Image not found' })
      return
    }

    response.setHeader('ETag', etag)
    response.setHeader('Cache-Control', CACHE_CONTROL)
    response.setHeader('Content-Type', image.mime)
    response.status(200).send(Buffer.from(image.bytes))
  } catch (error) {
    console.error('[api/images/:id] request failed', error)
    response.status(500).json({ error: 'Internal server error' })
  }
}
