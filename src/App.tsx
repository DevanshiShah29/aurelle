import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Toast, WishlistUndoNotice } from './components/ui'
import { AuthProvider, useAuth } from './context/AuthContext'
import { WardrobeProvider, useWardrobe } from './context/WardrobeContext'
import { DayPlannerPage } from './pages/DayPlannerPage'
import { LoginPage } from './pages/LoginPage'
import { LooksPage } from './pages/LooksPage'
import { TripPage } from './pages/TripPage'
import { WardrobeInsightsPage } from './pages/WardrobeInsightsPage'
import { WardrobePage } from './pages/WardrobePage'
import { WishlistPage } from './pages/WishlistPage'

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
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/looks" replace />} />
          <Route path="/trip" element={<TripPage />} />
          <Route path="/trip/day/:dayId" element={<DayPlannerPage />} />
          <Route path="/looks" element={<LooksPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/wardrobe/insights" element={<WardrobeInsightsPage />} />
          <Route path="/wardrobe" element={<WardrobePage />} />
          <Route path="*" element={<Navigate to="/looks" replace />} />
        </Route>
      </Routes>
      <Toast />
      <WishlistUndoNotice />
    </HashRouter>
  )
}

function AuthGate() {
  const { status } = useAuth()

  if (status === 'checking') return <LoadingScreen />
  if (status === 'unauthenticated') return <LoginPage />

  // `offline` means the API is unreachable: fall back to the existing local
  // wardrobe behaviour so the app still opens without a connection.
  return (
    <WardrobeProvider>
      <AppRoutes />
    </WardrobeProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  )
}
