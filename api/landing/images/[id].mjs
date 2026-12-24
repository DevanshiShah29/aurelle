import { getNeonStore } from '../../../server/neon.mjs'
import { LANDING_IMAGE_CACHE_CONTROL } from '../../../server/landing.mjs'

export default async function handler(request, response) {
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('X-Content-Type-Options', 'nosniff')

  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  const id = Array.isArray(request.query?.id) ? request.query.id[0] : request.query?.id
  if (typeof id !== 'string' || !/^[a-f0-9]{16,64}$/.test(id)) {
    response.status(400).json({ error: 'Invalid image id' })
    return
  }

  // Landing images are content-addressed and immutable, so a matching ETag is
  // answered without touching the database.
  const etag = `"landing-${id}"`
  if (request.headers['if-none-match'] === etag) {
    response.setHeader('ETag', etag)
    response.setHeader('Cache-Control', LANDING_IMAGE_CACHE_CONTROL)
    response.status(304).end()
    return
  }

  try {
    const store = await getNeonStore()
    const image = await store.readLandingImage(id)
    if (!image) {
      response.status(404).json({ error: 'Image not found' })
      return
    }

    response.setHeader('ETag', etag)
    response.setHeader('Cache-Control', LANDING_IMAGE_CACHE_CONTROL)
    response.setHeader('Content-Type', image.mime)
    response.status(200).send(Buffer.from(image.bytes))
  } catch (error) {
    console.error('[api/landing/images/:id] request failed', error)
    response.status(500).json({ error: 'Internal server error' })
  }
}
