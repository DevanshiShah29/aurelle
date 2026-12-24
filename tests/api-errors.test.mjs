import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

const { createSessionToken } = await import('../server/auth.mjs')
const { default: healthHandler } = await import('../api/health.mjs')
const { default: stateHandler } = await import('../api/state.mjs')
const { default: loginHandler } = await import('../api/login.mjs')
const { default: historyHandler } = await import('../api/history.mjs')

const ENV_KEYS = [
  'NODE_ENV',
  'DATABASE_URL',
  'AURELLE_USERNAME',
  'AURELLE_PASSWORD',
  'AURELLE_SESSION_SECRET',
]

async function withEnv(overrides, fn) {
  const saved = {}
  for (const key of ENV_KEYS) saved[key] = process.env[key]
  for (const key of ENV_KEYS) delete process.env[key]
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  try {
    return await fn()
  } finally {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key]
      else process.env[key] = saved[key]
    }
  }
}

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    headersSent: false,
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
    send(payload) {
      this.body = payload
      return this
    },
    end() {
      return this
    },
  }
}

async function captureErrors(fn) {
  const original = console.error
  const logs = []
  console.error = (...args) => logs.push(args)
  try {
    await fn()
  } finally {
    console.error = original
  }
  return logs
}

describe('generic API 500 handling', () => {
  it('health hides storage errors and logs details server-side', async () => {
    await withEnv({}, async () => {
      const response = createResponse()
      const logs = await captureErrors(() =>
        healthHandler({ method: 'GET', headers: {} }, response),
      )

      assert.equal(response.statusCode, 500)
      assert.deepEqual(response.body, { ok: false, error: 'Internal server error' })
      assert.equal(response.headers['cache-control'], 'no-store')
      assert.ok(logs.length > 0)
      assert.ok(!JSON.stringify(response.body).includes('DATABASE_URL'))
    })
  })

  it('authenticated state errors return a generic 500 without leaking details', async () => {
    await withEnv({}, async () => {
      const token = createSessionToken()
      const response = createResponse()
      const logs = await captureErrors(() =>
        stateHandler(
          { method: 'GET', headers: { cookie: `aurelle_session=${token}` } },
          response,
        ),
      )

      assert.equal(response.statusCode, 500)
      assert.deepEqual(response.body, { error: 'Internal server error' })
      assert.ok(logs.length > 0)
      assert.ok(!JSON.stringify(response.body).includes('DATABASE_URL'))
    })
  })

  it('login configuration failures return a generic 500 for the existing shape', async () => {
    await withEnv({ NODE_ENV: 'production' }, async () => {
      const response = createResponse()
      const logs = await captureErrors(() =>
        loginHandler(
          {
            method: 'POST',
            headers: {},
            body: { username: 'owner', password: 'passphrase' },
          },
          response,
        ),
      )

      assert.equal(response.statusCode, 500)
      assert.deepEqual(response.body, { ok: false, error: 'Internal server error' })
      assert.ok(logs.length > 0)
      assert.ok(!JSON.stringify(response.body).includes('AURELLE_'))
    })
  })
})

describe('intentional 4xx responses remain intact', () => {
  it('preserves unauthorized and method-not-allowed contracts', async () => {
    await withEnv({}, async () => {
      const unauthorized = createResponse()
      await stateHandler({ method: 'GET', headers: {} }, unauthorized)
      assert.equal(unauthorized.statusCode, 401)
      assert.deepEqual(unauthorized.body, { error: 'Unauthorized' })

      const methodNotAllowed = createResponse()
      await historyHandler({ method: 'DELETE', headers: {} }, methodNotAllowed)
      assert.equal(methodNotAllowed.statusCode, 405)
      assert.equal(methodNotAllowed.headers.allow, 'GET')
      assert.deepEqual(methodNotAllowed.body, { error: 'Method not allowed' })
    })
  })
})
