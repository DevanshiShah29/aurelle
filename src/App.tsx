import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Toast } from './components/ui'
import { WardrobeProvider, useWardrobe } from './context/WardrobeContext'
import { CalendarPage } from './pages/CalendarPage'
import { DayPlannerPage } from './pages/DayPlannerPage'
import { TripPage } from './pages/TripPage'
import { WardrobePage } from './pages/WardrobePage'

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
          <Route index element={<Navigate to="/trip" replace />} />
          <Route path="/trip" element={<TripPage />} />
          <Route path="/trip/day/:dayId" element={<DayPlannerPage />} />
          <Route path="/wardrobe" element={<WardrobePage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="*" element={<Navigate to="/trip" replace />} />
        </Route>
      </Routes>
      <Toast />
    </HashRouter>
  )
}

export default function App() {
  return (
    <WardrobeProvider>
      <AppRoutes />
    </WardrobeProvider>
  )
}
