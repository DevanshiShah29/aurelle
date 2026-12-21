import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Check, Layers3, Search, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useWardrobe } from '../context/WardrobeContext'
import { SELECTION_CATEGORY_ORDER } from '../data/categories'
import {
  buildIncomingSelections,
  dayFitNote,
  roleSelections,
  samePicks,
  summariseAssignment,
  wishlistPickCount,
  type AssignmentSummary,
} from '../lib/lookAssignments'
import { filterLooks, sortLooks } from '../lib/lookbook'
import { evaluateOutfit } from '../lib/outfit'
import { cn } from '../lib/utils'
import type { LookAssignmentResult, SelectionCategory, SelectionRole, TripDay } from '../types'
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

export function DayLookbookModal({
  open,
  onClose,
  day,
  initialRole,
  onApplied,
}: {
  open: boolean
  onClose: () => void
  day: TripDay
  initialRole: SelectionRole
  onApplied: (
    role: SelectionRole,
    lookName: string,
    picks: Partial<Record<SelectionCategory, string>>,
    result: LookAssignmentResult,
  ) => void
}) {
  const { state, assignLook, notify } = useWardrobe()
  const [role, setRole] = useState<SelectionRole>(initialRole)
  const [search, setSearch] = useState('')
  const [selectedLookId, setSelectedLookId] = useState<string>('')
  const lookRefs = useRef(new Map<string, HTMLButtonElement>())
  const pendingLookFocus = useRef<string | null>(null)

  useEffect(() => {
    const lookId = pendingLookFocus.current
    if (!lookId) return
    pendingLookFocus.current = null
    lookRefs.current.get(lookId)?.focus()
  }, [selectedLookId])

  const looks = useMemo(() => {
    const saved = state.looks ?? []
    const itemById = new Map(state.wardrobe.map((item) => [item.id, item]))
    const collectionById = new Map(
      (state.lookCollections ?? []).map((collection) => [collection.id, collection]),
    )
    const filtered = filterLooks(
      saved,
      { query: search, collectionId: 'all', occasion: '' },
      itemById,
      collectionById,
    )
    return sortLooks(filtered, 'updated')
  }, [state.looks, state.lookCollections, state.wardrobe, search])

  useEffect(() => {
    if (!open) return
    setRole(initialRole)
    setSearch('')
    setSelectedLookId((state.looks ?? [])[0]?.id ?? '')
    // Intentionally omit `state.looks` so live sync updates never reset in-progress selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialRole])

  useEffect(() => {
    if (looks.length === 0) {
      setSelectedLookId('')
      return
    }
    if (!looks.some((look) => look.id === selectedLookId)) {
      setSelectedLookId(looks[0].id)
    }
  }, [looks, selectedLookId])

  const selectedLook = looks.find((look) => look.id === selectedLookId) ?? null
  const daySelections = state.selections[day.id]
  const picks = selectedLook?.picks ?? {}
  const pieceCount = SELECTION_CATEGORY_ORDER.filter((cat) => Boolean(picks[cat])).length
  const isAlreadyWearing =
    pieceCount > 0 && samePicks(picks, roleSelections(daySelections, role))

  const summary = useMemo(
    () => summariseAssignment(picks, daySelections, role),
    [picks, daySelections, role],
  )
  const incomingSelections = useMemo(() => buildIncomingSelections(picks, role), [picks, role])
  const incoming = useMemo(
    () =>
      selectedLook
        ? evaluateOutfit(day, incomingSelections, role, state.wardrobe, state.preferences)
        : null,
    [day, selectedLook, incomingSelections, role, state.wardrobe, state.preferences],
  )
  const fitNote = incoming ? dayFitNote(incoming, day) : null
  const wishlistCount = wishlistPickCount(picks, state.wardrobe)
  const warning = incoming?.evaluation.warnings[0] ?? null

  const confirmLabel = !selectedLook
    ? 'Apply look'
    : isAlreadyWearing
      ? 'Already wearing'
      : summary.currentCount > 0
        ? `Replace ${role === 'primary' ? 'primary' : 'backup'} look`
        : `Apply to ${role === 'primary' ? 'primary' : 'backup'}`

  const handleApply = () => {
    if (!selectedLook || pieceCount === 0 || isAlreadyWearing) return
    const appliedPicks = { ...selectedLook.picks }
    const result = assignLook(day.id, role, appliedPicks, selectedLook.id)
    const roleLabel = role === 'primary' ? 'Primary look' : 'Backup look'
    notify(`Applied “${selectedLook.name}” as ${roleLabel} for Day ${day.dayNumber}.`)
    onApplied(role, selectedLook.name, appliedPicks, result)
    onClose()
  }

  const handleLookKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (looks.length === 0) return
    if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(event.key)) {
      return
    }
    event.preventDefault()

    let nextIndex = index
    if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = looks.length - 1
    else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (index + 1) % looks.length
    } else {
      nextIndex = (index - 1 + looks.length) % looks.length
    }

    const nextLook = looks[nextIndex]
    pendingLookFocus.current = nextLook.id
    setSelectedLookId(nextLook.id)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      kicker={`Day ${day.dayNumber} · ${day.title}`}
      title="Apply a saved look"
      size="medium"
      variant="sheet"
      footer={
        (state.looks ?? []).length > 0 ? (
          <div className="modal-footer-split">
            <Link to="/looks" className="button button-ghost" onClick={onClose}>
              Open Lookbook
            </Link>
            <div className="modal-footer-actions">
              <button type="button" className="button button-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="button button-primary"
                disabled={!selectedLook || pieceCount === 0 || isAlreadyWearing}
                onClick={handleApply}
              >
                <Check size={16} />
                {confirmLabel}
              </button>
            </div>
          </div>
        ) : undefined
      }
    >
      {(state.looks ?? []).length === 0 ? (
        <EmptyState
          icon={<Layers3 size={28} />}
          title="No saved looks yet"
          copy="Create an outfit in your Lookbook first, then apply it to any trip day in one tap."
          action={
            <Link to="/looks" className="button button-primary" onClick={onClose}>
              Go to Lookbook
            </Link>
          }
        />
      ) : (
        <div className="assign-look-modal">
          <div className="assign-look-controls">
            <label className="looks-picker-search day-lookbook-search">
              <Search size={15} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search saved looks…"
              />
            </label>

            <div className="assign-look-role-group">
              <span className="assign-look-role-label">Apply to</span>
              <div className="segmented-control" role="group" aria-label="Look slot">
                <button
                  type="button"
                  className={cn('segment', role === 'primary' && 'is-active')}
                  onClick={() => setRole('primary')}
                >
                  Primary look
                </button>
                <button
                  type="button"
                  className={cn('segment', role === 'secondary' && 'is-active')}
                  onClick={() => setRole('secondary')}
                >
                  Backup look
                </button>
              </div>
            </div>
          </div>

          {selectedLook && (
            <div className="assign-preview" aria-label="Look application preview">
              <div className="assign-preview-side">
                <span className="assign-preview-label">Current</span>
                <MiniLookPhotos
                  selections={daySelections}
                  role={role}
                  wardrobe={state.wardrobe}
                  size="small"
                />
              </div>
              <div className="assign-preview-side">
                <span className="assign-preview-label">Incoming</span>
                <MiniLookPhotos
                  selections={incomingSelections}
                  role={role}
                  wardrobe={state.wardrobe}
                  size="small"
                />
              </div>
              <div className="assign-preview-notes">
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

          {looks.length === 0 ? (
            <p className="day-lookbook-empty">No saved looks match “{search}”.</p>
          ) : (
            <div
              className="assign-day-list"
              role="radiogroup"
              aria-label="Choose a saved look"
              aria-orientation="vertical"
            >
              {looks.map((look, index) => {
                const isSelected = look.id === selectedLookId
                const lookSelections = buildIncomingSelections(look.picks, 'primary')
                const isMatch = samePicks(look.picks, roleSelections(daySelections, role))
                const count = SELECTION_CATEGORY_ORDER.filter((cat) =>
                  Boolean(look.picks[cat]),
                ).length

                return (
                  <button
                    key={look.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    ref={(node) => {
                      if (node) lookRefs.current.set(look.id, node)
                      else lookRefs.current.delete(look.id)
                    }}
                    className={cn('assign-day-row', isSelected && 'is-selected')}
                    onClick={() => setSelectedLookId(look.id)}
                    onKeyDown={(event) => handleLookKeyDown(event, index)}
                  >
                    <div className="assign-day-main">
                      <div className="assign-day-head">
                        <strong className="assign-day-title">{look.name}</strong>
                        {isMatch && (
                          <span className="assign-day-match">
                            <Sparkles size={12} />
                            Current look
                          </span>
                        )}
                      </div>
                      <p className="assign-day-status">
                        {count} {count === 1 ? 'piece' : 'pieces'}
                        {look.occasions?.length ? ` · ${look.occasions.slice(0, 2).join(', ')}` : ''}
                      </p>
                    </div>
                    <div className="assign-day-preview">
                      <MiniLookPhotos
                        selections={lookSelections}
                        role="primary"
                        wardrobe={state.wardrobe}
                        size="small"
                      />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
