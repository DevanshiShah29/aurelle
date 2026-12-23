import { Component, Suspense, lazy, type ErrorInfo, type ReactNode } from 'react'
import { HashRouter } from 'react-router-dom'
import { LoadingScreen } from './components/LoadingScreen'
import { AuthProvider, useAuth } from './context/AuthContext'
import { hasOpenedBefore } from './lib/auth'
import { PublicRoutes } from './PublicRoutes'
import './base.css'

const PrivateApp = lazy(() => import('./PrivateApp'))

/**
 * The public landing page renders immediately for first-time visitors without
 * waiting on the session check. Returning visitors who have already opened
 * their wardrobe see a brief loading screen while the session is confirmed;
 * offline access stays available to those returning users only.
 */
function AuthGate() {
  const { status } = useAuth()
  const returning = hasOpenedBefore()
  const canOpenApp = status === 'authenticated' || (status === 'offline' && returning)

  if (canOpenApp) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <PrivateApp />
      </Suspense>
    )
  }

  if (status === 'checking' && returning) return <LoadingScreen />

  return <PublicRoutes />
}

interface ErrorBoundaryState {
  hasError: boolean
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Aurelle render error:', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="loading-screen">
        <div className="loading-brand error-boundary-card">
          <span className="brand-mark brand-mark-large">
            <span>A</span>
          </span>
          <span className="loading-word">Something went askew</span>
          <span className="loading-rule" />
          <p className="error-boundary-copy">
            Your wardrobe is safely saved. Reload the page to pick up where you left off.
          </p>
          <button
            type="button"
            className="button button-primary"
            onClick={() => window.location.reload()}
          >
            Reload Aurelle
          </button>
        </div>
      </div>
    )
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AuthProvider>
        <HashRouter>
          <AuthGate />
        </HashRouter>
      </AuthProvider>
    </AppErrorBoundary>
  )
}
