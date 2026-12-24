/**
 * Shared security headers for the local API/Vite servers and the Vercel
 * deployment. CSP is deliberately delivered in Report-Only mode until the
 * browser smoke tests are reviewed; do not switch it to an enforcing policy
 * without explicit approval.
 */
export const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'wasm-unsafe-eval' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https: http:",
  "font-src 'self'",
  "connect-src 'self' data: blob: https: http:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "media-src 'none'",
  "frame-src 'none'",
].join('; ')

export const SECURITY_HEADERS = Object.freeze({
  'Content-Security-Policy-Report-Only': CSP_REPORT_ONLY,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
})

export const HSTS_HEADER = Object.freeze({
  'Strict-Transport-Security': 'max-age=31536000',
})

export function securityHeaders({ production = false } = {}) {
  return production ? { ...SECURITY_HEADERS, ...HSTS_HEADER } : { ...SECURITY_HEADERS }
}

function firstHeaderValue(value) {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return ''
  return raw.split(',')[0].trim()
}

/**
 * Validates the Origin header on state-changing requests. Requests without an
 * Origin header (curl, server-to-server, same-origin navigations) are allowed;
 * browser cross-origin requests must match the request's own origin.
 */
export function isSameOriginRequest(request) {
  const headers = request?.headers ?? {}
  const origin = firstHeaderValue(headers.origin)
  if (!origin) return true

  const host = firstHeaderValue(headers.host) || firstHeaderValue(headers['x-forwarded-host'])
  if (!host) return false
  const proto =
    firstHeaderValue(headers['x-forwarded-proto']) || (request?.socket?.encrypted ? 'https' : 'http')

  try {
    return new URL(origin).origin === new URL(`${proto}://${host}`).origin
  } catch {
    return false
  }
}
