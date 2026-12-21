import { useMemo } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CloudSun,
  Info,
  Layers,
  Palette,
  Shirt,
  Sparkles,
  Thermometer,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import { CATEGORY_META } from '../data/categories'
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
  const insights = useMemo(
    () => buildWardrobeInsights(state.wardrobe, state.looks ?? [], state.selections, state.trips),
    [state.wardrobe, state.looks, state.selections, state.trips],
  )
  const { ownedCount, colours, categories, seasons, warmth, materials, utilisation, coverage } =
    insights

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
            <section className="insights-panel" aria-labelledby="insights-seasons-heading">
              <div className="insights-panel-head">
                <span className="insights-panel-icon" aria-hidden="true">
                  <CloudSun size={17} />
                </span>
                <div>
                  <h2 id="insights-seasons-heading">Seasons &amp; warmth</h2>
                  <p>How your owned wardrobe balances across weather and warmth bands.</p>
                </div>
              </div>

              <div className="insights-split-lists">
                <div>
                  <h3 className="insights-subhead">By season</h3>
                  <ul className="insights-list">
                    {seasons.map((row) => (
                      <li key={row.key} className="insights-row">
                        <div className="insights-row-head">
                          <span className="insights-row-label">{row.label}</span>
                          <span className="insights-row-count">{formatCount(row.count)}</span>
                          <span className="insights-row-share">{formatPercent(row.share)}</span>
                        </div>
                        <div className="insights-bar" aria-hidden="true">
                          <span style={{ width: `${row.share * 100}%`, backgroundColor: '#9c7863' }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="insights-subhead">
                    <Thermometer size={13} aria-hidden="true" /> By warmth
                  </h3>
                  <ul className="insights-list">
                    {warmth.map((row) => (
                      <li key={row.key} className="insights-row">
                        <div className="insights-row-head">
                          <span className="insights-row-label">{row.label}</span>
                          <span className="insights-row-count">{formatCount(row.count)}</span>
                          <span className="insights-row-share">{formatPercent(row.share)}</span>
                        </div>
                        <div className="insights-bar" aria-hidden="true">
                          <span style={{ width: `${row.share * 100}%`, backgroundColor: '#b96b73' }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section className="insights-panel" aria-labelledby="insights-materials-heading">
              <div className="insights-panel-head">
                <span className="insights-panel-icon" aria-hidden="true">
                  <Sparkles size={17} />
                </span>
                <div>
                  <h2 id="insights-materials-heading">Top materials</h2>
                  <p>Pieces featuring each fabric (multi-fabric pieces appear in each).</p>
                </div>
              </div>

              {materials.length === 0 ? (
                <p className="insights-empty-note">
                  No materials recorded or inferred yet. Add materials in the wardrobe editor to
                  see your fabric mix.
                </p>
              ) : (
                <ul className="insights-list">
                  {materials.map((row) => (
                    <li key={row.key} className="insights-row">
                      <div className="insights-row-head">
                        <span className="insights-row-label">{row.label}</span>
                        <span className="insights-row-count">{formatCount(row.count)}</span>
                        <span className="insights-row-share">{formatPercent(row.share)}</span>
                      </div>
                      <div className="insights-bar" aria-hidden="true">
                        <span style={{ width: `${row.share * 100}%`, backgroundColor: '#6b7e72' }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section
            className="insights-panel insights-utilisation-panel"
            aria-labelledby="insights-utilisation-heading"
          >
            <div className="insights-panel-head">
              <span className="insights-panel-icon" aria-hidden="true">
                <Sparkles size={17} />
              </span>
              <div>
                <h2 id="insights-utilisation-heading">Outfit &amp; trip utilisation</h2>
                <p>
                  Saved lookbook usage and actual trip days are tracked separately — Primary and
                  Backup on the same day count as one trip day.
                </p>
              </div>
            </div>

            <div className="insights-utilisation-stats">
              <div className="insights-stat-pill">
                <strong>{utilisation.versatileCount}</strong>
                <span>Versatile pieces (2+ saved looks or trip days)</span>
              </div>
              <div className="insights-stat-pill">
                <strong>{utilisation.neverUsed.length}</strong>
                <span>Never used in a look or trip yet</span>
              </div>
            </div>

            {utilisation.mostStyled.length > 0 && (
              <div className="insights-utilisation-block">
                <h3 className="insights-subhead">Most-styled &amp; versatile</h3>
                <ul className="insights-piece-list">
                  {utilisation.mostStyled.map(({ item, savedLookCount, tripDayCount }) => {
                    const meta = CATEGORY_META[item.category]
                    return (
                      <li key={item.id} className="insights-piece-row">
                        <span className="insights-piece-thumb" style={{ background: meta.softColor }}>
                          <Photo src={item.image} alt={item.name} fallback={<Shirt size={16} />} />
                        </span>
                        <div className="insights-piece-info">
                          <strong>{item.name}</strong>
                          <span>
                            {item.id} · {item.category}
                          </span>
                        </div>
                        <div className="insights-piece-metrics">
                          <span className="insights-metric-badge">
                            In {savedLookCount} {savedLookCount === 1 ? 'saved look' : 'saved looks'}
                          </span>
                          <span className="insights-metric-badge is-trip">
                            Worn on {tripDayCount} {tripDayCount === 1 ? 'trip day' : 'trip days'}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            {utilisation.neverUsed.length > 0 && (
              <div className="insights-utilisation-block">
                <div className="insights-utilisation-subhead-row">
                  <h3 className="insights-subhead">
                    Never used yet ({utilisation.neverUsed.length})
                  </h3>
                  <Link to="/looks" className="text-link">
                    Style in Lookbook
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
                <div className="insights-unused-chips">
                  {utilisation.neverUsed.slice(0, 8).map((item) => (
                    <span key={item.id} className="insights-unused-chip">
                      {item.name} ({item.id})
                    </span>
                  ))}
                  {utilisation.neverUsed.length > 8 && (
                    <span className="insights-unused-more">
                      +{utilisation.neverUsed.length - 8} more
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>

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
                {coverage.colourMissing > 0 && (
                  <Link to="/wardrobe?colour=other" className="insights-coverage-action">
                    Review &amp; auto-fill {coverage.colourMissing} in wardrobe
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                )}
              </li>
              <li>
                <strong>Categories</strong>
                <span>{categoryCoverageNote(coverage.categoryMissing)}</span>
              </li>
              <li>
                <strong>Materials</strong>
                <span>{materialCoverageNote(coverage.materialMissing)}</span>
                {coverage.materialMissing > 0 && (
                  <Link to="/wardrobe?missing=material" className="insights-coverage-action">
                    Review {coverage.materialMissing} in wardrobe
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                )}
              </li>
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
