import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

const {
  clearSessionCookieHeader,
  createSessionToken,
  ensureAuthConfig,
  ensureSessionSecret,
  sessionCookieHeader,
  verifyCredentials,
  verifySessionToken,
} = await import('../server/auth.mjs')

const ENV_KEYS = [
  'NODE_ENV',
  'AURELLE_USERNAME',
  'AURELLE_PASSWORD',
  'AURELLE_SESSION_SECRET',
  'AURELLE_INSECURE_COOKIE',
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

describe('credential configuration', () => {
  it('fails closed in production when credentials are missing', async () => {
    await withEnv({ NODE_ENV: 'production' }, () => {
      assert.throws(() => ensureAuthConfig(), /required in production/)
      assert.throws(() => verifyCredentials('user', 'pass'), /required in production/)
    })
  })

  it('rejects partial credential configuration in every environment', async () => {
    for (const env of [{}, { NODE_ENV: 'production' }]) {
      await withEnv({ ...env, AURELLE_USERNAME: 'only-user' }, () => {
        assert.throws(() => ensureAuthConfig(), /must be set together/)
        assert.throws(() => verifyCredentials('only-user', 'pass'), /must be set together/)
        assert.throws(() => verifyCredentials('', ''), /must be set together/)
      })
      await withEnv({ ...env, AURELLE_PASSWORD: 'only-pass' }, () => {
        assert.throws(() => ensureAuthConfig(), /must be set together/)
        assert.throws(() => verifyCredentials('user', 'only-pass'), /must be set together/)
      })
    }
  })

  it('uses configured credentials in production and does not short-circuit the username comparison', async () => {
    await withEnv(
      {
        NODE_ENV: 'production',
        AURELLE_USERNAME: 'owner',
        AURELLE_PASSWORD: 'correct horse battery staple',
      },
      () => {
        assert.doesNotThrow(() => ensureAuthConfig())
        assert.equal(verifyCredentials('owner', 'correct horse battery staple'), true)
        assert.equal(verifyCredentials('someone-else', 'correct horse battery staple'), false)
        assert.equal(verifyCredentials('owner', 'wrong password'), false)
        assert.equal(verifyCredentials('', ''), false)
      },
    )
  })

  it('allows the built-in development fallback only when neither credential is set', async () => {
    await withEnv({}, () => {
      assert.doesNotThrow(() => ensureAuthConfig())
      assert.equal(verifyCredentials('wrong', 'wrong'), false)
    })
  })
})

describe('session secret configuration', () => {
  it('requires a strong secret in production', async () => {
    await withEnv({ NODE_ENV: 'production' }, () => {
      assert.throws(() => ensureSessionSecret(), /required in production/)
    })
    await withEnv(
      { NODE_ENV: 'production', AURELLE_SESSION_SECRET: 'x'.repeat(31) },
      () => {
        assert.throws(() => ensureSessionSecret(), /at least 32 characters/)
      },
    )
    await withEnv(
      { NODE_ENV: 'production', AURELLE_SESSION_SECRET: 'x'.repeat(32) },
      () => {
        assert.doesNotThrow(() => ensureSessionSecret())
        const token = createSessionToken()
        assert.equal(verifySessionToken(token), true)
      },
    )
  })

  it('generates a development secret when none is configured', async () => {
    await withEnv({}, () => {
      assert.doesNotThrow(() => ensureSessionSecret())
      const token = createSessionToken()
      assert.equal(verifySessionToken(token), true)
    })
  })
})

describe('cookie security flags', () => {
  it('always marks cookies Secure in production, even with the insecure override', async () => {
    for (const override of [undefined, '1']) {
      await withEnv(
        { NODE_ENV: 'production', AURELLE_INSECURE_COOKIE: override },
        () => {
          assert.match(sessionCookieHeader('token'), /;\s*Secure(?:;|$)/)
          assert.match(clearSessionCookieHeader(), /;\s*Secure(?:;|$)/)
        },
      )
    }
  })

  it('honours the insecure-cookie override only outside production', async () => {
    await withEnv({ AURELLE_INSECURE_COOKIE: '1' }, () => {
      assert.doesNotMatch(sessionCookieHeader('token'), /;\s*Secure(?:;|$)/)
      assert.doesNotMatch(clearSessionCookieHeader(), /;\s*Secure(?:;|$)/)
    })
    await withEnv({}, () => {
      assert.match(sessionCookieHeader('token'), /;\s*Secure(?:;|$)/)
      assert.match(clearSessionCookieHeader(), /;\s*Secure(?:;|$)/)
    })
  })
})
