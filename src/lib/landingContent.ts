/**
 * Landing-page CMS content model.
 *
 * `DEFAULT_LANDING_CONTENT` mirrors the original hard-coded landing page so the
 * public site renders instantly without waiting for the API, and so saved
 * content always merges safely onto known fields.
 */

export type LandingValueIcon =
  | 'shirt'
  | 'layers'
  | 'chart'
  | 'heart'
  | 'sparkles'
  | 'map'
  | 'star'
  | 'palette'

export const LANDING_VALUE_ICONS: { value: LandingValueIcon; label: string }[] = [
  { value: 'shirt', label: 'Wardrobe' },
  { value: 'layers', label: 'Lookbook' },
  { value: 'chart', label: 'Insights' },
  { value: 'heart', label: 'Heart' },
  { value: 'sparkles', label: 'Sparkles' },
  { value: 'map', label: 'Journey' },
  { value: 'star', label: 'Star' },
  { value: 'palette', label: 'Palette' },
]

export interface LandingValue {
  icon: LandingValueIcon
  title: string
  subtitle: string
}

export interface LandingChapter {
  index: string
  tag: string
  heading: string
  body: string
  points: string[]
  image: string
}

export interface LandingLook {
  name: string
  occasion: string
  plan: string
  note: string
  image: string
  imageAlt: string
}

export interface LandingStep {
  title: string
  body: string
  image: string
}

export interface LandingVisibility {
  hero: boolean
  values: boolean
  intro: boolean
  features: boolean
  lookbook: boolean
  how: boolean
  philosophy: boolean
  cta: boolean
  footer: boolean
}

export interface LandingContent {
  site: {
    brandName: string
    seoTitle: string
    seoDescription: string
  }
  visibility: LandingVisibility
  nav: {
    explore: string
    login: string
  }
  hero: {
    eyebrow: string
    titleLine1: string
    titleLine2: string
    titleEmphasis: string
    lede: string
    primaryCta: string
    secondaryCta: string
    image: string
    imageAlt: string
    countLabel: string
    savedTitle: string
    savedDetail: string
    stampText: string
  }
  values: LandingValue[]
  intro: {
    eyebrow: string
    heading: string
    emphasis: string
    text: string
    leftImage: string
    leftNote: string
    rightImage: string
    rightNote: string
  }
  features: {
    eyebrow: string
    heading: string
    emphasis: string
    lede: string
    chapters: LandingChapter[]
  }
  lookbook: {
    eyebrow: string
    heading: string
    emphasis: string
    lede: string
    tabNote: string
    looks: LandingLook[]
  }
  how: {
    eyebrow: string
    heading: string
    emphasis: string
    lede: string
    steps: LandingStep[]
  }
  philosophy: {
    eyebrow: string
    heading: string
    emphasis: string
    body: string
    archLabel: string
    caption: string
    image: string
    imageAlt: string
  }
  cta: {
    eyebrow: string
    heading: string
    emphasis: string
    lede: string
    buttonLabel: string
    leftImage: string
    rightImage: string
  }
  footer: {
    description: string
    tag: string
    loginLabel: string
    backToTop: string
    copyright: string
    madeFor: string
  }
}

export const DEFAULT_LANDING_CONTENT: LandingContent = {
  site: {
    brandName: 'Aurelle',
    seoTitle: 'Aurelle — Your wardrobe. Your style. Your space.',
    seoDescription:
      'Aurelle is your private digital wardrobe and lookbook — organise your clothes, create looks from what you own and plan ahead.',
  },
  nav: {
    explore: 'Explore',
    login: 'Log in',
  },
  visibility: {
    hero: true,
    values: true,
    intro: true,
    features: true,
    lookbook: true,
    how: true,
    philosophy: true,
    cta: true,
    footer: true,
  },
  hero: {
    eyebrow: 'Your personal wardrobe & styling space',
    titleLine1: 'Your wardrobe.',
    titleLine2: 'Your style.',
    titleEmphasis: 'Your Aurelle.',
    lede: 'Everything you own, every look you create and every style inspiration you save — all in one personal space.',
    primaryCta: 'Log in',
    secondaryCta: 'Explore Aurelle',
    image: '/landing/wardrobe/scenes/hero.webp',
    imageAlt: 'A saved outfit flat lay from the Aurelle lookbook.',
    countLabel: 'Wardrobe · 134 pieces',
    savedTitle: 'Look saved',
    savedDetail: 'Ready when you need it',
    stampText: 'MAKE MORE OF WHAT YOU OWN',
  },
  values: [
    {
      icon: 'shirt',
      title: 'Digital wardrobe',
      subtitle: 'Every piece, beautifully organised',
    },
    {
      icon: 'layers',
      title: 'Visual lookbook',
      subtitle: 'Outfits made from what you own',
    },
    {
      icon: 'chart',
      title: 'Wardrobe insights',
      subtitle: 'Your colours and categories, gently',
    },
    {
      icon: 'heart',
      title: 'Wishlist & plans',
      subtitle: 'Buy with intention, plan ahead',
    },
  ],
  intro: {
    eyebrow: 'A quieter way to get dressed',
    heading: 'A little more love for the wardrobe',
    emphasis: 'you already have.',
    text: 'Your wardrobe holds more possibilities than you think. Aurelle helps you discover them, organise your pieces and bring new combinations to life.',
    leftImage: '/landing/wardrobe/scenes/intro-left.webp',
    leftNote: 'already yours',
    rightImage: '/landing/wardrobe/scenes/intro-right.webp',
    rightNote: 'wear it again',
  },
  features: {
    eyebrow: 'Inside Aurelle',
    heading: 'A whole wardrobe world,',
    emphasis: 'beautifully considered.',
    lede: 'Five gentle ways to organise, style and plan — all built around the clothes you already own.',
    chapters: [
      {
        index: '01',
        tag: 'Your Wardrobe',
        heading: 'Every piece you own, in one calm place.',
        body: 'Add your clothes with a photo and let Aurelle lift each piece cleanly from its background. Organise by category and colour, record the details that matter and find anything in seconds.',
        points: [
          'Background removed on your device',
          'Search, filters and colour families',
          'Owned and wishlist pieces side by side',
        ],
        image: '',
      },
      {
        index: '02',
        tag: 'Your Lookbook',
        heading: 'Outfits, composed like pages in a journal.',
        body: 'Mix and match pieces from your wardrobe to create looks you love. Save them, assign a primary and a backup, and revisit them whenever you need a little outfit inspiration.',
        points: [
          'Build looks from your own clothes',
          'Save, name and organise by occasion',
          'Revisit favourites for any day',
        ],
        image: '',
      },
      {
        index: '03',
        tag: 'Wardrobe Insights',
        heading: 'See your wardrobe in a new light.',
        body: 'A gentle, visual overview of what you own — the colours you gravitate toward and the categories that fill your rail. No scores, no judgement, no pressure to buy.',
        points: [
          'Colour and category distribution',
          'A clear view of your palette',
          'Quiet, judgement-free insights',
        ],
        image: '',
      },
      {
        index: '04',
        tag: 'Your Wishlist',
        heading: 'Pause before the purchase.',
        body: 'Save the pieces you’re considering with a photo, description and link. Mark them as Considering or Must-have, try them in looks first, and move them into your wardrobe once they’re truly yours.',
        points: [
          'Save product photos, notes and links',
          'Considering or Must-have priorities',
          'Move to owned in one simple step',
        ],
        image: '',
      },
      {
        index: '05',
        tag: 'Days & Getaways',
        heading: 'From quiet Tuesdays to faraway weekends.',
        body: 'Plan outfits for the days ahead — a dinner, a work week, a trip. Give each day a primary look and a backup, keep everything in your calendar, and make getting dressed feel effortless.',
        points: [
          'Plan looks by day and occasion',
          'Primary and backup outfits',
          'Pack and plan for trips',
        ],
        image: '',
      },
    ],
  },
  lookbook: {
    eyebrow: 'The Lookbook',
    heading: 'One wardrobe.',
    emphasis: 'Endless ways to wear it.',
    lede: 'The creative heart of Aurelle. Pull pieces you already own onto one page, see how they sit together, and save the combinations you’ll reach for again.',
    tabNote: 'Same wardrobe, four different moods. Tap a look to turn the page.',
    looks: [
      {
        name: 'Slow Sunday',
        occasion: 'Brunch · Weekend',
        plan: 'Planned for Saturday',
        note: 'Easy, relaxed pieces for a slow weekend — simple, comfortable and made for a long brunch that turns into a walk.',
        image: '/landing/wardrobe/scenes/look-slow-sunday.webp',
        imageAlt: 'A saved look from the Aurelle lookbook.',
      },
      {
        name: 'Dinner, sorted',
        occasion: 'Evening · Date night',
        plan: 'Planned for Friday',
        note: 'Dressed up just enough for dinner, comfortable enough to stay for one more coffee.',
        image: '/landing/wardrobe/scenes/look-dinner-sorted.webp',
        imageAlt: 'A saved look from the Aurelle lookbook.',
      },
      {
        name: 'City stroll',
        occasion: 'Work · Errands',
        plan: 'Planned for Monday',
        note: 'Relaxed pieces that still feel put together — easy for a day of errands, plans and the walk between.',
        image: '/landing/wardrobe/scenes/look-city-stroll.webp',
        imageAlt: 'A saved look from the Aurelle lookbook.',
      },
      {
        name: 'Garden lunch',
        occasion: 'Weekend · Something special',
        plan: 'Planned for Sunday',
        note: 'One easy outfit, a few favourites — and a whole different mood for a slow weekend lunch.',
        image: '/landing/wardrobe/scenes/look-garden-lunch.webp',
        imageAlt: 'A saved look from the Aurelle lookbook.',
      },
    ],
  },
  how: {
    eyebrow: 'How it works',
    heading: 'Getting dressed,',
    emphasis: 'a little easier.',
    lede: 'No new habits to learn. Bring your clothes in once, and Aurelle quietly takes care of the rest — organising each piece, helping you build looks you love and turning them into plans for the days ahead. A little setup today, and getting dressed feels a little easier every day after.',
    steps: [
      {
        title: 'Bring your wardrobe in',
        body: 'Add the pieces you own by photo. Aurelle tidies the background on your device and files each piece neatly into your wardrobe.',
        image: '/landing/wardrobe/scenes/step-import.webp',
      },
      {
        title: 'Create your own looks',
        body: 'Mix, match and save outfits from the clothes you already own. Give each look a name and occasion, then assign it to a trip day as your primary or backup outfit.',
        image: '/landing/wardrobe/scenes/step-outfit.webp',
      },
      {
        title: 'Make getting dressed easier',
        body: 'Plan saved looks on your calendar, style every trip day and pack from your plans. Open your calendar, see what’s ready and get dressed with a little more ease.',
        image: '/landing/wardrobe/scenes/step-plan.webp',
      },
    ],
  },
  philosophy: {
    eyebrow: 'Our philosophy',
    heading: 'Style isn’t about having more.',
    emphasis: 'It’s about seeing more possibilities.',
    body: 'Aurelle is a space to explore your personal style, rediscover the pieces you love and make thoughtful choices about the things you add to your wardrobe.',
    archLabel: 'Re-wear · Re-style · Rediscover',
    caption: 'Already yours.',
    image: '/landing/wardrobe/scenes/philosophy.webp',
    imageAlt: 'A curated arrangement of wardrobe pieces from Aurelle.',
  },
  cta: {
    eyebrow: 'Your space awaits',
    heading: 'Your wardrobe deserves',
    emphasis: 'its own little space.',
    lede: 'Start building your personal style space with Aurelle.',
    buttonLabel: 'Log in',
    leftImage: '/landing/wardrobe/t9.webp',
    rightImage: '/landing/wardrobe/sk3.webp',
  },
  footer: {
    description:
      'A private digital wardrobe, lookbook and styling companion for making more of what you already own.',
    tag: 'Your wardrobe. Your style. Your space.',
    loginLabel: 'Log in',
    backToTop: 'Back to top ↑',
    copyright: '© {year} Aurelle. All rights reserved.',
    madeFor: 'Made for your real wardrobe.',
  },
}

/* -------------------------------------------------------------------------- */
/* Scene photo presets                                                        */
/* -------------------------------------------------------------------------- */

interface ScenePreset {
  img640?: string
  w: number
  h: number
}

const SCENE_PRESETS: Record<string, ScenePreset> = {
  '/landing/wardrobe/scenes/hero.webp': { w: 1000, h: 1080 },
  '/landing/wardrobe/scenes/intro-left.webp': { w: 400, h: 400 },
  '/landing/wardrobe/scenes/intro-right.webp': { w: 400, h: 400 },
  '/landing/wardrobe/scenes/look-slow-sunday.webp': { w: 1000, h: 1250 },
  '/landing/wardrobe/scenes/look-dinner-sorted.webp': { w: 1000, h: 1250 },
  '/landing/wardrobe/scenes/look-city-stroll.webp': { w: 1000, h: 1250 },
  '/landing/wardrobe/scenes/look-garden-lunch.webp': { w: 1000, h: 1250 },
  '/landing/wardrobe/scenes/step-import.webp': { w: 960, h: 720 },
  '/landing/wardrobe/scenes/step-outfit.webp': { w: 960, h: 720 },
  '/landing/wardrobe/scenes/step-plan.webp': { w: 960, h: 720 },
  '/landing/wardrobe/scenes/philosophy.webp': { w: 920, h: 1000 },
  '/landing/wardrobe/t9.webp': { w: 560, h: 700 },
  '/landing/wardrobe/sk3.webp': { w: 560, h: 700 },
}

export interface ScenePhotoMeta {
  img: string
  img640?: string
  w: number
  h: number
}

/** Resolves an editable image URL to responsive photo metadata. */
export function scenePhotoFor(image: string, fallbackW: number, fallbackH: number): ScenePhotoMeta {
  const preset = SCENE_PRESETS[image]
  if (preset) return { img: image, img640: preset.img640, w: preset.w, h: preset.h }
  return { img: image, w: fallbackW, h: fallbackH }
}

/* -------------------------------------------------------------------------- */
/* Merging saved content onto defaults                                        */
/* -------------------------------------------------------------------------- */

function mergeValue<T>(fallback: T, remote: unknown): T {
  if (Array.isArray(fallback)) {
    if (!Array.isArray(remote)) return fallback.map((item) => mergeValue(item, undefined)) as T
    return fallback.map((item, index) => mergeValue(item, remote[index])) as T
  }
  if (fallback && typeof fallback === 'object') {
    if (!remote || typeof remote !== 'object' || Array.isArray(remote)) {
      return mergeValue(fallback, {}) as T
    }
    const source = remote as Record<string, unknown>
    const output: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(fallback as Record<string, unknown>)) {
      output[key] = mergeValue(value, source[key])
    }
    return output as T
  }
  if (typeof fallback === 'string') return (typeof remote === 'string' ? remote : fallback) as T
  if (typeof fallback === 'number') {
    return (typeof remote === 'number' && Number.isFinite(remote) ? remote : fallback) as T
  }
  if (typeof fallback === 'boolean') return (typeof remote === 'boolean' ? remote : fallback) as T
  return fallback
}

/** Deep-merges saved API content onto the defaults, ignoring unknown fields. */
export function mergeLandingContent(remote: unknown): LandingContent {
  return mergeValue(DEFAULT_LANDING_CONTENT, remote)
}
