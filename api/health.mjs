import { getNeonStore } from '../server/neon.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  try {
    const store = await getNeonStore()
    await store.readRevision()
    response.status(200).json({ ok: true })
  } catch (error) {
    console.error('[api/health] request failed', error)
    response.status(500).json({ ok: false, error: 'Internal server error' })
  }
}
