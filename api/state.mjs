import { getNeonStore, parseStateWriteBody, readJsonBody } from '../server/neon.mjs'
import { isAuthenticated } from '../server/auth.mjs'
import { isSameOriginRequest } from '../server/security.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (request.method === 'OPTIONS') {
    response.status(204).end()
    return
  }

  if (
    (request.method === 'PUT' || request.method === 'POST') &&
    !isSameOriginRequest(request)
  ) {
    response.status(403).json({ error: 'Forbidden' })
    return
  }

  if (!isAuthenticated(request)) {
    response.status(401).json({ error: 'Unauthorized' })
    return
  }

  try {
    const store = await getNeonStore()

    if (request.method === 'GET') {
      const current = await store.readState()
      response.status(200).json(
        current ?? {
          state: null,
          revision: 0,
          updatedAt: null,
          backend: 'neon',
        },
      )
      return
    }

    if (request.method === 'PUT' || request.method === 'POST') {
      const body = await readJsonBody(request)
      const parsed = parseStateWriteBody(body)
      if (!parsed) {
        response.status(400).json({ error: 'Body does not look like wardrobe state.' })
        return
      }

      const result = await store.writeState(parsed.state, {
        expectedRevision: parsed.expectedRevision,
      })
      if (result.conflict) {
        response.status(409).json({
          error: 'State revision conflict',
          revision: result.revision,
          updatedAt: result.updatedAt,
          backend: 'neon',
        })
        return
      }
      response.status(200).json(result)
      return
    }

    response.setHeader('Allow', 'GET, PUT, POST, OPTIONS')
    response.status(405).json({ error: 'Method not allowed' })
  } catch (error) {
    console.error('[api/state] request failed', error)
    response.status(500).json({ error: 'Internal server error' })
  }
}
