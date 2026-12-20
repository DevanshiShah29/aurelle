import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, Info, Shirt, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useWardrobe } from '../context/WardrobeContext'
import { CATEGORY_META } from '../data/categories'
import { OCCASION_PRESETS } from '../data/occasions'
import {
  buildOccasionSuggestions,
  OCCASION_CONTEXT_OPTIONS,
  type OccasionContextKey,
  type OccasionSuggestion,
} from '../lib/occasionStylist'
import { isOwned } from '../lib/ownership'
import { cn } from '../lib/utils'
import { Modal } from './ui'

function contextLabel(key: OccasionContextKey) {
  return OCCASION_CONTEXT_OPTIONS.find((option) => option.key === key)?.label ?? key
}

function SuggestionCard({
  suggestion,
  index,
  onUseSuggestion,
}: {
  suggestion: OccasionSuggestion
  index: number
  onUseSuggestion: (suggestion: OccasionSuggestion) => void
}) {
  return (
    <li className="occasion-style-suggestion">
      <div className="occasion-style-suggestion-head">
        <span className="occasion-style-suggestion-title">Suggestion {index + 1}</span>
        <span
          className={cn(
            'occasion-style-badge',
            suggestion.complete ? 'is-complete' : 'is-partial',
          )}
        >
          {suggestion.complete && <CheckCircle2 size={12} aria-hidden="true" />}
          {suggestion.complete ? 'Complete look' : 'Partial look'}
        </span>
      </div>

      <ul className="occasion-style-pieces" aria-label={`Pieces in suggestion ${index + 1}`}>
        {suggestion.pieces.map((piece) => {
          const meta = CATEGORY_META[piece.category]
          return (
            <li key={piece.id} className="occasion-style-piece">
              <span
                className="occasion-style-piece-dot"
                style={{ background: meta.color }}
                aria-hidden="true"
              />
              <div className="occasion-style-piece-copy">
                <strong>{piece.name}</strong>
                <span>
                  {piece.id} · {piece.category}
                  {piece.style ? ` · ${piece.style}` : ''}
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      {suggestion.reasons.length > 0 && (
        <ul className="occasion-style-reasons">
          {suggestion.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}

      {suggestion.missing.length > 0 && (
        <p className="occasion-style-missing">
          Missing: {suggestion.missing.join(' · ')}
        </p>
      )}

      {suggestion.unmetContext.length > 0 && (
        <p className="occasion-style-unmet">
          Not confirmed by saved details: {suggestion.unmetContext.map(contextLabel).join(' · ')}
        </p>
      )}

      <div className="occasion-style-suggestion-actions">
        <button
          type="button"
          className="button button-secondary button-small"
          onClick={() => onUseSuggestion(suggestion)}
        >
          <ArrowRight size={14} aria-hidden="true" />
          Open in Lookbook studio
        </button>
      </div>
    </li>
  )
}

/**
 * Read-only occasion styling preview. It derives suggestions locally from the
 * current owned wardrobe and existing evaluator; opening, changing or closing
 * it writes nothing to state, storage or the network. The studio handoff only
 * updates the existing Lookbook draft state after the parent's revalidation and
 * unsaved-draft guard.
 */
export function OccasionStylingModal({
  open,
  onClose,
  onUseSuggestion,
}: {
  open: boolean
  onClose: () => void
  onUseSuggestion: (
    suggestion: OccasionSuggestion,
    occasion: string,
  ) => string | null
}) {
  const { state } = useWardrobe()
  const [occasion, setOccasion] = useState('')
  const [context, setContext] = useState<OccasionContextKey[]>([])
  const [handoffError, setHandoffError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setOccasion('')
    setContext([])
    setHandoffError(null)
  }, [open])

  const ownedCount = useMemo(
    () => state.wardrobe.filter(isOwned).length,
    [state.wardrobe],
  )

  const result = useMemo(() => {
    if (!occasion.trim()) return null
    return buildOccasionSuggestions({
      occasion,
      wardrobe: state.wardrobe,
      preferences: state.preferences,
      context,
    })
  }, [occasion, context, state.wardrobe, state.preferences])

  const toggleContext = (key: OccasionContextKey) => {
    setHandoffError(null)
    setContext((current) =>
      current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key],
    )
  }

  const handleUseSuggestion = (suggestion: OccasionSuggestion) => {
    const error = onUseSuggestion(suggestion, result?.occasion ?? occasion)
    setHandoffError(error)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Style for an occasion"
      kicker="Read-only occasion styling"
      size="large"
      variant="sheet"
      footer={
        <div className="modal-footer-split">
          <span className="occasion-style-readonly">
            <Sparkles size={13} aria-hidden="true" />
            Owned pieces only · nothing is saved or changed.
          </span>
          <div className="modal-footer-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      }
    >
      <div className="occasion-style-preview">
        <p className="occasion-style-intro">
          Compose a look for an occasion from pieces you own, using the details already saved in
          your wardrobe. Suggestions stay local and deterministic; opening one only creates an
          unsaved Lookbook studio draft.
        </p>

        {ownedCount === 0 ? (
          <div className="occasion-style-empty">
            <div className="occasion-style-empty-icon" aria-hidden="true">
              <Shirt size={26} strokeWidth={1.4} />
            </div>
            <strong>No owned pieces yet</strong>
            <p>
              Occasion suggestions use pieces you own. Add owned pieces in your wardrobe and they
              will appear here.
            </p>
            <Link to="/wardrobe" className="button button-primary button-small" onClick={onClose}>
              Go to wardrobe
            </Link>
          </div>
        ) : (
          <>
            <section className="occasion-style-field" aria-labelledby="occasion-style-brief-heading">
              <div className="occasion-style-field-head">
                <h3 id="occasion-style-brief-heading">Occasion</h3>
                <span>Presets or free text</span>
              </div>
              <div className="occasion-style-presets" role="group" aria-label="Occasion presets">
                {OCCASION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={cn(
                      'filter-chip',
                      occasion.trim().toLowerCase() === preset.toLowerCase() && 'is-active',
                    )}
                    aria-pressed={occasion.trim().toLowerCase() === preset.toLowerCase()}
                    onClick={() => {
                      setHandoffError(null)
                      setOccasion(preset)
                    }}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <label className="occasion-style-input">
                <span>Or type an occasion</span>
                <input
                  type="text"
                  value={occasion}
                  onChange={(event) => {
                    setHandoffError(null)
                    setOccasion(event.target.value)
                  }}
                  placeholder="e.g. Work dinner, Diwali party"
                />
              </label>
            </section>

            <section className="occasion-style-field" aria-labelledby="occasion-style-context-heading">
              <div className="occasion-style-field-head">
                <h3 id="occasion-style-context-heading">Context (optional)</h3>
                <span>Preferences checked against saved details</span>
              </div>
              <div className="occasion-style-context" role="group" aria-label="Occasion context">
                {OCCASION_CONTEXT_OPTIONS.map((option) => {
                  const active = context.includes(option.key)
                  return (
                    <button
                      key={option.key}
                      type="button"
                      className={cn('filter-chip', active && 'is-active')}
                      aria-pressed={active}
                      title={option.description}
                      onClick={() => toggleContext(option.key)}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
              <p className="occasion-style-context-note">
                <Info size={13} aria-hidden="true" />
                Unrecognised or missing details are never treated as confirmed suitability.
              </p>
            </section>

            {!occasion.trim() ? (
              <div className="occasion-style-prompt">
                Choose a preset or type an occasion to see owned-piece suggestions.
              </div>
            ) : result && result.suggestions.length > 0 ? (
              <>
                <p className="occasion-style-summary" role="status">
                  {result.suggestions.length}{' '}
                  {result.suggestions.length === 1 ? 'suggestion' : 'suggestions'} for{' '}
                  <strong>{result.occasion}</strong>
                  {result.matchedProfile ? ` · ${result.matchedProfile} preferences` : ''}
                  {result.usedFallback ? ' · no specific occasion cues matched' : ''}
                </p>
                {result.usedFallback && (
                  <p className="occasion-style-fallback-note">
                    No specific occasion cues were recognised, so these complete looks use your
                    existing styling rules with neutral occasion preferences.
                  </p>
                )}
                <ol className="occasion-style-list">
                  {result.suggestions.map((suggestion, index) => (
                    <SuggestionCard
                      key={suggestion.id}
                      suggestion={suggestion}
                      index={index}
                      onUseSuggestion={handleUseSuggestion}
                    />
                  ))}
                </ol>
              </>
            ) : (
              <div className="occasion-style-empty">
                <div className="occasion-style-empty-icon" aria-hidden="true">
                  <Shirt size={26} strokeWidth={1.4} />
                </div>
                <strong>No complete look to suggest yet</strong>
                <p>
                  Nothing in your owned pieces can form a complete or clearly useful partial look
                  for this brief. Try another occasion or context, or add owned pieces such as
                  shoes, a top or a bottom in the wardrobe.
                </p>
              </div>
            )}

            {handoffError && (
              <p className="form-error occasion-style-error" role="alert">
                {handoffError}
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
