import { clearSessionCookieHeader } from '../server/auth.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Access-Control-Allow-Origin', '*')

  if (request.method === 'OPTIONS') {
    response.status(204).end()
    return
  }

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST, OPTIONS')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  response.setHeader('Set-Cookie', clearSessionCookieHeader())
  response.status(200).json({ ok: true })
}
