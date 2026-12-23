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

const {
  collectLandingImageIds,
  parseLandingUploadBody,
  parseLandingWriteBody,
} = await import('../server/landing.mjs')
const { DEFAULT_LANDING_CONTENT, mergeLandingContent } = await import(
  '../src/lib/landingContent.ts'
)

describe('landing content write validation', () => {
  it('accepts wrapped payloads with expectedRevision and bare content objects', () => {
    const content = { ...DEFAULT_LANDING_CONTENT }
    assert.deepEqual(parseLandingWriteBody({ content, expectedRevision: 3 }), {
      content,
      expectedRevision: 3,
    })
    assert.deepEqual(parseLandingWriteBody(content), {
      content,
      expectedRevision: undefined,
    })
  })

  it('rejects arrays, primitives and malformed wrappers', () => {
    assert.equal(parseLandingWriteBody(null), null)
    assert.equal(parseLandingWriteBody([]), null)
    assert.equal(parseLandingWriteBody('nope'), null)
    assert.equal(parseLandingWriteBody({ content: 'nope' }), null)
    assert.equal(parseLandingWriteBody({ content: [] }), null)
  })
})

describe('landing image uploads', () => {
  it('decodes a valid WebP data URL and hashes the bytes', () => {
    // Minimal RIFF/WEBP header; dimensions parsing returns null but bytes are valid.
    const bytes = Buffer.from('RIFF\x1a\x00\x00\x00WEBPVP8L\x0e\x00\x00\x00', 'binary')
    const result = parseLandingUploadBody({
      dataUrl: `data:image/webp;base64,${bytes.toString('base64')}`,
      label: '  Hero photo  ',
    })
    assert.equal(result.ok, true)
    assert.equal(result.image.mime, 'image/webp')
    assert.equal(result.image.label, 'Hero photo')
    assert.equal(result.image.byteSize, bytes.length)
    assert.match(result.image.id, /^[a-f0-9]{64}$/)
  })

  it('rejects missing, non-image and oversized uploads', () => {
    assert.equal(parseLandingUploadBody({}).ok, false)
    assert.equal(parseLandingUploadBody({ dataUrl: 'data:text/plain;base64,aGk=' }).ok, false)
    const huge = Buffer.alloc(6 * 1024 * 1024 + 10, 1).toString('base64')
    assert.equal(parseLandingUploadBody({ dataUrl: `data:image/png;base64,${huge}` }).ok, false)
  })
})

describe('landing content image references', () => {
  it('collects nested landing image ids', () => {
    const ids = collectLandingImageIds({
      hero: { image: '/api/landing/images/aaaaaaaaaaaaaaaa' },
      looks: [{ image: '/api/landing/images/bbbbbbbbbbbbbbbb' }, 'plain text'],
      other: '/api/images/cccccccccccccccc',
    })
    assert.deepEqual([...ids].sort(), ['aaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbb'])
  })
})

describe('landing content merging', () => {
  it('keeps defaults for missing fields and overrides saved values', () => {
    const merged = mergeLandingContent({
      site: { brandName: 'Maison Aurelle' },
      hero: { titleLine1: 'Hello', image: '/api/landing/images/abc' },
      values: [{ title: 'Only one changed' }],
    })
    assert.equal(merged.site.brandName, 'Maison Aurelle')
    assert.equal(merged.site.seoTitle, DEFAULT_LANDING_CONTENT.site.seoTitle)
    assert.equal(merged.hero.titleLine1, 'Hello')
    assert.equal(merged.hero.titleLine2, DEFAULT_LANDING_CONTENT.hero.titleLine2)
    assert.equal(merged.values.length, DEFAULT_LANDING_CONTENT.values.length)
    assert.equal(merged.values[0].title, 'Only one changed')
    assert.equal(merged.values[0].subtitle, DEFAULT_LANDING_CONTENT.values[0].subtitle)
    assert.equal(merged.values[1].title, DEFAULT_LANDING_CONTENT.values[1].title)
  })

  it('ignores malformed remote values and keeps the default shape', () => {
    const merged = mergeLandingContent({
      site: 'broken',
      values: 'broken',
      hero: { eyebrow: 123 },
      footer: null,
    })
    assert.deepEqual(merged.site, DEFAULT_LANDING_CONTENT.site)
    assert.deepEqual(merged.values, DEFAULT_LANDING_CONTENT.values)
    assert.equal(merged.hero.eyebrow, DEFAULT_LANDING_CONTENT.hero.eyebrow)
    assert.deepEqual(merged.footer, DEFAULT_LANDING_CONTENT.footer)
  })

  it('returns defaults for null or non-object data', () => {
    assert.deepEqual(mergeLandingContent(null), DEFAULT_LANDING_CONTENT)
    assert.deepEqual(mergeLandingContent([1, 2, 3]), DEFAULT_LANDING_CONTENT)
  })

  it('merges section visibility flags and keeps defaults for missing or invalid values', () => {
    const merged = mergeLandingContent({
      visibility: { hero: false, lookbook: false, how: 'nope' },
    })
    assert.equal(merged.visibility.hero, false)
    assert.equal(merged.visibility.lookbook, false)
    assert.equal(merged.visibility.how, DEFAULT_LANDING_CONTENT.visibility.how)
    assert.equal(merged.visibility.footer, true)
  })
})
