export type WardrobeCategory =
  | 'Tops'
  | 'Sweaters & knitwear'
  | 'Bottoms'
  | 'Skirts'
  | 'Indian dresses'
  | 'Western dresses'
  | 'Outerwear'
  | 'Shoes'
  | 'Accessories'

export type SelectionCategory =
  | 'tops'
  | 'knitwear'
  | 'bottoms'
  | 'skirts'
  | 'indianDresses'
  | 'westernDresses'
  | 'outerwear'
  | 'shoes'
  | 'accessories'

export type SelectionRole = 'primary' | 'secondary'

/**
 * Whether a saved piece is physically in the wardrobe. This is deliberately
 * separate from wardrobe status such as `favourite` (and any future archive
 * state): a wishlist piece can still be favourited or planned.
 */
export type WardrobeOwnership = 'owned' | 'wishlist'

/**
 * Two-level wishlist intent. Optional on stored pieces: a missing value reads
 * as `considering` at render/helper time without rewriting legacy records.
 */
export type WishlistPriority = 'must-have' | 'considering'

/**
 * Known garment materials offered as presets in the picker and filters.
 */
export type KnownWardrobeMaterial =
  | 'Cotton'
  | 'Linen'
  | 'Silk'
  | 'Satin'
  | 'Chiffon'
  | 'Georgette'
  | 'Crepe'
  | 'Organza'
  | 'Net / Mesh'
  | 'Denim'
  | 'Canvas'
  | 'Corduroy'
  | 'Tweed'
  | 'Wool'
  | 'Cashmere'
  | 'Knit'
  | 'Crochet'
  | 'Fleece'
  | 'Polyester'
  | 'Nylon'
  | 'Rayon / Viscose'
  | 'Modal / Lyocell'
  | 'Elastane / Spandex'
  | 'Acrylic'
  | 'Velvet'
  | 'Leather'
  | 'Faux leather'
  | 'Suede'
  | 'Faux fur'
  | 'Lace'
  | 'Other'

/**
 * Garment materials — built-in presets or custom fabrics/blends entered by the user.
 */
export type WardrobeMaterial = KnownWardrobeMaterial | (string & {})

export interface WardrobeItem {
  id: string
  name: string
  category: WardrobeCategory
  /** The dominant colour, used for grouping, filtering and styling. */
  color: string
  /** Additional colours in the piece; the primary colour stays in `color`. */
  secondaryColors?: string[]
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
  /**
   * Optional so older stored pieces read as owned without a migration. This is
   * not a wardrobe status — favourite and planned selections stay independent.
   */
  ownership?: WardrobeOwnership
  /**
   * Optional wishlist intent. Missing reads as `considering`; the field is only
   * written when the person explicitly changes it, so legacy records stay as-is.
   */
  wishlistPriority?: WishlistPriority
  /**
   * Optional user-entered product link for a wishlist piece. Never fetched,
   * previewed or used as the photo; `imageUrl` remains the photo source.
   */
  productUrl?: string
  /**
   * Fabrics in the piece. Optional because older stored pieces predate the
   * field; the material helper falls back to the words in name/notes.
   */
  materials?: WardrobeMaterial[]
  /** Optional purchase or target price. */
  price?: number
  /** Currency symbol for `price` (defaults to '₹' when omitted). */
  priceCurrency?: string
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

/** A reference photo for a sightseeing spot stored in Neon (`aurelle_images`). */
export interface SightImage {
  src: string
  /** The source file page, so the licence and author stay one click away. */
  page: string
  title: string
  credit: string
}

export type DayStayRole = 'check-in' | 'staying' | 'check-out'

/** Accommodation metadata and database-managed photos for a trip day. */
export interface DayStay {
  id: string
  name: string
  location: string
  address: string
  website: string
  note: string
  highlights: string[]
  checkIn?: string
  checkOut?: string
  images: SightImage[]
}

export interface DayStayEntry {
  stay: DayStay
  role: DayStayRole
  label: string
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

export interface SavedLook {
  id: string
  name: string
  notes: string
  picks: Partial<Record<SelectionCategory, string>>
  createdAt: string
  updatedAt: string
  /** Which collection this look is filed under; null/undefined means "unfiled". */
  collectionId?: string | null
  /** Occasion tags (preset names or free text), used for filtering and later styling. */
  occasions?: string[]
  /** Pinned to the top of the lookbook when true. */
  favourite?: boolean
}

/**
 * A user-defined folder for organising saved looks. Deleting a collection never
 * deletes its looks — they are simply returned to "unfiled".
 */
export interface LookCollection {
  id: string
  name: string
  createdAt: string
  updatedAt: string
}

export interface LookAssignment {
  id: string
  lookId: string
  dayId: string
  role: SelectionRole
  assignedAt: string
}

export interface LookAssignmentResult {
  record: LookAssignment
  previousPicks: Partial<Record<SelectionCategory, string>>
  previousRecord: LookAssignment | null
}

export interface AppState {
  version: number
  seedVersion?: number
  tripSeedVersion?: number
  mediaSeedVersion?: number
  wardrobe: WardrobeItem[]
  /** IDs of items the user explicitly removed so seed updates never restore or reuse them. */
  removedItemIds?: string[]
  trips: Trip[]
  activeTripId: string | null
  selections: Record<string, DaySelections>
  looks?: SavedLook[]
  /** User-defined collections for organising the lookbook. */
  lookCollections?: LookCollection[]
  /** Which saved look was last assigned to each day/role. Metadata only. */
  lookAssignments?: LookAssignment[]
  /** Saved look IDs assigned to calendar dates, keyed by ISO date (`YYYY-MM-DD`). */
  calendarLooks?: Record<string, string>
  /** Owned item IDs marked as packed, keyed by trip ID. */
  packedItemIds?: Record<string, string[]>
  preferences: string[]
  /** Database-managed `/api/images/:hash` references for material textures, sightseeing spots & stays. */
  materialImages?: Record<string, { image: string; thumb: string }>
  sightImages?: Record<string, SightImage[]>
  stays?: Record<string, DayStay>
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
  secondaryColors?: string[]
  style: string
  season: string
  warmth: number
  comfort: number
  walking: number
  notes: string
  image: string
  imageUrl?: string
  materials?: WardrobeMaterial[]
  ownership: WardrobeOwnership
  wishlistPriority?: WishlistPriority
  productUrl?: string
  price?: number
  priceCurrency?: string
}
