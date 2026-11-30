export type WardrobeCategory =
  | 'Tops'
  | 'Sweaters & knitwear'
  | 'Bottoms'
  | 'Skirts'
  | 'Dresses'
  | 'Outerwear'
  | 'Shoes'
  | 'Accessories'

export type SelectionCategory =
  | 'tops'
  | 'knitwear'
  | 'bottoms'
  | 'skirts'
  | 'dresses'
  | 'outerwear'
  | 'shoes'
  | 'accessories'

export type SelectionRole = 'primary' | 'secondary'

export interface WardrobeItem {
  id: string
  name: string
  category: WardrobeCategory
  color: string
  style: string
  season: string
  warmth: number
  comfort: number
  walking: number
  notes: string
  image: string
  /** The http(s) link this photo was originally pasted from, when it was added by URL. */
  imageUrl?: string
  /** Optional so existing stored pieces read as not favourite without a migration. */
  favourite?: boolean
  createdAt: string
  updatedAt: string
}

export interface Weather {
  low: number | null
  high: number | null
  condition: string
  note: string
}

export type SceneKind =
  | 'drive'
  | 'viewpoint'
  | 'temple'
  | 'forest'
  | 'lake'
  | 'waterfall'
  | 'wildlife'
  | 'river'
  | 'aarti'
  | 'ashram'
  | 'bridge'
  | 'market'
  | 'cafe'
  | 'garden'
  | 'adventure'
  | 'town'

export interface DayScene {
  name: string
  kind: SceneKind
  note: string
  style: string
  lat?: number
  lng?: number
}

/** A reference photo for a sightseeing spot (hotlinked from Wikimedia Commons). */
export interface SightImage {
  src: string
  /** The Commons file page, so the licence and author stay one click away. */
  page: string
  title: string
  credit: string
}

export interface TripDay {
  id: string
  dayNumber: number
  date: string
  title: string
  destination: string
  places: string[]
  activities: string[]
  weather: Weather
  note: string
  distanceKm?: number
  travelTime?: string
}

export interface Trip {
  id: string
  name: string
  startDate: string
  endDate: string
  destination: string
  description: string
  days: TripDay[]
  createdAt: string
}

export interface CategorySelection {
  primary?: string
  secondary?: string
}

export type DaySelections = Partial<Record<SelectionCategory, CategorySelection>>

export interface AppState {
  version: number
  seedVersion?: number
  tripSeedVersion?: number
  wardrobe: WardrobeItem[]
  trips: Trip[]
  activeTripId: string | null
  selections: Record<string, DaySelections>
  preferences: string[]
}

export interface CategoryMeta {
  key: WardrobeCategory
  prefix: string
  singular: string
  /** Decorative accent: dots, borders and fills. */
  color: string
  /** Readable tone for text and badges on light surfaces (WCAG AA). */
  textColor: string
  softColor: string
}

export interface SelectionBlockMeta {
  key: SelectionCategory
  label: string
  category: WardrobeCategory
  note?: string
}

export interface SelectionSectionMeta {
  key: SelectionCategory
  label: string
  shortLabel: string
  categories: WardrobeCategory[]
  blocks: SelectionBlockMeta[]
  description: string
  color: string
  softColor: string
}

export interface OutfitPiece {
  item: WardrobeItem
  category: SelectionCategory
}

export interface OutfitMetrics {
  color: number
  weather: number
  comfort: number
  walking: number
  activity: number
  style: number
}

export interface OutfitEvaluation {
  score: number
  metrics: OutfitMetrics
  summary: string
  suggestions: string[]
  complete: boolean
  warnings: string[]
}

export interface OutfitLook {
  role: SelectionRole
  pieces: OutfitPiece[]
  byCategory: Partial<Record<SelectionCategory, WardrobeItem>>
  evaluation: OutfitEvaluation
}

export interface ItemDraft {
  name: string
  category: WardrobeCategory
  color: string
  style: string
  season: string
  warmth: number
  comfort: number
  walking: number
  notes: string
  image: string
  imageUrl?: string
}
