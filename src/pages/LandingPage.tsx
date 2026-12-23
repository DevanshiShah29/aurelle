import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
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
  MapPin,
  Palette,
  Plus,
  Search,
  Shirt,
  Sparkles,
  Star,
  WandSparkles,
} from "lucide-react";
import { useReveal } from "../lib/useReveal";
import { useLandingContent } from "../lib/landingCms";
import {
  scenePhotoFor,
  type LandingContent,
  type LandingValueIcon,
  type ScenePhotoMeta,
} from "../lib/landingContent";
import "../landing.css";

const VALUE_ICONS: Record<LandingValueIcon, typeof Shirt> = {
  shirt: Shirt,
  layers: Layers3,
  chart: BarChart3,
  heart: Heart,
  sparkles: Sparkles,
  map: MapPin,
  star: Star,
  palette: Palette,
};

interface ItemMeta {
  id: string;
  name: string;
  color: string;
  category: string;
  img: string;
  img320: string;
  w: number;
  h: number;
}

function item(
  id: string,
  name: string,
  color: string,
  category: string,
  w = 560,
  h = 700,
): ItemMeta {
  const file = id.toLowerCase();
  return {
    id,
    name,
    color,
    category,
    img: `/landing/wardrobe/${file}.webp`,
    img320: `/landing/wardrobe/${file}-320.webp`,
    w,
    h,
  };
}

const ITEMS = {
  t6: item("T6", "Ivory Lace Puff-Sleeve Blouse", "Ivory", "Tops"),
  t24: item("T24", "Navy Striped Ruched Polo Top", "Cream", "Tops"),
  t9: item("T9", "Green Floral Shirt", "Green", "Tops"),
  t22: item("T22", "Navy White-Trim V-Neck Top", "Navy", "Tops"),
  t23: item("T23", "Pink Tie-Dye One-Shoulder Top", "Coral", "Tops"),
  t25: item("T25", "Red Botanical Peplum Top", "Red", "Tops"),
  t38: item(
    "T38",
    "Butter Yellow 'Newport Sport Club' Sweatshirt",
    "Butter",
    "Tops",
  ),
  p12: item("P12", "Cream Wide-Leg Trousers", "Cream", "Bottoms"),
  p13: item("P13", "Light-Wash Wide-Leg Jeans", "Denim", "Bottoms"),
  sk3: item("SK3", "White Tiered Maxi Skirt", "White", "Skirts"),
  sk7: item("SK7", "Black Rose Mini Skirt", "Black", "Skirts"),
  d5: item("D5", "Blue Satin Midi Dress", "Blue", "Western dresses"),
  d24: item(
    "D24",
    "Forest Green Floral Chiffon Midi Dress",
    "Green",
    "Western dresses",
  ),
  d30: item(
    "D30",
    "Green Fit-and-Flare Midi Dress",
    "Green",
    "Western dresses",
  ),
  o7: item("O7", "Light Wash Denim Jacket", "Denim", "Outerwear"),
  o8: item("O8", "Black Tailored Blazer", "Black", "Outerwear"),
  sh1: item("SH1", "Sage-Accent White Sneakers", "White", "Shoes"),
  sh4: item("SH4", "White Canvas Sneakers", "Pearl", "Shoes"),
  sh5: item("SH5", "Pink Strappy Heels", "Blush", "Shoes"),
  a2: item("A2", "Gold Chain Necklace", "Gold", "Accessories"),
  a3: item("A3", "Pearl Chain Necklace", "Pearl", "Accessories"),
  a4: item("A4", "Rose Gold Heart Necklace", "Rose gold", "Accessories"),
  a5: item("A5", "Gold Star Charm Necklace", "Gold", "Accessories"),
  a6: item("A6", "Silver Link Watch", "Silver", "Accessories"),
  a10: item("A10", "Rose Gold Link Watch", "Rose gold", "Accessories"),
  a11: item("A11", "Black Wayfarer Sunglasses", "Black", "Accessories"),
  a12: item("A12", "Brown Leather Shoulder Bag", "Chestnut", "Accessories"),
  a13: item("A13", "Burgundy Shoulder Bag", "Burgundy", "Accessories"),
} as const;

const SWATCH: Record<string, string> = {
  Black: "#2a2422",
  Navy: "#2f3b55",
  Denim: "#7f9cbc",
  Burgundy: "#6f2d36",
  Red: "#b2453b",
  White: "#f7f3eb",
  Cream: "#e8dcc5",
  Gold: "#c7a15c",
  Blush: "#e7b6b0",
  Green: "#4f6a45",
  Ivory: "#efe4cf",
  Pearl: "#eae2d5",
  Brown: "#71503d",
  Chestnut: "#7b4a32",
  Silver: "#c2c1be",
  "Rose gold": "#d8a18f",
  Blue: "#33548f",
};

function swatchFor(color: string): string {
  return SWATCH[color] ?? "#d7c8b7";
}

type Slot =
  | "top"
  | "bottom"
  | "dress"
  | "layer"
  | "shoes"
  | "bag"
  | "necklace"
  | "extra";

interface LookPiece {
  item: ItemMeta;
  slot: Slot;
  role: string;
}

interface Look {
  id: string;
  num: string;
  name: string;
  occasion: string;
  plan: string;
  note: string;
  bg: string;
  accent: string;
  imageAlt: string;
  pieces: LookPiece[];
}

const LOOKS: Look[] = [
  {
    id: "slow-sunday",
    num: "01",
    name: "Slow Sunday",
    occasion: "Brunch · Weekend",
    plan: "Planned for Saturday",
    note: "Easy, relaxed pieces for a slow weekend — simple, comfortable and made for a long brunch that turns into a walk.",
    bg: "linear-gradient(155deg, #f1dfd8 0%, #e8cfc6 55%, #dabdb2 100%)",
    accent: "#7b3e46",
    imageAlt: "A saved look from the Aurelle lookbook",
    pieces: [
      { item: ITEMS.t6, slot: "top", role: "Top" },
      { item: ITEMS.p13, slot: "bottom", role: "Bottom" },
      { item: ITEMS.sh4, slot: "shoes", role: "Shoes" },
      { item: ITEMS.a12, slot: "bag", role: "Bag" },
      { item: ITEMS.a3, slot: "necklace", role: "Accessory" },
    ],
  },
  {
    id: "dinner-sorted",
    num: "02",
    name: "Dinner, sorted",
    occasion: "Evening · Date night",
    plan: "Planned for Friday",
    note: "Dressed up just enough for dinner, comfortable enough to stay for one more coffee.",
    bg: "linear-gradient(155deg, #e4e7ee 0%, #d5dbe8 50%, #c4ccdf 100%)",
    accent: "#6f2d36",
    imageAlt: "A saved look from the Aurelle lookbook",
    pieces: [
      { item: ITEMS.d5, slot: "dress", role: "Dress" },
      { item: ITEMS.o8, slot: "layer", role: "Layer" },
      { item: ITEMS.sh5, slot: "shoes", role: "Shoes" },
      { item: ITEMS.a13, slot: "bag", role: "Bag" },
      { item: ITEMS.a4, slot: "necklace", role: "Accessory" },
      { item: ITEMS.a10, slot: "extra", role: "Accessory" },
    ],
  },
  {
    id: "city-stroll",
    num: "03",
    name: "City stroll",
    occasion: "Work · Errands",
    plan: "Planned for Monday",
    note: "Relaxed pieces that still feel put together — easy for a day of errands, plans and the walk between.",
    bg: "linear-gradient(155deg, #e7ecdf 0%, #dbe3d0 55%, #cad6bd 100%)",
    accent: "#4d6246",
    imageAlt: "A saved look from the Aurelle lookbook",
    pieces: [
      { item: ITEMS.t24, slot: "top", role: "Top" },
      { item: ITEMS.p12, slot: "bottom", role: "Bottom" },
      { item: ITEMS.o7, slot: "layer", role: "Layer" },
      { item: ITEMS.sh1, slot: "shoes", role: "Shoes" },
      { item: ITEMS.a2, slot: "necklace", role: "Accessory" },
      { item: ITEMS.a11, slot: "extra", role: "Accessory" },
    ],
  },
  {
    id: "garden-lunch",
    num: "04",
    name: "Garden lunch",
    occasion: "Weekend · Something special",
    plan: "Planned for Sunday",
    note: "One easy outfit, a few favourites — and a whole different mood for a slow weekend lunch.",
    bg: "linear-gradient(155deg, #f0e6d2 0%, #e8dac0 55%, #dcc9aa 100%)",
    accent: "#6a5430",
    imageAlt: "A saved look from the Aurelle lookbook",
    pieces: [
      { item: ITEMS.d30, slot: "dress", role: "Dress" },
      { item: ITEMS.sh5, slot: "shoes", role: "Shoes" },
      { item: ITEMS.a13, slot: "bag", role: "Bag" },
      { item: ITEMS.a5, slot: "necklace", role: "Accessory" },
      { item: ITEMS.a6, slot: "extra", role: "Accessory" },
    ],
  },
];

const WARDROBE_TILES = [
  ITEMS.t6,
  ITEMS.d24,
  ITEMS.t24,
  ITEMS.p13,
  ITEMS.a12,
  ITEMS.sh4,
];

const INSIGHT_CATEGORIES = [
  { label: "Tops", count: 34, pct: 27 },
  { label: "Dresses", count: 22, pct: 17 },
  { label: "Bottoms", count: 19, pct: 15 },
  { label: "Accessories", count: 15, pct: 12 },
  { label: "Knitwear", count: 12, pct: 9 },
  { label: "Outerwear", count: 10, pct: 8 },
];

const INSIGHT_COLOURS = [
  { label: "Black", count: 32, color: "Black" },
  { label: "Navy", count: 11, color: "Navy" },
  { label: "Denim", count: 9, color: "Denim" },
  { label: "Burgundy", count: 8, color: "Burgundy" },
  { label: "Cream", count: 7, color: "Cream" },
  { label: "Green", count: 5, color: "Green" },
];

const WEEK = [
  {
    day: "Mon",
    date: "12",
    label: "Studio day",
    item: ITEMS.t24,
    tint: "#e9eee2",
  },
  { day: "Tue", date: "13", label: "Dinner", item: ITEMS.d5, tint: "#e6e9f1" },
  { day: "Wed", date: "14", label: "Brunch", item: ITEMS.t6, tint: "#f3e4df" },
  {
    day: "Thu",
    date: "15",
    label: "Garden lunch",
    item: ITEMS.d30,
    tint: "#e7eddf",
  },
  {
    day: "Fri",
    date: "16",
    label: "Weekend away",
    item: ITEMS.t9,
    tint: "#f0e8d9",
  },
] as const;

interface CutoutProps {
  piece: ItemMeta;
  sizes?: string;
  className?: string;
  eager?: boolean;
  priority?: boolean;
}

/** Responsive wardrobe item photograph (320w / 560w) used in the app previews. */
function Cutout({
  piece,
  sizes = "220px",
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
      loading={eager ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      draggable={false}
    />
  );
}

interface ScenePhotoProps {
  scene: ScenePhotoMeta;
  sizes: string;
  alt: string;
  className?: string;
  eager?: boolean;
  priority?: boolean;
}

/** Responsive landing-page image resolved from CMS content. */
function ScenePhoto({
  scene,
  sizes,
  alt,
  className,
  eager = false,
  priority = false,
}: ScenePhotoProps) {
  return (
    <img
      className={className}
      src={scene.img}
      srcSet={
        scene.img640
          ? `${scene.img640} 640w, ${scene.img} ${scene.w}w`
          : undefined
      }
      sizes={scene.img640 ? sizes : undefined}
      alt={alt}
      width={scene.w}
      height={scene.h}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      draggable={false}
    />
  );
}

/** Custom CMS image that replaces a feature chapter's built-in preview mockup. */
function ChapterPhoto({ image }: { image: string }) {
  return (
    <div className="lp-chapter-custom">
      <ScenePhoto
        scene={scenePhotoFor(image, 960, 720)}
        className="lp-chapter-custom-photo"
        sizes="(max-width: 720px) 92vw, 560px"
        alt=""
      />
    </div>
  );
}

function scrollToSection(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduce = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  target.scrollIntoView({
    behavior: reduce ? "auto" : "smooth",
    block: "start",
  });
}

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true" />;
}

export function LandingPage({ content }: { content?: LandingContent } = {}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeLookId, setActiveLookId] = useState(LOOKS[0].id);
  const [lookDirection, setLookDirection] = useState<1 | -1>(1);
  const liveContent = useLandingContent(!content);
  const page = content ?? liveContent;
  const chapters = page.features.chapters;
  const chapterImages = chapters.map((chapter) => chapter.image ?? "");
  const lookViews = LOOKS.map((look, index) => {
    const dynamic = page.lookbook.looks[index];
    return {
      ...look,
      name: dynamic?.name ?? look.name,
      occasion: dynamic?.occasion ?? look.occasion,
      plan: dynamic?.plan ?? look.plan,
      note: dynamic?.note ?? look.note,
      imageAlt: dynamic?.imageAlt ?? look.imageAlt,
      scene: scenePhotoFor(dynamic?.image ?? "", 1000, 1250),
    };
  });
  const activeLookIndex = Math.max(
    LOOKS.findIndex((look) => look.id === activeLookId),
    0,
  );
  const activeLook = lookViews[activeLookIndex] ?? lookViews[0];
  const heroScene = scenePhotoFor(page.hero.image, 1000, 1080);
  const introLeftScene = scenePhotoFor(page.intro.leftImage, 400, 400);
  const introRightScene = scenePhotoFor(page.intro.rightImage, 400, 400);
  const journalScene = lookViews[1]?.scene ?? lookViews[0].scene;
  const stepScenes = page.how.steps.map((step) =>
    scenePhotoFor(step.image, 960, 720),
  );
  const philosophyScene = scenePhotoFor(page.philosophy.image, 920, 1000);
  const ctaLeftScene = scenePhotoFor(page.cta.leftImage, 480, 600);
  const ctaRightScene = scenePhotoFor(page.cta.rightImage, 480, 600);
  const year = new Date().getFullYear();
  const show = page.visibility;
  const exploreTarget = show.features
    ? "inside"
    : show.lookbook
      ? "lookbook"
      : show.how
        ? "lp-how"
        : show.philosophy
          ? "lp-philosophy"
          : show.cta
            ? "lp-cta"
            : null;

  useEffect(() => {
    document.title = page.site.seoTitle;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", page.site.seoDescription);
  }, [page.site.seoTitle, page.site.seoDescription]);

  useReveal(rootRef, page);

  const selectLook = (id: string) => {
    if (id === activeLookId) return;
    const nextIndex = Math.max(
      LOOKS.findIndex((look) => look.id === id),
      0,
    );
    setLookDirection(nextIndex > activeLookIndex ? 1 : -1);
    setActiveLookId(id);
  };

  return (
    <div className="lp" ref={rootRef}>
      <a
        className="skip-link"
        href="#lp-main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("lp-main")?.focus();
        }}>
        Skip to content
      </a>

      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <Link
            to="/"
            className="lp-brand"
            aria-label={`${page.site.brandName} — home`}>
            <BrandMark />
            <span className="lp-brand-word">{page.site.brandName}</span>
          </Link>
          <nav className="lp-nav-actions" aria-label="Explore and account">
            {exploreTarget ? (
              <button
                type="button"
                className="lp-nav-explore"
                onClick={() => scrollToSection(exploreTarget)}>
                {page.nav.explore}
              </button>
            ) : null}
            <Link to="/login" className="lp-btn lp-btn--ink lp-btn--sm">
              {page.nav.login}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="lp-main" tabIndex={-1}>
        {/* ---------------------------------------------------------------- Hero */}
        {(show.hero || show.values) && (
          <section
            className={`lp-hero${show.hero ? "" : " lp-hero--values-only"}`}
            aria-labelledby={show.hero ? "lp-hero-title" : undefined}
            aria-label={show.hero ? undefined : "Highlights"}>
            {show.hero ? (
              <div className="lp-container lp-hero-grid">
                <div className="lp-hero-copy">
                  <p className="lp-eyebrow">
                    <span className="lp-eyebrow-line" aria-hidden="true" />
                    {page.hero.eyebrow}
                  </p>
                  <h1 id="lp-hero-title" className="lp-hero-title">
                    {page.hero.titleLine1}
                    <br />
                    {page.hero.titleLine2}
                    <br />
                    <em>{page.hero.titleEmphasis}</em>
                  </h1>
                  <p className="lp-hero-lede">{page.hero.lede}</p>
                  <div className="lp-hero-actions">
                    <Link to="/login" className="lp-btn lp-btn--ink lp-btn--lg">
                      {page.hero.primaryCta}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    {exploreTarget ? (
                      <button
                        type="button"
                        className="lp-btn lp-btn--outline lp-btn--lg"
                        onClick={() => scrollToSection(exploreTarget)}>
                        {page.hero.secondaryCta}
                        <ArrowDown size={15} aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="lp-hero-visual">
                  <div
                    className="lp-hero-art"
                    role="img"
                    aria-label={page.hero.imageAlt}>
                    <div className="lp-hero-panel" aria-hidden="true">
                      <ScenePhoto
                        scene={heroScene}
                        className="lp-hero-photo"
                        sizes="(max-width: 480px) 88vw, (max-width: 980px) 86vw, 520px"
                        alt=""
                        eager
                        priority
                      />
                      <span className="lp-hero-watermark">
                        {page.site.brandName}
                      </span>
                      <span className="lp-hero-ring" />
                      <div className="lp-hero-count">
                        <span className="lp-dot" />
                        {page.hero.countLabel}
                      </div>
                      <div className="lp-hero-saved">
                        <span className="lp-hero-saved-icon">
                          <Heart size={14} />
                        </span>
                        <span className="lp-hero-saved-copy">
                          <strong>{page.hero.savedTitle}</strong>
                          <span>{page.hero.savedDetail}</span>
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
                            {`${page.hero.stampText} · ${page.hero.stampText} ·`}
                          </textPath>
                        </text>
                      </svg>
                      <span className="lp-stamp-core">
                        {page.site.brandName.trim().charAt(0).toUpperCase() ||
                          "A"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {show.values ? (
              <div className="lp-container">
                <ul
                  className="lp-hero-values"
                  aria-label="What you can do in Aurelle">
                  {page.values.map((value, index) => {
                    const Icon = VALUE_ICONS[value.icon] ?? Shirt;
                    return (
                      <li
                        key={`${value.icon}-${index}`}
                        data-reveal="soft"
                        data-reveal-delay={
                          index > 0 ? String(index) : undefined
                        }>
                        <Icon size={19} strokeWidth={1.5} aria-hidden="true" />
                        <span>
                          <strong>{value.title}</strong>
                          <em>{value.subtitle}</em>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </section>
        )}

        {/* --------------------------------------------------------------- Intro */}
        {show.intro ? (
          <section className="lp-intro" aria-labelledby="lp-intro-title">
            <div className="lp-container lp-intro-grid">
              <div
                className="lp-intro-side lp-intro-side--left"
                aria-hidden="true"
                data-reveal="visual"
                data-reveal-delay="2">
                <div className="lp-intro-disc lp-intro-disc--rose">
                  <ScenePhoto scene={introLeftScene} sizes="184px" alt="" />
                </div>
                <span className="lp-hand-note">{page.intro.leftNote}</span>
              </div>

              <div className="lp-intro-copy">
                <p className="lp-eyebrow lp-eyebrow--center" data-reveal="soft">
                  {page.intro.eyebrow}
                </p>
                <h2 id="lp-intro-title" data-reveal data-reveal-delay="1">
                  {page.intro.heading} <em>{page.intro.emphasis}</em>
                </h2>
                <p className="lp-intro-text" data-reveal data-reveal-delay="2">
                  {page.intro.text}
                </p>
                <span
                  className="lp-intro-ornament"
                  aria-hidden="true"
                  data-reveal="soft"
                  data-reveal-delay="3">
                  <span />
                  <Sparkles size={14} />
                  <span />
                </span>
              </div>

              <div
                className="lp-intro-side lp-intro-side--right"
                aria-hidden="true"
                data-reveal="visual"
                data-reveal-delay="3">
                <div className="lp-intro-disc lp-intro-disc--sage">
                  <ScenePhoto scene={introRightScene} sizes="184px" alt="" />
                </div>
                <span className="lp-hand-note lp-hand-note--right">
                  {page.intro.rightNote}
                </span>
              </div>
            </div>
          </section>
        ) : null}

        {/* ------------------------------------------------------------ Features */}
        {show.features ? (
          <section
            id="inside"
            className="lp-features"
            aria-labelledby="lp-features-title">
            <div className="lp-container">
              <header className="lp-section-head lp-section-head--center">
                <p className="lp-eyebrow lp-eyebrow--center" data-reveal="soft">
                  {page.features.eyebrow}
                </p>
                <h2 id="lp-features-title" data-reveal data-reveal-delay="1">
                  {page.features.heading} <em>{page.features.emphasis}</em>
                </h2>
                <p
                  className="lp-section-lede"
                  data-reveal
                  data-reveal-delay="2">
                  {page.features.lede}
                </p>
              </header>

              {/* 01 — Wardrobe */}
              <article className="lp-chapter" aria-labelledby="lp-ch-wardrobe">
                <div className="lp-chapter-copy">
                  <p className="lp-chapter-index" data-reveal="soft">
                    <span>{chapters[0]?.index}</span> {chapters[0]?.tag}
                  </p>
                  <h3 id="lp-ch-wardrobe" data-reveal data-reveal-delay="1">
                    {chapters[0]?.heading}
                  </h3>
                  <p data-reveal data-reveal-delay="2">
                    {chapters[0]?.body}
                  </p>
                  <ul className="lp-points" data-reveal data-reveal-delay="3">
                    {chapters[0]?.points.map((point, pointIndex) => (
                      <li key={pointIndex}>{point}</li>
                    ))}
                  </ul>
                </div>

                <figure
                  className="lp-chapter-visual lp-visual-wardrobe"
                  role="img"
                  aria-label="Preview of the Aurelle wardrobe with search, filters and organised pieces."
                  data-reveal="visual"
                  data-reveal-delay="2">
                  {chapterImages[0] ? (
                    <ChapterPhoto image={chapterImages[0]} />
                  ) : null}
                  <div
                    className="lp-mockup"
                    aria-hidden="true"
                    hidden={Boolean(chapterImages[0])}>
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
                            className={`lp-wardrobe-tile lp-wardrobe-tile--${(index % 3) + 1}`}>
                            <span className="lp-wardrobe-photo">
                              <img
                                src={piece.img}
                                srcSet={`${piece.img320} 320w, ${piece.img} 560w`}
                                sizes="(max-width: 720px) 42vw, 160px"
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
                                <i
                                  style={{ background: swatchFor(piece.color) }}
                                />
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
                aria-labelledby="lp-ch-lookbook">
                <div className="lp-chapter-copy">
                  <p className="lp-chapter-index" data-reveal="soft">
                    <span>{chapters[1]?.index}</span> {chapters[1]?.tag}
                  </p>
                  <h3 id="lp-ch-lookbook" data-reveal data-reveal-delay="1">
                    {chapters[1]?.heading}
                  </h3>
                  <p data-reveal data-reveal-delay="2">
                    {chapters[1]?.body}
                  </p>
                  <ul className="lp-points" data-reveal data-reveal-delay="3">
                    {chapters[1]?.points.map((point, pointIndex) => (
                      <li key={pointIndex}>{point}</li>
                    ))}
                  </ul>
                </div>

                <figure
                  className="lp-chapter-visual lp-visual-lookbook"
                  role="img"
                  aria-label="Preview of a saved lookbook page with a look photograph and a list of saved looks."
                  data-reveal="visual"
                  data-reveal-delay="2">
                  {chapterImages[1] ? (
                    <ChapterPhoto image={chapterImages[1]} />
                  ) : null}
                  <div
                    className="lp-mockup"
                    aria-hidden="true"
                    hidden={Boolean(chapterImages[1])}>
                    <div className="lp-journal-stack">
                      <span className="lp-journal-sheet lp-journal-sheet--back" />
                      <span className="lp-journal-sheet lp-journal-sheet--mid" />
                      <div className="lp-paper lp-journal-spread">
                        <div
                          className="lp-journal-page lp-journal-page--visual"
                          style={{ background: LOOKS[1].bg }}>
                          <span className="lp-journal-watermark">02</span>
                          <ScenePhoto
                            scene={journalScene}
                            className="lp-journal-photo"
                            sizes="(max-width: 720px) 88vw, 280px"
                            alt=""
                          />
                          <span className="lp-journal-tape" />
                        </div>
                        <div className="lp-journal-page lp-journal-page--list">
                          <div className="lp-journal-head">
                            <div>
                              <span className="lp-app-eyebrow">
                                My lookbook
                              </span>
                              <strong className="lp-app-title">
                                Saved looks
                              </strong>
                            </div>
                            <span className="lp-journal-count">18 looks</span>
                          </div>
                          <ul className="lp-journal-looks">
                            <li className="is-active">
                              <span className="lp-journal-thumb">
                                <Cutout piece={ITEMS.d5} sizes="40px" />
                              </span>
                              <span>
                                <strong>{lookViews[1]?.name}</strong>
                                <em>
                                  {lookViews[1]?.occasion} ·{" "}
                                  {lookViews[1]?.pieces.length} pieces
                                </em>
                              </span>
                              <Heart size={13} />
                            </li>
                            <li>
                              <span className="lp-journal-thumb">
                                <Cutout piece={ITEMS.t6} sizes="40px" />
                              </span>
                              <span>
                                <strong>{lookViews[0]?.name}</strong>
                                <em>
                                  {lookViews[0]?.occasion} ·{" "}
                                  {lookViews[0]?.pieces.length} pieces
                                </em>
                              </span>
                              <Heart size={13} />
                            </li>
                            <li>
                              <span className="lp-journal-thumb">
                                <Cutout piece={ITEMS.t24} sizes="40px" />
                              </span>
                              <span>
                                <strong>{lookViews[2]?.name}</strong>
                                <em>
                                  {lookViews[2]?.occasion} ·{" "}
                                  {lookViews[2]?.pieces.length} pieces
                                </em>
                              </span>
                              <Heart size={13} />
                            </li>
                          </ul>
                          <div className="lp-journal-plan">
                            <span>
                              <CalendarDays size={13} /> Next up
                            </span>
                            <strong>Friday dinner</strong>
                            <em>Primary · {lookViews[1]?.name}</em>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </figure>
              </article>

              {/* 03 — Insights */}
              <article
                className="lp-insights-band"
                aria-labelledby="lp-ch-insights">
                <div className="lp-chapter lp-chapter--insights">
                  <div className="lp-chapter-copy">
                    <p className="lp-chapter-index" data-reveal="soft">
                      <span>{chapters[2]?.index}</span> {chapters[2]?.tag}
                    </p>
                    <h3 id="lp-ch-insights" data-reveal data-reveal-delay="1">
                      {chapters[2]?.heading}
                    </h3>
                    <p data-reveal data-reveal-delay="2">
                      {chapters[2]?.body}
                    </p>
                    <ul className="lp-points" data-reveal data-reveal-delay="3">
                      {chapters[2]?.points.map((point, pointIndex) => (
                        <li key={pointIndex}>{point}</li>
                      ))}
                    </ul>
                  </div>

                  <figure
                    className="lp-chapter-visual lp-visual-insights"
                    role="img"
                    aria-label="Preview of Wardrobe Insights with a category breakdown and a colour palette."
                    data-reveal="visual"
                    data-reveal-delay="2">
                    {chapterImages[2] ? (
                      <ChapterPhoto image={chapterImages[2]} />
                    ) : null}
                    <div
                      className="lp-mockup"
                      aria-hidden="true"
                      hidden={Boolean(chapterImages[2])}>
                      <div className="lp-paper lp-insights-card">
                        <div className="lp-app-head">
                          <div>
                            <span className="lp-app-eyebrow">
                              Wardrobe insights
                            </span>
                            <strong className="lp-app-title">
                              Your wardrobe, at a glance
                            </strong>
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
                                  <span className="lp-bar-name">
                                    {category.label}
                                  </span>
                                  <span className="lp-bar-track">
                                    <span
                                      className="lp-bar-fill"
                                      style={{
                                        width: `${category.pct * 2.8}%`,
                                      }}
                                    />
                                  </span>
                                  <span className="lp-bar-count">
                                    {category.count}
                                  </span>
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
                                  <i
                                    style={{
                                      background: swatchFor(colour.color),
                                    }}
                                  />
                                  <span>{colour.label}</span>
                                  <em>{colour.count}</em>
                                </li>
                              ))}
                            </ul>
                            <p className="lp-insights-note">
                              <Palette size={13} /> Neutrals lead, with a soft
                              spot for burgundy and green.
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
                    <span>{chapters[3]?.index}</span> {chapters[3]?.tag}
                  </p>
                  <h3 id="lp-ch-wishlist" data-reveal data-reveal-delay="1">
                    {chapters[3]?.heading}
                  </h3>
                  <p data-reveal data-reveal-delay="2">
                    {chapters[3]?.body}
                  </p>
                  <ul className="lp-points" data-reveal data-reveal-delay="3">
                    {chapters[3]?.points.map((point, pointIndex) => (
                      <li key={pointIndex}>{point}</li>
                    ))}
                  </ul>
                </div>

                <figure
                  className="lp-chapter-visual lp-visual-wishlist"
                  role="img"
                  aria-label="Preview of the Aurelle wishlist with saved pieces, priorities, notes and product links."
                  data-reveal="visual"
                  data-reveal-delay="2">
                  {chapterImages[3] ? (
                    <ChapterPhoto image={chapterImages[3]} />
                  ) : null}
                  <div
                    className="lp-mockup"
                    aria-hidden="true"
                    hidden={Boolean(chapterImages[3])}>
                    <span className="lp-visual-wash lp-visual-wash--gold" />
                    <div className="lp-wishlist-wrap">
                      <div className="lp-wishlist-head">
                        <div>
                          <span className="lp-app-eyebrow">Your wishlist</span>
                          <strong className="lp-app-title">
                            Saved for later
                          </strong>
                        </div>
                        <div className="lp-wishlist-tabs">
                          <span className="is-active">Must-have</span>
                          <span>Considering</span>
                        </div>
                      </div>

                      <div className="lp-wishlist-cards">
                        <div className="lp-wish-card lp-wish-card--a">
                          <div className="lp-wish-photo lp-wish-photo--rose">
                            <Cutout
                              piece={ITEMS.t22}
                              sizes="(max-width: 480px) 80vw, 220px"
                            />
                            <span className="lp-priority lp-priority--must">
                              <Star size={10} /> Must-have
                            </span>
                          </div>
                          <strong className="lp-wish-name">
                            Navy White-Trim V-Neck Top
                          </strong>
                          <span className="lp-wish-meta">Navy · Tops</span>
                          <p className="lp-wish-note">
                            &ldquo;The neckline is so flattering — for dinner
                            with the girls.&rdquo;
                          </p>
                          <div className="lp-wish-foot">
                            <span className="lp-wish-link">
                              <ExternalLink size={12} /> Product link
                            </span>
                            <span className="lp-fake-btn">
                              Move to wardrobe
                            </span>
                          </div>
                        </div>

                        <div className="lp-wish-card lp-wish-card--b">
                          <div className="lp-wish-photo lp-wish-photo--butter">
                            <Cutout
                              piece={ITEMS.t38}
                              sizes="(max-width: 480px) 80vw, 220px"
                            />
                            <span className="lp-priority lp-priority--consider">
                              Considering
                            </span>
                          </div>
                          <strong className="lp-wish-name">
                            Butter Yellow &lsquo;Newport Sport Club&rsquo;
                            Sweatshirt
                          </strong>
                          <span className="lp-wish-meta">Butter · Tops</span>
                          <p className="lp-wish-note">
                            &ldquo;For cool mornings — will it work with my
                            cream trousers?&rdquo;
                          </p>
                          <div className="lp-wish-foot">
                            <span className="lp-wish-link">
                              <ExternalLink size={12} /> Product link
                            </span>
                            <span className="lp-fake-btn">
                              Move to wardrobe
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="lp-wishlist-extra">
                        <span className="lp-wishlist-extra-label">
                          Also saved
                        </span>
                        <span className="lp-wishlist-mini">
                          <Cutout piece={ITEMS.t23} sizes="32px" />
                        </span>
                        <span className="lp-wishlist-mini">
                          <Cutout piece={ITEMS.sk7} sizes="32px" />
                        </span>
                        <span className="lp-wishlist-mini">
                          <Cutout piece={ITEMS.a2} sizes="32px" />
                        </span>
                        <span className="lp-wishlist-extra-count">
                          + 9 more
                        </span>
                      </div>
                    </div>
                  </div>
                </figure>
              </article>

              {/* 05 — Days & getaways */}
              <article className="lp-days-band" aria-labelledby="lp-ch-days">
                <div className="lp-days-copy">
                  <p className="lp-chapter-index" data-reveal="soft">
                    <span>{chapters[4]?.index}</span> {chapters[4]?.tag}
                  </p>
                  <h3 id="lp-ch-days" data-reveal data-reveal-delay="1">
                    {chapters[4]?.heading}
                  </h3>
                  <p data-reveal data-reveal-delay="2">
                    {chapters[4]?.body}
                  </p>
                  <ul className="lp-points" data-reveal data-reveal-delay="3">
                    {chapters[4]?.points.map((point, pointIndex) => (
                      <li key={pointIndex}>{point}</li>
                    ))}
                  </ul>
                </div>

                <figure
                  className="lp-days-visual"
                  role="img"
                  aria-label="Preview of planned days in Aurelle with chosen looks and a trip planning card."
                  data-reveal="visual"
                  data-reveal-delay="2">
                  {chapterImages[4] ? (
                    <ChapterPhoto image={chapterImages[4]} />
                  ) : null}
                  <div
                    className="lp-mockup"
                    aria-hidden="true"
                    hidden={Boolean(chapterImages[4])}>
                    <div className="lp-paper lp-week-board">
                      <div className="lp-app-head">
                        <div>
                          <span className="lp-app-eyebrow">This week</span>
                          <strong className="lp-app-title">
                            Looks planned
                          </strong>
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
                              style={{ background: day.tint }}>
                              <Cutout
                                piece={day.item}
                                sizes="(max-width: 720px) 14vw, 72px"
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
                          <i style={{ width: "89%" }} />
                        </span>
                      </div>
                    </div>
                  </div>
                </figure>
              </article>
            </div>
          </section>
        ) : null}

        {/* ------------------------------------------------------------- Lookbook */}
        {show.lookbook ? (
          <section
            id="lookbook"
            className="lp-lookbook"
            aria-labelledby="lp-lookbook-title">
            <div className="lp-container">
              <header className="lp-lookbook-head">
                <div>
                  <p
                    className="lp-eyebrow lp-eyebrow--light"
                    data-reveal="soft">
                    <span className="lp-eyebrow-line" aria-hidden="true" />
                    {page.lookbook.eyebrow}
                  </p>
                  <h2 id="lp-lookbook-title" data-reveal data-reveal-delay="1">
                    {page.lookbook.heading}
                    <br />
                    <em>{page.lookbook.emphasis}</em>
                  </h2>
                </div>
                <p
                  className="lp-lookbook-lede"
                  data-reveal
                  data-reveal-delay="2">
                  {page.lookbook.lede}
                </p>
              </header>

              <div className="lp-lookbook-layout">
                <div
                  className="lp-look-tabs"
                  role="group"
                  aria-label="Choose a saved look"
                  data-reveal="soft"
                  data-reveal-delay="1">
                  {lookViews.map((look) => (
                    <button
                      key={look.id}
                      type="button"
                      className={`lp-look-tab${look.id === activeLook.id ? " is-active" : ""}`}
                      aria-pressed={look.id === activeLook.id}
                      aria-controls="lp-look-panel"
                      onClick={() => selectLook(look.id)}>
                      <span className="lp-look-tab-num">{look.num}</span>
                      <span className="lp-look-tab-copy">
                        <strong>{look.name}</strong>
                        <em>{look.occasion}</em>
                      </span>
                    </button>
                  ))}
                  <p className="lp-look-tab-note">
                    <Sparkles size={14} aria-hidden="true" />
                    {page.lookbook.tabNote}
                  </p>
                </div>

                <div
                  id="lp-look-panel"
                  className="lp-look-sheet"
                  data-direction={lookDirection > 0 ? "next" : "prev"}
                  data-reveal="visual"
                  data-reveal-delay="2">
                  <p className="visually-hidden" aria-live="polite">
                    Showing look {activeLook.num}: {activeLook.name},{" "}
                    {activeLook.occasion}.
                  </p>
                  <div
                    key={`${activeLook.id}-visual`}
                    className="lp-look-page lp-look-page--visual">
                    <div
                      className="lp-look-visual"
                      style={{ background: activeLook.bg }}
                      role="img"
                      aria-label={`${activeLook.name} look: ${activeLook.imageAlt}.`}>
                      <ScenePhoto
                        scene={activeLook.scene}
                        className="lp-look-photo"
                        sizes="(max-width: 980px) 92vw, 420px"
                        alt=""
                      />
                      <span className="lp-look-watermark" aria-hidden="true">
                        {activeLook.num}
                      </span>
                      <span className="lp-look-dash" aria-hidden="true" />
                      <span className="lp-tape" aria-hidden="true" />
                      <div className="lp-look-caption" aria-hidden="true">
                        <span>{activeLook.occasion}</span>
                        <strong>Look {activeLook.num}</strong>
                      </div>
                    </div>
                  </div>

                  <div
                    key={`${activeLook.id}-notes`}
                    className="lp-look-page lp-look-page--notes">
                    <div className="lp-look-notes-top">
                      <span className="lp-look-kicker">
                        <Heart size={12} aria-hidden="true" /> Saved in your
                        lookbook
                      </span>
                    </div>
                    <h3>{activeLook.name}</h3>
                    <p className="lp-look-note">{activeLook.note}</p>

                    <div className="lp-look-pieces">
                      <p className="lp-look-pieces-label">
                        From your wardrobe
                      </p>
                      <p className="lp-look-pieces-note">
                        Every look is built from pieces you already own — mix,
                        match and save the combinations that feel like you.
                      </p>
                    </div>

                    <div className="lp-look-footer">
                      <span className="lp-look-plan">
                        <CalendarDays size={13} aria-hidden="true" />
                        {activeLook.plan}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* ---------------------------------------------------------- How it works */}
        {show.how ? (
          <section
            id="lp-how"
            className="lp-how"
            aria-labelledby="lp-how-title">
            <div className="lp-container">
              <header className="lp-section-head lp-section-head--split">
                <div>
                  <p className="lp-eyebrow" data-reveal="soft">
                    {page.how.eyebrow}
                  </p>
                  <h2 id="lp-how-title" data-reveal data-reveal-delay="1">
                    {page.how.heading}
                    <br />
                    <em>{page.how.emphasis}</em>
                  </h2>
                </div>
                <p
                  className="lp-section-lede"
                  data-reveal
                  data-reveal-delay="2">
                  {page.how.lede}
                </p>
              </header>

              <ol className="lp-steps">
                <li className="lp-step" data-reveal>
                  <div className="lp-step-top">
                    <span className="lp-step-num">01</span>
                    <span className="lp-step-line" aria-hidden="true" />
                  </div>
                  <div
                    className="lp-step-visual lp-step-visual--rose"
                    aria-hidden="true">
                    <ScenePhoto
                      scene={stepScenes[0]}
                      className="lp-step-photo"
                      sizes="(max-width: 980px) 92vw, 380px"
                      alt=""
                    />
                    <span className="lp-step-plus">
                      <Plus size={16} />
                    </span>
                    <span className="lp-step-caption">
                      <ImagePlus size={13} /> Added from your phone
                    </span>
                  </div>
                  <h3>{page.how.steps[0]?.title}</h3>
                  <p>{page.how.steps[0]?.body}</p>
                </li>

                <li className="lp-step" data-reveal>
                  <div className="lp-step-top">
                    <span className="lp-step-num">02</span>
                    <span className="lp-step-line" aria-hidden="true" />
                  </div>
                  <div
                    className="lp-step-visual lp-step-visual--sage"
                    aria-hidden="true">
                    <ScenePhoto
                      scene={stepScenes[1]}
                      className="lp-step-photo"
                      sizes="(max-width: 980px) 92vw, 380px"
                      alt=""
                    />
                    <span className="lp-step-caption lp-step-caption--saved">
                      <Check size={13} /> Saved to your lookbook
                    </span>
                  </div>
                  <h3>{page.how.steps[1]?.title}</h3>
                  <p>{page.how.steps[1]?.body}</p>
                </li>

                <li className="lp-step" data-reveal>
                  <div className="lp-step-top">
                    <span className="lp-step-num">03</span>
                    <span className="lp-step-line" aria-hidden="true" />
                  </div>
                  <div
                    className="lp-step-visual lp-step-visual--gold"
                    aria-hidden="true">
                    <ScenePhoto
                      scene={stepScenes[2]}
                      className="lp-step-photo"
                      sizes="(max-width: 980px) 92vw, 380px"
                      alt=""
                    />
                    <span className="lp-step-caption lp-step-caption--planned">
                      <CalendarDays size={13} /> Planned in your calendar
                      <Check size={13} />
                    </span>
                  </div>
                  <h3>{page.how.steps[2]?.title}</h3>
                  <p>{page.how.steps[2]?.body}</p>
                </li>
              </ol>
            </div>
          </section>
        ) : null}

        {/* ----------------------------------------------------------- Philosophy */}
        {show.philosophy ? (
          <section
            id="lp-philosophy"
            className="lp-philosophy"
            aria-labelledby="lp-philosophy-title">
            <div className="lp-container lp-philosophy-grid">
              <div className="lp-philosophy-copy">
                <p className="lp-eyebrow" data-reveal="soft">
                  {page.philosophy.eyebrow}
                </p>
                <h2 id="lp-philosophy-title" data-reveal data-reveal-delay="1">
                  {page.philosophy.heading} <em>{page.philosophy.emphasis}</em>
                </h2>
                <p
                  className="lp-philosophy-body"
                  data-reveal
                  data-reveal-delay="2">
                  {page.philosophy.body}
                </p>
              </div>

              <div
                className="lp-philosophy-art"
                role="img"
                aria-label={page.philosophy.imageAlt}
                data-reveal="visual"
                data-reveal-delay="2">
                <span className="lp-philosophy-quote" aria-hidden="true">
                  &ldquo;
                </span>
                <div className="lp-philosophy-arch" aria-hidden="true">
                  <span className="lp-philosophy-label">
                    {page.philosophy.archLabel}
                  </span>
                  <ScenePhoto
                    scene={philosophyScene}
                    className="lp-philosophy-photo"
                    sizes="(max-width: 980px) 86vw, 460px"
                    alt=""
                  />
                </div>
                <span className="lp-philosophy-caption" aria-hidden="true">
                  {page.philosophy.caption}
                </span>
              </div>
            </div>
          </section>
        ) : null}

        {/* ------------------------------------------------------------ Final CTA */}
        {show.cta ? (
          <section
            id="lp-cta"
            className="lp-cta"
            aria-labelledby="lp-cta-title">
            <div className="lp-container">
              <div className="lp-cta-panel" data-reveal>
                <div
                  className="lp-cta-deco lp-cta-deco--left"
                  aria-hidden="true">
                  <ScenePhoto scene={ctaLeftScene} sizes="230px" alt="" />
                </div>
                <div
                  className="lp-cta-deco lp-cta-deco--right"
                  aria-hidden="true">
                  <ScenePhoto scene={ctaRightScene} sizes="220px" alt="" />
                </div>
                <span className="lp-cta-arch" aria-hidden="true" />
                <div className="lp-cta-content">
                  <p
                    className="lp-eyebrow lp-eyebrow--light lp-eyebrow--center"
                    data-reveal="soft"
                    data-reveal-delay="1">
                    {page.cta.eyebrow}
                  </p>
                  <h2
                    id="lp-cta-title"
                    data-reveal="soft"
                    data-reveal-delay="2">
                    {page.cta.heading} <em>{page.cta.emphasis}</em>
                  </h2>
                  <p
                    className="lp-cta-lede"
                    data-reveal="soft"
                    data-reveal-delay="3">
                    {page.cta.lede}
                  </p>
                  <div
                    className="lp-cta-actions"
                    data-reveal="soft"
                    data-reveal-delay="4">
                    <Link
                      to="/login"
                      className="lp-btn lp-btn--light lp-btn--lg">
                      {page.cta.buttonLabel}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </main>

      {show.footer ? (
        <footer className="lp-footer">
          <div className="lp-container lp-footer-grid">
            <div className="lp-footer-brand">
              <Link
                to="/"
                className="lp-brand"
                aria-label={`${page.site.brandName} — home`}>
                <BrandMark />
                <span className="lp-brand-word">{page.site.brandName}</span>
              </Link>
              <p>{page.footer.description}</p>
              <p className="lp-footer-tag">{page.footer.tag}</p>
            </div>
            <nav className="lp-footer-nav" aria-label="Footer">
              <Link to="/login">{page.footer.loginLabel}</Link>
              <button
                type="button"
                className="lp-footer-top"
                onClick={() => {
                  const reduce = window.matchMedia?.(
                    "(prefers-reduced-motion: reduce)",
                  ).matches;
                  window.scrollTo({
                    top: 0,
                    behavior: reduce ? "auto" : "smooth",
                  });
                }}>
                {page.footer.backToTop}
              </button>
            </nav>
          </div>
          <div className="lp-container lp-footer-bottom">
            <span>{page.footer.copyright.replace("{year}", String(year))}</span>
            <span>{page.footer.madeFor}</span>
          </div>
        </footer>
      ) : null}
    </div>
  );
}
