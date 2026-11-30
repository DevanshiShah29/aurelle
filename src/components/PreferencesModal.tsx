import { useEffect, useState } from 'react'
import { Plus, Sparkles, X } from 'lucide-react'
import { DEFAULT_PREFERENCES } from '../data/categories'
import { useWardrobe } from '../context/WardrobeContext'
import { Modal } from './ui'

export function PreferencesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setPreferences, notify } = useWardrobe()
  const [values, setValues] = useState<string[]>([])
  const [input, setInput] = useState('')

  useEffect(() => {
    if (open) {
      setValues(state.preferences)
      setInput('')
    }
  }, [open, state.preferences])

  const addValue = (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) return
    if (values.some((entry) => entry.toLowerCase() === trimmed.toLowerCase())) {
      setInput('')
      return
    }
    setValues((current) => [...current, trimmed])
    setInput('')
  }

  const suggestions = DEFAULT_PREFERENCES.filter(
    (suggestion) => !values.some((entry) => entry.toLowerCase() === suggestion.toLowerCase()),
  )

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Your style profile"
      kicker="A note to your stylist"
      size="medium"
      footer={
        <div className="modal-footer-actions modal-footer-actions-right">
          <button type="button" className="button button-quiet" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={() => {
              setPreferences(values)
              notify('Style profile updated')
              onClose()
            }}
          >
            Save profile
          </button>
        </div>
      }
    >
      <div className="form-stack">
        <p className="body-copy">
          These notes shape the little styling cues throughout your trip. Add anything that feels like you.
        </p>

        <div className="preference-chip-list">
          {values.map((value) => (
            <span key={value} className="preference-chip">
              {value}
              <button type="button" onClick={() => setValues((current) => current.filter((entry) => entry !== value))} aria-label={`Remove ${value}`}>
                <X size={13} />
              </button>
            </span>
          ))}
          {values.length === 0 && <span className="field-hint">No notes yet — add your first below.</span>}
        </div>

        <form
          className="preference-add"
          onSubmit={(event) => {
            event.preventDefault()
            addValue(input)
          }}
        >
          <input
            className="text-input"
            placeholder="e.g. Love soft pink and cream tones"
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
          <button type="submit" className="button button-secondary" disabled={!input.trim()}>
            <Plus size={16} />
            Add
          </button>
        </form>

        {suggestions.length > 0 && (
          <div className="preference-suggestions">
            <p className="field-label">
              <Sparkles size={14} />
              Gentle suggestions
            </p>
            <div className="preference-suggestion-row">
              {suggestions.map((suggestion) => (
                <button
                  type="button"
                  key={suggestion}
                  className="suggestion-chip"
                  onClick={() => addValue(suggestion)}
                >
                  <Plus size={12} />
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
