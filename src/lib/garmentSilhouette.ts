import type { SelectionCategory, WardrobeItem } from '../types'

/**
 * A deterministic, explainable description of how a wardrobe piece should sit
 * on the mannequin. Every result carries the evidence that produced it so a
 * misclassification can be traced from the DOM (`data-silhouette-*`) back to a
 * name/notes token.
 *
 * Deliberately pure: no React, no CSS, no storage. This is the only place that
 * decides garment length/height.
 */

export type SilhouetteConfidence = 'high' | 'medium' | 'low'

export type TopLength = 'crop' | 'regular' | 'tunic'
export type KnitKind = 'sweater' | 'cardigan' | 'vest'
export type BottomLength = 'shorts' | 'cropped' | 'ankle' | 'full' | 'unknown'
export type SkirtLength = 'mini' | 'knee' | 'midi' | 'maxi' | 'unknown'
export type DressLength = 'mini' | 'knee' | 'midi' | 'maxi' | 'unknown'
export type OuterLength = 'cropped' | 'hip' | 'long' | 'unknown'
export type ShoeHeight = 'shoe' | 'ankle' | 'midCalf' | 'knee' | 'thigh' | 'unknown'
export type CompositeKind = 'set' | 'jumpsuit'
export type AccessorySubtype = 'necklace' | 'watch' | 'bag' | 'sunglasses' | 'stole' | 'unknown'
export type AccessoryVariant = 'short' | 'long' | 'shoulder' | 'crossbody' | 'unknown'

interface Evidence {
  confidence: SilhouetteConfidence
  /** Human-readable reason, safe to expose in `data-*` attributes. */
  reason: string
  /** The exact token that matched, or null for a default. */
  matched: string | null
  source: 'name' | 'notes' | 'default'
}

export type GarmentSilhouette =
  | ({ kind: 'top'; length: TopLength; shape: 'regular' | 'oversized' } & Evidence)
  | ({ kind: 'knit'; detail: KnitKind; length: 'crop' | 'regular' } & Evidence)
  | ({ kind: 'bottom'; length: BottomLength } & Evidence)
  | ({ kind: 'skirt'; length: SkirtLength } & Evidence)
  | ({
      kind: 'dress'
      length: DressLength
      composite?: CompositeKind
    } & Evidence)
  | ({ kind: 'outer'; length: OuterLength } & Evidence)
  | ({ kind: 'shoes'; height: ShoeHeight } & Evidence)
  | ({
      kind: 'accessory'
      subtype: AccessorySubtype
      variant: AccessoryVariant
    } & Evidence)
  | ({ kind: 'unknown' } & Evidence)

export interface SilhouettePiece {
  category: SelectionCategory
  item: WardrobeItem
}

export interface LookSilhouetteResolution {
  silhouettes: Map<SelectionCategory, GarmentSilhouette>
  requiresFlatLay: boolean
  flatLayReason: string | null
  /** Accessories that belong on the detail rail, not the body. */
  detailPieces: SelectionCategory[]
}

function evidence(
  name: string,
  notes: string,
  pattern: RegExp,
  label: string,
  confidence: SilhouetteConfidence = 'high',
): Evidence | null {
  const fromName = name.match(pattern)
  if (fromName) {
    return {
      confidence,
      reason: `name says "${fromName[0]}" for ${label}`,
      matched: fromName[0],
      source: 'name',
    }
  }
  const fromNotes = notes.match(pattern)
  if (fromNotes) {
    return {
      confidence,
      reason: `notes say "${fromNotes[0]}" for ${label}`,
      matched: fromNotes[0],
      source: 'notes',
    }
  }
  return null
}

function fallback(category: string, note: string): Evidence {
  return {
    confidence: 'low',
    reason: `no ${category} signal; ${note}`,
    matched: null,
    source: 'default',
  }
}

function withEvidence<T extends object>(base: T, ev: Evidence): T & Evidence {
  return { ...base, ...ev }
}

function resolveTop(name: string, notes: string): GarmentSilhouette {
  const crop = evidence(name, notes, /\bcrop(?:ped)?\b/, 'crop top')
  if (crop) return withEvidence({ kind: 'top' as const, length: 'crop' as const, shape: 'regular' as const }, crop)

  const tunic = evidence(name, notes, /\btunic\b|\blongline\b/, 'tunic top')
  if (tunic) return withEvidence({ kind: 'top' as const, length: 'tunic' as const, shape: 'regular' as const }, tunic)

  const oversized =
    evidence(name, notes, /\boversized\b/, 'oversized top') ??
    evidence(name, notes, /\brelaxed\b[^.]*\bwide sleeves?\b/, 'oversized top', 'medium')
  if (oversized) {
    return withEvidence({ kind: 'top' as const, length: 'regular' as const, shape: 'oversized' as const }, oversized)
  }

  return withEvidence(
    { kind: 'top' as const, length: 'regular' as const, shape: 'regular' as const },
    fallback('length', 'regular top'),
  )
}

function resolveKnit(name: string, notes: string): GarmentSilhouette {
  const cardigan = evidence(name, notes, /\bcardigan\b/, 'cardigan')
  if (cardigan) {
    return withEvidence({ kind: 'knit' as const, detail: 'cardigan' as const, length: 'regular' as const }, cardigan)
  }

  const vest = evidence(name, notes, /\bvest\b/, 'knit vest')
  if (vest) return withEvidence({ kind: 'knit' as const, detail: 'vest' as const, length: 'regular' as const }, vest)

  const crop = evidence(name, notes, /\bcrop(?:ped)?\b/, 'cropped knit')
  if (crop) {
    return withEvidence({ kind: 'knit' as const, detail: 'sweater' as const, length: 'crop' as const }, crop)
  }

  return withEvidence(
    { kind: 'knit' as const, detail: 'sweater' as const, length: 'regular' as const },
    fallback('knit length', 'regular sweater'),
  )
}

function resolveBottom(name: string, notes: string): GarmentSilhouette {
  const shorts = evidence(name, notes, /\bshorts?\b/, 'shorts')
  if (shorts) return withEvidence({ kind: 'bottom' as const, length: 'shorts' as const }, shorts)

  const cropped = evidence(name, notes, /\bcapri\b|\bcrop(?:ped)?\b/, 'cropped trousers')
  if (cropped) return withEvidence({ kind: 'bottom' as const, length: 'cropped' as const }, cropped)

  const ankle = evidence(name, notes, /\bankle\b/, 'ankle-length trousers')
  if (ankle) return withEvidence({ kind: 'bottom' as const, length: 'ankle' as const }, ankle)

  const full =
    evidence(name, notes, /\bfull[- ]?length\b|\bfloor[- ]?skimming\b|\bfloor[- ]?length\b/, 'full-length trousers') ??
    evidence(
      name,
      notes,
      /\bwide[- ]?leg\b|\bflared?\b|\bstraight[- ]?leg\b|\bleggings?\b|\bjeans?\b|\btrousers?\b|\bpants?\b/,
      'full-length trouser shape',
      'medium',
    )
  if (full) return withEvidence({ kind: 'bottom' as const, length: 'full' as const }, full)

  return withEvidence(
    { kind: 'bottom' as const, length: 'unknown' as const },
    fallback('trouser length', 'flat-lay until the length is known'),
  )
}

function resolveSkirt(name: string, notes: string): GarmentSilhouette {
  const maxi = evidence(name, notes, /\bmaxi\b/, 'maxi skirt')
  if (maxi) return withEvidence({ kind: 'skirt' as const, length: 'maxi' as const }, maxi)

  const midi = evidence(name, notes, /\bmidi\b/, 'midi skirt')
  if (midi) return withEvidence({ kind: 'skirt' as const, length: 'midi' as const }, midi)

  const knee = evidence(name, notes, /\bknee[- ]?length\b|\bknee\b/, 'knee-length skirt')
  if (knee) return withEvidence({ kind: 'skirt' as const, length: 'knee' as const }, knee)

  const mini = evidence(name, notes, /\bmini\b/, 'mini skirt')
  if (mini) return withEvidence({ kind: 'skirt' as const, length: 'mini' as const }, mini)

  return withEvidence(
    { kind: 'skirt' as const, length: 'unknown' as const },
    fallback('skirt length', 'flat-lay until the length is known'),
  )
}

function resolveDress(name: string, notes: string): GarmentSilhouette {
  const set = evidence(
    name,
    notes,
    /\bsaree\b|\bsari\b|\blehenga\b|\bsharara\b|\bskirt suit\b|\btwo[- ]piece\b/,
    'composite set',
  )
  const jumpsuit = evidence(name, notes, /\bjumpsuit\b/, 'jumpsuit')
  const composite: CompositeKind | undefined = set ? 'set' : jumpsuit ? 'jumpsuit' : undefined

  const mini = evidence(name, notes, /\bmini\b/, composite ? 'mini composite' : 'mini dress')
  const midi = evidence(name, notes, /\bmidi\b/, composite ? 'midi composite' : 'midi dress')
  const knee = evidence(name, notes, /\bknee[- ]?length\b|\bknee\b/, composite ? 'knee composite' : 'knee dress')
  const maxi = evidence(name, notes, /\bmaxi\b|\bfloor[- ]?length\b/, composite ? 'maxi composite' : 'maxi dress')
  const anarkali = evidence(name, notes, /\banarkali\b/, 'floor-length anarkali', 'medium')
  // A sharara set also mentions a kurta, but the set is floor-length. Do not
  // let the inner kurta downgrade the whole composite to midi.
  const kurta = composite === 'set' ? null : evidence(name, notes, /\bkurta\b/, 'knee/midi kurta', 'medium')
  const long = evidence(name, notes, /\blong\b(?![- ]sleeves?)/, 'long dress', 'medium')
  const cropped = evidence(name, notes, /\bcrop(?:ped)?\b/, 'cropped jumpsuit', 'medium')

  const lengthEvidence = mini ?? midi ?? knee ?? maxi ?? anarkali ?? kurta ?? long ?? cropped
  if (lengthEvidence) {
    const length: DressLength = mini
      ? 'mini'
      : midi
        ? 'midi'
        : knee
          ? 'knee'
          : maxi
            ? 'maxi'
            : anarkali
              ? 'maxi'
              : kurta
                ? 'midi'
                : long
                  ? 'maxi'
                  : 'midi'
    return withEvidence({ kind: 'dress' as const, length, ...(composite && { composite }) }, lengthEvidence)
  }

  if (composite) {
    return withEvidence(
      { kind: 'dress' as const, length: 'maxi' as const, composite },
      {
        confidence: 'medium',
        reason: `composite ${composite}; default maxi length`,
        matched: composite,
        source: 'name',
      },
    )
  }

  return withEvidence(
    { kind: 'dress' as const, length: 'unknown' as const },
    fallback('dress length', 'flat-lay until the length is known'),
  )
}

function resolveOuter(name: string, notes: string): GarmentSilhouette {
  const blazer = evidence(name, notes, /\bblazer\b/, 'blazer')
  if (blazer) return withEvidence({ kind: 'outer' as const, length: 'hip' as const }, blazer)

  const long = evidence(
    name,
    notes,
    /\blongline\b|\bovercoat\b|\btrench\b|\blong coat\b/,
    'long coat',
  )
  if (long) return withEvidence({ kind: 'outer' as const, length: 'long' as const }, long)

  const cropped = evidence(
    name,
    notes,
    /\bcrop(?:ped)?\b|\bbiker\b|\bbomber\b|\bdenim jacket\b|\bleather\b/,
    'cropped jacket',
  )
  if (cropped) return withEvidence({ kind: 'outer' as const, length: 'cropped' as const }, cropped)

  const puffer = evidence(name, notes, /\bpuffer\b|\bshrug\b|\bcape\b/, 'hip-length layer', 'medium')
  if (puffer) return withEvidence({ kind: 'outer' as const, length: 'hip' as const }, puffer)

  return withEvidence(
    { kind: 'outer' as const, length: 'unknown' as const },
    fallback('outerwear length', 'flat-lay until the length is known'),
  )
}

function resolveShoes(name: string, notes: string): GarmentSilhouette {
  const thigh = evidence(name, notes, /\bthigh[- ]?(high|boot)\b/, 'thigh-high boots')
  if (thigh) return withEvidence({ kind: 'shoes' as const, height: 'thigh' as const }, thigh)

  const knee = evidence(name, notes, /\bknee[- ]?high\b|\bknee\b/, 'knee-high boots')
  if (knee) return withEvidence({ kind: 'shoes' as const, height: 'knee' as const }, knee)

  const midCalf = evidence(name, notes, /\bmid[- ]?calf\b/, 'mid-calf boots')
  if (midCalf) return withEvidence({ kind: 'shoes' as const, height: 'midCalf' as const }, midCalf)

  // "Leg warmer" boots in this wardrobe are knee-high cut-outs.
  const legWarmer = evidence(name, notes, /\bleg[- ]?warmer\b/, 'knee-high leg-warmer boots', 'medium')
  if (legWarmer) return withEvidence({ kind: 'shoes' as const, height: 'knee' as const }, legWarmer)

  const ankle = evidence(
    name,
    notes,
    /\bankle\b(?![- ]strap)|\bhigh[- ]?top\b|\bcombat\b/,
    'ankle-height shoes',
  )
  if (ankle) return withEvidence({ kind: 'shoes' as const, height: 'ankle' as const }, ankle)

  const shoe = evidence(
    name,
    notes,
    /\b(sneaker|trainer|dunk|heel|stiletto|pump|flat|sandal|slide|slipper|loafer|mule|clog|shoe)s?\b/,
    'low shoes',
  )
  if (shoe) return withEvidence({ kind: 'shoes' as const, height: 'shoe' as const }, shoe)

  return withEvidence(
    { kind: 'shoes' as const, height: 'unknown' as const },
    fallback('shoe height', 'flat-lay until the height is known'),
  )
}

function resolveAccessory(name: string, notes: string): GarmentSilhouette {
  const crossbody = evidence(name, notes, /\bcross[- ]?body\b/, 'crossbody bag')
  if (crossbody) {
    return withEvidence(
      { kind: 'accessory' as const, subtype: 'bag' as const, variant: 'crossbody' as const },
      crossbody,
    )
  }

  const bag = evidence(
    name,
    notes,
    /\bbag\b|\btote\b|\bclutch\b|\bsling\b|\bpurse\b|\bsatchel\b|\bbackpack\b/,
    'shoulder bag',
  )
  if (bag) {
    return withEvidence(
      { kind: 'accessory' as const, subtype: 'bag' as const, variant: 'shoulder' as const },
      bag,
    )
  }

  const watch = evidence(name, notes, /\bwatch\b|\bbracelet\b|\bbangle\b|\bcuff\b/, 'watch')
  if (watch) {
    return withEvidence(
      { kind: 'accessory' as const, subtype: 'watch' as const, variant: 'unknown' as const },
      watch,
    )
  }

  const sunglasses = evidence(name, notes, /\bsunglass(es)?\b|\bglasses\b|\bshades\b/, 'sunglasses')
  if (sunglasses) {
    return withEvidence(
      { kind: 'accessory' as const, subtype: 'sunglasses' as const, variant: 'unknown' as const },
      sunglasses,
    )
  }

  const stole = evidence(name, notes, /\bstole\b|\bshawl\b|\bscarf\b|\bwrap\b/, 'stole or scarf')
  if (stole) {
    return withEvidence(
      { kind: 'accessory' as const, subtype: 'stole' as const, variant: 'unknown' as const },
      stole,
    )
  }

  const necklace = evidence(
    name,
    notes,
    /\bnecklace\b|\bchain\b|\bpendant\b|\bchoker\b|\bearring(s)?\b/,
    'necklace',
  )
  if (necklace) {
    const long = evidence(
      name,
      notes,
      /\blong\b|\bopera\b|\brope\b|\bmatinee\b/,
      'long necklace',
      'medium',
    )
    return withEvidence(
      {
        kind: 'accessory' as const,
        subtype: 'necklace' as const,
        variant: long ? ('long' as const) : ('short' as const),
      },
      long ?? necklace,
    )
  }

  return withEvidence(
    { kind: 'accessory' as const, subtype: 'unknown' as const, variant: 'unknown' as const },
    fallback('accessory type', 'flat-lay until the accessory type is known'),
  )
}

export function resolveGarmentSilhouette(piece: SilhouettePiece): GarmentSilhouette {
  const name = piece.item.name.toLowerCase()
  const notes = (piece.item.notes ?? '').toLowerCase()

  switch (piece.category) {
    case 'tops':
      return resolveTop(name, notes)
    case 'knitwear':
      return resolveKnit(name, notes)
    case 'bottoms':
      return resolveBottom(name, notes)
    case 'skirts':
      return resolveSkirt(name, notes)
    case 'indianDresses':
    case 'westernDresses':
      return resolveDress(name, notes)
    case 'outerwear':
      return resolveOuter(name, notes)
    case 'shoes':
      return resolveShoes(name, notes)
    case 'accessories':
      return resolveAccessory(name, notes)
  }
}

function isLengthCritical(silhouette: GarmentSilhouette): boolean {
  switch (silhouette.kind) {
    case 'bottom':
    case 'skirt':
    case 'dress':
    case 'outer':
      return silhouette.length === 'unknown' || silhouette.confidence === 'low'
    case 'shoes':
      return silhouette.height === 'unknown' || silhouette.confidence === 'low'
    case 'accessory':
      return silhouette.subtype === 'unknown' || silhouette.variant === 'crossbody'
    default:
      return false
  }
}

function describeUnknown(silhouette: GarmentSilhouette, category: SelectionCategory): string | null {
  if (silhouette.kind === 'accessory' && silhouette.variant === 'crossbody') {
    return `crossbody bag needs a diagonal rail (${category})`
  }
  if (silhouette.kind === 'accessory' && silhouette.subtype === 'unknown') {
    return `unknown accessory type (${category})`
  }
  if (silhouette.kind === 'bottom' && silhouette.length === 'unknown') {
    return `unknown trouser length (${category})`
  }
  if (silhouette.kind === 'skirt' && silhouette.length === 'unknown') {
    return `unknown skirt length (${category})`
  }
  if (silhouette.kind === 'dress' && silhouette.length === 'unknown') {
    return `unknown dress length (${category})`
  }
  if (silhouette.kind === 'outer' && silhouette.length === 'unknown') {
    return `unknown outerwear length (${category})`
  }
  if (silhouette.kind === 'shoes' && silhouette.height === 'unknown') {
    return `unknown shoe height (${category})`
  }
  if (isLengthCritical(silhouette)) {
    return `low-confidence length (${category})`
  }
  return null
}

/**
 * Resolves every piece and decides whether the look can be drawn on the figure.
 * The decision order is intentional and covered by the audit's QA matrix.
 */
export function resolveLookSilhouette(pieces: SilhouettePiece[]): LookSilhouetteResolution {
  const silhouettes = new Map<SelectionCategory, GarmentSilhouette>()
  for (const piece of pieces) {
    silhouettes.set(piece.category, resolveGarmentSilhouette(piece))
  }

  const has = (category: SelectionCategory) => silhouettes.has(category)
  const dressCategories = (['indianDresses', 'westernDresses'] as SelectionCategory[]).filter(has)
  const hasDress = dressCategories.length > 0
  const hasSeparates = has('bottoms') || has('skirts')
  const hasAnchor = hasDress || has('tops') || has('knitwear') || hasSeparates

  const detailPieces: SelectionCategory[] = []
  for (const [category, silhouette] of silhouettes) {
    if (
      silhouette.kind === 'accessory' &&
      (silhouette.subtype === 'watch' || silhouette.subtype === 'sunglasses')
    ) {
      detailPieces.push(category)
    }
  }

  const flatLay = (reason: string): LookSilhouetteResolution => ({
    silhouettes,
    requiresFlatLay: true,
    flatLayReason: reason,
    detailPieces,
  })

  if (!hasAnchor) return flatLay('no body anchor')
  if (dressCategories.length > 1) return flatLay('Indian and Western dress share the base')
  if (hasDress && hasSeparates) return flatLay('dress plus separate bottoms/skirt')
  if (has('bottoms') && has('skirts')) return flatLay('trousers and skirt share the lower body')

  const compositeCategory = dressCategories.find((category) => {
    const silhouette = silhouettes.get(category)
    return silhouette?.kind === 'dress' && Boolean(silhouette.composite)
  })
  if (compositeCategory) {
    const additionalBaseCategories: SelectionCategory[] = [
      'tops',
      'knitwear',
      'bottoms',
      'skirts',
      'outerwear',
    ]
    const additionalBase =
      additionalBaseCategories.some(has) || dressCategories.length > 1
    if (additionalBase) {
      return flatLay(`composite set layered with another base (${compositeCategory})`)
    }
  }

  for (const [category, silhouette] of silhouettes) {
    const reason = describeUnknown(silhouette, category)
    if (reason) return flatLay(reason)
  }

  if (pieces.length === 1 && !hasDress) return flatLay('single non-dress piece')

  return {
    silhouettes,
    requiresFlatLay: false,
    flatLayReason: null,
    detailPieces,
  }
}
