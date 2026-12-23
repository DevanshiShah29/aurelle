import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  checkSession,
  clearOpenedBefore,
  login as apiLogin,
  logout as apiLogout,
  markOpenedBefore,
  refreshSession,
  type LoginResult,
} from '../lib/auth'

type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated' | 'offline'

interface AuthValue {
  status: AuthStatus
  login: (username: string, password: string) => Promise<LoginResult>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

/** Signed out after this long without user activity (matches the server). */
const IDLE_TIMEOUT_MS = 30 * 60 * 1000
/** Heartbeat the server no more than once this often while the user is active. */
const ACTIVITY_PING_MIN_MS = 60 * 1000
/** How often the idle watchdog re-checks elapsed time. */
const IDLE_CHECK_MS = 30 * 1000

const ACTIVITY_EVENTS = [
  'pointerdown',
  'keydown',
  'touchstart',
  'scroll',
  'mousemove',
] as const

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('checking')

  useEffect(() => {
    let cancelled = false
    void checkSession().then((session) => {
      if (cancelled) return
      if (session === 'authenticated') markOpenedBefore()
      setStatus(
        session === 'offline'
          ? 'offline'
          : session === 'authenticated'
            ? 'authenticated'
            : 'unauthenticated',
      )
    })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const result = await apiLogin(username, password)
    if (result.ok) {
      markOpenedBefore()
      setStatus('authenticated')
    }
    return result
  }, [])

  const logout = useCallback(async () => {
    await apiLogout()
    clearOpenedBefore()
    setStatus('unauthenticated')
  }, [])

  // Inactivity auto-logout with a sliding server session. User activity both
  // resets the local idle timer and (throttled) pings the server so its own
  // 30-minute idle expiry stays in step.
  useEffect(() => {
    if (status !== 'authenticated') return

    let lastActivity = Date.now()
    let lastPing = 0
    let signedOut = false

    const onActivity = () => {
      lastActivity = Date.now()
      if (Date.now() - lastPing >= ACTIVITY_PING_MIN_MS) {
        lastPing = Date.now()
        void refreshSession().then((stillValid) => {
          if (!stillValid && !signedOut) {
            signedOut = true
            void logout()
          }
        })
      }
    }

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true })
    }

    const idleTimer = window.setInterval(() => {
      if (Date.now() - lastActivity > IDLE_TIMEOUT_MS) {
        signedOut = true
        void logout()
      }
    }, IDLE_CHECK_MS)

    return () => {
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity)
      }
      window.clearInterval(idleTimer)
    }
  }, [status, logout])

  const value = useMemo(() => ({ status, login, logout }), [status, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
