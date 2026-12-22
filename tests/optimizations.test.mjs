import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { describe, it } from 'node:test'

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context)
    } catch (error) {
      if (
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        !/\.[a-z0-9]+$/i.test(specifier)
      ) {
        return nextResolve(`${specifier}.ts`, context)
      }
      throw error
    }
  },
})

const { createImageCache } = await import('../server/neon.mjs')
const { createInitialState } = await import('../src/data/initialTrip.ts')
const { flushStateOnExit, queueStateSave, subscribeToServerState } = await import(
  '../src/lib/storage.ts'
)

describe('content-addressed image cache', () => {
  it('evicts least-recently-used entries and never caches oversized images', () => {
    const cache = createImageCache(4)
    const a = { id: 'a', mime: 'image/webp', bytes: Buffer.alloc(2, 1) }
    const b = { id: 'b', mime: 'image/webp', bytes: Buffer.alloc(2, 2) }
    const c = { id: 'c', mime: 'image/webp', bytes: Buffer.alloc(2, 3) }

    cache.set('a', a)
    cache.set('b', b)
    assert.equal(cache.get('a'), a) // touch a, so b is now oldest
    cache.set('c', c)

    assert.equal(cache.get('a'), a)
    assert.equal(cache.get('c'), c)
    assert.equal(cache.get('b'), null) // evicted to stay under 4 bytes

    const huge = { id: 'huge', mime: 'image/webp', bytes: Buffer.alloc(7, 4) }
    cache.set('huge', huge)
    assert.equal(cache.get('huge'), null)
    assert.equal(cache.get('a'), a)
    assert.equal(cache.get('c'), c)
  })

  it('replaces an existing entry without leaking its size budget', () => {
    const cache = createImageCache(6)
    const first = { id: 'a', mime: 'image/webp', bytes: Buffer.alloc(3, 1) }
    const second = { id: 'a', mime: 'image/webp', bytes: Buffer.alloc(3, 2) }
    const other = { id: 'b', mime: 'image/webp', bytes: Buffer.alloc(3, 3) }

    cache.set('a', first)
    cache.set('a', second)
    cache.set('b', other)

    assert.equal(cache.get('a'), second)
    assert.equal(cache.get('b'), other)
  })
})

function installBrowserEnv() {
  const original = {
    window: globalThis.window,
    document: globalThis.document,
    EventSource: globalThis.EventSource,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    fetch: globalThis.fetch,
  }

  globalThis.window = {
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  }

  const docListeners = new Map()
  globalThis.document = {
    visibilityState: 'visible',
    addEventListener(type, listener) {
      if (!docListeners.has(type)) docListeners.set(type, new Set())
      docListeners.get(type).add(listener)
    },
    removeEventListener(type, listener) {
      docListeners.get(type)?.delete(listener)
    },
    dispatch(type) {
      for (const listener of docListeners.get(type) ?? []) listener()
    },
    getListenerCount(type) {
      return docListeners.get(type)?.size ?? 0
    },
  }

  return {
    document: globalThis.document,
    restore() {
      if (original.window === undefined) delete globalThis.window
      else globalThis.window = original.window
      if (original.document === undefined) delete globalThis.document
      else globalThis.document = original.document
      if (original.EventSource === undefined) delete globalThis.EventSource
      else globalThis.EventSource = original.EventSource
      if (original.fetch === undefined) delete globalThis.fetch
      else globalThis.fetch = original.fetch
      if (original.navigator) Object.defineProperty(globalThis, 'navigator', original.navigator)
      else delete globalThis.navigator
    },
  }
}

describe('debounced state saves', () => {
  it('coalesces rapid edits into one write with the latest state', async () => {
    const env = installBrowserEnv()
    const initial = createInitialState()
    const first = { ...initial, activeTripId: 'trip-first' }
    const second = { ...initial, activeTripId: 'trip-second' }
    const requests = []

    globalThis.fetch = async (url, init = {}) => {
      requests.push({ url, body: init.body ? JSON.parse(init.body) : null })
      return {
        ok: true,
        status: 200,
        json: async () => ({
          revision: 10,
          updatedAt: new Date().toISOString(),
          backend: 'neon',
          bytes: 100,
        }),
      }
    }

    try {
      const p1 = queueStateSave(first)
      const p2 = queueStateSave(second)

      assert.equal(requests.length, 0, 'no immediate write before debounce')
      await new Promise((resolve) => setTimeout(resolve, 60))
      assert.equal(requests.length, 0, 'still debouncing')

      const [r1, r2] = await Promise.all([p1, p2])
      assert.equal(requests.length, 1, 'both edits collapsed into one PUT')
      assert.equal(requests[0].url, '/api/state')
      assert.equal(requests[0].body.state.activeTripId, 'trip-second')
      assert.equal(r1.state.activeTripId, 'trip-second')
      assert.equal(r2.state.activeTripId, 'trip-second')
    } finally {
      env.restore()
    }
  })

  it('flushes the latest pending state via beacon on exit and resolves waiters', async () => {
    const env = installBrowserEnv()
    const initial = createInitialState()
    const first = { ...initial, activeTripId: 'exit-first' }
    const second = { ...initial, activeTripId: 'exit-second' }
    const requests = []
    const beacons = []

    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        sendBeacon(url, body) {
          beacons.push({ url, body })
          return true
        },
      },
    })
    globalThis.fetch = async (url, init = {}) => {
      requests.push({ url, body: init.body ? JSON.parse(init.body) : null })
      return {
        ok: true,
        status: 200,
        json: async () => ({ revision: 20, updatedAt: new Date().toISOString(), backend: 'neon' }),
      }
    }

    try {
      const p1 = queueStateSave(first)
      const p2 = queueStateSave(second)
      flushStateOnExit()

      const [r1, r2] = await Promise.all([p1, p2])
      assert.equal(r1.state.activeTripId, 'exit-second')
      assert.equal(r2.state.activeTripId, 'exit-second')
      assert.equal(beacons.length, 1, 'beacon carries the pending state')
      assert.equal(beacons[0].url, '/api/state')

      // Wait past the debounce window: the queued timer must have been cancelled.
      await new Promise((resolve) => setTimeout(resolve, 320))
      assert.equal(requests.length, 0, 'exit flush cancels the network save timer')
    } finally {
      env.restore()
    }
  })
})

describe('SSE visibility handling', () => {
  it('disconnects while hidden and catches up missed revisions on return', async () => {
    const env = installBrowserEnv()
    const initial = createInitialState()
    const sources = []

    class FakeEventSource {
      constructor(url) {
        this.url = url
        this.listeners = new Map()
        this.closed = false
        sources.push(this)
      }
      addEventListener(type, listener) {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set())
        this.listeners.get(type).add(listener)
      }
      close() {
        this.closed = true
      }
      emit(type, payload) {
        for (const listener of this.listeners.get(type) ?? []) {
          listener({ data: JSON.stringify(payload) })
        }
      }
    }
    globalThis.EventSource = FakeEventSource

    const stateFetches = []
    globalThis.fetch = async (url) => {
      assert.equal(url, '/api/state')
      stateFetches.push(url)
      return {
        ok: true,
        status: 200,
        json: async () => ({
          state: initial,
          revision: 900001,
          updatedAt: new Date().toISOString(),
          backend: 'neon',
        }),
      }
    }

    let receivedState = null
    try {
      const unsubscribe = subscribeToServerState((state) => {
        receivedState = state
      })

      assert.equal(sources.length, 1)
      assert.equal(sources[0].url, '/api/events')

      globalThis.document.visibilityState = 'hidden'
      globalThis.document.dispatch('visibilitychange')
      assert.equal(sources[0].closed, true, 'stream closed while hidden')

      globalThis.document.visibilityState = 'visible'
      globalThis.document.dispatch('visibilitychange')
      assert.equal(sources.length, 2, 'fresh stream opened on return')

      // A revision advanced while hidden arrives on the new stream and must be fetched.
      sources[1].emit('state', { revision: 900001, updatedAt: new Date().toISOString() })
      await new Promise((resolve) => setTimeout(resolve, 30))

      assert.equal(stateFetches.length, 1, 'caught up with a full state read')
      assert.ok(receivedState, 'onState received the fetched state')
      assert.equal(receivedState.activeTripId, initial.activeTripId)

      unsubscribe()
      assert.equal(sources[1].closed, true)
      assert.equal(globalThis.document.getListenerCount('visibilitychange'), 0)
    } finally {
      env.restore()
    }
  })
})
