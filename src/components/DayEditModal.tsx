import { useEffect, useState } from 'react'
import { CalendarDays, MapPin, Sparkles } from 'lucide-react'
import { useWardrobe } from '../context/WardrobeContext'
import { formatDate, splitList } from '../lib/utils'
import type { TripDay } from '../types'
import { FormError, Modal } from './ui'

export function DayEditModal({
  open,
  onClose,
  day,
  tripId,
}: {
  open: boolean
  onClose: () => void
  day: TripDay | null
  tripId: string | null
}) {
  const { updateDay, notify } = useWardrobe()
  const [title, setTitle] = useState('')
  const [destination, setDestination] = useState('')
  const [places, setPlaces] = useState('')
  const [activities, setActivities] = useState('')
  const [low, setLow] = useState('')
  const [high, setHigh] = useState('')
  const [condition, setCondition] = useState('')
  const [weatherNote, setWeatherNote] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !day) return
    setTitle(day.title)
    setDestination(day.destination)
    setPlaces(day.places.join(', '))
    setActivities(day.activities.join(', '))
    setLow(day.weather.low?.toString() ?? '')
    setHigh(day.weather.high?.toString() ?? '')
    setCondition(day.weather.condition)
    setWeatherNote(day.weather.note)
    setNote(day.note)
    setError('')
  }, [open, day])

  if (!day) return null

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!tripId) return
    if (!title.trim()) return setError('Add a title for this day.')
    if (low && high && Number(low) > Number(high)) return setError('The low temperature cannot be higher than the high.')

    updateDay(tripId, day.id, {
      title: title.trim(),
      destination: destination.trim(),
      places: splitList(places),
      activities: splitList(activities),
      weather: {
        low: low === '' ? null : Number(low),
        high: high === '' ? null : Number(high),
        condition: condition.trim(),
        note: weatherNote.trim(),
      },
      note: note.trim(),
    })
    notify('Day details updated')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Day ${day.dayNumber} details`}
      kicker={formatDate(day.date, { weekday: 'long', month: 'long', day: 'numeric' })}
      size="large"
      variant="sheet"
      footer={
        <div className="modal-footer-actions modal-footer-actions-right">
          <button type="button" className="button button-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="day-form" className="button button-primary">
            Save day
          </button>
        </div>
      }
    >
      <form id="day-form" className="form-stack" onSubmit={handleSubmit}>
        <div className="form-grid-two">
          <label className="field">
            <span className="field-label">Day title</span>
            <input className="text-input" value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Destination</span>
            <div className="input-with-icon">
              <MapPin size={15} />
              <input
                className="text-input"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                placeholder="Where you'll be"
              />
            </div>
          </label>
        </div>

        <div className="form-grid-two">
          <label className="field">
            <span className="field-label">
              Places to visit <span className="field-optional">comma separated</span>
            </span>
            <textarea
              className="text-input text-area"
              rows={3}
              value={places}
              onChange={(event) => setPlaces(event.target.value)}
              placeholder="Kasar Devi Temple, Kausani Tea Gardens"
            />
          </label>
          <label className="field">
            <span className="field-label">
              Activities <span className="field-optional">comma separated</span>
            </span>
            <textarea
              className="text-input text-area"
              rows={3}
              value={activities}
              onChange={(event) => setActivities(event.target.value)}
              placeholder="Temple visit, tea garden walk"
            />
          </label>
        </div>

        <div className="day-form-weather">
          <div className="day-form-weather-title">
            <CalendarDays size={16} />
            <span>Weather & forecast</span>
          </div>
          <div className="weather-input-grid">
            <label className="field">
              <span className="field-label">Low °C</span>
              <input
                type="number"
                className="text-input"
                value={low}
                onChange={(event) => setLow(event.target.value)}
                placeholder="4"
              />
            </label>
            <label className="field">
              <span className="field-label">High °C</span>
              <input
                type="number"
                className="text-input"
                value={high}
                onChange={(event) => setHigh(event.target.value)}
                placeholder="17"
              />
            </label>
            <label className="field weather-condition-field">
              <span className="field-label">Conditions</span>
              <input
                className="text-input"
                value={condition}
                onChange={(event) => setCondition(event.target.value)}
                placeholder="Clear & crisp"
              />
            </label>
          </div>
          <label className="field">
            <span className="field-label">
              Weather note <span className="field-optional">optional</span>
            </span>
            <input
              className="text-input"
              value={weatherNote}
              onChange={(event) => setWeatherNote(event.target.value)}
              placeholder="Cold after sunset; carry a warm layer"
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">
            Small note for this day <span className="field-optional">optional</span>
          </span>
          <textarea
            className="text-input text-area"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Anything to remember about the plan or the dress code…"
          />
        </label>

        {error && <FormError>{error}</FormError>}
        <div className="form-reassurance">
          <Sparkles size={14} />
          Weather and activity details help the outfit ratings feel useful.
        </div>
      </form>
    </Modal>
  )
}
