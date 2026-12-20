import { useEffect, useMemo, useState } from 'react'
import { BookOpen, CheckCircle2, Info, Ruler, ScanSearch, Tag } from 'lucide-react'
import { useWardrobe } from '../context/WardrobeContext'
import {
  MATERIAL_FAMILIES,
  materialGuideEntries,
  type MaterialFamilyKey,
} from '../data/materialGuide'
import { cn } from '../lib/utils'
import type { WardrobeMaterial } from '../types'
import { Modal, Photo } from './ui'

type FamilyFilter = 'all' | MaterialFamilyKey

interface MaterialGuideModalProps {
  open: boolean
  onClose: () => void
  /** Materials already chosen on the piece or in the filter. */
  highlighted?: readonly WardrobeMaterial[]
  /** Copy for the small marker on highlighted cards. */
  highlightLabel?: string
}

export function MaterialGuideModal({
  open,
  onClose,
  highlighted = [],
  highlightLabel = 'In this piece',
}: MaterialGuideModalProps) {
  const { state } = useWardrobe()
  const [family, setFamily] = useState<FamilyFilter>('all')

  useEffect(() => {
    if (open) setFamily('all')
  }, [open])

  const allEntries = useMemo(
    () => materialGuideEntries(state.materialImages),
    [state.materialImages],
  )
  const highlightedSet = useMemo(() => new Set(highlighted), [highlighted])
  const entries = useMemo(
    () =>
      family === 'all'
        ? allEntries
        : allEntries.filter((entry) => entry.family === family),
    [allEntries, family],
  )

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Know your fabrics"
      kicker="Material guide"
      size="large"
      variant="sheet"
      footer={
        <div className="material-guide-footer">
          <p>
            <Tag size={13} />
            The care label is the most reliable clue — it gives the fibre percentages.
          </p>
          <button type="button" className="button button-primary" onClick={onClose}>
            Got it
          </button>
        </div>
      }
    >
      <div className="material-guide-intro">
        <p>
          Fabric names describe different things. Cotton, silk, wool and polyester are{' '}
          <strong>fibres</strong>. Satin and denim are <strong>weaves</strong>. Chiffon, georgette,
          knit and lace are <strong>constructions</strong>. One piece can be more than one: a silk
          satin dress is silk fibre woven as satin.
        </p>
        <div className="material-guide-unsure">
          <BookOpen size={16} aria-hidden="true" />
          <p>
            <strong>Not sure? That is completely fine.</strong> Material is optional. Leave it blank,
            save the piece, and add it later when you check the label.
          </p>
        </div>
      </div>

      <div
        className="material-guide-families"
        role="group"
        aria-label="Filter the guide by fabric family"
      >
        <button
          type="button"
          className={cn('material-guide-family', family === 'all' && 'is-active')}
          aria-pressed={family === 'all'}
          onClick={() => setFamily('all')}
        >
          All fabrics
          <span>{allEntries.length}</span>
        </button>
        {MATERIAL_FAMILIES.map((group) => {
          const count = allEntries.filter((entry) => entry.family === group.key).length
          return (
            <button
              key={group.key}
              type="button"
              className={cn('material-guide-family', family === group.key && 'is-active')}
              aria-pressed={family === group.key}
              onClick={() => setFamily(group.key)}
              title={group.description}
            >
              {group.label}
              <span>{count}</span>
            </button>
          )
        })}
      </div>

      {family !== 'all' && (
        <p className="material-guide-family-note">
          {MATERIAL_FAMILIES.find((group) => group.key === family)?.description}
        </p>
      )}

      <div className="material-guide-grid">
        {entries.map((entry) => {
          const isHighlighted = highlightedSet.has(entry.material)
          return (
            <article
              key={entry.material}
              className={cn('material-guide-card', isHighlighted && 'is-highlighted')}
            >
              <div className="material-guide-photo">
                <Photo
                  src={entry.image}
                  alt={entry.alt}
                  width={620}
                  height={414}
                />
                <span className="material-guide-kind">{entry.kind}</span>
                {isHighlighted && (
                  <span className="material-guide-selected">
                    <CheckCircle2 size={12} aria-hidden="true" />
                    {highlightLabel}
                  </span>
                )}
              </div>
              <div className="material-guide-body">
                <h3>{entry.material}</h3>
                <p className="material-guide-summary">{entry.summary}</p>
                <dl className="material-guide-facts">
                  <div>
                    <dt>
                      <ScanSearch size={13} aria-hidden="true" />
                      Looks like
                    </dt>
                    <dd>{entry.looksLike}</dd>
                  </div>
                  <div>
                    <dt>
                      <Ruler size={13} aria-hidden="true" />
                      Feels like
                    </dt>
                    <dd>{entry.feelsLike}</dd>
                  </div>
                  <div>
                    <dt>
                      <Tag size={13} aria-hidden="true" />
                      How to spot it
                    </dt>
                    <dd>{entry.identify}</dd>
                  </div>
                </dl>
              </div>
            </article>
          )
        })}
      </div>

      <div className="material-guide-caution">
        <Info size={16} aria-hidden="true" />
        <p>
          These photos are a starting point, not a test. Lighting and colour change what you see,
          and a silk satin dress can look almost identical to a polyester satin one. Use the fibre
          on the care label to settle it.
        </p>
      </div>
    </Modal>
  )
}
