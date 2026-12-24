import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

const {
  ALLOWED_IMAGE_MIME,
  hasValidWardrobeImages,
  isAllowedImageMime,
  parseDataUrl,
} = await import('../server/images.mjs')
const { parseStateWriteBody } = await import('../server/neon.mjs')
const { CSP_REPORT_ONLY, HSTS_HEADER, SECURITY_HEADERS } = await import(
  '../server/security.mjs'
)
const { default: stateHandler } = await import('../api/state.mjs')
const { default: landingImageHandler } = await import('../api/landing/images/[id].mjs')
const { default: imageHandler } = await import('../api/images/[id].mjs')
const { default: healthHandler } = await import('../api/health.mjs')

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
    send(payload) {
      this.body = payload
      return this
    },
    end() {
      return this
    },
  }
}

const validState = (image) => ({
  wardrobe: [{ id: 'T1', image }],
  trips: [],
  selections: {},
})

async function withEnv(overrides, fn) {
  const keys = ['NODE_ENV', 'AURELLE_USERNAME', 'AURELLE_PASSWORD', 'AURELLE_SESSION_SECRET']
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

describe('wardrobe image MIME validation', () => {
  it('accepts the supported raster image types and normalizes case', () => {
    for (const mime of ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']) {
      assert.equal(isAllowedImageMime(mime), true)
      assert.equal(ALLOWED_IMAGE_MIME.test(mime), true)
    }
    assert.equal(isAllowedImageMime('IMAGE/WEBP'), true)
    assert.equal(parseDataUrl('data:IMAGE/PNG;base64,aGk=').mime, 'image/png')
  })

  it('rejects SVG, script-capable, unknown and empty data URLs', () => {
    for (const mime of [
      'image/svg+xml',
      'text/html',
      'application/javascript',
      'image/bmp',
      'application/octet-stream',
    ]) {
      assert.equal(isAllowedImageMime(mime), false)
    }
    assert.equal(hasValidWardrobeImages(validState('data:image/svg+xml;base64,PHN2Zz4=')), false)
    assert.equal(hasValidWardrobeImages(validState('data:text/html;base64,PGgxPmhpPC9oMT4=')), false)
    assert.equal(hasValidWardrobeImages(validState('data:image/webp;base64,')), false)
    assert.equal(hasValidWardrobeImages(validState('not-a-data-url')), true)
    assert.equal(hasValidWardrobeImages(validState('/api/images/abcdef0123456789')), true)
  })

  it('rejects writes with invalid inline image data URLs', () => {
    assert.equal(parseStateWriteBody(validState('data:image/svg+xml;base64,PHN2Zz4=')), null)
    assert.equal(
      parseStateWriteBody({ state: validState('data:text/plain;base64,aGk=') }),
      null,
    )
    assert.ok(parseStateWriteBody(validState('data:image/webp;base64,aGk=')))
    assert.ok(parseStateWriteBody(validState('/api/images/abcdef0123456789')))
  })

})

describe('security headers and CORS', () => {
  it('ships CSP in Report-Only mode and keeps Vercel headers in sync', () => {
    assert.equal(SECURITY_HEADERS['Content-Security-Policy-Report-Only'], CSP_REPORT_ONLY)
    assert.equal('Content-Security-Policy' in SECURITY_HEADERS, false)
    assert.equal(SECURITY_HEADERS['X-Content-Type-Options'], 'nosniff')

    const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
    const headerEntries = vercel.headers[0].headers
    const map = Object.fromEntries(headerEntries.map(({ key, value }) => [key, value]))
    for (const [key, value] of Object.entries({ ...SECURITY_HEADERS, ...HSTS_HEADER })) {
      assert.equal(map[key], value, `vercel.json mismatch for ${key}`)
    }
    assert.equal('Content-Security-Policy' in map, false)
  })

  it('does not send wildcard CORS on authenticated or private API routes', async () => {
    await withEnv({}, async () => {
      const health = createResponse()
      await healthHandler({ method: 'GET', headers: {} }, health)
      assert.equal(health.headers['access-control-allow-origin'], undefined)

      const unauthorized = createResponse()
      await stateHandler({ method: 'GET', headers: {} }, unauthorized)
      assert.equal(unauthorized.statusCode, 401)
      assert.equal(unauthorized.headers['access-control-allow-origin'], undefined)

      const image = createResponse()
      await imageHandler({ method: 'GET', query: { id: 'bad' }, headers: {} }, image)
      assert.equal(image.statusCode, 401)
      assert.equal(image.headers['access-control-allow-origin'], undefined)
      assert.equal(image.headers['x-content-type-options'], 'nosniff')
    })
  })

  it('keeps public landing image access and marks image responses nosniff', async () => {
    await withEnv({}, async () => {
      const response = createResponse()
      await landingImageHandler(
        { method: 'GET', query: { id: 'bad' }, headers: {} },
        response,
      )
      assert.equal(response.statusCode, 400)
      assert.equal(response.headers['access-control-allow-origin'], '*')
      assert.equal(response.headers['x-content-type-options'], 'nosniff')
    })
  })
})
