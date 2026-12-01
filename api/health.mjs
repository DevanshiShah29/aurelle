import { getNeonStore } from '../server/neon.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Access-Control-Allow-Origin', '*')

  try {
    const store = await getNeonStore()
    const revision = await store.readRevision()
    response.status(200).json({
      ok: true,
      backend: 'neon',
      db: 'neon-postgres',
      hasState: Boolean(revision),
      revision: revision?.revision ?? 0,
    })
  } catch (error) {
    response.status(500).json({
      ok: false,
      backend: 'neon',
      error: error instanceof Error ? error.message : 'Neon is unavailable',
    })
  }
}
