import { useEffect, useMemo, useState } from 'react'
import { CalendarRange, MapPin, Trash2 } from 'lucide-react'
import { useWardrobe } from '../context/WardrobeContext'
import { addDays, getInclusiveDates, toIsoDate } from '../lib/utils'
import type { Trip } from '../types'
import { ConfirmDialog, FormError, Modal } from './ui'

interface TripFormModalProps {
  open: boolean
  onClose: () => void
  trip?: Trip | null
  onSaved?: (tripId: string) => void
  onDeleted?: () => void
}

export function TripFormModal({ open, onClose, trip, onSaved, onDeleted }: TripFormModalProps) {
  const { createTrip, updateTrip, deleteTrip, notify } = useWardrobe()
  const [name, setName] = useState('')
  const [destination, setDestination] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const today = toIsoDate(new Date())
    setName(trip?.name ?? '')
    setDestination(trip?.destination ?? '')
    setStartDate(trip?.startDate ?? addDays(today, 14))
    setEndDate(trip?.endDate ?? addDays(today, 18))
    setDescription(trip?.description ?? '')
    setError('')
    setConfirmDeleteOpen(false)
  }, [open, trip])

  const previewDates = useMemo(
    () => getInclusiveDates(startDate, endDate),
    [startDate, endDate],
  )

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return setError('Give your trip a name.')
    if (!destination.trim()) return setError('Add a destination.')
    if (!startDate || !endDate) return setError('Choose your travel dates.')
    if (endDate < startDate) return setError('The return date needs to be after the start date.')
    if (previewDates.length > 30) return setError('Trips can be up to 30 days in this planner.')

    const input = { name, destination, startDate, endDate, description }

    if (trip) {
      updateTrip(trip.id, input)
      notify('Trip details updated')
      onSaved?.(trip.id)
    } else {
      const id = createTrip(input)
      notify('New trip created')
      onSaved?.(id)
    }
    onClose()
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={trip ? 'Trip details' : 'Plan a new trip'}
        kicker={trip ? 'Make it yours' : 'A new adventure'}
        size="medium"
        footer={
          <div className="modal-footer-split">
            {trip ? (
              <button
                type="button"
                className="button button-quiet button-danger-text"
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 size={16} />
                Delete trip
              </button>
            ) : (
              <span />
            )}
            <div className="modal-footer-actions">
              <button type="button" className="button button-quiet" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" form="trip-form" className="button button-primary">
                {trip ? 'Save changes' : 'Create trip'}
              </button>
            </div>
          </div>
        }
      >
        <form id="trip-form" className="form-stack" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Trip name</span>
            <input
              className="text-input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. A winter week in the mountains"
              autoFocus
            />
          </label>

          <label className="field">
            <span className="field-label">Destination</span>
            <div className="input-with-icon">
              <MapPin size={16} />
              <input
                className="text-input"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                placeholder="City, region or country"
              />
            </div>
          </label>

          <div className="form-grid-two">
            <label className="field">
              <span className="field-label">Start date</span>
              <div className="input-with-icon">
                <CalendarRange size={16} />
                <input
                  type="date"
                  className="text-input"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </div>
            </label>
            <label className="field">
              <span className="field-label">End date</span>
              <div className="input-with-icon">
                <CalendarRange size={16} />
                <input
                  type="date"
                  className="text-input"
                  value={endDate}
                  min={startDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>
            </label>
          </div>

          <label className="field">
            <span className="field-label">
              A note about this trip <span className="field-optional">optional</span>
            </span>
            <textarea
              className="text-input text-area"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="The mood, the plan, what you're most excited about..."
              rows={3}
            />
          </label>

          <div className="trip-form-preview">
            <span className="trip-form-preview-icon">✦</span>
            <span>
              {previewDates.length > 0
                ? `${previewDates.length} ${previewDates.length === 1 ? 'day' : 'days'} · ${Math.max(previewDates.length - 1, 0)} ${Math.max(previewDates.length - 1, 0) === 1 ? 'night' : 'nights'}`
                : 'Choose dates to see your trip length'}
            </span>
          </div>

          {error && <FormError>{error}</FormError>}
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Delete this trip?"
        message="This removes the trip, its itinerary and all outfit plans for its days. Your wardrobe photos and items will stay safe."
        confirmLabel="Delete trip"
        onConfirm={() => {
          if (!trip) return
          deleteTrip(trip.id)
          notify('Trip deleted')
          onClose()
          onDeleted?.()
        }}
      />
    </>
  )
}
