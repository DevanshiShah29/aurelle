import { Suspense, lazy } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { LoadingScreen } from './components/LoadingScreen'
import { LandingPage } from './pages/LandingPage'

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })),
)

/**
 * Signed-out experience. The landing page lives at `/`; `/login` renders the
 * existing login flow; every other hash (including private app paths) falls
 * through to the login screen.
 */
export function PublicRoutes() {
  return (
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
  )
}
