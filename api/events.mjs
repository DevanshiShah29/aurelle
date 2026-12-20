import { getNeonStore } from '../server/neon.mjs'
import { isAuthenticated } from '../server/auth.mjs'

// Keep the stream short enough for a serverless invocation, then let
// EventSource reconnect. Local development uses the long-lived SSE server.
const STREAM_MS = 25_000
const POLL_MS = 3_000

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!isAuthenticated(request)) {
    response.status(401).json({ error: 'Unauthorized' })
    return
  }

  let store
  try {
    store = await getNeonStore()
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : 'Neon is unavailable',
    })
    return
  }

  response.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'X-Accel-Buffering': 'no',
  })
  response.write('retry: 3000\n\n')

  let lastRevision = 0
  let closed = false

  const stop = () => {
    if (closed) return
    closed = true
    clearInterval(timer)
    clearTimeout(lifetime)
    try {
      response.end()
    } catch {
      // Already closed.
    }
  }

  const push = async () => {
    if (closed) return
    try {
      const current = await store.readRevision()
      if (!current || current.revision <= lastRevision) return
      lastRevision = current.revision
      response.write(`event: state\ndata: ${JSON.stringify(current)}\n\n`)
    } catch {
      // The next poll retries.
    }
  }

  await push()
  const timer = setInterval(push, POLL_MS)
  const lifetime = setTimeout(stop, STREAM_MS)
  timer.unref?.()
  lifetime.unref?.()

  response.on('close', stop)
}
