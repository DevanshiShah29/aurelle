import { useMemo } from 'react'
import { ArrowLeft, Info, Layers, Palette } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import {
  buildWardrobeInsights,
  categoryCoverageNote,
  colourCoverageNote,
  materialCoverageNote,
  type ColourInsightRow,
} from '../lib/insights'

function formatCount(count: number) {
  return `${count} ${count === 1 ? 'piece' : 'pieces'}`
}

function formatPercent(share: number) {
  return `${Math.round(share * 100)}%`
}

function swatchStyle(row: ColourInsightRow) {
  return row.gradient
    ? { backgroundImage: row.gradient, backgroundColor: row.swatch }
    : { backgroundColor: row.swatch }
}

export function WardrobeInsightsPage() {
  const { state } = useWardrobe()
  const insights = useMemo(() => buildWardrobeInsights(state.wardrobe), [state.wardrobe])
  const { ownedCount, colours, categories, coverage } = insights

  return (
    <div className="page insights-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Wardrobe notes</p>
          <h1>Wardrobe insights</h1>
          <p className="page-lede">
            A quiet look at what you own, using the colours and categories already in your
            wardrobe. Owned pieces only — wishlist pieces are not included.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/wardrobe" className="button button-quiet">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to wardrobe
          </Link>
        </div>
      </header>

      {ownedCount === 0 ? (
        <EmptyState
          icon={<Palette size={38} strokeWidth={1.2} />}
          eyebrow="Nothing to summarise yet"
          title="Insights appear once you own pieces"
          copy="Add or mark a few pieces as owned in your wardrobe, and their colours and categories will be summarised here."
          action={
            <Link to="/wardrobe" className="button button-primary">
              Go to wardrobe
            </Link>
          }
        />
      ) : (
        <>
          <p className="insights-scope">Across {formatCount(ownedCount)}</p>

          <div className="insights-grid">
            <section className="insights-panel" aria-labelledby="insights-colours-heading">
              <div className="insights-panel-head">
                <span className="insights-panel-icon" aria-hidden="true">
                  <Palette size={17} />
                </span>
                <div>
                  <h2 id="insights-colours-heading">Colour distribution</h2>
                  <p>Each owned piece counted once by its primary colour group.</p>
                </div>
              </div>

              <ul className="insights-list">
                {colours.map((row) => (
                  <li key={row.key} className="insights-row">
                    <div className="insights-row-head">
                      <span
                        className="insights-swatch"
                        style={swatchStyle(row)}
                        aria-hidden="true"
                      />
                      <span className="insights-row-label">{row.label}</span>
                      <span className="insights-row-count">{formatCount(row.count)}</span>
                      <span className="insights-row-share">{formatPercent(row.share)}</span>
                    </div>
                    <div className="insights-bar" aria-hidden="true">
                      <span
                        style={
                          row.gradient
                            ? { width: `${row.share * 100}%`, backgroundImage: row.gradient }
                            : { width: `${row.share * 100}%`, backgroundColor: row.swatch }
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="insights-panel" aria-labelledby="insights-categories-heading">
              <div className="insights-panel-head">
                <span className="insights-panel-icon" aria-hidden="true">
                  <Layers size={17} />
                </span>
                <div>
                  <h2 id="insights-categories-heading">Category distribution</h2>
                  <p>Each owned piece counted once by its wardrobe category.</p>
                </div>
              </div>

              <ul className="insights-list">
                {categories.map((row) => (
                  <li key={row.key} className="insights-row">
                    <div className="insights-row-head">
                      <span
                        className="insights-swatch"
                        style={{ backgroundColor: row.color }}
                        aria-hidden="true"
                      />
                      <span className="insights-row-label">{row.label}</span>
                      <span className="insights-row-count">{formatCount(row.count)}</span>
                      <span className="insights-row-share">{formatPercent(row.share)}</span>
                    </div>
                    <div className="insights-bar" aria-hidden="true">
                      <span style={{ width: `${row.share * 100}%`, backgroundColor: row.color }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section
            className="insights-panel insights-coverage-panel"
            aria-labelledby="insights-coverage-heading"
          >
            <div className="insights-panel-head">
              <span className="insights-panel-icon" aria-hidden="true">
                <Info size={17} />
              </span>
              <div>
                <h2 id="insights-coverage-heading">Data coverage</h2>
                <p>How complete the colour, category and material details are across owned pieces.</p>
              </div>
            </div>

            <ul className="insights-coverage-list">
              <li>
                <strong>Colour</strong>
                <span>{colourCoverageNote(coverage.colourMissing)}</span>
              </li>
              <li>
                <strong>Categories</strong>
                <span>{categoryCoverageNote(coverage.categoryMissing)}</span>
              </li>
              <li>
                <strong>Materials</strong>
                <span>{materialCoverageNote(coverage.materialMissing)}</span>
              </li>
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
