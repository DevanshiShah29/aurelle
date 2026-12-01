import { getNeonStore, isAppState, readJsonBody } from '../server/neon.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS')
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (request.method === 'OPTIONS') {
    response.status(204).end()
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
      if (!isAppState(body)) {
        response.status(400).json({ error: 'Body does not look like wardrobe state.' })
        return
      }

      const result = await store.writeState(body)
      response.status(200).json(result)
      return
    }

    response.setHeader('Allow', 'GET, PUT, POST, OPTIONS')
    response.status(405).json({ error: 'Method not allowed' })
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : 'Neon storage error',
    })
  }
}
