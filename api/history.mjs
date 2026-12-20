import { getNeonStore } from '../server/neon.mjs'
import { isAuthenticated } from '../server/auth.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Access-Control-Allow-Origin', '*')

  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!isAuthenticated(request)) {
    response.status(401).json({ error: 'Unauthorized' })
    return
  }

  try {
    const store = await getNeonStore()
    const requested = Number(request.query?.limit ?? 10) || 10
    const limit = Math.min(requested, 40)
    const history = await store.listHistory(limit)
    response.status(200).json({ backend: 'neon', history })
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : 'Neon storage error',
    })
  }
}
