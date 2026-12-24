import {
  createSessionToken,
  isAuthenticated,
  sessionCookieHeader,
} from '../server/auth.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  try {
    if (isAuthenticated(request)) {
      // Slide the session window on each heartbeat so idle expiry is enforced
      // from the moment of last activity, not first login.
      response.setHeader('Set-Cookie', sessionCookieHeader(createSessionToken()))
      response.status(200).json({ authenticated: true })
      return
    }

    response.status(200).json({ authenticated: false })
  } catch (error) {
    console.error('[api/session] request failed', error)
    response.status(500).json({ error: 'Internal server error' })
  }
}
