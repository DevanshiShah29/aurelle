import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'

/**
 * Lightweight single-user authentication for Aurelle.
 *
 * The app is a client-side SPA, so the real protection has to live here, in the
 * API: protected endpoints reject requests that don't carry a valid session.
 *
 * Credentials are stored as salted scrypt hashes, so the plaintext username and
 * password never appear anywhere in the source. To rotate them without touching
 * this file, set AURELLE_USERNAME and AURELLE_PASSWORD in the environment
 * (`.env.local` is gitignored and the safest place).
 *
 * Sessions are stateless HMAC-signed tokens kept in an HttpOnly cookie. The
 * signing secret MUST be supplied as AURELLE_SESSION_SECRET in production; in
 * development a per-process random secret is generated so `npm run dev` works
 * without configuration (sessions don't survive a restart there, which is fine).
 */

const USERNAME = process.env.AURELLE_USERNAME ?? null
const PASSWORD = process.env.AURELLE_PASSWORD ?? null

// Precomputed with scryptSync(credential, salt, 64) for the default login.
const USERNAME_SALT = '7950146862faa89fe27081e85a7bf175'
const USERNAME_HASH =
  'bb4ec50dd65c845e54acc665fdb9c82b759fc7402136325db1183d472d8a8e71df1f4816c78cce262fe8aa088070c17b460f296070a34dc9f7b4cff2661d0109'
const PASSWORD_SALT = 'e675bc93b442d51debf3c2057251e3cb'
const PASSWORD_HASH =
  '93fd3e85f0cd94c7b898d881654cbf4fe7dc38c1bb446c53a4505267df73331b0f2311609dd2716a1cc84c4c5b32771c2d6ccc8e0b4997f3ea007ffdc35a81ce'

export const SESSION_COOKIE = 'aurelle_session'

/** A session is valid for this long since its last activity. */
const SESSION_IDLE_MS = 30 * 60 * 1000 // 30 minutes

// ---- Session secret -------------------------------------------------------

let sessionSecret = null

function getSessionSecret() {
  if (sessionSecret) return sessionSecret
  const configured = process.env.AURELLE_SESSION_SECRET?.trim()
  if (configured) {
    sessionSecret = configured
  } else if (process.env.NODE_ENV === 'production') {
    throw new Error('AURELLE_SESSION_SECRET is required in production.')
  } else {
    sessionSecret = randomBytes(32).toString('hex')
  }
  return sessionSecret
}

/** Fails fast when a production process is missing its session secret. */
export function ensureSessionSecret() {
  getSessionSecret()
}

function scryptHash(value, saltHex) {
  return scryptSync(value, Buffer.from(saltHex, 'hex'), 64).toString('hex')
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a))
  const right = Buffer.from(String(b))
  return left.length === right.length && timingSafeEqual(left, right)
}

/** Constant-time username + password check against the stored credentials. */
export function verifyCredentials(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') return false
  if (username.length === 0 || password.length === 0) return false

  if (USERNAME && PASSWORD) {
    return safeEqual(username, USERNAME) && safeEqual(password, PASSWORD)
  }

  const usernameOk = safeEqual(scryptHash(username, USERNAME_SALT), USERNAME_HASH)
  const passwordOk = safeEqual(scryptHash(password, PASSWORD_SALT), PASSWORD_HASH)
  return usernameOk && passwordOk
}

// ---- Session tokens -------------------------------------------------------

function signPayload(payload) {
  return createHmac('sha256', getSessionSecret()).update(payload).digest('base64url')
}

/** Stateless, HMAC-signed session token carrying its last-activity time. */
export function createSessionToken() {
  const payload = Buffer.from(JSON.stringify({ iat: Date.now() })).toString('base64url')
  return `${payload}.${signPayload(payload)}`
}

export function verifySessionToken(token) {
  if (typeof token !== 'string' || token.length < 16) return false
  const dot = token.indexOf('.')
  if (dot === -1) return false

  const payload = token.slice(0, dot)
  const signature = token.slice(dot + 1)
  if (!safeEqual(signature, signPayload(payload))) return false

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (typeof data.iat !== 'number' || !Number.isFinite(data.iat)) return false
    return Date.now() - data.iat <= SESSION_IDLE_MS
  } catch {
    return false
  }
}

function parseCookieHeader(header) {
  const cookies = {}
  if (!header) return cookies
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    const key = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()
    if (key) cookies[key] = value
  }
  return cookies
}

/** Reads the session token from the request cookie (works for Node and Vercel). */
export function readSessionToken(request) {
  const header = request?.headers?.cookie ?? request?.headers?.['cookie']
  return parseCookieHeader(header)[SESSION_COOKIE] ?? null
}

export function isAuthenticated(request) {
  const token = readSessionToken(request)
  if (!token) return false
  try {
    return verifySessionToken(token)
  } catch {
    // A missing production secret should read as "not signed in", not a crash.
    return false
  }
}

function isSecureContext() {
  return process.env.NODE_ENV === 'production' && process.env.AURELLE_INSECURE_COOKIE !== '1'
}

export function sessionCookieHeader(token) {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_IDLE_MS / 1000)}`,
  ]
  if (isSecureContext()) parts.push('Secure')
  return parts.join('; ')
}

export function clearSessionCookieHeader() {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0']
  if (isSecureContext()) parts.push('Secure')
  return parts.join('; ')
}

// ---- Login rate limiting --------------------------------------------------
//
// Slows repeated password attempts. In-memory and keyed by client address +
// username, so the owner is never locked out by someone guessing a different
// username. On serverless platforms this is per-instance; a shared store would
// be needed for a hard cross-instance cap, but the strong passphrase plus this
// limit is enough to stop casual brute-forcing of a private app.

const LOGIN_MAX_FAILURES = 10
const LOGIN_LOCK_MS = 15 * 60 * 1000 // 15 minutes

const loginFailures = new Map() // key -> { count, lockedUntil }

function clientAddress(request) {
  const forwarded = request?.headers?.['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded) {
    return forwarded.split(',')[0].trim()
  }
  return request?.socket?.remoteAddress ?? 'unknown'
}

export function loginKey(request, username) {
  return `${clientAddress(request)}|${String(username ?? '').trim().toLowerCase()}`
}

function pruneLoginFailures(now) {
  if (loginFailures.size < 1000) return
  for (const [key, entry] of loginFailures) {
    if (entry.lockedUntil && entry.lockedUntil <= now) loginFailures.delete(key)
  }
}

export function checkLoginAllowed(key) {
  const entry = loginFailures.get(key)
  if (!entry) return { allowed: true, retryAfterSec: 0 }

  const now = Date.now()
  if (entry.lockedUntil > now) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000) }
  }
  // Not locked: keep the running failure count until a success clears it.
  return { allowed: true, retryAfterSec: 0 }
}

export function recordLoginFailure(key) {
  const now = Date.now()
  const entry = loginFailures.get(key) ?? { count: 0, lockedUntil: 0 }
  if (entry.lockedUntil > now) return

  entry.count += 1
  if (entry.count >= LOGIN_MAX_FAILURES) {
    entry.lockedUntil = now + LOGIN_LOCK_MS
    entry.count = 0
  }
  loginFailures.set(key, entry)
  pruneLoginFailures(now)
}

export function recordLoginSuccess(key) {
  loginFailures.delete(key)
}
