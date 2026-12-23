import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  ExternalLink,
  Heart,
  ImagePlus,
  Layers3,
  Lock,
  MapPin,
  Palette,
  Plus,
  Search,
  Shirt,
  Sparkles,
  Star,
  WandSparkles,
} from 'lucide-react'
import { useReveal } from '../lib/useReveal'
import '../landing.css'

interface ItemMeta {
  id: string
  name: string
  color: string
  category: string
  img: string
  img320: string
  w: number
  h: number
}

function item(
  id: string,
  name: string,
  color: string,
  category: string,
  w = 560,
  h = 700,
): ItemMeta {
  const file = id.toLowerCase()
  return {
    id,
    name,
    color,
    category,
    img: `/landing/wardrobe/${file}.webp`,
    img320: `/landing/wardrobe/${file}-320.webp`,
    w,
    h,
  }
}

const ITEMS = {
  t6: item('T6', 'Ivory Lace Puff-Sleeve Blouse', 'Ivory', 'Tops'),
  t24: item('T24', 'Navy Striped Ruched Polo Top', 'Cream', 'Tops'),
  t9: item('T9', 'Green Floral Shirt', 'Green', 'Tops'),
  t22: item('T22', 'Navy White-Trim V-Neck Top', 'Navy', 'Tops'),
  t23: item('T23', 'Pink Tie-Dye One-Shoulder Top', 'Coral', 'Tops'),
  t25: item('T25', 'Red Botanical Peplum Top', 'Red', 'Tops'),
  t38: item('T38', "Butter Yellow 'Emperor Sport Club' Sweatshirt", 'Butter', 'Tops'),
  p12: item('P12', 'Cream Wide-Leg Trousers', 'Cream', 'Bottoms'),
  p13: item('P13', 'Light-Wash Wide-Leg Jeans', 'Denim', 'Bottoms'),
  sk3: item('SK3', 'White Tiered Maxi Skirt', 'White', 'Skirts'),
  sk7: item('SK7', 'Black Rose Mini Skirt', 'Black', 'Skirts'),
  d5: item('D5', 'Blue Satin Midi Dress', 'Blue', 'Western dresses'),
  d24: item('D24', 'Forest Green Floral Chiffon Midi Dress', 'Green', 'Western dresses'),
  d30: item('D30', 'Green Fit-and-Flare Midi Dress', 'Green', 'Western dresses'),
  o7: item('O7', 'Light Wash Denim Jacket', 'Denim', 'Outerwear'),
  o8: item('O8', 'Black Tailored Blazer', 'Black', 'Outerwear'),
  sh1: item('SH1', 'Sage-Accent White Sneakers', 'White', 'Shoes'),
  sh4: item('SH4', 'White Canvas Sneakers', 'Pearl', 'Shoes'),
  sh5: item('SH5', 'Pink Strappy Heels', 'Blush', 'Shoes'),
  a2: item('A2', 'Gold Chain Necklace', 'Gold', 'Accessories'),
  a3: item('A3', 'Pearl Chain Necklace', 'Pearl', 'Accessories'),
  a4: item('A4', 'Rose Gold Heart Necklace', 'Rose gold', 'Accessories'),
  a5: item('A5', 'Gold Star Charm Necklace', 'Gold', 'Accessories'),
  a6: item('A6', 'Silver Link Watch', 'Silver', 'Accessories'),
  a10: item('A10', 'Rose Gold Link Watch', 'Rose gold', 'Accessories'),
  a11: item('A11', 'Black Wayfarer Sunglasses', 'Black', 'Accessories'),
  a12: item('A12', 'Brown Leather Shoulder Bag', 'Chestnut', 'Accessories'),
  a13: item('A13', 'Burgundy Shoulder Bag', 'Burgundy', 'Accessories'),
} as const

const SWATCH: Record<string, string> = {
  Black: '#2a2422',
  Navy: '#2f3b55',
  Denim: '#7f9cbc',
  Burgundy: '#6f2d36',
  Red: '#b2453b',
  White: '#f7f3eb',
  Cream: '#e8dcc5',
  Gold: '#c7a15c',
  Blush: '#e7b6b0',
  Green: '#4f6a45',
  Ivory: '#efe4cf',
  Pearl: '#eae2d5',
  Brown: '#71503d',
  Chestnut: '#7b4a32',
  Silver: '#c2c1be',
  'Rose gold': '#d8a18f',
  Blue: '#33548f',
}

function swatchFor(color: string): string {
  return SWATCH[color] ?? '#d7c8b7'
}

type Slot = 'top' | 'bottom' | 'dress' | 'layer' | 'shoes' | 'bag' | 'necklace' | 'extra'

interface LookPiece {
  item: ItemMeta
  slot: Slot
  role: string
}

interface Look {
  id: string
  num: string
  name: string
  occasion: string
  plan: string
  note: string
  bg: string
  accent: string
  pieces: LookPiece[]
}

const LOOKS: Look[] = [
  {
    id: 'slow-sunday',
    num: '01',
    name: 'Slow Sunday',
    occasion: 'Brunch · Weekend',
    plan: 'Planned for Saturday',
    note: 'Soft lace and light denim, finished with canvas sneakers and a slouchy leather bag. Easy for a long brunch that turns into a walk.',
    bg: 'linear-gradient(155deg, #f1dfd8 0%, #e8cfc6 55%, #dabdb2 100%)',
    accent: '#7b3e46',
    pieces: [
      { item: ITEMS.t6, slot: 'top', role: 'Top' },
      { item: ITEMS.p13, slot: 'bottom', role: 'Bottom' },
      { item: ITEMS.sh4, slot: 'shoes', role: 'Shoes' },
      { item: ITEMS.a12, slot: 'bag', role: 'Bag' },
      { item: ITEMS.a3, slot: 'necklace', role: 'Accessory' },
    ],
  },
  {
    id: 'dinner-sorted',
    num: '02',
    name: 'Dinner, sorted',
    occasion: 'Evening · Date night',
    plan: 'Planned for Friday',
    note: 'Satin with a sharp blazer, blush heels and a burgundy bag. Polished enough for dinner, comfortable enough to stay for one more coffee.',
    bg: 'linear-gradient(155deg, #e4e7ee 0%, #d5dbe8 50%, #c4ccdf 100%)',
    accent: '#6f2d36',
    pieces: [
      { item: ITEMS.d5, slot: 'dress', role: 'Dress' },
      { item: ITEMS.o8, slot: 'layer', role: 'Layer' },
      { item: ITEMS.sh5, slot: 'shoes', role: 'Shoes' },
      { item: ITEMS.a13, slot: 'bag', role: 'Bag' },
      { item: ITEMS.a4, slot: 'necklace', role: 'Accessory' },
      { item: ITEMS.a10, slot: 'extra', role: 'Accessory' },
    ],
  },
  {
    id: 'city-stroll',
    num: '03',
    name: 'City stroll',
    occasion: 'Work · Errands',
    plan: 'Planned for Monday',
    note: 'Stripes, cream trousers and a light denim jacket — relaxed pieces that still feel put together. Sunglasses and sneakers for the walk between.',
    bg: 'linear-gradient(155deg, #e7ecdf 0%, #dbe3d0 55%, #cad6bd 100%)',
    accent: '#4d6246',
    pieces: [
      { item: ITEMS.t24, slot: 'top', role: 'Top' },
      { item: ITEMS.p12, slot: 'bottom', role: 'Bottom' },
      { item: ITEMS.o7, slot: 'layer', role: 'Layer' },
      { item: ITEMS.sh1, slot: 'shoes', role: 'Shoes' },
      { item: ITEMS.a2, slot: 'necklace', role: 'Accessory' },
      { item: ITEMS.a11, slot: 'extra', role: 'Accessory' },
    ],
  },
  {
    id: 'garden-lunch',
    num: '04',
    name: 'Garden lunch',
    occasion: 'Weekend · Something special',
    plan: 'Planned for Sunday',
    note: 'A swishy green midi dress with blush heels, a burgundy bag and a little gold. One dress, a few favourites — and a whole different mood.',
    bg: 'linear-gradient(155deg, #f0e6d2 0%, #e8dac0 55%, #dcc9aa 100%)',
    accent: '#6a5430',
    pieces: [
      { item: ITEMS.d30, slot: 'dress', role: 'Dress' },
      { item: ITEMS.sh5, slot: 'shoes', role: 'Shoes' },
      { item: ITEMS.a13, slot: 'bag', role: 'Bag' },
      { item: ITEMS.a5, slot: 'necklace', role: 'Accessory' },
      { item: ITEMS.a6, slot: 'extra', role: 'Accessory' },
    ],
  },
]

const WARDROBE_TILES = [
  ITEMS.t6,
  ITEMS.d24,
  ITEMS.t24,
  ITEMS.p13,
  ITEMS.a12,
  ITEMS.sh4,
]

const INSIGHT_CATEGORIES = [
  { label: 'Tops', count: 34, pct: 27 },
  { label: 'Dresses', count: 22, pct: 17 },
  { label: 'Bottoms', count: 19, pct: 15 },
  { label: 'Accessories', count: 15, pct: 12 },
  { label: 'Knitwear', count: 12, pct: 9 },
  { label: 'Outerwear', count: 10, pct: 8 },
]

const INSIGHT_COLOURS = [
  { label: 'Black', count: 32, color: 'Black' },
  { label: 'Navy', count: 11, color: 'Navy' },
  { label: 'Denim', count: 9, color: 'Denim' },
  { label: 'Burgundy', count: 8, color: 'Burgundy' },
  { label: 'Cream', count: 7, color: 'Cream' },
  { label: 'Green', count: 5, color: 'Green' },
]

const WEEK = [
  { day: 'Mon', date: '12', label: 'Studio day', item: ITEMS.t24, tint: '#e9eee2' },
  { day: 'Tue', date: '13', label: 'Dinner', item: ITEMS.d5, tint: '#e6e9f1' },
  { day: 'Wed', date: '14', label: 'Brunch', item: ITEMS.t6, tint: '#f3e4df' },
  { day: 'Thu', date: '15', label: 'Garden lunch', item: ITEMS.d30, tint: '#e7eddf' },
  { day: 'Fri', date: '16', label: 'Weekend away', item: ITEMS.t9, tint: '#f0e8d9' },
] as const

const HERO_PIECES: Array<{ item: ItemMeta; className: string; priority?: boolean }> = [
  { item: ITEMS.a12, className: 'lp-hc-bag', priority: true },
  { item: ITEMS.t6, className: 'lp-hc-top', priority: true },
  { item: ITEMS.p13, className: 'lp-hc-bottom' },
  { item: ITEMS.a3, className: 'lp-hc-necklace' },
  { item: ITEMS.sh4, className: 'lp-hc-shoes' },
  { item: ITEMS.a11, className: 'lp-hc-sunglasses' },
]

interface CutoutProps {
  piece: ItemMeta
  sizes?: string
  className?: string
  eager?: boolean
  priority?: boolean
}

/** Responsive garment cutout (320w / 560w) used across the editorial visuals. */
function Cutout({
  piece,
  sizes = '220px',
  className,
  eager = false,
  priority = false,
}: CutoutProps) {
  return (
    <img
      className={className}
      src={piece.img}
      srcSet={`${piece.img320} 320w, ${piece.img} 560w`}
      sizes={sizes}
      alt=""
      width={piece.w}
      height={piece.h}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      draggable={false}
    />
  )
}

function scrollToSection(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true" />
}

function PaletteDots({ colors, size = 'md' }: { colors: string[]; size?: 'sm' | 'md' }) {
  return (
    <span
      className={`lp-palette lp-palette--${size}`}
      role="img"
      aria-label={`Palette: ${colors.join(', ')}`}
    >
      {colors.slice(0, 6).map((color) => (
        <span
          key={color}
          className="lp-palette-dot"
          style={{ background: swatchFor(color) }}
          title={color}
        />
      ))}
    </span>
  )
}

function LookCollage({ look }: { look: Look }) {
  return (
    <div className="lp-collage lp-look-collage" aria-hidden="true">
      {look.pieces.map(({ item: piece, slot }) => (
        <Cutout
          key={`${piece.id}-${slot}`}
          piece={piece}
          className={`lp-cut lp-slot-${slot}`}
          sizes="(max-width: 480px) 42vw, (max-width: 980px) 40vw, 220px"
        />
      ))}
    </div>
  )
}

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null)
  const [activeLookId, setActiveLookId] = useState(LOOKS[0].id)
  const [lookDirection, setLookDirection] = useState<1 | -1>(1)
  const activeLookIndex = Math.max(
    LOOKS.findIndex((look) => look.id === activeLookId),
    0,
  )
  const activeLook = LOOKS[activeLookIndex] ?? LOOKS[0]
  const activePalette = Array.from(
    new Set(activeLook.pieces.map(({ item: piece }) => piece.color)),
  )
  const year = new Date().getFullYear()

  useReveal(rootRef)

  const selectLook = (id: string) => {
    if (id === activeLookId) return
    const nextIndex = Math.max(
      LOOKS.findIndex((look) => look.id === id),
      0,
    )
    setLookDirection(nextIndex > activeLookIndex ? 1 : -1)
    setActiveLookId(id)
  }

  return (
    <div className="lp" ref={rootRef}>
      <a
        className="skip-link"
        href="#lp-main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('lp-main')?.focus()
        }}
      >
        Skip to content
      </a>

      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <Link to="/" className="lp-brand" aria-label="Aurelle — home">
            <BrandMark />
            <span className="lp-brand-word">Aurelle</span>
          </Link>
          <nav className="lp-nav-actions" aria-label="Explore and account">
            <button
              type="button"
              className="lp-nav-explore"
              onClick={() => scrollToSection('inside')}
            >
              Explore
            </button>
            <Link to="/login" className="lp-btn lp-btn--ink lp-btn--sm">
              Log in
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="lp-main" tabIndex={-1}>
        {/* ---------------------------------------------------------------- Hero */}
        <section className="lp-hero" aria-labelledby="lp-hero-title">
          <div className="lp-container lp-hero-grid">
            <div className="lp-hero-copy">
              <p className="lp-eyebrow">
                <span className="lp-eyebrow-line" aria-hidden="true" />
                Your personal wardrobe &amp; styling space
              </p>
              <h1 id="lp-hero-title" className="lp-hero-title">
                Your wardrobe.
                <br />
                Your style.
                <br />
                <em>Your Aurelle.</em>
              </h1>
              <p className="lp-hero-lede">
                Everything you own, every look you create and every style inspiration you save —
                all in one personal space.
              </p>
              <div className="lp-hero-actions">
                <Link to="/login" className="lp-btn lp-btn--ink lp-btn--lg">
                  Log in
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  className="lp-btn lp-btn--outline lp-btn--lg"
                  onClick={() => scrollToSection('inside')}
                >
                  Explore Aurelle
                  <ArrowDown size={15} aria-hidden="true" />
                </button>
              </div>
              <p className="lp-hero-note">
                <Lock size={13} aria-hidden="true" />
                A private space for your clothes, looks and plans.
              </p>
            </div>

            <div className="lp-hero-visual">
              <div
                className="lp-hero-art"
                role="img"
                aria-label="A look from Aurelle: an ivory lace blouse, light-wash jeans, white sneakers, a leather shoulder bag, pearl necklace and sunglasses arranged on a rose paper background."
              >
                <div className="lp-hero-panel" aria-hidden="true">
                  <span className="lp-hero-watermark">Aurelle</span>
                  <span className="lp-hero-ring" />
                  <div className="lp-collage lp-hero-collage">
                    {HERO_PIECES.map(({ item: piece, className, priority }) => (
                      <Cutout
                        key={piece.id}
                        piece={piece}
                        className={`lp-cut ${className}`}
                        sizes="(max-width: 480px) 42vw, (max-width: 980px) 36vw, 230px"
                        eager
                        priority={priority}
                      />
                    ))}
                  </div>
                  <div className="lp-hero-count">
                    <span className="lp-dot" />
                    Wardrobe · 134 pieces
                  </div>
                  <div className="lp-hero-saved">
                    <span className="lp-hero-saved-icon">
                      <Heart size={14} />
                    </span>
                    <span className="lp-hero-saved-copy">
                      <strong>Look saved</strong>
                      <span>Slow Sunday · 5 pieces</span>
                    </span>
                    <span className="lp-hero-saved-check">
                      <Check size={13} />
                    </span>
                  </div>
                </div>
                <div className="lp-stamp" aria-hidden="true">
                  <svg viewBox="0 0 110 110">
                    <defs>
                      <path
                        id="lp-stamp-arc"
                        d="M 55,55 m -40,0 a 40,40 0 1,1 80,0 a 40,40 0 1,1 -80,0"
                      />
                    </defs>
                    <text>
                      <textPath href="#lp-stamp-arc" startOffset="0%">
                        MAKE MORE OF WHAT YOU OWN · MAKE MORE OF WHAT YOU OWN ·
                      </textPath>
                    </text>
                  </svg>
                  <span className="lp-stamp-core">A</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lp-container">
            <ul className="lp-hero-values" aria-label="What you can do in Aurelle">
              <li data-reveal="soft">
                <Shirt size={19} strokeWidth={1.5} aria-hidden="true" />
                <span>
                  <strong>Digital wardrobe</strong>
                  <em>Every piece, beautifully organised</em>
                </span>
              </li>
              <li data-reveal="soft" data-reveal-delay="1">
                <Layers3 size={19} strokeWidth={1.5} aria-hidden="true" />
                <span>
                  <strong>Visual lookbook</strong>
                  <em>Outfits made from what you own</em>
                </span>
              </li>
              <li data-reveal="soft" data-reveal-delay="2">
                <BarChart3 size={19} strokeWidth={1.5} aria-hidden="true" />
                <span>
                  <strong>Wardrobe insights</strong>
                  <em>Your colours and categories, gently</em>
                </span>
              </li>
              <li data-reveal="soft" data-reveal-delay="3">
                <Heart size={19} strokeWidth={1.5} aria-hidden="true" />
                <span>
                  <strong>Wishlist &amp; plans</strong>
                  <em>Buy with intention, plan ahead</em>
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* --------------------------------------------------------------- Intro */}
        <section className="lp-intro" aria-labelledby="lp-intro-title">
          <div className="lp-container lp-intro-grid">
            <div
              className="lp-intro-side lp-intro-side--left"
              aria-hidden="true"
              data-reveal="visual"
              data-reveal-delay="2"
            >
              <div className="lp-intro-disc lp-intro-disc--rose">
                <Cutout piece={ITEMS.t25} sizes="160px" />
              </div>
              <span className="lp-hand-note">already yours</span>
            </div>

            <div className="lp-intro-copy">
              <p className="lp-eyebrow lp-eyebrow--center" data-reveal="soft">
                A quieter way to get dressed
              </p>
              <h2 id="lp-intro-title" data-reveal data-reveal-delay="1">
                A little more love for the wardrobe <em>you already have.</em>
              </h2>
              <p className="lp-intro-text" data-reveal data-reveal-delay="2">
                Your wardrobe holds more possibilities than you think. Aurelle helps you discover
                them, organise your pieces and bring new combinations to life.
              </p>
              <span
                className="lp-intro-ornament"
                aria-hidden="true"
                data-reveal="soft"
                data-reveal-delay="3"
              >
                <span />
                <Sparkles size={14} />
                <span />
              </span>
            </div>

            <div
              className="lp-intro-side lp-intro-side--right"
              aria-hidden="true"
              data-reveal="visual"
              data-reveal-delay="3"
            >
              <div className="lp-intro-disc lp-intro-disc--sage">
                <Cutout piece={ITEMS.d24} sizes="160px" />
              </div>
              <span className="lp-hand-note lp-hand-note--right">wear it again</span>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ Features */}
        <section id="inside" className="lp-features" aria-labelledby="lp-features-title">
          <div className="lp-container">
            <header className="lp-section-head lp-section-head--center">
              <p className="lp-eyebrow lp-eyebrow--center" data-reveal="soft">
                Inside Aurelle
              </p>
              <h2 id="lp-features-title" data-reveal data-reveal-delay="1">
                A whole wardrobe world, <em>beautifully considered.</em>
              </h2>
              <p className="lp-section-lede" data-reveal data-reveal-delay="2">
                Five gentle ways to organise, style and plan — all built around the clothes you
                already own.
              </p>
            </header>

            {/* 01 — Wardrobe */}
            <article className="lp-chapter" aria-labelledby="lp-ch-wardrobe">
              <div className="lp-chapter-copy">
                <p className="lp-chapter-index" data-reveal="soft">
                  <span>01</span> Your Wardrobe
                </p>
                <h3 id="lp-ch-wardrobe" data-reveal data-reveal-delay="1">
                  Every piece you own, in one calm place.
                </h3>
                <p data-reveal data-reveal-delay="2">
                  Add your clothes with a photo and let Aurelle lift each piece cleanly from its
                  background. Organise by category and colour, record the details that matter and
                  find anything in seconds.
                </p>
                <ul className="lp-points" data-reveal data-reveal-delay="3">
                  <li>Background removed on your device</li>
                  <li>Search, filters and colour families</li>
                  <li>Owned and wishlist pieces side by side</li>
                </ul>
              </div>

              <figure
                className="lp-chapter-visual lp-visual-wardrobe"
                role="img"
                aria-label="Preview of the Aurelle wardrobe: a searchable grid of clothing pieces including a lace blouse, floral dress, striped polo, jeans, leather bag and white sneakers."
                data-reveal="visual"
                data-reveal-delay="2"
              >
                <div className="lp-mockup" aria-hidden="true">
                  <span className="lp-visual-wash lp-visual-wash--sage" />
                  <div className="lp-paper lp-wardrobe-app">
                    <div className="lp-app-head">
                      <div>
                        <span className="lp-app-eyebrow">My wardrobe</span>
                        <strong className="lp-app-title">All pieces</strong>
                      </div>
                      <span className="lp-app-count">128 pieces</span>
                    </div>
                    <div className="lp-wardrobe-tools">
                      <span className="lp-app-search">
                        <Search size={13} />
                        Search your wardrobe
                      </span>
                      <span className="lp-chip lp-chip--active">All</span>
                      <span className="lp-chip">Tops</span>
                      <span className="lp-chip">Dresses</span>
                      <span className="lp-chip">Bottoms</span>
                    </div>
                    <div className="lp-wardrobe-grid">
                      {WARDROBE_TILES.map((piece, index) => (
                        <div
                          key={piece.id}
                          className={`lp-wardrobe-tile lp-wardrobe-tile--${(index % 3) + 1}`}
                        >
                          <span className="lp-wardrobe-photo">
                            <img
                              src={piece.img}
                              alt=""
                              width={piece.w}
                              height={piece.h}
                              loading="lazy"
                              decoding="async"
                            />
                          </span>
                          <span className="lp-wardrobe-meta">
                            <strong>{piece.name}</strong>
                            <span>
                              <i style={{ background: swatchFor(piece.color) }} />
                              {piece.color} · {piece.category}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                    <span className="lp-floating-note lp-floating-note--sage">
                      <WandSparkles size={14} />
                      Background removed on device
                    </span>
                  </div>
                </div>
              </figure>
            </article>

            {/* 02 — Lookbook */}
            <article
              className="lp-chapter lp-chapter--reverse"
              aria-labelledby="lp-ch-lookbook"
            >
              <div className="lp-chapter-copy">
                <p className="lp-chapter-index" data-reveal="soft">
                  <span>02</span> Your Lookbook
                </p>
                <h3 id="lp-ch-lookbook" data-reveal data-reveal-delay="1">
                  Outfits, composed like pages in a journal.
                </h3>
                <p data-reveal data-reveal-delay="2">
                  Mix and match pieces from your wardrobe to create looks you love. Save them,
                  assign a primary and a backup, and revisit them whenever you need a little
                  outfit inspiration.
                </p>
                <ul className="lp-points" data-reveal data-reveal-delay="3">
                  <li>Build looks from your own clothes</li>
                  <li>Save, name and organise by occasion</li>
                  <li>Revisit favourites for any day</li>
                </ul>
              </div>

              <figure
                className="lp-chapter-visual lp-visual-lookbook"
                role="img"
                aria-label="Preview of a saved lookbook page with a blue satin dress, black blazer, pink heels, burgundy bag and rose gold jewellery, alongside a list of saved looks."
                data-reveal="visual"
                data-reveal-delay="2"
              >
                <div className="lp-mockup" aria-hidden="true">
                  <div className="lp-journal-stack">
                    <span className="lp-journal-sheet lp-journal-sheet--back" />
                    <span className="lp-journal-sheet lp-journal-sheet--mid" />
                    <div className="lp-paper lp-journal-spread">
                      <div
                        className="lp-journal-page lp-journal-page--visual"
                        style={{ background: LOOKS[1].bg }}
                      >
                        <span className="lp-journal-watermark">02</span>
                        <LookCollage look={LOOKS[1]} />
                        <span className="lp-journal-tape" />
                      </div>
                      <div className="lp-journal-page lp-journal-page--list">
                        <div className="lp-journal-head">
                          <div>
                            <span className="lp-app-eyebrow">My lookbook</span>
                            <strong className="lp-app-title">Saved looks</strong>
                          </div>
                          <span className="lp-journal-count">18 looks</span>
                        </div>
                        <ul className="lp-journal-looks">
                          <li className="is-active">
                            <span className="lp-journal-thumb">
                              <img
                                src={ITEMS.d5.img}
                                alt=""
                                width={ITEMS.d5.w}
                                height={ITEMS.d5.h}
                                loading="lazy"
                                decoding="async"
                              />
                            </span>
                            <span>
                              <strong>Dinner, sorted</strong>
                              <em>Evening · 6 pieces</em>
                            </span>
                            <Heart size={13} />
                          </li>
                          <li>
                            <span className="lp-journal-thumb">
                              <img
                                src={ITEMS.t6.img}
                                alt=""
                                width={ITEMS.t6.w}
                                height={ITEMS.t6.h}
                                loading="lazy"
                                decoding="async"
                              />
                            </span>
                            <span>
                              <strong>Slow Sunday</strong>
                              <em>Brunch · 5 pieces</em>
                            </span>
                            <Heart size={13} />
                          </li>
                          <li>
                            <span className="lp-journal-thumb">
                              <img
                                src={ITEMS.t24.img}
                                alt=""
                                width={ITEMS.t24.w}
                                height={ITEMS.t24.h}
                                loading="lazy"
                                decoding="async"
                              />
                            </span>
                            <span>
                              <strong>City stroll</strong>
                              <em>Work · 6 pieces</em>
                            </span>
                            <Heart size={13} />
                          </li>
                        </ul>
                        <div className="lp-journal-plan">
                          <span>
                            <CalendarDays size={13} /> Next up
                          </span>
                          <strong>Friday dinner</strong>
                          <em>Primary · Dinner, sorted</em>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </figure>
            </article>

            {/* 03 — Insights */}
            <article className="lp-insights-band" aria-labelledby="lp-ch-insights">
              <div className="lp-chapter lp-chapter--insights">
                <div className="lp-chapter-copy">
                  <p className="lp-chapter-index" data-reveal="soft">
                    <span>03</span> Wardrobe Insights
                  </p>
                  <h3 id="lp-ch-insights" data-reveal data-reveal-delay="1">
                    See your wardrobe in a new light.
                  </h3>
                  <p data-reveal data-reveal-delay="2">
                    A gentle, visual overview of what you own — the colours you gravitate toward
                    and the categories that fill your rail. No scores, no judgement, no pressure to
                    buy.
                  </p>
                  <ul className="lp-points" data-reveal data-reveal-delay="3">
                    <li>Colour and category distribution</li>
                    <li>A clear view of your palette</li>
                    <li>Quiet, judgement-free insights</li>
                  </ul>
                </div>

                <figure
                  className="lp-chapter-visual lp-visual-insights"
                  role="img"
                  aria-label="Preview of Wardrobe Insights showing 128 pieces, a category breakdown led by tops, dresses and bottoms, and a colour palette of black, navy, denim, burgundy, cream and green."
                  data-reveal="visual"
                  data-reveal-delay="2"
                >
                  <div className="lp-mockup" aria-hidden="true">
                    <div className="lp-paper lp-insights-card">
                      <div className="lp-app-head">
                        <div>
                          <span className="lp-app-eyebrow">Wardrobe insights</span>
                          <strong className="lp-app-title">Your wardrobe, at a glance</strong>
                        </div>
                        <span className="lp-app-count">128 pieces</span>
                      </div>

                      <div className="lp-insights-body">
                        <div className="lp-insights-block">
                          <div className="lp-insights-label">
                            <span>By category</span>
                            <em>9 categories</em>
                          </div>
                          <ul className="lp-bars">
                            {INSIGHT_CATEGORIES.map((category) => (
                              <li key={category.label}>
                                <span className="lp-bar-name">{category.label}</span>
                                <span className="lp-bar-track">
                                  <span
                                    className="lp-bar-fill"
                                    style={{ width: `${category.pct * 2.8}%` }}
                                  />
                                </span>
                                <span className="lp-bar-count">{category.count}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="lp-insights-block lp-insights-block--palette">
                          <div className="lp-insights-label">
                            <span>Colour story</span>
                            <em>Your palette</em>
                          </div>
                          <div className="lp-colour-strip">
                            {INSIGHT_COLOURS.map((colour) => (
                              <span
                                key={colour.label}
                                style={{
                                  background: swatchFor(colour.color),
                                  flexGrow: colour.count,
                                }}
                              />
                            ))}
                          </div>
                          <ul className="lp-colour-legend">
                            {INSIGHT_COLOURS.map((colour) => (
                              <li key={colour.label}>
                                <i style={{ background: swatchFor(colour.color) }} />
                                <span>{colour.label}</span>
                                <em>{colour.count}</em>
                              </li>
                            ))}
                          </ul>
                          <p className="lp-insights-note">
                            <Palette size={13} /> Neutrals lead, with a soft spot for burgundy and
                            green.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </figure>
              </div>
            </article>

            {/* 04 — Wishlist */}
            <article className="lp-chapter" aria-labelledby="lp-ch-wishlist">
              <div className="lp-chapter-copy">
                <p className="lp-chapter-index" data-reveal="soft">
                  <span>04</span> Your Wishlist
                </p>
                <h3 id="lp-ch-wishlist" data-reveal data-reveal-delay="1">
                  Pause before the purchase.
                </h3>
                <p data-reveal data-reveal-delay="2">
                  Save the pieces you&rsquo;re considering with a photo, description and link. Mark
                  them as Considering or Must-have, try them in looks first, and move them into
                  your wardrobe once they&rsquo;re truly yours.
                </p>
                <ul className="lp-points" data-reveal data-reveal-delay="3">
                  <li>Save product photos, notes and links</li>
                  <li>Considering or Must-have priorities</li>
                  <li>Move to owned in one simple step</li>
                </ul>
              </div>

              <figure
                className="lp-chapter-visual lp-visual-wishlist"
                role="img"
                aria-label="Preview of the Aurelle wishlist with two saved pieces: a navy V-neck top marked Must-have and a butter yellow sweatshirt marked Considering, each with a note and product link."
                data-reveal="visual"
                data-reveal-delay="2"
              >
                <div className="lp-mockup" aria-hidden="true">
                  <span className="lp-visual-wash lp-visual-wash--gold" />
                  <div className="lp-wishlist-wrap">
                    <div className="lp-wishlist-head">
                      <div>
                        <span className="lp-app-eyebrow">Your wishlist</span>
                        <strong className="lp-app-title">Saved for later</strong>
                      </div>
                      <div className="lp-wishlist-tabs">
                        <span className="is-active">Must-have</span>
                        <span>Considering</span>
                      </div>
                    </div>

                    <div className="lp-wishlist-cards">
                      <div className="lp-wish-card lp-wish-card--a">
                        <div className="lp-wish-photo lp-wish-photo--rose">
                          <img
                            src={ITEMS.t22.img}
                            alt=""
                            width={ITEMS.t22.w}
                            height={ITEMS.t22.h}
                            loading="lazy"
                            decoding="async"
                          />
                          <span className="lp-priority lp-priority--must">
                            <Star size={10} /> Must-have
                          </span>
                        </div>
                        <strong className="lp-wish-name">Navy White-Trim V-Neck Top</strong>
                        <span className="lp-wish-meta">Navy · Tops</span>
                        <p className="lp-wish-note">
                          &ldquo;The neckline is so flattering — for dinner with the girls.&rdquo;
                        </p>
                        <div className="lp-wish-foot">
                          <span className="lp-wish-link">
                            <ExternalLink size={12} /> Product link
                          </span>
                          <span className="lp-fake-btn">Move to wardrobe</span>
                        </div>
                      </div>

                      <div className="lp-wish-card lp-wish-card--b">
                        <div className="lp-wish-photo lp-wish-photo--butter">
                          <img
                            src={ITEMS.t38.img}
                            alt=""
                            width={ITEMS.t38.w}
                            height={ITEMS.t38.h}
                            loading="lazy"
                            decoding="async"
                          />
                          <span className="lp-priority lp-priority--consider">
                            Considering
                          </span>
                        </div>
                        <strong className="lp-wish-name">
                          Butter Yellow &lsquo;Emperor Sport Club&rsquo; Sweatshirt
                        </strong>
                        <span className="lp-wish-meta">Butter · Tops</span>
                        <p className="lp-wish-note">
                          &ldquo;For cool mornings — will it work with my cream trousers?&rdquo;
                        </p>
                        <div className="lp-wish-foot">
                          <span className="lp-wish-link">
                            <ExternalLink size={12} /> Product link
                          </span>
                          <span className="lp-fake-btn">Move to wardrobe</span>
                        </div>
                      </div>
                    </div>

                    <div className="lp-wishlist-extra">
                      <span className="lp-wishlist-extra-label">Also saved</span>
                      <span className="lp-wishlist-mini">
                        <img
                          src={ITEMS.t23.img}
                          alt=""
                          width={ITEMS.t23.w}
                          height={ITEMS.t23.h}
                          loading="lazy"
                          decoding="async"
                        />
                      </span>
                      <span className="lp-wishlist-mini">
                        <img
                          src={ITEMS.sk7.img}
                          alt=""
                          width={ITEMS.sk7.w}
                          height={ITEMS.sk7.h}
                          loading="lazy"
                          decoding="async"
                        />
                      </span>
                      <span className="lp-wishlist-mini">
                        <img
                          src={ITEMS.a2.img}
                          alt=""
                          width={ITEMS.a2.w}
                          height={ITEMS.a2.h}
                          loading="lazy"
                          decoding="async"
                        />
                      </span>
                      <span className="lp-wishlist-extra-count">+ 9 more</span>
                    </div>
                  </div>
                </div>
              </figure>
            </article>

            {/* 05 — Days & getaways */}
            <article className="lp-days-band" aria-labelledby="lp-ch-days">
              <div className="lp-days-copy">
                <p className="lp-chapter-index" data-reveal="soft">
                  <span>05</span> Days &amp; Getaways
                </p>
                <h3 id="lp-ch-days" data-reveal data-reveal-delay="1">
                  From quiet Tuesdays to faraway weekends.
                </h3>
                <p data-reveal data-reveal-delay="2">
                  Plan outfits for the days ahead — a dinner, a work week, a trip. Give each day a
                  primary look and a backup, keep everything in your calendar, and make getting
                  dressed feel effortless.
                </p>
                <ul className="lp-points" data-reveal data-reveal-delay="3">
                  <li>Plan looks by day and occasion</li>
                  <li>Primary and backup outfits</li>
                  <li>Pack and plan for trips</li>
                </ul>
              </div>

              <figure
                className="lp-days-visual"
                role="img"
                aria-label="Preview of a planned week in Aurelle: five days each with a chosen look, plus a trip card for the Kumaon hills with eight of nine looks planned."
                data-reveal="visual"
                data-reveal-delay="2"
              >
                <div className="lp-mockup" aria-hidden="true">
                  <div className="lp-paper lp-week-board">
                    <div className="lp-app-head">
                      <div>
                        <span className="lp-app-eyebrow">This week</span>
                        <strong className="lp-app-title">Looks planned</strong>
                      </div>
                      <span className="lp-app-count">5 days styled</span>
                    </div>
                    <div className="lp-week-grid">
                      {WEEK.map((day) => (
                        <div key={day.day} className="lp-day-col">
                          <span className="lp-day-name">{day.day}</span>
                          <span className="lp-day-date">{day.date}</span>
                          <span
                            className="lp-day-look"
                            style={{ background: day.tint }}
                          >
                            <img
                              src={day.item.img}
                              alt=""
                              width={day.item.w}
                              height={day.item.h}
                              loading="lazy"
                              decoding="async"
                            />
                          </span>
                          <span className="lp-day-tag">{day.label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="lp-trip-ticket">
                      <span className="lp-trip-icon">
                        <MapPin size={15} />
                      </span>
                      <span className="lp-trip-copy">
                        <strong>Kumaon hills</strong>
                        <em>9 days · 8 looks planned · 1 to go</em>
                      </span>
                      <span className="lp-trip-progress">
                        <i style={{ width: '89%' }} />
                      </span>
                    </div>
                  </div>
                </div>
              </figure>
            </article>
          </div>
        </section>

        {/* ------------------------------------------------------------- Lookbook */}
        <section id="lookbook" className="lp-lookbook" aria-labelledby="lp-lookbook-title">
          <div className="lp-container">
            <header className="lp-lookbook-head">
              <div>
                <p className="lp-eyebrow lp-eyebrow--light" data-reveal="soft">
                  <span className="lp-eyebrow-line" aria-hidden="true" />
                  The Lookbook
                </p>
                <h2 id="lp-lookbook-title" data-reveal data-reveal-delay="1">
                  One wardrobe.
                  <br />
                  <em>Endless ways to wear it.</em>
                </h2>
              </div>
              <p className="lp-lookbook-lede" data-reveal data-reveal-delay="2">
                The creative heart of Aurelle. Pull pieces you already own onto one page, see how
                they sit together, and save the combinations you&rsquo;ll reach for again.
              </p>
            </header>

            <div className="lp-lookbook-layout">
              <div
                className="lp-look-tabs"
                role="group"
                aria-label="Choose a saved look"
                data-reveal="soft"
                data-reveal-delay="1"
              >
                {LOOKS.map((look) => (
                  <button
                    key={look.id}
                    type="button"
                    className={`lp-look-tab${look.id === activeLook.id ? ' is-active' : ''}`}
                    aria-pressed={look.id === activeLook.id}
                    aria-controls="lp-look-panel"
                    onClick={() => selectLook(look.id)}
                  >
                    <span className="lp-look-tab-num">{look.num}</span>
                    <span className="lp-look-tab-copy">
                      <strong>{look.name}</strong>
                      <em>{look.occasion}</em>
                    </span>
                    <span className="lp-look-tab-thumbs" aria-hidden="true">
                      {look.pieces.slice(0, 3).map(({ item: piece, slot }) => (
                        <Cutout
                          key={`${piece.id}-${slot}`}
                          piece={piece}
                          sizes="32px"
                        />
                      ))}
                    </span>
                  </button>
                ))}
                <p className="lp-look-tab-note">
                  <Sparkles size={14} aria-hidden="true" />
                  Same wardrobe, four different moods. Tap a look to turn the page.
                </p>
              </div>

              <div
                id="lp-look-panel"
                className="lp-look-sheet"
                data-direction={lookDirection > 0 ? 'next' : 'prev'}
                data-reveal="visual"
                data-reveal-delay="2"
              >
                <p className="visually-hidden" aria-live="polite">
                  Showing look {activeLook.num}: {activeLook.name}, {activeLook.occasion}.
                </p>
                <div
                  key={`${activeLook.id}-visual`}
                  className="lp-look-page lp-look-page--visual"
                >
                  <div
                    className="lp-look-visual"
                    style={{ background: activeLook.bg }}
                    role="img"
                    aria-label={`${activeLook.name} look collage: ${activeLook.pieces
                      .map(({ item: piece }) => piece.name)
                      .join(', ')}.`}
                  >
                    <span className="lp-look-watermark" aria-hidden="true">
                      {activeLook.num}
                    </span>
                    <span className="lp-look-dash" aria-hidden="true" />
                    <LookCollage look={activeLook} />
                    <span className="lp-tape" aria-hidden="true" />
                    <div className="lp-look-caption" aria-hidden="true">
                      <span>{activeLook.occasion}</span>
                      <strong>Look {activeLook.num}</strong>
                    </div>
                  </div>
                </div>

                <div
                  key={`${activeLook.id}-notes`}
                  className="lp-look-page lp-look-page--notes"
                >
                  <div className="lp-look-notes-top">
                    <span className="lp-look-kicker">
                      <Heart size={12} aria-hidden="true" /> Saved in your lookbook
                    </span>
                    <PaletteDots colors={activePalette} size="sm" />
                  </div>
                  <h3>{activeLook.name}</h3>
                  <p className="lp-look-note">{activeLook.note}</p>

                  <div className="lp-look-pieces">
                    <p className="lp-look-pieces-label">
                      Pieces in this look
                      <span>{activeLook.pieces.length}</span>
                    </p>
                    <ul>
                      {activeLook.pieces.map(({ item: piece, slot, role }) => (
                        <li key={`${piece.id}-${slot}`}>
                          <span className="lp-look-piece-thumb">
                            <Cutout piece={piece} sizes="40px" />
                          </span>
                          <span className="lp-look-piece-copy">
                            <strong>{piece.name}</strong>
                            <em>
                              {piece.color} · {role}
                            </em>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="lp-look-footer">
                    <span className="lp-look-plan">
                      <CalendarDays size={13} aria-hidden="true" />
                      {activeLook.plan}
                    </span>
                    <PaletteDots colors={activePalette} />
                  </div>
                </div>
              </div>
            </div>

            <p className="lp-lookbook-foot" data-reveal="soft">
              <Sparkles size={14} aria-hidden="true" />
              Every piece above comes straight from the same digital wardrobe.
            </p>
          </div>
        </section>

        {/* ---------------------------------------------------------- How it works */}
        <section className="lp-how" aria-labelledby="lp-how-title">
          <div className="lp-container">
            <header className="lp-section-head lp-section-head--split">
              <div>
                <p className="lp-eyebrow" data-reveal="soft">
                  How it works
                </p>
                <h2 id="lp-how-title" data-reveal data-reveal-delay="1">
                  Getting dressed,
                  <br />
                  <em>a little easier.</em>
                </h2>
              </div>
              <p className="lp-section-lede" data-reveal data-reveal-delay="2">
                No new habits to learn. Bring your clothes in once, and let your wardrobe start
                working a little harder for you.
              </p>
            </header>

            <ol className="lp-steps">
              <li className="lp-step" data-reveal>
                <div className="lp-step-top">
                  <span className="lp-step-num">01</span>
                  <span className="lp-step-line" aria-hidden="true" />
                </div>
                <div className="lp-step-visual lp-step-visual--rose" aria-hidden="true">
                  <Cutout
                    piece={ITEMS.t6}
                    className="lp-step-cut lp-step-cut--main"
                    sizes="(max-width: 980px) 46vw, 240px"
                  />
                  <span className="lp-step-plus">
                    <Plus size={16} />
                  </span>
                  <span className="lp-step-caption">
                    <ImagePlus size={13} /> Added from your phone
                  </span>
                </div>
                <h3>Bring your wardrobe in</h3>
                <p>
                  Add the pieces you own by photo. Aurelle tidies the background on your device
                  and files each piece neatly into your wardrobe.
                </p>
              </li>

              <li className="lp-step" data-reveal>
                <div className="lp-step-top">
                  <span className="lp-step-num">02</span>
                  <span className="lp-step-line" aria-hidden="true" />
                </div>
                <div className="lp-step-visual lp-step-visual--sage" aria-hidden="true">
                  <Cutout
                    piece={ITEMS.t24}
                    className="lp-step-cut lp-step-cut--a"
                    sizes="(max-width: 980px) 30vw, 170px"
                  />
                  <Cutout
                    piece={ITEMS.p12}
                    className="lp-step-cut lp-step-cut--b"
                    sizes="(max-width: 980px) 30vw, 170px"
                  />
                  <Cutout
                    piece={ITEMS.sh1}
                    className="lp-step-cut lp-step-cut--c"
                    sizes="(max-width: 980px) 30vw, 170px"
                  />
                  <span className="lp-step-caption lp-step-caption--saved">
                    <Check size={13} /> Saved as &ldquo;City stroll&rdquo;
                  </span>
                </div>
                <h3>Create your own looks</h3>
                <p>
                  Mix, match and save outfits from the clothes you already own. Give each look a
                  name and occasion, then assign it to a trip day as your primary or backup
                  outfit.
                </p>
              </li>

              <li className="lp-step" data-reveal>
                <div className="lp-step-top">
                  <span className="lp-step-num">03</span>
                  <span className="lp-step-line" aria-hidden="true" />
                </div>
                <div className="lp-step-visual lp-step-visual--gold" aria-hidden="true">
                  <Cutout
                    piece={ITEMS.d30}
                    className="lp-step-cut lp-step-cut--d"
                    sizes="(max-width: 980px) 37vw, 210px"
                  />
                  <Cutout
                    piece={ITEMS.a13}
                    className="lp-step-cut lp-step-cut--e"
                    sizes="(max-width: 980px) 25vw, 140px"
                  />
                  <Cutout
                    piece={ITEMS.sh5}
                    className="lp-step-cut lp-step-cut--f"
                    sizes="(max-width: 980px) 28vw, 160px"
                  />
                  <span className="lp-step-caption lp-step-caption--planned">
                    <CalendarDays size={13} /> Friday · Dinner
                    <Check size={13} />
                  </span>
                </div>
                <h3>Make getting dressed easier</h3>
                <p>
                  Plan saved looks on your calendar, style every trip day and pack from your
                  plans. Open your calendar, see what&rsquo;s ready and get dressed with a little
                  more ease.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* ----------------------------------------------------------- Philosophy */}
        <section className="lp-philosophy" aria-labelledby="lp-philosophy-title">
          <div className="lp-container lp-philosophy-grid">
            <div className="lp-philosophy-copy">
              <p className="lp-eyebrow" data-reveal="soft">
                Our philosophy
              </p>
              <h2 id="lp-philosophy-title" data-reveal data-reveal-delay="1">
                Style isn&rsquo;t about having more.{' '}
                <em>It&rsquo;s about seeing more possibilities.</em>
              </h2>
              <p className="lp-philosophy-body" data-reveal data-reveal-delay="2">
                Aurelle is a space to explore your personal style, rediscover the pieces you love
                and make thoughtful choices about the things you add to your wardrobe.
              </p>
              <p className="lp-philosophy-sign" data-reveal data-reveal-delay="3">
                <BrandMark />
                <span>
                  <strong>Make more of what you already own.</strong>
                  <em>The Aurelle promise</em>
                </span>
              </p>
            </div>

            <div
              className="lp-philosophy-art"
              role="img"
              aria-label="An editorial arrangement of well-loved pieces from one wardrobe: a forest green floral dress, ivory lace blouse, pink heels, burgundy bag and pearl necklace."
              data-reveal="visual"
              data-reveal-delay="2"
            >
              <span className="lp-philosophy-quote" aria-hidden="true">
                &ldquo;
              </span>
              <div className="lp-philosophy-arch" aria-hidden="true">
                <span className="lp-philosophy-label">Re-wear · Re-style · Rediscover</span>
                <div className="lp-collage lp-philosophy-collage">
                  <Cutout
                    piece={ITEMS.d24}
                    className="lp-cut lp-pc-dress"
                    sizes="(max-width: 980px) 38vw, 190px"
                  />
                  <Cutout
                    piece={ITEMS.t6}
                    className="lp-cut lp-pc-top"
                    sizes="(max-width: 980px) 30vw, 150px"
                  />
                  <Cutout
                    piece={ITEMS.a13}
                    className="lp-cut lp-pc-bag"
                    sizes="(max-width: 980px) 22vw, 110px"
                  />
                  <Cutout
                    piece={ITEMS.sh5}
                    className="lp-cut lp-pc-shoes"
                    sizes="(max-width: 980px) 28vw, 140px"
                  />
                  <Cutout
                    piece={ITEMS.a3}
                    className="lp-cut lp-pc-necklace"
                    sizes="(max-width: 980px) 22vw, 110px"
                  />
                </div>
              </div>
              <span className="lp-philosophy-caption" aria-hidden="true">
                Five pieces, already yours.
              </span>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ Final CTA */}
        <section className="lp-cta" aria-labelledby="lp-cta-title">
          <div className="lp-container">
            <div className="lp-cta-panel" data-reveal>
              <div className="lp-cta-deco lp-cta-deco--left" aria-hidden="true">
                <Cutout piece={ITEMS.t9} sizes="220px" />
              </div>
              <div className="lp-cta-deco lp-cta-deco--right" aria-hidden="true">
                <Cutout piece={ITEMS.sk3} sizes="220px" />
              </div>
              <span className="lp-cta-arch" aria-hidden="true" />
              <div className="lp-cta-content">
                <p
                  className="lp-eyebrow lp-eyebrow--light lp-eyebrow--center"
                  data-reveal="soft"
                  data-reveal-delay="1"
                >
                  Your space awaits
                </p>
                <h2 id="lp-cta-title" data-reveal="soft" data-reveal-delay="2">
                  Your wardrobe deserves <em>its own little space.</em>
                </h2>
                <p className="lp-cta-lede" data-reveal="soft" data-reveal-delay="3">
                  Start building your personal style space with Aurelle.
                </p>
                <div className="lp-cta-actions" data-reveal="soft" data-reveal-delay="4">
                  <Link to="/login" className="lp-btn lp-btn--light lp-btn--lg">
                    Log in
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
                <p className="lp-cta-fine" data-reveal="soft" data-reveal-delay="5">
                  <Lock size={12} aria-hidden="true" />
                  Private by design · Sign in with your Aurelle details
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-grid">
          <div className="lp-footer-brand">
            <Link to="/" className="lp-brand" aria-label="Aurelle — home">
              <BrandMark />
              <span className="lp-brand-word">Aurelle</span>
            </Link>
            <p>
              A private digital wardrobe, lookbook and styling companion for making more of what
              you already own.
            </p>
            <p className="lp-footer-tag">Your wardrobe. Your style. Your space.</p>
          </div>
          <nav className="lp-footer-nav" aria-label="Footer">
            <Link to="/login">Log in</Link>
            <button
              type="button"
              className="lp-footer-top"
              onClick={() => {
                const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
                window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
              }}
            >
              Back to top ↑
            </button>
          </nav>
        </div>
        <div className="lp-container lp-footer-bottom">
          <span>© {year} Aurelle. All rights reserved.</span>
          <span>Made for your real wardrobe.</span>
        </div>
      </footer>
    </div>
  )
}
