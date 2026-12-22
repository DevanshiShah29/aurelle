import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CloudOff,
  Ellipsis,
  Heart,
  Home,
  Layers3,
  LogOut,
  Map,
  Plus,
  Route,
  Shirt,
  Sparkles,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useWardrobe } from '../context/WardrobeContext'
import { isOwned, isWishlist } from '../lib/ownership'
import { cn, formatDateRange } from '../lib/utils'
import { MoreSheet } from './MoreSheet'
import { PreferencesModal } from './PreferencesModal'
import { TripFormModal } from './TripFormModal'

export interface AppShellContext {
  openStyleProfile: () => void
}

const navItems = [
  {
    to: '/home',
    label: 'Home',
    shortLabel: 'Home',
    icon: Home,
    match: (path: string) => path === '/' || path.startsWith('/home'),
  },
  {
    to: '/looks',
    label: 'Lookbook',
    shortLabel: 'Lookbook',
    icon: Layers3,
    match: (path: string) => path.startsWith('/looks'),
  },
  {
    to: '/wardrobe',
    label: 'Wardrobe',
    shortLabel: 'Wardrobe',
    icon: Shirt,
    match: (path: string) => path.startsWith('/wardrobe'),
  },
  {
    to: '/wishlist',
    label: 'Wishlist',
    shortLabel: 'Wishlist',
    icon: Heart,
    match: (path: string) => path.startsWith('/wishlist'),
  },
  {
    to: '/trip',
    label: 'Trips',
    shortLabel: 'Trips',
    icon: Map,
    match: (path: string) => path.startsWith('/trip'),
  },
]

const styleNavItems = navItems.filter((item) => item.to !== '/trip')
const travelNavItems = navItems.filter((item) => item.to === '/trip')

export function AppShell() {
  const { state, activeTrip, setActiveTrip, saveStatus } = useWardrobe()
  const { logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [newTripOpen, setNewTripOpen] = useState(false)
  const [styleProfileOpen, setStyleProfileOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'error'
        ? 'Save failed'
        : 'Saved'

  const ownedCount = useMemo(() => state.wardrobe.filter(isOwned).length, [state.wardrobe])
  const wishlistCount = useMemo(() => state.wardrobe.filter(isWishlist).length, [state.wardrobe])

  const navCountFor = (to: string) =>
    to === '/looks'
      ? (state.looks?.length ?? 0)
      : to === '/wardrobe'
        ? ownedCount
        : to === '/wishlist'
          ? wishlistCount
          : 0

  const renderNavItem = (item: (typeof navItems)[number]) => {
    const Icon = item.icon
    const isActive = item.match(location.pathname)
    const count = navCountFor(item.to)
    return (
      <NavLink key={item.to} to={item.to} className={cn('nav-item', isActive && 'is-active')}>
        <Icon size={18} strokeWidth={1.7} />
        <span>{item.label}</span>
        {count > 0 && <span className="nav-count">{count}</span>}
      </NavLink>
    )
  }

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          // HashRouter owns the URL hash, so move focus directly instead.
          event.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        Skip to content
      </a>

      <aside className="sidebar">
        <Link to="/home" className="brand">
          <span className="brand-mark" aria-hidden="true">
            <span>A</span>
          </span>
          <span className="brand-copy">
            <strong>Aurelle</strong>
            <span>Personal wardrobe</span>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <p className="nav-label">Style</p>
          {styleNavItems.map(renderNavItem)}
          <p className="nav-label nav-label--travel">Travel</p>
          {travelNavItems.map(renderNavItem)}
        </nav>

        <div className="sidebar-rule" />

        <div className="sidebar-trip">
          <div className="sidebar-trip-head">
            <p className="nav-label">Current journey</p>
            <Route size={15} />
          </div>
          {activeTrip ? (
            <div className="sidebar-trip-card">
              <p className="sidebar-trip-name">{activeTrip.name}</p>
              <p className="sidebar-trip-dates">
                {formatDateRange(activeTrip.startDate, activeTrip.endDate)} · {activeTrip.days.length}{' '}
                {activeTrip.days.length === 1 ? 'day' : 'days'}
              </p>
              {state.trips.length > 1 && (
                <label className="sidebar-trip-switch">
                  <span className="visually-hidden">Switch trip</span>
                  <select
                    value={activeTrip.id}
                    onChange={(event) => {
                      setActiveTrip(event.target.value)
                      navigate('/trip')
                    }}
                  >
                    {state.trips.map((trip) => (
                      <option key={trip.id} value={trip.id}>
                        {trip.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <Link to="/trip" className="sidebar-trip-link">
                View itinerary
                <span>↗</span>
              </Link>
            </div>
          ) : (
            <p className="sidebar-trip-empty">A fresh canvas for your next adventure.</p>
          )}
          <button type="button" className="sidebar-add-trip" onClick={() => setNewTripOpen(true)}>
            <Plus size={15} />
            Plan a new trip
          </button>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-footer-row">
            <button
              type="button"
              className="sidebar-style-profile"
              onClick={() => setStyleProfileOpen(true)}
            >
              <Sparkles size={14} />
              Style profile
            </button>
            <div className={cn('save-indicator', saveStatus === 'error' && 'is-error')}>
              {saveStatus === 'error' ? <CloudOff size={14} /> : saveStatus === 'saving' ? <span className="save-pulse" /> : <Check size={14} />}
              {saveLabel}
            </div>
          </div>
          <div className="sidebar-footer-row">
            <p>Made for your real wardrobe.</p>
            <button
              type="button"
              className="sidebar-signout"
              onClick={() => void logout()}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <div className="mobile-topbar">
        <Link to="/home" className="brand brand-mobile">
          <span className="brand-mark" aria-hidden="true">
            <span>A</span>
          </span>
          <span className="brand-copy">
            <strong>Aurelle</strong>
            <span>Personal wardrobe</span>
          </span>
        </Link>
        <div className="mobile-topbar-actions">
          <span className={cn('mobile-save', saveStatus === 'error' && 'is-error')}>
            {saveStatus === 'error' ? <CloudOff size={14} /> : <span className="save-dot" />}
            {saveStatus === 'saving' ? 'Saving' : saveStatus === 'error' ? 'Not saved' : 'Saved'}
          </span>
          <button
            type="button"
            className="mobile-add-trip"
            onClick={() => setNewTripOpen(true)}
            aria-label="Plan a new trip"
          >
            <Plus size={19} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            className="mobile-more"
            onClick={() => setMoreOpen(true)}
            aria-label="More options"
          >
            <Ellipsis size={20} strokeWidth={1.9} />
          </button>
        </div>
      </div>

      <main className="app-content" id="main-content" tabIndex={-1}>
        <Outlet context={{ openStyleProfile: () => setStyleProfileOpen(true) }} />
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = item.match(location.pathname)
          const count = navCountFor(item.to)
          return (
            <NavLink key={item.to} to={item.to} className={cn('mobile-nav-item', isActive && 'is-active')}>
              <span className="mobile-nav-icon">
                <Icon size={20} strokeWidth={1.7} />
                {count > 0 && <span className="mobile-nav-count">{count}</span>}
              </span>
              <span>{item.shortLabel}</span>
            </NavLink>
          )
        })}
      </nav>

      <MoreSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        activeTrip={activeTrip}
        trips={state.trips}
        onSwitchTrip={(tripId) => {
          setActiveTrip(tripId)
          setMoreOpen(false)
          navigate('/trip')
        }}
        onPlanTrip={() => {
          setMoreOpen(false)
          setNewTripOpen(true)
        }}
        onOpenStyleProfile={() => {
          setMoreOpen(false)
          setStyleProfileOpen(true)
        }}
        onSignOut={() => {
          setMoreOpen(false)
          void logout()
        }}
      />

      <TripFormModal
        open={newTripOpen}
        onClose={() => setNewTripOpen(false)}
        onSaved={() => navigate('/trip')}
      />

      <PreferencesModal open={styleProfileOpen} onClose={() => setStyleProfileOpen(false)} />
    </div>
  )
}
