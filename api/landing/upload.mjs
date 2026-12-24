import { getNeonStore, readJsonBody } from '../../server/neon.mjs'
import { isAuthenticated } from '../../server/auth.mjs'
import { isSameOriginRequest } from '../../server/security.mjs'
import { parseLandingUploadBody } from '../../server/landing.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (request.method === 'OPTIONS') {
    response.status(204).end()
    return
  }

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST, OPTIONS')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!isSameOriginRequest(request)) {
    response.status(403).json({ error: 'Forbidden' })
    return
  }

  if (!isAuthenticated(request)) {
    response.status(401).json({ error: 'Unauthorized' })
    return
  }

  try {
    const body = await readJsonBody(request)
    const parsed = parseLandingUploadBody(body)
    if (!parsed.ok) {
      response.status(400).json({ error: parsed.error })
      return
    }

    const store = await getNeonStore()
    const image = await store.saveLandingImage(parsed.image)
    response.status(200).json({ image })
  } catch (error) {
    console.error('[api/landing/upload] request failed', error)
    response.status(500).json({ error: 'Internal server error' })
  }
}
