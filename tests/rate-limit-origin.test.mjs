import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

const {
  checkLoginAllowed,
  loginKey,
  recordLoginFailure,
  recordLoginSuccess,
} = await import('../server/auth.mjs')
const { isSameOriginRequest } = await import('../server/security.mjs')
const { default: loginHandler } = await import('../api/login.mjs')
const { default: logoutHandler } = await import('../api/logout.mjs')
const { default: stateHandler } = await import('../api/state.mjs')
const { default: landingHandler } = await import('../api/landing/index.mjs')
const { default: landingUploadHandler } = await import('../api/landing/upload.mjs')

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value
    },
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    },
    end() {
      return this
    },
  }
}

async function withEnv(overrides, fn) {
  const keys = [
    'NODE_ENV',
    'VERCEL',
    'VERCEL_ENV',
    'AURELLE_USERNAME',
    'AURELLE_PASSWORD',
    'AURELLE_SESSION_SECRET',
  ]
  const saved = {}
  for (const key of keys) saved[key] = process.env[key]
  for (const key of keys) delete process.env[key]
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  try {
    return await fn()
  } finally {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key]
      else process.env[key] = saved[key]
    }
  }
}

function withNow(start, fn) {
  const original = Date.now
  let now = start
  Date.now = () => now
  try {
    return fn({
      advance(ms) {
        now += ms
      },
    })
  } finally {
    Date.now = original
  }
}

describe('trusted proxy client IP handling', () => {
  it('ignores forwarded headers outside Vercel and uses the socket address', async () => {
    await withEnv({}, () => {
      const request = {
        headers: {
          'x-forwarded-for': '203.0.113.9',
          'x-vercel-forwarded-for': '198.51.100.7',
          'x-real-ip': '192.0.2.5',
        },
        socket: { remoteAddress: '127.0.0.1' },
      }
      assert.equal(loginKey(request, 'Owner'), '127.0.0.1|owner')
    })
  })

  it('uses Vercel edge headers only when running on Vercel', async () => {
    await withEnv({ VERCEL: '1' }, () => {
      const request = {
        headers: {
          'x-vercel-forwarded-for': '198.51.100.7, 10.0.0.1',
          'x-forwarded-for': '203.0.113.9',
          'x-real-ip': '192.0.2.5',
        },
        socket: { remoteAddress: '127.0.0.1' },
      }
      assert.equal(loginKey(request, 'Owner'), '198.51.100.7|owner')

      const forwardedOnly = {
        headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' },
        socket: { remoteAddress: '127.0.0.1' },
      }
      assert.equal(loginKey(forwardedOnly, 'Owner'), '203.0.113.9|owner')

      const realIpOnly = {
        headers: { 'x-real-ip': '192.0.2.5' },
        socket: { remoteAddress: '127.0.0.1' },
      }
      assert.equal(loginKey(realIpOnly, 'Owner'), '192.0.2.5|owner')
    })
  })
})

describe('login rate-limit pruning', () => {
  it('expires stale unlocked failure counts after the TTL', () => {
    const key = `stale-${Date.now()}-${Math.random()}`
    withNow(1_000_000, ({ advance }) => {
      for (let i = 0; i < 9; i += 1) recordLoginFailure(key)
      assert.equal(checkLoginAllowed(key).allowed, true)

      advance(15 * 60 * 1000 + 1)
      assert.equal(checkLoginAllowed(key).allowed, true)

      // The stale count must have been discarded, so one new failure is count 1.
      recordLoginFailure(key)
      for (let i = 0; i < 8; i += 1) recordLoginFailure(key)
      assert.equal(checkLoginAllowed(key).allowed, true)
      recordLoginFailure(key)
      assert.equal(checkLoginAllowed(key).allowed, false)
    })
  })

  it('clears expired locks and starts a fresh failure count afterwards', () => {
    const key = `lock-${Date.now()}-${Math.random()}`
    withNow(2_000_000, ({ advance }) => {
      for (let i = 0; i < 10; i += 1) recordLoginFailure(key)
      const locked = checkLoginAllowed(key)
      assert.equal(locked.allowed, false)
      assert.ok(locked.retryAfterSec > 0)

      advance(15 * 60 * 1000 + 1)
      assert.equal(checkLoginAllowed(key).allowed, true)
      recordLoginFailure(key)
      assert.equal(checkLoginAllowed(key).allowed, true)
    })
  })

  it('clears failures on successful login', () => {
    const key = `success-${Date.now()}-${Math.random()}`
    withNow(3_000_000, () => {
      for (let i = 0; i < 9; i += 1) recordLoginFailure(key)
      recordLoginSuccess(key)
      recordLoginFailure(key)
      assert.equal(checkLoginAllowed(key).allowed, true)
    })
  })
})

describe('same-origin Origin validation', () => {
  it('allows missing or matching origins and rejects cross-origin values', () => {
    assert.equal(isSameOriginRequest({ headers: {} }), true)
    assert.equal(
      isSameOriginRequest({
        headers: { host: 'localhost:4173', origin: 'http://localhost:4173' },
      }),
      true,
    )
    assert.equal(
      isSameOriginRequest({
        headers: {
          host: 'aurelle.example',
          'x-forwarded-proto': 'https',
          origin: 'https://aurelle.example',
        },
      }),
      true,
    )
    assert.equal(
      isSameOriginRequest({
        headers: { host: 'aurelle.example', origin: 'https://evil.example' },
      }),
      false,
    )
    assert.equal(
      isSameOriginRequest({
        headers: { host: 'aurelle.example', origin: 'null' },
      }),
      false,
    )
    assert.equal(
      isSameOriginRequest({
        headers: {
          host: 'aurelle.example',
          'x-forwarded-proto': 'https',
          origin: 'http://aurelle.example',
        },
      }),
      false,
    )
  })

  it('rejects cross-origin mutations on all state-changing API handlers', async () => {
    await withEnv({}, async () => {
      const evil = {
        method: 'POST',
        headers: { host: 'localhost:4173', origin: 'https://evil.example' },
        body: {},
      }
      for (const [handler, request] of [
        [loginHandler, evil],
        [logoutHandler, evil],
        [stateHandler, { ...evil, method: 'PUT' }],
        [landingHandler, { ...evil, method: 'PUT' }],
        [landingUploadHandler, evil],
      ]) {
        const response = createResponse()
        await handler(request, response)
        assert.equal(response.statusCode, 403)
        assert.deepEqual(response.body, { error: 'Forbidden' })
      }
    })
  })

  it('allows a legitimate same-origin login request through to credential checking', async () => {
    await withEnv({}, async () => {
      const response = createResponse()
      await loginHandler(
        {
          method: 'POST',
          headers: { host: 'localhost:4173', origin: 'http://localhost:4173' },
          body: { username: 'wrong', password: 'wrong' },
        },
        response,
      )
      assert.equal(response.statusCode, 401)
      assert.deepEqual(response.body, { ok: false, error: 'Incorrect username or password.' })
    })
  })
})
