import { useMemo, useState } from 'react'
import { ArrowRight, BedDouble, Navigation, Route as RouteIcon } from 'lucide-react'
import {
  ROUTE_LEGS,
  ROUTE_STOPS,
  SCENE_META,
  scenesForDay,
  type RouteStop,
} from '../data/route'
import { useWardrobe } from '../context/WardrobeContext'
import { stayForDay, stayForStop } from '../data/stays'
import { cn, formatDate } from '../lib/utils'
import type { Trip, TripDay } from '../types'

const VIEW_WIDTH = 800
const VIEW_HEIGHT = 680
const PADDING = 70

const LAT_MIN = 28.42
const LAT_MAX = 30.62
const LNG_MIN = 77.0
const LNG_MAX = 79.85
const MID_LAT = (LAT_MIN + LAT_MAX) / 2
const LNG_SCALE = Math.cos((MID_LAT * Math.PI) / 180)

const X_SPAN = (LNG_MAX - LNG_MIN) * LNG_SCALE
const Y_SPAN = LAT_MAX - LAT_MIN
const SCALE = Math.min(
  (VIEW_WIDTH - PADDING * 2) / X_SPAN,
  (VIEW_HEIGHT - PADDING * 2) / Y_SPAN,
)
const X_OFFSET = (VIEW_WIDTH - X_SPAN * SCALE) / 2
const Y_OFFSET = (VIEW_HEIGHT - Y_SPAN * SCALE) / 2

function project(lat: number, lng: number) {
  return {
    x: X_OFFSET + (lng - LNG_MIN) * LNG_SCALE * SCALE,
    y: Y_OFFSET + (LAT_MAX - lat) * SCALE,
  }
}

interface Point {
  x: number
  y: number
}

const STOP_POINTS: Record<string, Point> = Object.fromEntries(
  ROUTE_STOPS.map((stop) => [stop.id, project(stop.lat, stop.lng)]),
)

/**
 * Invisible hit circle around each stop. It is sized from the closest pair of
 * stops so the targets never overlap, while still giving phones a comfortable
 * tap area (the map scales down with the viewport).
 */
const STOP_HIT_RADIUS = (() => {
  const points = Object.values(STOP_POINTS)
  let closest = Infinity
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      closest = Math.min(closest, Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y))
    }
  }
  return Math.max(18, Math.min(34, closest / 2 - 1))
})()

const LABEL_OFFSETS: Record<string, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {
  delhi: { dx: -6, dy: 30, anchor: 'start' },
  almora: { dx: 18, dy: 24, anchor: 'start' },
  kausani: { dx: 16, dy: -14, anchor: 'start' },
  bhimtal: { dx: 18, dy: 22, anchor: 'start' },
  corbett: { dx: 0, dy: 32, anchor: 'middle' },
  rishikesh: { dx: 18, dy: -8, anchor: 'start' },
  mussoorie: { dx: -14, dy: -16, anchor: 'end' },
}

const LEG_BENDS: Record<number, number> = {
  1: 0.09,
  2: 0.08,
  3: -0.07,
  4: 0.1,
  5: 0.08,
  7: 0.06,
  9: -0.12,
}

function curvePath(from: Point, to: Point, bend = 0) {
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) || 1
  const normalX = -dy / length
  const normalY = dx / length
  const controlX = midX + normalX * length * bend
  const controlY = midY + normalY * length * bend
  return `M ${from.x} ${from.y} Q ${controlX} ${controlY} ${to.x} ${to.y}`
}

interface RouteMapProps {
  trip: Trip
  activeDayId?: string
  mode?: 'full' | 'day'
  onSelectDay?: (dayId: string) => void
}

export function RouteMap({ trip, activeDayId, mode = 'full', onSelectDay }: RouteMapProps) {
  const activeDay: TripDay | null =
    trip.days.find((day) => day.id === activeDayId) ?? null
  const activeDayNumber = activeDay?.dayNumber ?? null
  const scenes = activeDayNumber ? scenesForDay(activeDayNumber) : []
  const [selectedStopId, setSelectedStopId] = useState<string>(
    () => ROUTE_STOPS.find((stop) => stop.id === 'almora')?.id ?? ROUTE_STOPS[0].id,
  )

  const selectedStop =
    ROUTE_STOPS.find((stop) => stop.id === selectedStopId) ?? ROUTE_STOPS[0]
  const selectedDays = selectedStop.days
    .map((number) => trip.days.find((day) => day.dayNumber === number))
    .filter((day): day is TripDay => Boolean(day))

  const { state } = useWardrobe()
  const activeLeg = ROUTE_LEGS.find((leg) => leg.dayNumber === activeDayNumber)
  const activeStayEntry = activeDayNumber ? stayForDay(trip.id, activeDayNumber, state.stays) : null
  const stopStay = stayForStop(selectedStop.id, state.stays)

  const sceneTrail = useMemo(
    () =>
      scenes.flatMap((scene) => {
        if (scene.lat == null || scene.lng == null) return []
        return [project(scene.lat, scene.lng)]
      }),
    [scenes],
  )

  const scenePoints = useMemo(() => {
    if (mode !== 'day') return []
    const projected = scenes.flatMap((scene, index) => {
      if (scene.lat == null || scene.lng == null) return []
      const point = project(scene.lat, scene.lng)
      return [{ scene, index, x: point.x, y: point.y }]
    })

    const clusters: Array<typeof projected> = []
    for (const point of projected) {
      const cluster = clusters.find((group) =>
        group.some((entry) => Math.hypot(entry.x - point.x, entry.y - point.y) < 38),
      )
      if (cluster) cluster.push(point)
      else clusters.push([point])
    }

    return clusters
      .flatMap((cluster) => {
        if (cluster.length === 1) return cluster
        const centerX = cluster.reduce((total, entry) => total + entry.x, 0) / cluster.length
        const centerY = cluster.reduce((total, entry) => total + entry.y, 0) / cluster.length
        const radius = cluster.length <= 2 ? 17 : 27
        return cluster.map((entry, index) => {
          const angle = (index / cluster.length) * Math.PI * 2 - Math.PI / 2
          return {
            ...entry,
            x: centerX + Math.cos(angle) * radius,
            y: centerY + Math.sin(angle) * radius,
          }
        })
      })
      .map((point) => {
        const nearestStop = Object.values(STOP_POINTS).find(
          (stop) => Math.hypot(stop.x - point.x, stop.y - point.y) < 22,
        )
        if (!nearestStop) return point
        let dx = point.x - nearestStop.x
        let dy = point.y - nearestStop.y
        const length = Math.hypot(dx, dy)
        if (length < 1) {
          dx = 0
          dy = -1
        } else {
          dx /= length
          dy /= length
        }
        return {
          ...point,
          x: nearestStop.x + dx * 24,
          y: nearestStop.y + dy * 24,
        }
      })
  }, [mode, scenes])

  const selectStop = (stop: RouteStop) => {
    setSelectedStopId(stop.id)
  }

  const jumpToStopDay = (stop: RouteStop) => {
    if (!onSelectDay) return
    const day = trip.days.find((entry) => stop.days.includes(entry.dayNumber))
    if (day) onSelectDay(day.id)
  }

  return (
    <div className={cn('route-map-shell', mode === 'day' && 'is-day-mode')}>
      <div className="route-map-canvas">
        <svg
          className="route-map-svg"
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          aria-label={
            mode === 'day' && activeDay
              ? `Route map for day ${activeDay.dayNumber}, ${activeDay.title}`
              : `Route map of the ${trip.name}`
          }
        >
          <defs>
            <linearGradient id="route-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbf1ef" />
              <stop offset="55%" stopColor="#f7f0e6" />
              <stop offset="100%" stopColor="#eef0e5" />
            </linearGradient>
            <linearGradient id="route-ridge" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dfe6d5" />
              <stop offset="100%" stopColor="#cfdac2" />
            </linearGradient>
            <linearGradient id="route-ridge-deep" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c7d3b8" />
              <stop offset="100%" stopColor="#b6c5a6" />
            </linearGradient>
            <filter id="route-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>

          <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="url(#route-sky)" />

          {/* soft topographic contour lines */}
          <g className="route-contours" aria-hidden="true">
            <path d="M -40 560 C 120 500, 220 610, 360 560 S 640 500, 840 570" />
            <path d="M -40 610 C 120 550, 240 660, 380 610 S 660 555, 840 620" />
            <path d="M -40 500 C 140 445, 260 545, 400 500 S 660 450, 850 515" />
            <path d="M 60 120 C 190 70, 300 160, 440 115 S 660 70, 790 140" />
            <path d="M 80 175 C 210 125, 320 215, 460 170 S 680 125, 810 195" />
            <ellipse cx="640" cy="300" rx="150" ry="90" />
            <ellipse cx="300" cy="330" rx="120" ry="80" />
          </g>

          {/* stylised hill ridges */}
          <g aria-hidden="true">
            <path
              d="M -20 640 L 90 520 L 160 585 L 245 470 L 330 590 L 420 500 L 520 620 L 620 520 L 720 610 L 820 540 L 820 700 L -20 700 Z"
              fill="url(#route-ridge)"
              opacity="0.65"
            />
            <path
              d="M -20 700 L 60 620 L 150 670 L 250 590 L 350 675 L 460 600 L 560 690 L 670 615 L 780 690 L 820 660 L 820 700 Z"
              fill="url(#route-ridge-deep)"
              opacity="0.55"
            />
          </g>

          {/* rivers */}
          <g className="route-rivers" aria-hidden="true">
            <path d="M 90 700 C 130 610, 200 560, 290 540 S 390 470, 420 380 S 455 260, 520 200" />
            <path d="M 520 700 C 540 600, 600 520, 680 460 S 760 360, 770 280" />
          </g>

          {/* route legs */}
          <g className="route-legs">
            {ROUTE_LEGS.map((leg) => {
              if (leg.mode === 'local') {
                const center = STOP_POINTS[leg.from]
                const active = activeDayNumber === leg.dayNumber
                return (
                  <circle
                    key={`leg-${leg.dayNumber}`}
                    cx={center.x}
                    cy={center.y}
                    r={30}
                    className={cn('route-leg-line', 'route-leg-loop', active && 'is-active')}
                    fill="none"
                  />
                )
              }
              const from = STOP_POINTS[leg.from]
              const to = STOP_POINTS[leg.to]
              if (!from || !to) return null
              const active = activeDayNumber === leg.dayNumber
              return (
                <path
                  key={`leg-${leg.dayNumber}`}
                  d={curvePath(from, to, LEG_BENDS[leg.dayNumber] ?? 0)}
                  className={cn(
                    'route-leg-line',
                    leg.mode === 'daytrip' && 'is-daytrip',
                    active && 'is-active',
                  )}
                />
              )
            })}
          </g>

          {/* local scene trail for the active day */}
          {mode === 'day' && sceneTrail.length > 1 && (
            <path
              d={sceneTrail
                .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
                .join(' ')}
              className="route-scene-trail"
            />
          )}

          {/* route stops */}
          <g className="route-stops">
            {ROUTE_STOPS.map((stop) => {
              const point = STOP_POINTS[stop.id]
              if (!point) return null
              const offset = LABEL_OFFSETS[stop.id] ?? { dx: 0, dy: 26, anchor: 'middle' as const }
              const isSelected = selectedStopId === stop.id
              const isActive = activeDay ? stop.days.includes(activeDay.dayNumber) : false
              const daysLabel =
                stop.kind === 'daytrip'
                  ? 'day trip'
                  : stop.days.length === 1
                    ? `day ${stop.days[0]}`
                    : `days ${stop.days.join(' · ')}`
              return (
                <g
                  key={stop.id}
                  className={cn(
                    'route-stop',
                    isSelected && 'is-selected',
                    isActive && 'is-active',
                    stop.kind === 'daytrip' && 'is-daytrip',
                  )}
                  role="button"
                  tabIndex={0}
                  aria-label={`${stop.name}, ${daysLabel}. ${stop.note} Select to preview it, then use the Style Day button to open the day.`}
                  onClick={() => selectStop(stop)}
                  onFocus={() => selectStop(stop)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      selectStop(stop)
                    }
                  }}
                  onDoubleClick={() => jumpToStopDay(stop)}
                >
                  <title>{`${stop.name} · Day ${stop.days.join(', ')} — ${stop.note}`}</title>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={STOP_HIT_RADIUS}
                    className="route-stop-hit"
                    aria-hidden="true"
                  />
                  <circle cx={point.x} cy={point.y} r="22" className="route-stop-halo" />
                  <circle cx={point.x} cy={point.y} r="13" className="route-stop-ring" />
                  <circle cx={point.x} cy={point.y} r="6" className="route-stop-dot" />
                  <text
                    x={point.x + offset.dx}
                    y={point.y + offset.dy}
                    textAnchor={offset.anchor}
                    className="route-stop-label"
                  >
                    {stop.name}
                  </text>
                  <text
                    x={point.x + offset.dx}
                    y={point.y + offset.dy + 13}
                    textAnchor={offset.anchor}
                    className="route-stop-days"
                  >
                    {daysLabel}
                  </text>
                </g>
              )
            })}
          </g>

          {/* scene pins for the active day, drawn above the stop pins */}
          {mode === 'day' &&
            scenePoints.map(({ scene, index, x, y }) => {
              const meta = SCENE_META[scene.kind]
              return (
                <g key={`${scene.name}-${index}`} className="route-scene-pin">
                  <title>{`${index + 1}. ${scene.name} — ${scene.note}`}</title>
                  <circle cx={x} cy={y} r="14" className="route-scene-halo" />
                  <circle cx={x} cy={y} r="10" fill={meta.textColor} />
                  <text x={x} y={y + 3.6} textAnchor="middle" className="route-scene-number">
                    {index + 1}
                  </text>
                </g>
              )
            })}

          {mode === 'day' && activeLeg && activeLeg.mode !== 'local' && (
            <g className="route-active-label" aria-hidden="true">
              <rect x="26" y="26" width="250" height="48" rx="14" />
              <text x="44" y="47" className="route-active-eyebrow">
                TODAY&apos;S DRIVE
              </text>
              <text x="44" y="64" className="route-active-copy">
                {activeLeg.label}
                {activeLeg.travelTime ? ` · ${activeLeg.travelTime}` : ''}
              </text>
            </g>
          )}
        </svg>

        <div className="route-map-legend">
          <span>
            <i className="legend-dot legend-stop" />
            Overnight stop
          </span>
          <span>
            <i className="legend-line legend-route" />
            Driving route
          </span>
          <span>
            <i className="legend-line legend-daytrip" />
            Day trip
          </span>
          {mode === 'day' && (
            <span>
              <i className="legend-dot legend-scene" />
              Today&apos;s scenes
            </span>
          )}
        </div>
      </div>

      <div className="route-map-foot">
        <div className="route-map-foot-copy">
          <span className="route-map-foot-kicker">
            <RouteIcon size={13} />
            {mode === 'day' && activeDay
              ? `Day ${String(activeDay.dayNumber).padStart(2, '0')} · ${formatDate(activeDay.date, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}`
              : selectedStop.region}
          </span>
          <strong>{mode === 'day' && activeDay ? activeDay.title : selectedStop.name}</strong>
          <p>
            {mode === 'day' && activeDay
              ? `${activeDay.distanceKm ? `${activeDay.distanceKm} km` : 'Local day'}${activeDay.travelTime ? ` · ${activeDay.travelTime}` : ''} · ${activeDay.places.slice(0, 3).join(' · ')}`
              : selectedStop.note}
          </p>
          {(mode === 'day' ? activeStayEntry?.stay : stopStay) && (
            <p className="route-map-stay">
              <BedDouble size={12} />
              <span>
                {mode === 'day' && activeStayEntry
                  ? `${activeStayEntry.label}: ${activeStayEntry.stay.name}, ${activeStayEntry.stay.location}`
                  : `Stay: ${stopStay!.name}, ${stopStay!.location}`}
              </span>
            </p>
          )}
        </div>
        {mode === 'full' && onSelectDay && selectedDays[0] && (
          <button
            type="button"
            className="button button-secondary button-small route-map-jump"
            onClick={() => onSelectDay(selectedDays[0].id)}
          >
            Style Day {selectedDays[0].dayNumber}
            <ArrowRight size={14} />
          </button>
        )}
        {mode === 'day' && activeLeg && (
          <span className="route-map-distance">
            <Navigation size={14} />
            {activeLeg.distanceKm ? `${activeLeg.distanceKm} km` : 'Local'}
            {activeLeg.travelTime ? ` · ${activeLeg.travelTime}` : ''}
          </span>
        )}
      </div>
    </div>
  )
}
