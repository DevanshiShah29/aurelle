import { getNeonStore, readJsonBody } from '../../server/neon.mjs'
import { isAuthenticated } from '../../server/auth.mjs'
import { isSameOriginRequest } from '../../server/security.mjs'
import {
  MAX_LANDING_CONTENT_BYTES,
  landingContentBytes,
  parseLandingWriteBody,
} from '../../server/landing.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (request.method === 'OPTIONS') {
    response.status(204).end()
    return
  }

  if (request.method !== 'GET' && request.method !== 'PUT' && request.method !== 'POST') {
    response.setHeader('Allow', 'GET, PUT, POST, OPTIONS')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (request.method !== 'GET' && !isSameOriginRequest(request)) {
    response.status(403).json({ error: 'Forbidden' })
    return
  }

  try {
    if (request.method === 'GET') {
      const store = await getNeonStore()
      const current = await store.readLanding()
      response.status(200).json({
        content: current?.content ?? null,
        revision: current?.revision ?? 0,
        updatedAt: current?.updatedAt ?? null,
        backend: 'neon',
      })
      return
    }

    if (!isAuthenticated(request)) {
      response.status(401).json({ error: 'Unauthorized' })
      return
    }

    const body = await readJsonBody(request)
    const parsed = parseLandingWriteBody(body)
    if (!parsed) {
      response.status(400).json({ error: 'Body does not look like landing page content.' })
      return
    }
    if (landingContentBytes(parsed.content) > MAX_LANDING_CONTENT_BYTES) {
      response.status(413).json({ error: 'Landing page content is too large.' })
      return
    }

    const store = await getNeonStore()
    const result = await store.writeLanding(parsed.content, {
      expectedRevision: parsed.expectedRevision,
    })
    if (result.conflict) {
      response.status(409).json({
        error: 'Landing page revision conflict',
        revision: result.revision,
        updatedAt: result.updatedAt,
        backend: 'neon',
      })
      return
    }
    response.status(200).json(result)
  } catch (error) {
    console.error('[api/landing] request failed', error)
    response.status(500).json({ error: 'Internal server error' })
  }
}
