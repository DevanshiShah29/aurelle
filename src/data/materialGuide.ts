import type { KnownWardrobeMaterial, WardrobeMaterial } from '../types'
import { SEEDED_MATERIAL_IMAGES } from './mediaManifest'

/**
 * Texture photographs are content-addressed WebP images stored in Neon
 * (`aurelle_images`) and cached offline in IndexedDB via `/api/images/:hash`.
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
    label: 'Hides & faux',
    description: 'Animal hide and suede, plus coated leather and plush faux-fur alternatives.',
  },
]

export type GuideWardrobeMaterial = Exclude<KnownWardrobeMaterial, 'Other'>

export interface MaterialGuideEntry {
  material: GuideWardrobeMaterial
  slug: string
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
  slug,
  image: SEEDED_MATERIAL_IMAGES[slug]?.image ?? '',
  thumb: SEEDED_MATERIAL_IMAGES[slug]?.thumb ?? '',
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
  {
    material: 'Crepe',
    family: 'construction',
    kind: 'Twisted-yarn weave',
    ...texture('crepe'),
    alt: 'Close-up of cream crepe fabric with a finely pebbled matte surface',
    summary: 'Finely pebbled matte texture with a fluid, crease-resistant drape.',
    looksLike:
      'A subtle crinkled or mossy surface with soft light diffusion rather than sheen. Folds fall smoothly without sharp creases.',
    feelsLike:
      'Dry, lightly grainy and springy, with enough weight to skim rather than cling.',
    identify:
      'Look for the tiny pebbled twist across the surface and check the care label for the underlying fibre — crepe can be silk, viscose, wool or polyester.',
  },
  {
    material: 'Organza',
    family: 'weave',
    kind: 'Crisp sheer weave',
    ...texture('organza'),
    alt: 'Close-up of sheer blush-ivory organza with crisp folds',
    summary: 'Sheer, airy and crisp — holds sculpted volume rather than collapsing.',
    looksLike:
      'Translucent plain weave with a glass-like shimmer along the folds and structured pleats that stand away from the body.',
    feelsLike:
      'Very light, papery and slightly crisp. Unlike floppy chiffon, it springs back when pinched.',
    identify:
      'Hold it up to light: organza is sheer with a fine grid weave and structured stiffness. Care labels typically list silk, nylon or polyester.',
  },
  {
    material: 'Net / Mesh',
    family: 'construction',
    kind: 'Openwork mesh',
    ...texture('net-mesh'),
    alt: 'Close-up of delicate champagne tulle mesh netting',
    summary: 'Sheer honeycomb or diamond openwork, from soft tulle to sporty mesh.',
    looksLike:
      'Visible open holes formed by knotted or looped threads — delicate and hazy in tulle or structured in net dupattas and sleeves.',
    feelsLike:
      'Featherlight and breathable; nylon and polyester tulle feels slightly crisp, while stretch mesh feels soft and elastic.',
    identify:
      'Look closely for a repeating hexagonal or diamond grid. Common in layered skirts, embroidered sarees and sheer yoke panels.',
  },
  {
    material: 'Canvas',
    family: 'weave',
    kind: 'Heavy plain weave',
    ...texture('canvas'),
    alt: 'Close-up of natural unbleached heavy cotton canvas weave',
    summary: 'Thick, tightly woven plain weave built for structure and everyday wear.',
    looksLike:
      'Pronounced, grid-like basket or plain weave with heavy yarns and a matte, textured surface.',
    feelsLike:
      'Firm, crisp and durable. It holds boxy shapes cleanly and softens gradually with wear.',
    identify:
      'Common in sneakers, tote bags and structured workwear jackets. Care labels usually list 100% cotton or a cotton-linen blend.',
  },
  {
    material: 'Corduroy',
    family: 'weave',
    kind: 'Ribbed pile weave',
    ...texture('corduroy'),
    alt: 'Close-up of warm beige corduroy with parallel raised wales',
    summary: 'Velvety vertical ridges (wales) that add warmth and rich texture.',
    looksLike:
      'Parallel raised cords separated by flat channels — fine-wale pin cords look sleek, while wide wales look cosy and casual.',
    feelsLike:
      'Plush along the ridges, warm and sturdy, with directional nap similar to velvet.',
    identify:
      'Run your fingers up and down the vertical ribs. Usually cotton or a cotton-elastane blend for comfortable stretch.',
  },
  {
    material: 'Tweed',
    family: 'weave',
    kind: 'Textured twill weave',
    ...texture('tweed'),
    alt: 'Close-up of oatmeal and brown slubbed wool tweed fabric',
    summary: 'Multicoloured, nubby wool-style weave that feels polished and warm.',
    looksLike:
      'Interlaced flecks, slubs or herringbone/twill lines blending two or more yarn shades for depth.',
    feelsLike:
      'Substantial, softly textured and warm, holding tailored silhouettes effortlessly.',
    identify:
      'Check for multi-tone spun yarns and a slightly uneven, nubby surface. Classic tweed is wool, though blends with cotton or acrylic are common.',
  },
  {
    material: 'Cashmere',
    family: 'fibre',
    kind: 'Fine animal fibre',
    ...texture('cashmere'),
    alt: 'Close-up of soft brushed oatmeal cashmere knit',
    summary: 'Featherlight, cloud-soft luxury wool with a delicate fuzzy halo.',
    looksLike:
      'Very fine knit stitches surrounded by a subtle, airy halo of ultra-thin fibres and a muted matte glow.',
    feelsLike:
      'Exceptionally soft, warm without bulk, and gentle directly against bare skin.',
    identify:
      'Check the care label for 100% cashmere or a wool-cashmere blend. It feels noticeably silkier and lighter than standard sheep wool.',
  },
  {
    material: 'Crochet',
    family: 'construction',
    kind: 'Hooked openwork',
    ...texture('crochet'),
    alt: 'Close-up of cream hand-crocheted cotton openwork stitches',
    summary: 'Textured looped stitches with artisanal cutouts, shells or granny motifs.',
    looksLike:
      'Chunkier, sculpted knots and open spaces forming floral, scalloped or geometric patterns.',
    feelsLike:
      'Tactile and breathable with gentle weight; cotton crochet feels crisp and cool, while acrylic feels softer and lighter.',
    identify:
      'Look for knotted chain loops rather than the flat V-stitches of machine knit or the delicate net of lace.',
  },
  {
    material: 'Fleece',
    family: 'construction',
    kind: 'Brushed plush knit',
    ...texture('fleece'),
    alt: 'Close-up of plush oatmeal polar fleece nap',
    summary: 'Lofty, brushed synthetic pile that traps warmth without heavy weight.',
    looksLike:
      'Thick, fuzzy, matte nap (smooth polar fleece or curly sherpa) with a softly cloudy surface.',
    feelsLike:
      'Warm, cushy, breathable and quick-drying against chilly air.',
    identify:
      'Usually 100% polyester or a cotton-poly sweatshirt fleece; look for brushed loft that feels warm immediately to the touch.',
  },
  {
    material: 'Nylon',
    family: 'fibre',
    kind: 'Synthetic fibre',
    ...texture('nylon'),
    alt: 'Close-up of slate-navy smooth micro-weave nylon',
    summary: 'Smooth, strong, quick-drying synthetic used in outerwear, tights and blends.',
    looksLike:
      'Tight, even micro-weave or sleek knit with a subtle matte-satin sheen and zero stray fuzz.',
    feelsLike:
      'Cool, silky and remarkably lightweight yet tough and wind-resistant.',
    identify:
      'Often listed as nylon or polyamide on care labels — common in rain jackets, activewear, mesh and stretch blends.',
  },
  {
    material: 'Modal / Lyocell',
    family: 'fibre',
    kind: 'Botanical fibre',
    ...texture('modal-lyocell'),
    alt: 'Close-up of soft sage-grey draped modal lyocell jersey',
    summary: 'Silky-soft wood-pulp fibres (including Tencel) with cool, fluid drape.',
    looksLike:
      'Fine, even surface with a soft liquid drape and a gentle matte-to-eggshell sheen.',
    feelsLike:
      'Cool, buttery-smooth and breathable — softer and more fluid than standard cotton.',
    identify:
      'Check the care label for modal, lyocell or Tencel; frequently blended with cotton or elastane in tees, dresses and loungewear.',
  },
  {
    material: 'Elastane / Spandex',
    family: 'fibre',
    kind: 'Stretch fibre',
    ...texture('elastane-spandex'),
    alt: 'Close-up of smooth taupe stretch interlock jersey with elastane',
    summary: 'High-recovery stretch fibre (Lycra) blended into jeans, knits and activewear.',
    looksLike:
      'Rarely worn alone — makes cotton, denim or nylon fabrics look smooth, sleek and close-fitting.',
    feelsLike:
      'Springy and supportive with instant snap-back when stretched.',
    identify:
      'Look for 2%–20% elastane, spandex or Lycra on the care label; stretch denim, leggings and fitted bodysuits almost always include it.',
  },
  {
    material: 'Acrylic',
    family: 'fibre',
    kind: 'Synthetic wool alternative',
    ...texture('acrylic'),
    alt: 'Close-up of dusty-rose spun acrylic knitwear yarn',
    summary: 'Lightweight, soft spun yarn that mimics wool at an easy-care weight.',
    looksLike:
      'Plump, even knit stitches with rich colour saturation and less irregular fuzz than natural wool.',
    feelsLike:
      'Warm, lofty and non-scratchy, though less breathable than natural wool or cashmere.',
    identify:
      'Check the care label for acrylic or wool-acrylic blends — common in cosy cardigans, sweaters and scarves.',
  },
  {
    material: 'Faux leather',
    family: 'hide',
    kind: 'Coated synthetic',
    ...texture('faux-leather'),
    alt: 'Close-up of matte charcoal pebbled polyurethane faux leather',
    summary: 'Uniformly grained vegan/PU leather with a sleek, water-resistant surface.',
    looksLike:
      'Very even, repeating pebble or smooth grain across the whole panel, without natural hide variations.',
    feelsLike:
      'Smooth, slightly cool and lighter than genuine leather, often backed with woven or brushed fabric.',
    identify:
      'Check the inner backing or care label for polyurethane (PU), faux leather or vegan leather.',
  },
  {
    material: 'Suede',
    family: 'hide',
    kind: 'Brushed hide',
    ...texture('suede'),
    alt: 'Close-up of soft napped warm sand suede leather',
    summary: 'Velvety, napped finish from the underside of hide (or faux suede).',
    looksLike:
      'Soft matte nap with subtle tonal shading wherever the fibres brush in different directions.',
    feelsLike:
      'Plush, supple and velvety-dry rather than slick or glossy.',
    identify:
      'Brush lightly with a finger to watch the nap shift shade; care labels specify genuine suede, nubuck or faux suede/microsuede.',
  },
  {
    material: 'Faux fur',
    family: 'hide',
    kind: 'Synthetic pile',
    ...texture('faux-fur'),
    alt: 'Close-up of plush ivory-cream silky faux fur strands',
    summary: 'Plush, dense synthetic pile for cosy collars, stoles and evening wraps.',
    looksLike:
      'Long, silky tapered fibres with a uniform woven backing hidden beneath the pile.',
    feelsLike:
      'Cloud-soft, warm and lightweight with smooth synthetic strands.',
    identify:
      'Part the strands down to the base: faux fur grows out of a knitted mesh backing, and the label lists acrylic or polyester.',
  },
]

const MATERIAL_GUIDE_BY_MATERIAL = Object.fromEntries(
  MATERIAL_GUIDE_ENTRIES.map((entry) => [entry.material, entry]),
) as Record<GuideWardrobeMaterial, MaterialGuideEntry>

export function materialGuideEntries(
  materialImages?: Record<string, { image: string; thumb: string }>,
): MaterialGuideEntry[] {
  if (!materialImages) return MATERIAL_GUIDE_ENTRIES
  return MATERIAL_GUIDE_ENTRIES.map((entry) => {
    const dbImages = materialImages[entry.slug]
    return dbImages ? { ...entry, image: dbImages.image, thumb: dbImages.thumb } : entry
  })
}

/** The small texture shown beside a material name in the picker. */
export function materialThumb(
  material: WardrobeMaterial,
  materialImages?: Record<string, { image: string; thumb: string }>,
): string | null {
  if (material in MATERIAL_GUIDE_BY_MATERIAL) {
    const entry = MATERIAL_GUIDE_BY_MATERIAL[material as GuideWardrobeMaterial]
    return materialImages?.[entry.slug]?.thumb ?? entry.thumb
  }
  return null
}
