import type { WardrobeMaterial } from '../types'

/**
 * Texture photographs are compressed local copies of the close-up references
 * supplied for this guide. Keeping them in `public/materials` means the guide
 * works offline and never depends on a third-party hotlink.
 *
 * Fabric names in the wardrobe mix different kinds of classification: cotton
 * and silk are fibres, satin and denim are weaves, and chiffon, georgette,
 * knit and lace are constructions. Grouping the guide this way keeps that
 * distinction visible instead of presenting every name as the same thing.
 */
export type MaterialFamilyKey = 'fibre' | 'weave' | 'construction' | 'hide'

export const MATERIAL_FAMILIES: Array<{
  key: MaterialFamilyKey
  label: string
  description: string
}> = [
  {
    key: 'fibre',
    label: 'Fibres',
    description: 'What the yarn is made from — plant, animal or synthetic.',
  },
  {
    key: 'weave',
    label: 'Weaves & finishes',
    description: 'How the yarns are interlaced, or how the surface is finished.',
  },
  {
    key: 'construction',
    label: 'Constructions',
    description: 'How the fabric is built — loops, openwork or a crepe texture.',
  },
  {
    key: 'hide',
    label: 'Hides',
    description: 'Animal hide, not a woven textile.',
  },
]

export interface MaterialGuideEntry {
  material: Exclude<WardrobeMaterial, 'Other'>
  family: MaterialFamilyKey
  /** The more specific label shown on the photo, e.g. "Plant fibre". */
  kind: string
  image: string
  thumb: string
  alt: string
  summary: string
  looksLike: string
  feelsLike: string
  identify: string
}

const texture = (slug: string) => ({
  image: `/materials/guide/${slug}.webp`,
  thumb: `/materials/thumbs/${slug}.webp`,
})

/**
 * Guide copy is intentionally practical: what it looks like, how it feels and
 * how to check it against a real garment. The care label always wins over a
 * photo, because the same weave can be made from very different fibres.
 */
export const MATERIAL_GUIDE_ENTRIES: MaterialGuideEntry[] = [
  {
    material: 'Cotton',
    family: 'fibre',
    kind: 'Plant fibre',
    ...texture('cotton'),
    alt: 'Close-up of a soft, matte cotton weave',
    summary: 'Soft, breathable, usually matte. Common in everyday shirts and dresses.',
    looksLike:
      'A matte, fine weave with tiny fibres on the surface. Natural cotton can show slight slubs or a gently uneven yarn.',
    feelsLike:
      'Soft, dry and breathable. Crisp when new, softer after washing; it wrinkles more than it drapes.',
    identify:
      'Check the care label for cotton or a cotton blend. Matte rather than shiny, cool to the touch, and it creases easily. Jersey cotton stretches; poplin is smoother and crisper.',
  },
  {
    material: 'Linen',
    family: 'fibre',
    kind: 'Plant fibre',
    ...texture('linen'),
    alt: 'Close-up of natural linen with an irregular weave',
    summary: 'Natural irregular texture, crisp feel, wrinkles easily.',
    looksLike:
      'Visible slubs and a slightly uneven weave. Folds hold soft but distinct creases rather than falling in smooth ripples.',
    feelsLike:
      'Cool, crisp and a little stiff at first. It softens with wear and washing, stays very breathable, and wrinkles easily.',
    identify:
      'Look for thick-and-thin yarns and a slightly rustic surface. The care label may say linen or flax. It feels cooler and drier than cotton and creases more readily.',
  },
  {
    material: 'Silk',
    family: 'fibre',
    kind: 'Animal fibre',
    ...texture('silk'),
    alt: 'Close-up of smooth, softly lustrous silk fabric',
    summary: 'Smooth, lightweight, luxurious natural sheen.',
    looksLike:
      'A soft, irregular lustre rather than a mirror shine. The surface looks fine and smooth, and the fabric drapes closely.',
    feelsLike:
      'Cool, smooth and lightweight, sometimes slippery. Less springy than synthetic satin and it warms quickly against the skin.',
    identify:
      'The care label is the only reliable check. Silk has a soft, not plastic, sheen. It can be woven as satin, chiffon or georgette, so the fabric name alone does not prove it is silk.',
  },
  {
    material: 'Satin',
    family: 'weave',
    kind: 'Weave / finish',
    ...texture('satin'),
    alt: 'Close-up of glossy satin with soft folds',
    summary: 'Glossy surface, smooth finish, fluid drape.',
    looksLike:
      'One glossy face and a duller reverse. Highlights slide across the folds, and the surface can look almost liquid.',
    feelsLike:
      'Smooth, cool and slippery on the shiny side. The drape and weight depend on the fibre it is made from.',
    identify:
      'Turn it inside out: satin usually has a distinctly duller back. Check the care label for the fibre, because satin is a weave, not a material. Silk satin feels softer and less slick than polyester satin.',
  },
  {
    material: 'Chiffon',
    family: 'construction',
    kind: 'Sheer weave',
    ...texture('chiffon'),
    alt: 'Close-up of sheer, lightweight chiffon',
    summary: 'Very lightweight, sheer, airy and slightly textured.',
    looksLike:
      'Transparent and floaty, with a faintly rough or crepe-like surface. Often layered over a lining so the body does not show through.',
    feelsLike:
      'Featherlight, airy and gently gritty. It has little body and moves easily in the slightest breeze.',
    identify:
      'Hold it to the light — chiffon is sheer and slightly textured. It is finer and more see-through than georgette. Chiffon can be made from silk, polyester or viscose; the label gives the fibre.',
  },
  {
    material: 'Georgette',
    family: 'construction',
    kind: 'Crepe weave',
    ...texture('georgette'),
    alt: 'Close-up of lightly grainy georgette fabric',
    summary: 'Lightweight, slightly grainy, flowy with a subtle bounce.',
    looksLike:
      'A matte, crinkled surface with a fine grainy texture. It is denser and less see-through than chiffon, with a soft bounce in the folds.',
    feelsLike:
      'Dry, slightly rough and springy. It drapes rather than clinging, and has a little more body than chiffon.',
    identify:
      'Compare it with chiffon: georgette is grainier, heavier and more opaque. It is common in flowing dresses and sarees. Check the label for the fibre — usually polyester or silk.',
  },
  {
    material: 'Denim',
    family: 'weave',
    kind: 'Twill weave',
    ...texture('denim'),
    alt: 'Close-up of blue denim with a diagonal twill weave',
    summary: 'Distinct diagonal weave, sturdy and structured.',
    looksLike:
      'Diagonal twill lines across the surface. The front is usually indigo and the inside paler, with fading at seams and folds.',
    feelsLike:
      'Sturdy, dense and slightly stiff. It softens with wear, and stretch denim has a little give.',
    identify:
      'Look for the diagonal rib and the classic blue-outside, pale-inside structure. The care label is usually cotton with a small amount of elastane if it stretches.',
  },
  {
    material: 'Wool',
    family: 'fibre',
    kind: 'Animal fibre',
    ...texture('wool'),
    alt: 'Close-up of warm, fuzzy wool knit',
    summary: 'Warm, insulating, often fuzzy or slightly textured.',
    looksLike:
      'A fuzzy or hairy surface, often with a knitted or woven pattern. It is matte rather than glossy.',
    feelsLike:
      'Warm, springy and insulating. It can feel slightly scratchy or very soft depending on the type — merino and cashmere are much softer than coarse wool.',
    identify:
      'Look for a warm, fuzzy handle and a label listing wool, merino, lambswool or cashmere. Wool felts with heat and friction, unlike most synthetics.',
  },
  {
    material: 'Knit',
    family: 'construction',
    kind: 'Looped construction',
    ...texture('knit'),
    alt: 'Close-up of a looped knit fabric with visible stitches',
    summary: 'Looped construction, stretchy and flexible.',
    looksLike:
      'Visible loops or V-shaped stitches, often with ribbing at the edges. The fabric stretches across the body.',
    feelsLike:
      'Soft, flexible and stretchy. It usually feels warmer than a woven fabric of the same weight.',
    identify:
      'Stretch it gently and look for interlocking loops. Jersey, rib, cable and pointelle are all knits. The label tells you the fibre — cotton, wool, polyester and blends are all common.',
  },
  {
    material: 'Polyester',
    family: 'fibre',
    kind: 'Synthetic fibre',
    ...texture('polyester'),
    alt: 'Close-up of smooth, even polyester fabric',
    summary: 'Often smooth, durable, wrinkle-resistant; appearance varies.',
    looksLike:
      'Can be matte, shiny, sheer or textured because polyester copies other fabrics. Edges may look very clean and slightly plasticky.',
    feelsLike:
      'Smooth, springy and quick-drying. It can feel warm or clammy, and it resists wrinkles and holds pleats well.',
    identify:
      'The care label is the reliable clue. Polyester dries fast, resists creases and can look very similar to silk or satin. It may pill and hold odour more than natural fibres.',
  },
  {
    material: 'Rayon / Viscose',
    family: 'fibre',
    kind: 'Regenerated fibre',
    ...texture('rayon-viscose'),
    alt: 'Close-up of soft, fluid rayon viscose fabric',
    summary: 'Soft, fluid, often resembles cotton or silk.',
    looksLike:
      'A soft drape with either a slight sheen or a matte finish. Depending on the weave, it can look like cotton, silk or a lightweight crepe.',
    feelsLike:
      'Cool, smooth and fluid. It is heavier and more drapey than cotton, and less springy than polyester.',
    identify:
      'Check the label for viscose, rayon or modal. It wrinkles easily, can shrink if washed carelessly, and feels cool and smooth. It is common in floaty dresses and blouses.',
  },
  {
    material: 'Velvet',
    family: 'weave',
    kind: 'Pile weave',
    ...texture('velvet'),
    alt: 'Close-up of rich velvet with a soft pile',
    summary: 'Dense soft pile, rich appearance, changes shade with direction.',
    looksLike:
      'A short, dense pile that catches the light. Brush it one way and it looks lighter; brush it the other way and it looks darker.',
    feelsLike:
      'Soft, plush and warm. Structured velvets can feel heavier and slightly stiff; stretch velvets are softer and more fluid.',
    identify:
      'Run your hand across it — the shade changes with direction. The pile is the giveaway. The fibre underneath can be cotton, silk, viscose or polyester.',
  },
  {
    material: 'Leather',
    family: 'hide',
    kind: 'Animal hide',
    ...texture('leather'),
    alt: 'Close-up of brown leather with a visible grain',
    summary: 'Distinct grain, substantial feel, sometimes natural markings.',
    looksLike:
      'A visible grain or pore pattern, smooth or pebbled. Natural markings and slight colour variation are normal, and cut edges do not fray.',
    feelsLike:
      'Substantial, smooth and slightly cool. It softens and creases with wear. Suede is the brushed inner side of the hide.',
    identify:
      'Look for a grain pattern and natural irregularities. It does not fray like fabric. Care labels may say leather, genuine leather, suede or PU/faux leather — faux leather is a coated synthetic.',
  },
  {
    material: 'Lace',
    family: 'construction',
    kind: 'Openwork construction',
    ...texture('lace'),
    alt: 'Close-up of lace with a floral openwork pattern',
    summary: 'Openwork decorative pattern with visible gaps.',
    looksLike:
      'Floral or geometric motifs with visible holes, often with scalloped edges. It can look delicate and airy or dense and structured.',
    feelsLike:
      'Delicate, textured and sometimes scratchy. Stretch lace has give; rigid lace does not.',
    identify:
      'Hold it to the light — the pattern is formed by gaps, not printed on. Lace can be made from cotton, nylon, polyester or silk, so the label still matters.',
  },
]

export const MATERIAL_GUIDE_BY_MATERIAL = Object.fromEntries(
  MATERIAL_GUIDE_ENTRIES.map((entry) => [entry.material, entry]),
) as Record<Exclude<WardrobeMaterial, 'Other'>, MaterialGuideEntry>

/** The small texture shown beside a material name in the picker. */
export function materialThumb(material: WardrobeMaterial): string | null {
  if (material === 'Other') return null
  return MATERIAL_GUIDE_BY_MATERIAL[material].thumb
}
