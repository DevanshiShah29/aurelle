import {
  checkLoginAllowed,
  createSessionToken,
  ensureAuthConfig,
  ensureSessionSecret,
  loginKey,
  recordLoginFailure,
  recordLoginSuccess,
  sessionCookieHeader,
  verifyCredentials,
} from '../server/auth.mjs'
import { readJsonBody } from '../server/neon.mjs'
import { isSameOriginRequest } from '../server/security.mjs'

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

  try {
    ensureAuthConfig()
    ensureSessionSecret()

    const body = await readJsonBody(request)
    const username = typeof body?.username === 'string' ? body.username : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    const key = loginKey(request, username)
    const attempt = checkLoginAllowed(key)
    if (!attempt.allowed) {
      response.setHeader('Retry-After', String(attempt.retryAfterSec))
      response.status(429).json({
        ok: false,
        error: `Too many attempts. Try again in about ${attempt.retryAfterSec}s.`,
      })
      return
    }

    if (!verifyCredentials(username, password)) {
      recordLoginFailure(key)
      response.status(401).json({ ok: false, error: 'Incorrect username or password.' })
      return
    }
    recordLoginSuccess(key)

    response.setHeader('Set-Cookie', sessionCookieHeader(createSessionToken()))
    response.status(200).json({ ok: true })
  } catch (error) {
    console.error('[api/login] request failed', error)
    response.status(500).json({ ok: false, error: 'Internal server error' })
  }
}
