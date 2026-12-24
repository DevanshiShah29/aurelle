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
 * Development can fall back to built-in salted scrypt hashes, so no plaintext
 * username or password appears in the source. Production fails closed unless
 * both AURELLE_USERNAME and AURELLE_PASSWORD are configured, and setting only
 * one of them is rejected in every environment. In `.env.local` (gitignored)
 * they are the safest place to keep/rotate them without editing this file.
 *
 * Sessions are stateless HMAC-signed tokens kept in an HttpOnly cookie. The
 * signing secret MUST be supplied as AURELLE_SESSION_SECRET in production and
 * be at least 32 characters; in development a per-process random secret is
 * generated so `npm run dev` works without configuration (sessions don't
 * survive a restart there, which is fine).
 */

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

const PRODUCTION_SESSION_SECRET_MIN_LENGTH = 32
let devSessionSecret = null

function getSessionSecret() {
  const configured = process.env.AURELLE_SESSION_SECRET?.trim()
  const isProduction = process.env.NODE_ENV === 'production'

  if (configured) {
    if (isProduction && configured.length < PRODUCTION_SESSION_SECRET_MIN_LENGTH) {
      throw new Error(
        `AURELLE_SESSION_SECRET must be at least ${PRODUCTION_SESSION_SECRET_MIN_LENGTH} characters in production.`,
      )
    }
    return configured
  }

  if (isProduction) {
    throw new Error('AURELLE_SESSION_SECRET is required in production.')
  }

  if (!devSessionSecret) devSessionSecret = randomBytes(32).toString('hex')
  return devSessionSecret
}

/** Fails fast when a production process is missing a strong session secret. */
export function ensureSessionSecret() {
  getSessionSecret()
}

// ---- Credentials ----------------------------------------------------------

function getConfiguredCredentials() {
  const rawUsername = process.env.AURELLE_USERNAME
  const rawPassword = process.env.AURELLE_PASSWORD
  const username = typeof rawUsername === 'string' && rawUsername.length > 0 ? rawUsername : null
  const password = typeof rawPassword === 'string' && rawPassword.length > 0 ? rawPassword : null

  if (Boolean(username) !== Boolean(password)) {
    throw new Error('AURELLE_USERNAME and AURELLE_PASSWORD must be set together.')
  }

  if (username && password) return { username, password }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('AURELLE_USERNAME and AURELLE_PASSWORD are required in production.')
  }

  return null
}

/** Fails fast on partial or missing production credentials. */
export function ensureAuthConfig() {
  getConfiguredCredentials()
}

function scryptHash(value, saltHex) {
  return scryptSync(value, Buffer.from(saltHex, 'hex'), 64).toString('hex')
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a))
  const right = Buffer.from(String(b))
  return left.length === right.length && timingSafeEqual(left, right)
}

/** Constant-time username + password check against the configured credentials. */
export function verifyCredentials(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') return false

  // Resolve configuration before checking input so missing production
  // credentials or partial configuration fail closed rather than falling back
  // to the built-in development login.
  const configured = getConfiguredCredentials()
  if (username.length === 0 || password.length === 0) return false
  if (configured) {
    // Compare both values unconditionally so a wrong username does not skip
    // the password comparison.
    const usernameOk = safeEqual(username, configured.username)
    const passwordOk = safeEqual(password, configured.password)
    return usernameOk && passwordOk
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
  // Production cookies are always Secure. The insecure override is only
  // honoured for local/non-production testing.
  if (process.env.NODE_ENV === 'production') return true
  return process.env.AURELLE_INSECURE_COOKIE !== '1'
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
const LOGIN_FAILURE_TTL_MS = 15 * 60 * 1000 // stale unlocked counts expire after 15 minutes
const LOGIN_FAILURE_MAX_ENTRIES = 1000

const loginFailures = new Map() // key -> { count, lockedUntil, updatedAt }

function firstHeaderValue(value) {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return ''
  return raw.split(',')[0].trim()
}

function isVercelRuntime() {
  return process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV)
}

function clientAddress(request) {
  // Vercel overwrites x-forwarded-for and sets x-vercel-forwarded-for/x-real-ip
  // from the edge connection, so those headers are trusted only on Vercel.
  // The local API is loopback-only and must not trust arbitrary forwarded
  // headers from direct clients.
  if (isVercelRuntime()) {
    const forwarded =
      firstHeaderValue(request?.headers?.['x-vercel-forwarded-for']) ||
      firstHeaderValue(request?.headers?.['x-forwarded-for']) ||
      firstHeaderValue(request?.headers?.['x-real-ip'])
    if (forwarded) return forwarded
  }
  return request?.socket?.remoteAddress ?? request?.connection?.remoteAddress ?? 'unknown'
}

export function loginKey(request, username) {
  return `${clientAddress(request)}|${String(username ?? '').trim().toLowerCase()}`
}

function isExpiredEntry(entry, now) {
  if (entry.lockedUntil > 0) return entry.lockedUntil <= now
  return now - entry.updatedAt >= LOGIN_FAILURE_TTL_MS
}

function pruneLoginFailures(now) {
  for (const [key, entry] of loginFailures) {
    if (isExpiredEntry(entry, now)) loginFailures.delete(key)
  }
  if (loginFailures.size <= LOGIN_FAILURE_MAX_ENTRIES) return

  // Prefer evicting unlocked entries first, then the oldest entries if the
  // map is still over the cap.
  for (const [key, entry] of loginFailures) {
    if (loginFailures.size <= LOGIN_FAILURE_MAX_ENTRIES) break
    if (entry.lockedUntil <= now) loginFailures.delete(key)
  }
  for (const key of loginFailures.keys()) {
    if (loginFailures.size <= LOGIN_FAILURE_MAX_ENTRIES) break
    loginFailures.delete(key)
  }
}

export function checkLoginAllowed(key) {
  const entry = loginFailures.get(key)
  if (!entry) return { allowed: true, retryAfterSec: 0 }

  const now = Date.now()
  if (entry.lockedUntil > now) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000) }
  }
  if (isExpiredEntry(entry, now)) {
    loginFailures.delete(key)
    return { allowed: true, retryAfterSec: 0 }
  }
  // Not locked: keep the running failure count until a success clears it or
  // the failure count becomes stale.
  return { allowed: true, retryAfterSec: 0 }
}

export function recordLoginFailure(key) {
  const now = Date.now()
  let entry = loginFailures.get(key)
  if (entry?.lockedUntil > now) return

  if (!entry || isExpiredEntry(entry, now)) {
    entry = { count: 0, lockedUntil: 0, updatedAt: now }
  }

  entry.count += 1
  entry.updatedAt = now
  if (entry.count >= LOGIN_MAX_FAILURES) {
    entry.lockedUntil = now + LOGIN_LOCK_MS
    entry.count = 0
  }
  loginFailures.delete(key)
  loginFailures.set(key, entry)
  if (loginFailures.size >= LOGIN_FAILURE_MAX_ENTRIES) pruneLoginFailures(now)
}

export function recordLoginSuccess(key) {
  loginFailures.delete(key)
}
