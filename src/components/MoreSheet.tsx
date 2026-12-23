import { ArrowRight, LogOut, Plus, Sparkles } from 'lucide-react'
import type { Trip } from '../types'
import { formatDateRange } from '../lib/utils'
import { Modal } from './ui'

export function MoreSheet({
  open,
  onClose,
  activeTrip,
  trips,
  onSwitchTrip,
  onPlanTrip,
  onEditLanding,
  onSignOut,
}: {
  open: boolean
  onClose: () => void
  activeTrip: Trip | null
  trips: Trip[]
  onSwitchTrip: (tripId: string) => void
  onPlanTrip: () => void
  onEditLanding: () => void
  onSignOut: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Your space"
      kicker="Aurelle"
      size="small"
      variant="sheet"
    >
      <div className="more-sheet">
        {activeTrip ? (
          <div className="more-sheet-journey">
            <p className="eyebrow">Current journey</p>
            <strong>{activeTrip.name}</strong>
            <span>{formatDateRange(activeTrip.startDate, activeTrip.endDate)}</span>
          </div>
        ) : (
          <p className="more-sheet-empty">No journey planned yet.</p>
        )}

        {trips.length > 1 && (
          <label className="more-sheet-field">
            <span>Switch trip</span>
            <select
              value={activeTrip?.id ?? ''}
              onChange={(event) => onSwitchTrip(event.target.value)}
            >
              {trips.map((trip) => (
                <option key={trip.id} value={trip.id}>
                  {trip.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <button type="button" className="more-sheet-action" onClick={onPlanTrip}>
          <Plus size={16} />
          Plan a new trip
          <ArrowRight size={15} />
        </button>

        <button type="button" className="more-sheet-action" onClick={onEditLanding}>
          <Sparkles size={16} />
          Edit landing page
          <ArrowRight size={15} />
        </button>

        <button type="button" className="more-sheet-action more-sheet-signout" onClick={onSignOut}>
          <LogOut size={16} />
          Sign out
          <ArrowRight size={15} />
        </button>
      </div>
    </Modal>
  )
}
