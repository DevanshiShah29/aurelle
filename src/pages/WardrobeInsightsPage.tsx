import { useMemo } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CloudSun,
  Infinity as InfinityIcon,
  Layers,
  Palette,
  Shirt,
  Snowflake,
  Sparkles,
  Sun,
  Tag,
  Thermometer,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState, Photo } from '../components/ui'
import { useWardrobe } from '../context/WardrobeContext'
import { CATEGORY_META, WARDROBE_CATEGORIES } from '../data/categories'
import { needsColour } from '../data/colourGroups'
import { itemMaterials } from '../data/materials'
import {
  buildWardrobeInsights,
  categoryCoverageNote,
  colourCoverageNote,
  materialCoverageNote,
  priceCoverageNote,
  type ColourInsightRow,
  type PiecePricingEntry,
} from '../lib/insights'
import { isOwned } from '../lib/ownership'

const SUPPORTED_CATEGORIES = new Set<string>(WARDROBE_CATEGORIES)

const WARMTH_VISUALS: Record<string, { level: number; color: string }> = {
  light: { level: 1, color: '#C9B39B' },
  medium: { level: 2, color: '#9C7863' },
  warm: { level: 3, color: '#7B3E46' },
}

function formatCount(count: number) {
  return `${count} ${count === 1 ? 'piece' : 'pieces'}`
}

function formatPercent(share: number) {
  return `${Math.round(share * 100)}%`
}

function formatMoney(amount: number, currency: string) {
  return `${currency}${Math.round(amount).toLocaleString()}`
}

function PricingPieceRow({
  entry,
  metric,
}: {
  entry: PiecePricingEntry
  metric: 'price' | 'costPerWear'
}) {
  const { item, price, currency, wearCount, costPerWear } = entry
  const meta = CATEGORY_META[item.category]
  return (
    <li className="insights-piece-row">
      <div className="insights-piece-left">
        <span
          className="insights-piece-thumb"
          style={{ background: meta?.softColor ?? 'var(--insights-subcard-bg)' }}
        >
          <Photo src={item.image} alt={item.name} fallback={<Shirt size={16} />} />
        </span>
        <div className="insights-piece-info">
          <strong>{item.name}</strong>
          <span>
            {item.category}
            {wearCount > 0
              ? ` · ${wearCount} ${wearCount === 1 ? 'wear' : 'wears'}`
              : ' · not worn on a trip day yet'}
          </span>
        </div>
      </div>
      <div className="insights-piece-metrics">
        {metric === 'price' ? (
          <span className="insights-metric-badge">
            {formatMoney(price, currency)}
          </span>
        ) : (
          <span className="insights-metric-badge is-trip">
            {costPerWear !== null
              ? `${formatMoney(costPerWear, currency)} / wear`
              : 'No wears yet'}
          </span>
        )}
        {metric === 'costPerWear' && (
          <span className="insights-metric-badge">
            {formatMoney(price, currency)}
          </span>
        )}
      </div>
    </li>
  )
}

function swatchStyle(row: ColourInsightRow) {
  return row.gradient
    ? { backgroundImage: row.gradient, backgroundColor: row.swatch }
    : { backgroundColor: row.swatch }
}

function SeasonIcon({ seasonKey }: { seasonKey: string }) {
  if (seasonKey.includes('winter')) return <Snowflake size={17} aria-hidden="true" />
  if (seasonKey.includes('summer')) return <Sun size={17} aria-hidden="true" />
  if (seasonKey.includes('all')) return <InfinityIcon size={17} aria-hidden="true" />
  return <CloudSun size={17} aria-hidden="true" />
}

export function WardrobeInsightsPage() {
  const { state } = useWardrobe()

  const insights = useMemo(
    () => buildWardrobeInsights(state.wardrobe, state.looks ?? [], state.selections, state.trips),
    [state.wardrobe, state.looks, state.selections, state.trips],
  )

  const { completeCount, coveragePct } = useMemo(() => {
    const owned = state.wardrobe.filter(isOwned)
    if (owned.length === 0) return { completeCount: 0, coveragePct: 0 }
    let complete = 0
    for (const item of owned) {
      const hasColour = !needsColour(item)
      const hasCategory = SUPPORTED_CATEGORIES.has(String(item.category ?? ''))
      const hasMaterial = itemMaterials(item).length > 0
      if (hasColour && hasCategory && hasMaterial) complete += 1
    }
    return {
      completeCount: complete,
      coveragePct: Math.round((complete / owned.length) * 100),
    }
  }, [state.wardrobe])

  const { ownedCount, colours, categories, seasons, warmth, materials, utilisation, pricing, coverage } =
    insights
  const pricingSummary = pricing.summaries[0] ?? null

  const donutSegments = useMemo(() => {
    const r = 44
    const circ = 2 * Math.PI * r
    let offset = 0
    return categories.map((cat) => {
      const len = cat.share * circ
      const seg = {
        key: cat.key,
        color: cat.color,
        dashArray: `${Math.max(len - 1.5, 1)} ${circ}`,
        dashOffset: -offset,
      }
      offset += len
      return seg
    })
  }, [categories])

  return (
    <div className="page insights-page">
      <header className="page-header insights-header">
        <div>
          <p className="eyebrow">Wardrobe notes</p>
          <h1>Wardrobe insights</h1>
          <p className="page-lede">
            A quiet look at what you own, using the colours and categories already in your
            wardrobe. Owned pieces only — wishlist pieces are not included.
          </p>
        </div>
        <div className="header-actions insights-header-actions">
          {ownedCount > 0 && (
            <span className="insights-owned-pill">{ownedCount} owned</span>
          )}
          <Link to="/wardrobe" className="button button-quiet insights-back-btn">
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
        <div className="insights-stack">
          {/* 4-Card Executive Summary Strip */}
          <section aria-label="Wardrobe summary" className="insights-kpi-strip">
            <div className="insights-kpi-card">
              <span className="insights-kpi-label">Owned wardrobe</span>
              <strong className="insights-kpi-value">{formatCount(ownedCount)}</strong>
              <span className="insights-kpi-sub">
                Across {categories.length} {categories.length === 1 ? 'category' : 'categories'}
              </span>
            </div>
            <div className="insights-kpi-card">
              <span className="insights-kpi-label">Versatile pieces</span>
              <strong className="insights-kpi-value is-primary">
                {formatCount(utilisation.versatileCount)}
              </strong>
              <span className="insights-kpi-sub">2+ saved looks or trip days</span>
            </div>
            <div className="insights-kpi-card">
              <span className="insights-kpi-label">Never used yet</span>
              <strong className="insights-kpi-value is-tertiary">
                {formatCount(utilisation.neverUsed.length)}
              </strong>
              <span className="insights-kpi-sub">Ready to style in Lookbook</span>
            </div>
            <div className="insights-kpi-card">
              <span className="insights-kpi-label">Detail coverage</span>
              <strong className="insights-kpi-value is-secondary">{coveragePct}%</strong>
              <span className="insights-kpi-sub">
                {completeCount} of {ownedCount} pieces complete
              </span>
            </div>
          </section>

          {/* Colour & Category Distribution */}
          <div className="insights-grid insights-grid-equal">
            <section className="insights-panel" aria-labelledby="insights-colours-heading">
              <div className="insights-panel-head">
                <span className="insights-panel-icon is-primary" aria-hidden="true">
                  <Palette size={18} />
                </span>
                <div>
                  <h2 id="insights-colours-heading">Colour distribution</h2>
                  <p>Each owned piece counted once by its primary colour group.</p>
                </div>
              </div>

              <div className="insights-dna-wrap">
                <div className="insights-dna-bar" aria-hidden="true">
                  {colours.map((row) => (
                    <span
                      key={row.key}
                      style={{
                        width: `${row.share * 100}%`,
                        ...swatchStyle(row),
                      }}
                      title={`${row.label} ${formatPercent(row.share)}`}
                    />
                  ))}
                </div>
                <span className="insights-dna-caption">Wardrobe palette balance</span>
              </div>

              <ul className="insights-colour-grid">
                {colours.map((row) => (
                  <li key={row.key} className="insights-colour-card">
                    <div
                      className="insights-colour-swatch-bar"
                      style={swatchStyle(row)}
                      aria-hidden="true"
                    />
                    <div className="insights-colour-meta">
                      <span className="insights-colour-label">{row.label}</span>
                      <div className="insights-colour-nums">
                        <span className="insights-colour-count">{formatCount(row.count)}</span>
                        <span className="insights-mono-pct">{formatPercent(row.share)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="insights-panel" aria-labelledby="insights-categories-heading">
              <div className="insights-panel-head">
                <span className="insights-panel-icon is-secondary" aria-hidden="true">
                  <Layers size={18} />
                </span>
                <div>
                  <h2 id="insights-categories-heading">Category distribution</h2>
                  <p>Each owned piece counted once by its wardrobe category.</p>
                </div>
              </div>

              <div className="insights-donut-layout">
                <div className="insights-donut-box">
                  <svg
                    viewBox="0 0 120 120"
                    className="insights-donut-svg"
                    role="img"
                    aria-label="Category distribution donut chart"
                  >
                    <circle
                      cx="60"
                      cy="60"
                      r={44}
                      fill="none"
                      stroke="#F5F3EF"
                      strokeWidth="16"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.key}
                        cx="60"
                        cy="60"
                        r={44}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="16"
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                      />
                    ))}
                  </svg>
                  <div className="insights-donut-center" aria-hidden="true">
                    <strong>{ownedCount}</strong>
                    <span>{ownedCount === 1 ? 'piece' : 'pieces'}</span>
                  </div>
                </div>

                <ul className="insights-category-legend">
                  {categories.map((row) => (
                    <li key={row.key} className="insights-legend-row">
                      <div className="insights-legend-left">
                        <span
                          className="insights-legend-dot"
                          style={{ backgroundColor: row.color }}
                          aria-hidden="true"
                        />
                        <span className="insights-legend-label">{row.label}</span>
                      </div>
                      <div className="insights-legend-right">
                        <span className="insights-legend-count">{row.count}</span>
                        <span className="insights-mono-pct">{formatPercent(row.share)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          {/* Seasons & Warmth + Top Materials */}
          <div className="insights-grid insights-grid-asymmetric">
            <section className="insights-panel" aria-labelledby="insights-seasons-heading">
              <div className="insights-panel-head">
                <span className="insights-panel-icon is-tertiary" aria-hidden="true">
                  <CloudSun size={18} />
                </span>
                <div>
                  <h2 id="insights-seasons-heading">Seasons &amp; warmth</h2>
                  <p>How your owned wardrobe balances across weather and warmth bands.</p>
                </div>
              </div>

              <div className="insights-seasons-body">
                <div className="insights-subsection">
                  <h3 className="insights-subhead-caps">By season</h3>
                  <ul className="insights-season-grid">
                    {seasons.map((row) => (
                      <li key={row.key} className="insights-season-card">
                        <div className="insights-season-top">
                          <span className="insights-season-icon">
                            <SeasonIcon seasonKey={row.key} />
                          </span>
                          <span className="insights-season-pct">{formatPercent(row.share)}</span>
                        </div>
                        <div className="insights-season-bottom">
                          <strong>{formatCount(row.count)}</strong>
                          <span>{row.label}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="insights-subsection insights-subsection-divider">
                  <h3 className="insights-subhead-caps">
                    <Thermometer size={14} aria-hidden="true" />
                    <span>By warmth</span>
                  </h3>

                  <div className="insights-warmth-bar" aria-hidden="true">
                    {warmth.map((row) => {
                      const vis = WARMTH_VISUALS[row.key] ?? WARMTH_VISUALS.medium
                      return (
                        <span
                          key={row.key}
                          style={{ width: `${row.share * 100}%`, backgroundColor: vis.color }}
                          title={`${row.label} ${formatPercent(row.share)}`}
                        />
                      )
                    })}
                  </div>

                  <div className="insights-warmth-grid">
                    {warmth.map((row) => {
                      const vis = WARMTH_VISUALS[row.key] ?? WARMTH_VISUALS.medium
                      return (
                        <div key={row.key} className="insights-warmth-card">
                          <div className="insights-warmth-top">
                            <div className="insights-warmth-dots" aria-hidden="true">
                              {[1, 2, 3].map((dot) => (
                                <span
                                  key={dot}
                                  style={{
                                    backgroundColor: dot <= vis.level ? vis.color : '#E4E2DE',
                                  }}
                                />
                              ))}
                            </div>
                            <span className="insights-mono-pct">{formatPercent(row.share)}</span>
                          </div>
                          <span className="insights-warmth-label">{row.label}</span>
                          <span className="insights-warmth-count">{formatCount(row.count)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </section>

            <section className="insights-panel" aria-labelledby="insights-materials-heading">
              <div className="insights-panel-head">
                <span className="insights-panel-icon is-secondary" aria-hidden="true">
                  <Sparkles size={18} />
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
                <ul className="insights-material-list">
                  {materials.map((row) => {
                    const filled = Math.max(1, Math.round((row.share * 100) / 10))
                    return (
                      <li key={row.key} className="insights-material-card">
                        <div className="insights-material-info">
                          <span className="insights-material-name">{row.label}</span>
                          <span className="insights-material-count">{formatCount(row.count)}</span>
                        </div>
                        <div className="insights-material-right">
                          <div className="insights-dot-matrix" aria-hidden="true">
                            {Array.from({ length: 10 }, (_, idx) => (
                              <span
                                key={idx}
                                className={idx < filled ? 'is-filled' : undefined}
                              />
                            ))}
                          </div>
                          <span className="insights-mono-pct">{formatPercent(row.share)}</span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Outfit & Trip Utilisation */}
          <section className="insights-panel" aria-labelledby="insights-utilisation-heading">
            <div className="insights-utilisation-head">
              <div className="insights-panel-head">
                <span className="insights-panel-icon is-primary" aria-hidden="true">
                  <Sparkles size={18} />
                </span>
                <div>
                  <h2 id="insights-utilisation-heading">Outfit &amp; trip utilisation</h2>
                  <p>
                    Saved lookbook usage and actual trip days are tracked separately — Primary and
                    Backup on the same day count as one trip day.
                  </p>
                </div>
              </div>

              <Link to="/looks" className="insights-pill-cta">
                <span>Style in Lookbook</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="insights-utilisation-grid">
              <div className="insights-utilisation-col-main">
                <h3 className="insights-subhead-caps">Most-styled &amp; versatile</h3>
                {utilisation.mostStyled.length === 0 ? (
                  <p className="insights-empty-note">
                    No pieces have been styled in a saved look or trip day yet.
                  </p>
                ) : (
                  <ul className="insights-piece-list">
                    {utilisation.mostStyled.map(({ item, savedLookCount, tripDayCount }) => {
                      const meta = CATEGORY_META[item.category]
                      return (
                        <li key={item.id} className="insights-piece-row">
                          <div className="insights-piece-left">
                            <span
                              className="insights-piece-thumb"
                              style={{ background: meta.softColor }}
                            >
                              <Photo
                                src={item.image}
                                alt={item.name}
                                fallback={<Shirt size={16} />}
                              />
                            </span>
                            <div className="insights-piece-info">
                              <strong>{item.name}</strong>
                              <span>
                                {item.id} · {item.category}
                              </span>
                            </div>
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
                )}
              </div>

              <div className="insights-unused-card">
                <div className="insights-unused-top">
                  <div className="insights-unused-head">
                    <h3 className="insights-subhead-caps">
                      Never used yet ({utilisation.neverUsed.length})
                    </h3>
                    <span className="insights-unstyled-tag">Unstyled</span>
                  </div>
                  <p className="insights-unused-desc">
                    {utilisation.neverUsed.length === 0
                      ? 'Every owned piece has appeared in at least one saved look or trip day.'
                      : 'Owned pieces not yet included in any saved look or trip day.'}
                  </p>

                  {utilisation.neverUsed.length > 0 && (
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
                  )}
                </div>

                {utilisation.neverUsed.length > 0 && (
                  <Link to="/looks" className="insights-unused-cta">
                    <span>Build a look with unused pieces</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </section>

          {/* Pricing Metrics */}
          <section className="insights-panel" aria-labelledby="insights-pricing-heading">
            <div className="insights-panel-head">
              <span className="insights-panel-icon is-neutral" aria-hidden="true">
                <Wallet size={18} />
              </span>
              <div>
                <h2 id="insights-pricing-heading">Pricing metrics</h2>
                <p>
                  Purchase prices recorded for owned pieces, paired with trip-day wear counts.
                  Wishlist pieces and target budgets are excluded.
                </p>
              </div>
            </div>

            {pricing.pricedCount === 0 || !pricingSummary ? (
              <p className="insights-empty-note">
                No purchase prices recorded for owned pieces yet. Add a price in the wardrobe
                editor to see total value and cost per wear.
              </p>
            ) : (
              <>
                <div className="insights-pricing-stats">
                  <div className="insights-pricing-stat">
                    <span className="insights-subhead-caps">Total value</span>
                    <strong>{formatMoney(pricingSummary.totalValue, pricingSummary.currency)}</strong>
                    <span className="insights-pricing-sub">
                      Across {formatCount(pricingSummary.pricedCount)} with a price
                    </span>
                  </div>
                  <div className="insights-pricing-stat">
                    <span className="insights-subhead-caps">Average per piece</span>
                    <strong>{formatMoney(pricingSummary.averagePrice, pricingSummary.currency)}</strong>
                    <span className="insights-pricing-sub">
                      {pricingSummary.currency} spent per priced piece
                    </span>
                  </div>
                  <div className="insights-pricing-stat">
                    <span className="insights-subhead-caps">Average cost per wear</span>
                    <strong>
                      {pricingSummary.averageCostPerWear !== null
                        ? formatMoney(pricingSummary.averageCostPerWear, pricingSummary.currency)
                        : '—'}
                    </strong>
                    <span className="insights-pricing-sub">
                      {pricingSummary.totalWears > 0
                        ? `${pricingSummary.totalWears} ${pricingSummary.totalWears === 1 ? 'wear' : 'wears'} across ${pricingSummary.wornCount} worn ${pricingSummary.wornCount === 1 ? 'piece' : 'pieces'}`
                        : 'No trip-day wears logged yet'}
                    </span>
                  </div>
                  <div className="insights-pricing-stat">
                    <span className="insights-subhead-caps">Without a price</span>
                    <strong>{formatCount(pricing.unpricedCount)}</strong>
                    <span className="insights-pricing-sub">
                      {pricing.pricedCount} of {ownedCount} owned pieces priced
                    </span>
                  </div>
                </div>

                {pricing.summaries.length > 1 && (
                  <p className="insights-pricing-currency-note">
                    Other currencies:{' '}
                    {pricing.summaries
                      .slice(1)
                      .map(
                        (summary) =>
                          `${formatMoney(summary.totalValue, summary.currency)} across ${summary.pricedCount} ${summary.pricedCount === 1 ? 'piece' : 'pieces'}`,
                      )
                      .join(' · ')}
                  </p>
                )}

                <div className="insights-pricing-grid">
                  <div className="insights-pricing-col">
                    <h3 className="insights-subhead-caps">
                      <Tag size={14} aria-hidden="true" />
                      <span>Highest price pieces</span>
                    </h3>
                    <ul className="insights-piece-list">
                      {pricing.highestPrice.map((entry) => (
                        <PricingPieceRow key={entry.item.id} entry={entry} metric="price" />
                      ))}
                    </ul>
                  </div>

                  <div className="insights-pricing-col">
                    <h3 className="insights-subhead-caps">
                      <Wallet size={14} aria-hidden="true" />
                      <span>Best value · lowest cost per wear</span>
                    </h3>
                    {pricing.bestValue.length === 0 ? (
                      <p className="insights-empty-note">
                        Cost per wear appears once priced pieces are worn on trip days.
                      </p>
                    ) : (
                      <ul className="insights-piece-list">
                        {pricing.bestValue.map((entry) => (
                          <PricingPieceRow
                            key={entry.item.id}
                            entry={entry}
                            metric="costPerWear"
                          />
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>

          {/* Data Coverage */}
          <section className="insights-panel" aria-labelledby="insights-coverage-heading">
            <div className="insights-panel-head">
              <span className="insights-panel-icon is-neutral" aria-hidden="true">
                <CheckCircle2 size={18} />
              </span>
              <div>
                <h2 id="insights-coverage-heading">Data coverage</h2>
                <p>
                  How complete the colour, category and material details are across owned pieces.
                </p>
              </div>
            </div>

            <div className="insights-coverage-cards">
              <div className="insights-coverage-card">
                <div className="insights-coverage-card-body">
                  <div className="insights-coverage-card-head">
                    <strong>Colour</strong>
                    <span
                      className={`insights-status-pill ${
                        coverage.colourMissing === 0 ? 'is-complete' : 'is-missing'
                      }`}
                    >
                      {coverage.colourMissing === 0
                        ? 'Complete'
                        : `${coverage.colourMissing} missing`}
                    </span>
                  </div>
                  <p>{colourCoverageNote(coverage.colourMissing)}</p>
                </div>
                {coverage.colourMissing > 0 && (
                  <Link to="/wardrobe?colour=other" className="insights-coverage-action">
                    Review &amp; auto-fill {coverage.colourMissing} in wardrobe
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>

              <div className="insights-coverage-card">
                <div className="insights-coverage-card-body">
                  <div className="insights-coverage-card-head">
                    <strong>Categories</strong>
                    <span
                      className={`insights-status-pill ${
                        coverage.categoryMissing === 0 ? 'is-complete' : 'is-missing'
                      }`}
                    >
                      {coverage.categoryMissing === 0
                        ? 'Complete'
                        : `${coverage.categoryMissing} other`}
                    </span>
                  </div>
                  <p>{categoryCoverageNote(coverage.categoryMissing)}</p>
                </div>
              </div>

              <div className="insights-coverage-card">
                <div className="insights-coverage-card-body">
                  <div className="insights-coverage-card-head">
                    <strong>Materials</strong>
                    <span
                      className={`insights-status-pill ${
                        coverage.materialMissing === 0 ? 'is-complete' : 'is-missing'
                      }`}
                    >
                      {coverage.materialMissing === 0
                        ? 'Complete'
                        : `${coverage.materialMissing} missing`}
                    </span>
                  </div>
                  <p>{materialCoverageNote(coverage.materialMissing)}</p>
                </div>
                {coverage.materialMissing > 0 && (
                  <Link to="/wardrobe?missing=material" className="insights-coverage-action">
                    Review {coverage.materialMissing} in wardrobe
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>

              <div className="insights-coverage-card">
                <div className="insights-coverage-card-body">
                  <div className="insights-coverage-card-head">
                    <strong>Prices</strong>
                    <span
                      className={`insights-status-pill ${
                        pricing.unpricedCount === 0 ? 'is-complete' : 'is-missing'
                      }`}
                    >
                      {pricing.unpricedCount === 0
                        ? 'Complete'
                        : `${pricing.unpricedCount} missing`}
                    </span>
                  </div>
                  <p>{priceCoverageNote(pricing.unpricedCount)}</p>
                </div>
                {pricing.unpricedCount > 0 && (
                  <Link to="/wardrobe" className="insights-coverage-action">
                    Add prices in wardrobe
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
