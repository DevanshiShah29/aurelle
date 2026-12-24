import { getNeonStore } from '../../server/neon.mjs'
import { isAuthenticated } from '../../server/auth.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!isAuthenticated(request)) {
    response.status(401).json({ error: 'Unauthorized' })
    return
  }

  const rawKind = Array.isArray(request.query?.kind) ? request.query.kind[0] : request.query?.kind
  const kind = typeof rawKind === 'string' && rawKind.trim() ? rawKind.trim() : undefined

  try {
    const store = await getNeonStore()
    const images = await store.listImages(kind)
    response.status(200).json({ count: images.length, images })
  } catch (error) {
    console.error('[api/images] request failed', error)
    response.status(500).json({ error: 'Internal server error' })
  }
}
