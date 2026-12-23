export type SessionStatus = 'authenticated' | 'unauthenticated' | 'offline'

/**
 * Remembers that this browser has opened the wardrobe before. It is only a
 * client-side hint for the public/private shell: it lets returning users keep
 * offline access while first-time visitors always see the public landing page.
 */
const OPENED_BEFORE_KEY = 'aurelle:opened-before'

export function hasOpenedBefore(): boolean {
  try {
    return window.localStorage.getItem(OPENED_BEFORE_KEY) === '1'
  } catch {
    return false
  }
}

export function markOpenedBefore(): void {
  try {
    window.localStorage.setItem(OPENED_BEFORE_KEY, '1')
  } catch {
    // Storage can be unavailable in private modes; the app still works online.
  }
}

export function clearOpenedBefore(): void {
  try {
    window.localStorage.removeItem(OPENED_BEFORE_KEY)
  } catch {
    // Best effort only.
  }
}

/**
 * Asks the API whether the current request carries a valid session cookie.
 * A failed fetch means the API is unreachable (offline / static hosting), in
 * which case the app falls back to its existing local behaviour.
 */
export async function checkSession(): Promise<SessionStatus> {
  try {
    const response = await fetch('/api/session', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) return 'unauthenticated'
    const payload = (await response.json()) as { authenticated?: boolean }
    return payload.authenticated ? 'authenticated' : 'unauthenticated'
  } catch {
    return 'offline'
  }
}

export interface LoginResult {
  ok: boolean
  error?: string
}

export async function login(username: string, password: string): Promise<LoginResult> {
  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    if (response.status === 401) {
      return { ok: false, error: 'Incorrect username or password.' }
    }
    if (response.status === 429) {
      let message = 'Too many attempts. Please wait a moment and try again.'
      try {
        const payload = (await response.json()) as { error?: string }
        if (payload.error) message = payload.error
      } catch {
        // Use the fallback message.
      }
      return { ok: false, error: message }
    }
    if (!response.ok) {
      return { ok: false, error: 'Could not reach the wardrobe. Please try again.' }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'Could not reach the wardrobe. Check your connection.' }
  }
}

/**
 * Slides the server-side session window while the user is active. Returns false
 * only when the server explicitly reports the session is no longer valid, which
 * triggers a local sign-out.
 */
export async function refreshSession(): Promise<boolean> {
  try {
    const response = await fetch('/api/session', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) return false
    const payload = (await response.json()) as { authenticated?: boolean }
    return payload.authenticated === true
  } catch {
    // Offline: keep the local session; the server enforces its own expiry.
    return true
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch('/api/logout', { method: 'POST' })
  } catch {
    // Best-effort; the local session state is cleared regardless.
  }
}
