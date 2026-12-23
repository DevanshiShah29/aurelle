import { Component, Suspense, lazy, type ErrorInfo, type ReactNode } from 'react'
import { HashRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Toast, WishlistUndoNotice } from './components/ui'
import { AuthProvider, useAuth } from './context/AuthContext'
import { WardrobeProvider, useWardrobe } from './context/WardrobeContext'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'

const HomePage = lazy(() =>
  import('./pages/HomePage').then((module) => ({ default: module.HomePage })),
)
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((module) => ({ default: module.CalendarPage })),
)
const DayPlannerPage = lazy(() =>
  import('./pages/DayPlannerPage').then((module) => ({ default: module.DayPlannerPage })),
)
const LooksPage = lazy(() =>
  import('./pages/LooksPage').then((module) => ({ default: module.LooksPage })),
)
const TripPage = lazy(() =>
  import('./pages/TripPage').then((module) => ({ default: module.TripPage })),
)
const WardrobeInsightsPage = lazy(() =>
  import('./pages/WardrobeInsightsPage').then((module) => ({
    default: module.WardrobeInsightsPage,
  })),
)
const WardrobePage = lazy(() =>
  import('./pages/WardrobePage').then((module) => ({ default: module.WardrobePage })),
)
const WishlistPage = lazy(() =>
  import('./pages/WishlistPage').then((module) => ({ default: module.WishlistPage })),
)

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-brand">
        <span className="brand-mark brand-mark-large">
          <span>A</span>
        </span>
        <span className="loading-word">Aurelle</span>
        <span className="loading-rule" />
        <span className="loading-caption">Opening your wardrobe</span>
      </div>
    </div>
  )
}

function AppRoutes() {
  const { isLoaded } = useWardrobe()

  if (!isLoaded) return <LoadingScreen />

  return (
    <HashRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/trip" element={<TripPage />} />
            <Route path="/trip/day/:dayId" element={<DayPlannerPage />} />
            <Route path="/looks" element={<LooksPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/wardrobe/insights" element={<WardrobeInsightsPage />} />
            <Route path="/wardrobe" element={<WardrobePage />} />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Route>
        </Routes>
      </Suspense>
      <Toast />
      <WishlistUndoNotice />
    </HashRouter>
  )
}

/**
 * Public routes shown while signed out. The landing page lives at `/`; the
 * existing login flow stays at `/login`; every other hash (including private
 * app paths) falls through to the login screen.
 */
function PublicRoutes() {
  return (
    <HashRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/login"
            element={
              <>
                <Link to="/" className="lp-login-back">
                  ← Back to Aurelle
                </Link>
                <LoginPage />
              </>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  )
}

function AuthGate() {
  const { status } = useAuth()

  if (status === 'checking') return <LoadingScreen />
  if (status === 'unauthenticated') return <PublicRoutes />

  // `offline` means the API is unreachable: fall back to the existing local
  // wardrobe behaviour so the app still opens without a connection.
  return (
    <WardrobeProvider>
      <AppRoutes />
    </WardrobeProvider>
  )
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
        <AuthGate />
      </AuthProvider>
    </AppErrorBoundary>
  )
}
