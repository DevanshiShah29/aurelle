import { Check, Heart } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useWardrobe } from '../context/WardrobeContext'
import {
  buildIncomingSelections,
  buildPropagationTargets,
  dayFitNote,
  summariseAssignment,
  wishlistPickCount,
  type AssignmentSummary,
  type LookPropagationUndoRecord,
} from '../lib/lookAssignments'
import { evaluateOutfit } from '../lib/outfit'
import { cn, formatDate } from '../lib/utils'
import type { SavedLook } from '../types'
import { MiniLookPhotos } from './OutfitBits'
import { Modal } from './ui'

function summaryLabel(summary: AssignmentSummary) {
  const parts: string[] = []
  if (summary.added) parts.push(`Adds ${summary.added}`)
  if (summary.replaced) parts.push(`Replaces ${summary.replaced}`)
  if (summary.cleared) parts.push(`Clears ${summary.cleared}`)
  if (summary.kept) parts.push(`Keeps ${summary.kept}`)
  return parts.join(' · ') || 'No change'
}

export function PropagateLookModal({
  open,
  onClose,
  look,
  onPropagated,
}: {
  open: boolean
  onClose: () => void
  look: SavedLook | null
  onPropagated: (updatedCount: number, undoRecord: LookPropagationUndoRecord) => void
}) {
  const { state, propagateLookToDays, notify } = useWardrobe()
  const [checkedKeys, setCheckedKeys] = useState<Set<string>>(() => new Set())

  const targets = useMemo(() => {
    if (!look) return []
    return buildPropagationTargets(
      look,
      state.lookAssignments ?? [],
      state.trips,
      state.selections,
    )
  }, [look, state.lookAssignments, state.trips, state.selections])

  useEffect(() => {
    if (!open || !look) return
    setCheckedKeys(
      new Set(targets.map((entry) => `${entry.record.dayId}::${entry.record.role}`)),
    )
    // Intentionally initialize selection when opening the modal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, look?.id])

  const selectedTargets = useMemo(
    () =>
      targets.filter((entry) =>
        checkedKeys.has(`${entry.record.dayId}::${entry.record.role}`),
      ),
    [targets, checkedKeys],
  )

  const wishlistCount = useMemo(
    () => (look ? wishlistPickCount(look.picks, state.wardrobe) : 0),
    [look, state.wardrobe],
  )

  const toggleTarget = (key: string) => {
    setCheckedKeys((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const handleConfirm = () => {
    if (!look || selectedTargets.length === 0) return
    const { updatedCount, undoRecord } = propagateLookToDays(
      look.id,
      look.picks,
      selectedTargets.map((entry) => ({
        dayId: entry.record.dayId,
        role: entry.record.role,
      })),
    )
    if (updatedCount > 0 && undoRecord) {
      notify(
        `Updated ${updatedCount} ${updatedCount === 1 ? 'assigned day' : 'assigned days'} to match “${look.name}”.`,
      )
      onPropagated(updatedCount, undoRecord)
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      kicker="Update assigned days"
      title={look ? `Update days for “${look.name}”` : 'Update assigned days'}
      size="medium"
      variant="sheet"
      footer={
        targets.length > 0 ? (
          <div className="modal-footer-split">
            <span className="bulk-footer-note">
              Only checked day roles change; the opposite role on each day stays untouched.
            </span>
            <div className="modal-footer-actions">
              <button type="button" className="button button-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="button button-primary"
                disabled={selectedTargets.length === 0}
                onClick={handleConfirm}
              >
                <Check size={16} />
                Update {selectedTargets.length}{' '}
                {selectedTargets.length === 1 ? 'day' : 'days'}
              </button>
            </div>
          </div>
        ) : undefined
      }
    >
      {targets.length === 0 ? (
        <p className="bulk-preview-empty">
          Every assigned day already wears the current version of this look.
        </p>
      ) : (
        <div className="propagate-modal">
          {wishlistCount > 0 && (
            <p className="propagate-wishlist-note">
              <Heart size={12} fill="currentColor" aria-hidden="true" />
              Includes {wishlistCount} wishlist {wishlistCount === 1 ? 'piece' : 'pieces'}.
            </p>
          )}
          <div className="propagate-target-list">
            {targets.map(({ record, trip, day }) => {
              const key = `${record.dayId}::${record.role}`
              const checked = checkedKeys.has(key)
              const daySelections = state.selections[day.id]
              const summary = look
                ? summariseAssignment(look.picks, daySelections, record.role)
                : null
              const incomingSelections = look
                ? buildIncomingSelections(look.picks, record.role)
                : {}
              const incoming = look
                ? evaluateOutfit(
                    day,
                    incomingSelections,
                    record.role,
                    state.wardrobe,
                    state.preferences,
                  )
                : null
              const fitNote = incoming ? dayFitNote(incoming, day) : null

              return (
                <label
                  key={key}
                  className={cn('propagate-target-row', checked && 'is-checked')}
                >
                  <div className="propagate-target-head">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTarget(key)}
                    />
                    <div className="propagate-target-title">
                      <strong>
                        Day {day.dayNumber} · {day.title} ({record.role === 'primary' ? 'Primary' : 'Backup'})
                      </strong>
                      <span>
                        {trip.name} · {formatDate(day.date, { day: 'numeric', month: 'short' })}
                        {summary ? ` · ${summaryLabel(summary)}` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="propagate-target-preview">
                    <div>
                      <span className="assign-preview-label">Current</span>
                      <MiniLookPhotos
                        selections={daySelections}
                        role={record.role}
                        wardrobe={state.wardrobe}
                        size="small"
                      />
                    </div>
                    <div>
                      <span className="assign-preview-label">Incoming</span>
                      <MiniLookPhotos
                        selections={incomingSelections}
                        role={record.role}
                        wardrobe={state.wardrobe}
                        size="small"
                      />
                    </div>
                  </div>
                  {fitNote && <p className="propagate-fit-note">{fitNote}</p>}
                </label>
              )
            })}
          </div>
        </div>
      )}
    </Modal>
  )
}
