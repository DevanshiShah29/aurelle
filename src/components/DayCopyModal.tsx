import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { ArrowRight, Check, Copy, Sparkles } from 'lucide-react'
import { useWardrobe } from '../context/WardrobeContext'
import { listCopyableDayLooks } from '../lib/copyDay'
import {
  buildIncomingSelections,
  dayFitNote,
  roleSelections,
  samePicks,
  summariseAssignment,
  wishlistPickCount,
  type AssignmentSummary,
} from '../lib/lookAssignments'
import { evaluateOutfit } from '../lib/outfit'
import { cn, formatDate } from '../lib/utils'
import type { SelectionCategory, SelectionRole, Trip, TripDay } from '../types'
import { MiniLookPhotos } from './OutfitBits'
import { EmptyState, Modal } from './ui'

function summaryLabel(summary: AssignmentSummary) {
  const parts: string[] = []
  if (summary.added) parts.push(`Adds ${summary.added}`)
  if (summary.replaced) parts.push(`Replaces ${summary.replaced}`)
  if (summary.cleared) parts.push(`Clears ${summary.cleared}`)
  if (summary.kept) parts.push(`Keeps ${summary.kept}`)
  return parts.join(' · ') || 'No change'
}

function roleLabel(role: SelectionRole) {
  return role === 'primary' ? 'Primary' : 'Backup'
}

export function DayCopyModal({
  open,
  onClose,
  trip,
  day,
  initialRole,
  onCopied,
}: {
  open: boolean
  onClose: () => void
  trip: Trip
  day: TripDay
  initialRole: SelectionRole
  onCopied: (info: {
    targetRole: SelectionRole
    sourceDayNumber: number
    sourceRole: SelectionRole
    appliedPicks: Partial<Record<SelectionCategory, string>>
    previousPicks: Partial<Record<SelectionCategory, string>>
  }) => void
}) {
  const { state, copyDayLook, notify } = useWardrobe()
  const [targetRole, setTargetRole] = useState<SelectionRole>(initialRole)
  const [selectedKey, setSelectedKey] = useState<string>('')
  const rowRefs = useRef(new Map<string, HTMLButtonElement>())
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    const key = pendingFocus.current
    if (!key) return
    pendingFocus.current = null
    rowRefs.current.get(key)?.focus()
  }, [selectedKey])

  const options = useMemo(
    () => listCopyableDayLooks(trip, state.selections, state.wardrobe, day.id, targetRole),
    [trip, state.selections, state.wardrobe, day.id, targetRole],
  )

  useEffect(() => {
    if (!open) return
    setTargetRole(initialRole)
    setSelectedKey('')
  }, [open, initialRole])

  useEffect(() => {
    if (options.length === 0) {
      setSelectedKey('')
      return
    }
    if (!options.some((entry) => entry.key === selectedKey)) {
      setSelectedKey(options[0].key)
    }
  }, [options, selectedKey])

  const selected = options.find((entry) => entry.key === selectedKey) ?? null
  const daySelections = state.selections[day.id]
  const picks = selected?.picks ?? {}
  const isAlreadyMatching =
    Boolean(selected) && samePicks(picks, roleSelections(daySelections, targetRole))

  const summary = useMemo(
    () => summariseAssignment(picks, daySelections, targetRole),
    [picks, daySelections, targetRole],
  )
  const incomingSelections = useMemo(
    () => buildIncomingSelections(picks, targetRole),
    [picks, targetRole],
  )
  const incoming = useMemo(
    () =>
      selected
        ? evaluateOutfit(day, incomingSelections, targetRole, state.wardrobe, state.preferences)
        : null,
    [day, selected, incomingSelections, targetRole, state.wardrobe, state.preferences],
  )
  const fitNote = incoming ? dayFitNote(incoming, day) : null
  const wishlistCount = wishlistPickCount(picks, state.wardrobe)
  const warning = incoming?.evaluation.warnings[0] ?? null

  const confirmLabel = !selected
    ? 'Copy look'
    : isAlreadyMatching
      ? 'Already matches'
      : summary.currentCount > 0
        ? `Replace Day ${day.dayNumber} · ${roleLabel(targetRole)}`
        : `Copy to Day ${day.dayNumber} · ${roleLabel(targetRole)}`

  const handleCopy = () => {
    if (!selected || isAlreadyMatching) return
    const { appliedPicks, previousPicks } = copyDayLook(day.id, targetRole, selected.picks)
    notify(
      `Copied Day ${selected.day.dayNumber} (${roleLabel(selected.sourceRole)}) to Day ${day.dayNumber} (${roleLabel(targetRole)}).`,
    )
    onCopied({
      targetRole,
      sourceDayNumber: selected.day.dayNumber,
      sourceRole: selected.sourceRole,
      appliedPicks,
      previousPicks,
    })
    onClose()
  }

  const handleRowKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (options.length === 0) return
    if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(event.key)) {
      return
    }
    event.preventDefault()

    let nextIndex = index
    if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = options.length - 1
    else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (index + 1) % options.length
    } else {
      nextIndex = (index - 1 + options.length) % options.length
    }

    const next = options[nextIndex]
    pendingFocus.current = next.key
    setSelectedKey(next.key)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      kicker={`Day ${day.dayNumber} · ${day.title}`}
      title="Copy a look from another day"
      size="medium"
      variant="sheet"
      footer={
        options.length > 0 ? (
          <div className="modal-footer-actions">
            <button type="button" className="button button-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="button button-primary"
              disabled={!selected || isAlreadyMatching}
              onClick={handleCopy}
            >
              <Check size={16} />
              {confirmLabel}
            </button>
          </div>
        ) : undefined
      }
    >
      {options.length === 0 ? (
        <EmptyState
          icon={<Copy size={28} />}
          title="No styled looks to copy yet"
          copy="Style a primary or backup look on another day (or in the other slot), then copy it here in one tap."
        />
      ) : (
        <div className="assign-look-modal">
          <div className="assign-look-controls">
            <div className="assign-look-role-group">
              <span className="assign-look-role-label">Copy into</span>
              <div className="segmented-control" role="group" aria-label="Destination look slot">
                <button
                  type="button"
                  className={cn('segment', targetRole === 'primary' && 'is-active')}
                  onClick={() => setTargetRole('primary')}
                >
                  Primary look
                </button>
                <button
                  type="button"
                  className={cn('segment', targetRole === 'secondary' && 'is-active')}
                  onClick={() => setTargetRole('secondary')}
                >
                  Backup look
                </button>
              </div>
            </div>
          </div>

          {selected && (
            <div className="assign-preview" aria-label="Copy look preview">
              <div className="assign-preview-side">
                <span className="assign-preview-label">
                  Current · {roleLabel(targetRole)}
                </span>
                <MiniLookPhotos
                  selections={daySelections}
                  role={targetRole}
                  wardrobe={state.wardrobe}
                  size="small"
                />
              </div>
              <div className="assign-preview-side">
                <span className="assign-preview-label">
                  From Day {selected.day.dayNumber} · {roleLabel(selected.sourceRole)}
                </span>
                <MiniLookPhotos
                  selections={incomingSelections}
                  role={targetRole}
                  wardrobe={state.wardrobe}
                  size="small"
                />
              </div>
              <div className="assign-preview-notes">
                <p className="copy-day-route-line">
                  <strong>
                    Day {selected.day.dayNumber} ({roleLabel(selected.sourceRole)})
                  </strong>
                  <ArrowRight size={13} aria-hidden="true" />
                  <strong>
                    Day {day.dayNumber} ({roleLabel(targetRole)})
                  </strong>
                </p>
                <p className="assign-preview-summary">{summaryLabel(summary)}</p>
                {fitNote && <p className="assign-preview-fit">{fitNote}</p>}
                {wishlistCount > 0 && (
                  <p>
                    Includes {wishlistCount} wishlist {wishlistCount === 1 ? 'piece' : 'pieces'}.
                  </p>
                )}
                {warning && <p className="assign-preview-warning">{warning}</p>}
              </div>
            </div>
          )}

          <div
            className="assign-day-list"
            role="radiogroup"
            aria-label="Choose a day look to copy"
            aria-orientation="vertical"
          >
            {options.map((option, index) => {
              const isSelected = option.key === selectedKey
              const previewSelections = buildIncomingSelections(option.picks, 'primary')
              const isMatch = samePicks(option.picks, roleSelections(daySelections, targetRole))

              return (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  ref={(node) => {
                    if (node) rowRefs.current.set(option.key, node)
                    else rowRefs.current.delete(option.key)
                  }}
                  className={cn('assign-day-row', isSelected && 'is-selected')}
                  onClick={() => setSelectedKey(option.key)}
                  onKeyDown={(event) => handleRowKeyDown(event, index)}
                >
                  <div className="assign-day-main">
                    <div className="assign-day-head">
                      <strong className="assign-day-title">
                        Day {option.day.dayNumber} · {roleLabel(option.sourceRole)}
                      </strong>
                      {isMatch && (
                        <span className="assign-day-match">
                          <Sparkles size={12} />
                          Matches current
                        </span>
                      )}
                    </div>
                    <p className="assign-day-status">
                      {formatDate(option.day.date)}
                      {option.day.destination ? ` · ${option.day.destination}` : ''} ·{' '}
                      {option.pieceCount} {option.pieceCount === 1 ? 'piece' : 'pieces'}
                    </p>
                  </div>
                  <div className="assign-day-preview">
                    <MiniLookPhotos
                      selections={previewSelections}
                      role="primary"
                      wardrobe={state.wardrobe}
                      size="small"
                    />
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </Modal>
  )
}
