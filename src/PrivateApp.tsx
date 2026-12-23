import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Toast, WishlistUndoNotice } from './components/ui'
import { WardrobeProvider, useWardrobe } from './context/WardrobeContext'
import { LoadingScreen } from './components/LoadingScreen'
import './styles.css'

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
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((module) => ({ default: module.AdminPage })),
)
const AdminPreviewPage = lazy(() =>
  import('./pages/AdminPreviewPage').then((module) => ({ default: module.AdminPreviewPage })),
)

function AppRoutes() {
  const { isLoaded } = useWardrobe()

  if (!isLoaded) return <LoadingScreen />

  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/preview" element={<AdminPreviewPage />} />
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
  )
}

function PrivateRoutes() {
  const { isLoaded } = useWardrobe()

  if (!isLoaded) return <LoadingScreen />

  return (
    <>
      <AppRoutes />
      <Toast />
      <WishlistUndoNotice />
    </>
  )
}

/** Authenticated application shell, split out of the public landing bundle. */
export default function PrivateApp() {
  return (
    <WardrobeProvider>
      <PrivateRoutes />
    </WardrobeProvider>
  )
}
