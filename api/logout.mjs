import { clearSessionCookieHeader } from '../server/auth.mjs'
import { isSameOriginRequest } from '../server/security.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  try {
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

    response.setHeader('Set-Cookie', clearSessionCookieHeader())
    response.status(200).json({ ok: true })
  } catch (error) {
    console.error('[api/logout] request failed', error)
    response.status(500).json({ error: 'Internal server error' })
  }
}
