# Look Mannequin — Garment Coverage & Proportion Audit

> Status: **Phase A implemented.** The audit below remains the baseline record;
> the renderer now uses `src/lib/garmentSilhouette.ts`, `LookMannequin.tsx` and
> `styles.css`. No schema, form or data changes were made. See §8 for the locked
> decisions and what shipped. The “current” tables describe the pre-Phase-A
> baseline and are kept for comparison.

---

## 1. Scope & method

- **Wardrobe inspected:** 140 items in the current app state.
- **Metadata read:** `category`, `name`, `notes`, `style`, `season`, `warmth`,
  `materials`, plus the existing `LookMannequin` category/accessory rules.
- **No structured length/sleeve/subtype fields exist today.** This is the root
  cause of most mismatches: the renderer has one fixed box per category.
- **No AI or generative fitting is proposed.** The audit keeps the approved
  layered-product-photo approach.

### Inventory by category

| Category | Items |
| --- | ---: |
| Tops | 40 |
| Sweaters & knitwear | 10 |
| Bottoms | 21 |
| Skirts | 11 |
| Indian dresses | 16 |
| Western dresses | 14 |
| Outerwear | 9 |
| Shoes | 6 |
| Accessories | 13 |
| **Total** | **140** |

Metadata quality:

- **133/140** items have notes; **7** have empty notes: `O9`, `SH7`, `SH6`, `T46`, `P21`, `K12`, `T45`.
- **87/140** items have no materials, so materials are not a reliable length signal.
- Names and notes are the best existing signals. Most names/notes explicitly say
  *mini*, *midi*, *maxi*, *cropped*, *longline*, *knee-high*, *wide-leg*, *ankle*, etc.
- The renderer currently ignores all of that and uses category-only slots.

---

## 2. Body-zone reference

The silhouette is drawn in a `340 × 520` viewBox. Expected landmarks:

| Landmark | Y | % of stage |
| --- | ---: | ---: |
| Shoulder | 30 | 5.8% |
| Waist | 184 | 35.4% |
| Hip | 260 | 50.0% |
| Knee | 382 | 73.5% |
| Ankle | 466 | 89.6% |
| Floor | 500 | 96.2% |

### Current fixed slots

| Slot | Top | Height | Hem lands at | Assumed garment |
| --- | ---: | ---: | ---: | --- |
| Top | 12.5% | 32% | 44.5% | Regular top / high hip |
| Knit | 11.5% | 35% | 46.5% | Regular sweater |
| Bottom | 33.5% | 53.5% | 87% | Full-length trousers (ankle) |
| Skirt | 31.5% | 34% | 65.5% | Mini skirt (mid-thigh) |
| Dress | 12% | 76% | 88% | Maxi dress (ankle) |
| Outer | 12.5% | 38% | 50.5% | Hip-length jacket / blazer |
| Shoes | 83% | 10% | 93% | Low shoe / heel / sneaker |
| Necklace | 14% | 16% | 30% | Short necklace |
| Bag | 37% | 26% | 63% | Shoulder bag at hip |
| Watch | 34% | 9% | 43% | Compromise at garment edge |
| Sunglasses | 15.5% | 7% | 22.5% | Compromise at neckline |
| Stole | 12.5% | 36% | 48.5% | Shoulder wrap |

**Consequence:** the renderer is accurate for exactly one length per category —
regular top, regular sweater, full-length trousers, mini skirt, maxi dress,
hip-length jacket, low shoe, short necklace. Every other variant is forced into
that silhouette. That is the systemic gap.

---

## 3. Scenario matrix

Legend: **Expected zone** = where the garment should read on the body.
**Current** = what the fixed slot does today. **Action** = proposed class/fallback.

### 3.1 Tops (40)

| Variant | Examples | Expected zone | Current | Gap | Action |
| --- | --- | --- | --- | --- | --- |
| Crop top | `T15`, `T18`, `T33`, `T35`, `T36` | Shoulder → above waist (~30%) | Fixed 32% box → hem ~44% | Crop reads as regular / hem too low | `top.length = crop` (height ~18–20%) |
| Regular top | `T22`, `T24`, `T8`, `T11`, `T12`, `T17`, `T19`, `T34`, `T21`, `T9`, `T25`, `T26`, `T13`, `T43`, `T23` (asymmetric hem) | Shoulder → waist/high hip (35–45%) | 32% box | Fine | `regular` |
| Oversized top | `T1`, `T10` | Shoulder → hip; broader body | 32% box, regular width | Reads regular / narrow | `oversized` (width +4–6%, height unchanged) |
| Tunic / long top | none explicit; verify `T23` if its asymmetric hem is long | Shoulder → upper thigh (50–60%) | 32% box | Long hem could be lost | `tunic` (height ~42–47%) if confirmed |
| Bodysuit / corset | `T39`, `T4`, `T27` | Torso; close fit | 32% box | Fine | `regular` |
| Sheer / layered blouse | `T2`, `T6` | Torso; layer under/over | 32% box | Fine | `regular` |
| Sleeveless / cami | `T25`, `T40`–`T44`, `T20`, `T32`, `T43` | Torso | 32% box | Fine; sleeves are in the image | No sleeve slot needed |
| Long / bell / flutter / puff sleeves | `T30`, `T39`, `T28`, `T18`, `T27`, `T4`, `T6`, `T26`, `T13` | Torso + sleeves | Image preserves proportions | Fine unless an outer layer covers them | `has-outer` narrowing (already) |

### 3.2 Sweaters & knitwear (10)

| Variant | Examples | Expected zone | Current | Gap | Action |
| --- | --- | --- | --- | --- | --- |
| Sweater | `K1`, `K2`, `K10`, `K12`, `K6`, `K11` | Shoulder → waist/hip | 35% box | Fine | `regular` |
| Cropped sweater | `K8` | Shoulder → above waist | 35% box | Too long | `knit.length = crop` |
| Cardigan | `K4` | Shoulder → hip/thigh; **layer over a top** | 35% box, above top | Length unknown; closed image can hide the top | `knit.kind = cardigan` (height ~40%, keep above top) |
| Vest | `K5` | Shoulder → waist; **layer over a top** | 35% box, above top | Fine | `knit.kind = vest` (height ~30%) |

### 3.3 Bottoms (21)

| Variant | Examples | Expected zone | Current | Gap | Action |
| --- | --- | --- | --- | --- | --- |
| Full-length wide-leg | `P1`, `P5`, `P7`, `P12`, `P13`, `P17`, `P18`, `P19` | Waist → ankle/floor | 53.5% box, `cover` | `cover` crops the wide leg; length okay | `bottom.length = full`; use `contain` |
| Flared | `P9`, `P10`, `P15`, `P16`, `P20`, `P20-1` | Waist → floor | 53.5% box, `cover` | Flare edges cropped | `full` + `contain` |
| Straight | `P2`, `P6` | Waist → ankle | 53.5% box | Fine | `full` |
| Ankle / pressed | `P14` | Waist → ankle | 53.5% box | Close; hem may sit low | `ankle` (height ~52%) |
| Leggings | `P8`, `P20`, `P20-1` | Waist → ankle/floor | 53.5% box | Fine | `full` |
| Cargo | `P3` | Waist → ankle | 53.5% box | Fine | `full` |
| Sweatpants | `T45` | Waist → ankle | 53.5% box | Fine | `full` (default) |
| Shorts | none in current wardrobe | Waist → mid-thigh | Would render full-length | Unsupported | `shorts` (height ~28%) |
| Capri / cropped | none in current wardrobe | Waist → below knee | Would render full-length | Unsupported | `cropped` (height ~42%) |

### 3.4 Skirts (11)

| Variant | Examples | Expected zone | Current | Gap | Action |
| --- | --- | --- | --- | --- | --- |
| Mini | `SK2`, `SK4`, `SK6`, `SK7`, `SK10`, `SK11`, `SK12` | Waist → mid-thigh | 34% box | Correct today | `skirt.length = mini` |
| Midi | `SK1`, `SK5` | Waist → mid-calf | 34% box | Renders as mini | `midi` (height ~50%) |
| Maxi | `SK3`, `SK9` | Waist → ankle | 34% box | Renders as mini | `maxi` (height ~57%) |
| Knee | none current | Waist → knee | Would render mini | Unsupported | `knee` (height ~41%) |

### 3.5 Dresses (Indian 16 + Western 14)

| Variant | Examples | Expected zone | Current | Gap | Action |
| --- | --- | --- | --- | --- | --- |
| Mini dress | `D20`, `D26`, `D27`, `D28` | Shoulder → mid-thigh | 76% box, `cover` | Renders near ankle | `dress.length = mini` (height ~49%) |
| Midi dress | `D24`, `D30`, `D3`, `D5`, `D21` | Shoulder → mid-calf | 76% box | Renders near ankle | `midi` (height ~70%) |
| Maxi dress | `D4`, `D8`, `D9`, `D12`, `D15`, `D1` (long slip) | Shoulder → ankle | 76% box | Correct-ish; `cover` crops sides | `maxi` + `contain` |
| Anarkali / floor-length ethnic | `D6`, `D7`, `D10`, `D11`, `D25`, `D29` | Shoulder → ankle/floor | 76% box | Correct-ish | `maxi` |
| Kurta | `D14` | Shoulder → knee/midi | 76% box | Renders maxi | `midi` (from “kurta”/“three-quarter”) |
| Unknown-length dress | `D13` | Unknown | 76% box | Guesses maxi | **Flat-lay** until length is known |
| Jumpsuit | `D16`, `D22` | Shoulder → ankle/cropped | Treated as a dress | Legs/waist not represented; layering unsafe | Figure only when alone; **flat-lay** if combined with top/bottom |
| Composite set (saree, lehenga, sharara, skirt suit) | `D17`, `D23`, `D31`, `D32`, `D33` | Multi-piece outfit | Treated as a dress | Layering a top/outer is unreliable | Figure only when alone; **flat-lay** if combined |
| Asymmetrical | `T23` (top), tiered `D20` | Image preserves shape | Fixed hem line | Minor | Use length class; fallback if length unknown |

### 3.6 Outerwear (9)

| Variant | Examples | Expected zone | Current | Gap | Action |
| --- | --- | --- | --- | --- | --- |
| Cropped / waist jacket | `O1`, `O3`, `O4`, `O5`, `O7` | Shoulder → waist/hip | 38% box | Slightly long but safe | `outer.length = cropped` (height ~30%) |
| Blazer | `O8` | Shoulder → hip | 38% box | Correct | `hip` (height ~38–40%) |
| Longline coat / overcoat | `O2`, `O9` | Shoulder → calf/ankle | 38% box | Renders as a cropped jacket | `long` (height ~62–66%) |
| Puffer | `O6` | Shoulder → hip (assumed) | 38% box | Notes don’t state length | `hip` (medium confidence) |
| Shrug / cape | none current | Shoulder → waist | Would render hip-length | Unsupported | Flat-lay or `cropped` once added |

### 3.7 Shoes (6)

| Variant | Examples | Expected zone | Current | Gap | Action |
| --- | --- | --- | --- | --- | --- |
| Sneaker / flat / heel | `SH1`, `SH4`, `SH5` | Foot | 10% box | Fine | `shoe` |
| Ankle boot / high-top | `SH3` (high-top sneaker) | Foot → ankle | 10% box, `cover` | Shaft cropped | `ankle` (slot height ~14%) |
| Knee-high boot / leg warmer | `SH6`, `SH7` | Foot → knee | 10% box | Boot shaft lost; `SH7` is a knee-high leg-warmer cut-out | `knee` (slot height ~22%) |
| Mid-calf boot | none explicit | Foot → mid-calf | Would render low | Unsupported | `midCalf` (slot height ~17%) |
| Thigh-high boot | none current | Foot → thigh | Would render low | Unsupported | `thigh` (slot height ~35%) |

### 3.8 Accessories (13)

| Variant | Examples | Expected zone | Current | Gap | Action |
| --- | --- | --- | --- | --- | --- |
| Shoulder bag | `A12`, `A13` | Hip, strap over shoulder | Hip side | Acceptable | `bag.shoulder` |
| Crossbody bag | none current | Diagonal across torso | Hip side | Wrong if added | **Flat-lay** until diagonal placement exists |
| Necklace (length not recorded) | `A2`–`A9` (all described as fine chains/pendants) | Neck → upper/mid chest | 16% box | No length metadata; long necklaces would read short | Default short; add `necklaceLength` only if long necklaces are added |
| Long necklace | none explicit | Neck → mid-chest | 16% box | Would read short | `necklace.long` (height ~20%) after metadata |
| Watch | `A6`, `A10` | Wrist | Garment edge | **No wrist exists**; compromise | Documented compromise, or detail rail |
| Sunglasses | `A11` | Face | Neckline | **No head exists**; compromise | Documented compromise, or detail rail |
| Stole / scarf | `A1` | Shoulders | Stole slot | Fine | `stole` |

### 3.9 Sleeve-length cross-check

Sleeve length does not need its own body slot: the product cut-out already
contains the sleeve, and `contain` preserves it. The only sleeve-related issue
is layering, already handled by the `has-outer` narrowing rule.

| Sleeve variant | Examples | Renderer impact |
| --- | --- | --- |
| Sleeveless | `T25`, `T40`–`T44`, `T20`, `T32`, `T43`, `K5` | None |
| Cap | `D4` | None |
| Short | `T22`, `T24`, `T8`, `T11`–`T13`, `T17`, `T19`, `T26`, `T29`, `T34`–`T36`, `K6` | None |
| Three-quarter | `D14`, `D21` | None |
| Long | `T30`, `T39`, `T28`, `T2`, `T4`, `T18`, `T27`, `T6`, `K1`, `K2`, `K12` | `has-outer` shrink only |
| Flutter / puff / bishop / bell | `T4`, `T6`, `T13`, `T26`, `T27`, `D13`, `D20`, `D24`, `D29` | `has-outer` shrink only |

---

## 4. Gap register (priority order)

| ID | Gap | Impact | Fix size |
| --- | --- | --- | --- |
| **G-1** | Skirt length is always mini | Midi/maxi skirts (4 items) visibly wrong | Small |
| **G-2** | Dress length is always maxi | Mini/midi dresses (9 items) visibly wrong | Small |
| **G-3** | Outerwear length is always hip | Long coats (2 items) visibly wrong | Small |
| **G-4** | Boot height is always low shoe | Knee/leg-warmer boots (2 items) visibly wrong | Small |
| **G-5** | Tops/knit have no crop/tunic/cardigan class | Crop tops (5), cropped sweater (1), cardigan/vest (2) | Small |
| **G-6** | Trousers use `cover` and one full length | Flare/wide-leg cropping; shorts/capri unsupported | Small |
| **G-7** | Composite outfits/jumpsuits treated as a single dress | Saree/lehenga/sharara/skirt suit/jumpsuits (7 items); layering unsafe | Small (fallback) |
| **G-8** | Unknown-length garments guess a default | `D13` and future ambiguous pieces | Small (fallback) |
| **G-9** | Accessories assume one bag/necklace type | Crossbody/long necklace unsupported | Medium |
| **G-10** | Watches/sunglasses have no body part | Always a compromise | Medium (detail rail) |
| **G-11** | No structured metadata for length/sleeve/bag | Classifier relies on names/notes | Medium (optional fields) |
| **G-12** | Multiple base anchors silently conflict | Indian + Western dress: one is dropped; trousers + skirt: both overlap | Small (flat-lay) |

G-1–G-8 are addressable without schema or UI changes. G-9–G-11 can follow only
if the derived classifier proves insufficient.

---

## 5. Rules for the implementation

1. **Use existing metadata first.**
   Classify from `name` + `notes` (the only length signals present), with
   `category` only as a fallback. Do not infer a maxi just because the category
   is “dress”.
2. **Never distort the product image.**
   Use `object-fit: contain` for garments. The slot box defines the body zone;
   the image keeps its aspect ratio. Remove the current `cover` rules for
   dresses and trousers. Keep `contain` for flats/heels/sneakers. For boot
   classes only, `cover` may trim the transparent margins so the shaft reaches
   the knee or thigh; it must not stretch the boot.
3. **Fallback rather than guess.**
   If a length-critical piece cannot be classified (`skirt`, `dress`, `bottom`,
   `outer`, `shoes`), use the flat-lay. If any piece is a composite set,
   jumpsuit, or unsupported accessory, use the flat-lay when layering would be
   misleading.

### Confidence policy

| Category | High confidence | Medium confidence | Low confidence |
| --- | --- | --- | --- |
| Skirt / dress / outer / shoes | Explicit length word | Subtype implies length (anarkali, overcoat, knee-high, blazer) | No signal → flat-lay |
| Bottoms | Explicit length word | Shape implies full length (wide-leg, flared, straight, legging) | No signal → flat-lay |
| Tops / knit | Explicit crop/tunic/oversized/cardigan/vest | Subtype (bodysuit, corset, blouse, sweatshirt) | Default regular (low visual impact) |
| Accessories | Explicit subtype | Name implies subtype | Default necklace/bag |

### Flat-lay decision table

| Condition | Result |
| --- | --- |
| No body anchor (no dress/top/knit/bottom/skirt) | Flat-lay (existing) |
| Dress + separate bottoms/skirt | Flat-lay (existing) |
| Indian dress + Western dress | Flat-lay (both are base anchors; today one is silently dropped) |
| Trousers + skirt | Flat-lay (both are lower-body anchors; today they overlap) |
| Single non-dress piece | Flat-lay (existing) |
| Composite set (saree/lehenga/sharara/skirt suit) + any top/bottom/outer/knit | Flat-lay |
| Jumpsuit + any top/bottom/outer/knit | Flat-lay |
| Unknown length for skirt/dress/bottom/outer/shoes | Flat-lay |
| Crossbody bag | Flat-lay until diagonal support exists |
| Long/thigh boots with a known height class | Figure (new class) |
| Asymmetrical piece with a known length | Figure |
| Watch / sunglasses | Figure + documented detail placement (Phase B: detail rail) |

---

## 6. Smallest implementation plan

### Phase A — metadata-derived silhouette classes (recommended first)

**New file: `src/lib/garmentSilhouette.ts`**

```ts
type GarmentSilhouette =
  | { kind: 'top'; length: 'crop' | 'regular' | 'tunic'; shape?: 'oversized' }
  | { kind: 'knit'; kindDetail: 'sweater' | 'cardigan' | 'vest'; length: 'crop' | 'regular' }
  | { kind: 'bottom'; length: 'shorts' | 'cropped' | 'ankle' | 'full' }
  | { kind: 'skirt'; length: 'mini' | 'knee' | 'midi' | 'maxi' }
  | { kind: 'dress'; length: 'mini' | 'midi' | 'maxi'; composite?: 'set' | 'jumpsuit' }
  | { kind: 'outer'; length: 'cropped' | 'hip' | 'long' }
  | { kind: 'shoes'; height: 'shoe' | 'ankle' | 'midCalf' | 'knee' | 'thigh' }
  | { kind: 'accessory'; subtype: 'necklace' | 'watch' | 'bag' | 'sunglasses' | 'stole'; variant?: 'short' | 'long' | 'shoulder' | 'crossbody' }
  | { kind: 'unknown'; confidence: 'low' }
```

- `resolveGarmentSilhouette(piece)` reads `name` + `notes` in a deterministic
  order, returns a class + `confidence` + `reason` for QA.
- No schema change, no form change, no data migration.
- Because the helper is pure, it can be unit-tested against the 140-item
  inventory without rendering.

**`src/components/LookMannequin.tsx` (~40 lines changed)**

- Build a silhouette map for the selected pieces.
- Add modifier classes to slots: `is-crop`, `is-midi`, `is-maxi`,
  `is-cropped`, `is-long`, `is-knee`, etc.
- Expand `useFlatLay` with the decision table.
- Add `data-length` / `data-kind` attributes for visual QA.

**`src/styles.css` (replace ~15 fixed rules with base + modifiers)**

Suggested values (stage 520):

| Class | Top | Height | Width |
| --- | ---: | ---: | ---: |
| `top.is-crop` | 12.5% | 19% | 58% |
| `top.is-regular` | 12.5% | 32% | 62% |
| `top.is-tunic` | 12.5% | 45% | 60% |
| `top.is-oversized` | 12.5% | 32% | 68% |
| `knit.is-crop` | 11.5% | 22% | 62% |
| `knit.is-regular` | 11.5% | 35% | 66% |
| `knit.is-cardigan` | 11.5% | 40% | 68% |
| `knit.is-vest` | 11.5% | 30% | 60% |
| `bottom.is-shorts` | 33.5% | 28% | 50% |
| `bottom.is-cropped` | 33.5% | 42% | 54% |
| `bottom.is-ankle` | 33.5% | 54% | 56% |
| `bottom.is-full` | 33.5% | 55% | 56% |
| `skirt.is-mini` | 31.5% | 30% | 52% |
| `skirt.is-knee` | 31.5% | 41% | 54% |
| `skirt.is-midi` | 31.5% | 51% | 56% |
| `skirt.is-maxi` | 31.5% | 57% | 58% |
| `dress.is-mini` | 12% | 49% | 62% |
| `dress.is-midi` | 12% | 70% | 66% |
| `dress.is-maxi` | 12% | 76% | 70% |
| `outer.is-cropped` | 12.5% | 30% | 72% |
| `outer.is-hip` | 12.5% | 40% | 76% |
| `outer.is-long` | 11% | 64% | 78% |
| `shoes.is-shoe` | 83% | 10% | 42% |
| `shoes.is-ankle` | 79% | 14% | 34% |
| `shoes.is-midCalf` | 76% | 17% | 30% |
| `shoes.is-knee` | 72% | 22% | 26% |
| `shoes.is-thigh` | 59% | 35% | 24% |

- Keep `object-fit: contain` for garments. Remove the `cover` rules for
  dresses and trousers. Keep `contain` for flats/heels/sneakers; use `cover`
  only for boot classes to trim transparent margins (never to stretch).
- Keep the current z-order: shoes 1, dress/bottom/skirt 2, top 3, knit 4,
  outer 5, accessory 6. Exception: long coats (`outer.is-long`) sit at 2 and
  render behind the inner base layers, because a closed coat cut-out would
  otherwise hide the whole outfit.
- Keep `has-outer` narrowing for tops/knits.

**Estimate:** one new helper, two edited files, no data migration. This is the
smallest change that removes G-1–G-8.

### Phase B — only if Phase A is insufficient

- Add optional `length`, `sleeve`, `bagStyle`, `necklaceLength` fields to
  `WardrobeItem` and two compact selects in `ItemFormModal`; read them before
  the text classifier.
- Add a “detail rail” for watches/sunglasses so they are clearly not worn on a
  body that has no wrist/head.
- Add diagonal crossbody placement if crossbody bags are added.
- Backfill only when an item is edited; no bulk migration.

Phase B is **not** part of the first implementation pass.

---

## 7. QA scenario matrix

Run each at desktop (≥1280) and 390px. No writes; use drafts or existing looks.

| # | Look | Expected result |
| ---: | --- | --- |
| 1 | `T38 + SK12 + SH3` (Lakes Day) | Mini skirt; current look stays correct |
| 2 | `T40 + SK5 + SH1` | Midi skirt reaches mid-calf |
| 3 | `T22 + SK3 + SH5` | Maxi skirt reaches ankle |
| 4 | `T40 + SK2 + SH4` | Knee-length class (once added) |
| 5 | `T22 + P13 + SH4` | Full-length trousers, no cover crop |
| 6 | `T35 + P14 + SH4` | Crop top + ankle trousers |
| 7 | `T22 + P20 + SH3` | Full flared trousers; high-top sneakers |
| 8 | `D26 + SH5` | Mini dress reaches mid-thigh |
| 9 | `D24 + O7 + SH4` | Midi dress + cropped denim jacket |
| 10 | `D4 + O2 + SH6` | Maxi dress + long coat + knee boots |
| 11 | `T15 + P13 + O8` | Crop top under blazer |
| 12 | `K8 + P18 + SH1` | Cropped sweater |
| 13 | `K4 + T40 + P18` | Cardigan layers over cami |
| 14 | `K5 + T9 + SK12` | Vest layers over shirt |
| 15 | `T23 + P13` | Asymmetrical top with known regular length |
| 16 | `D13` | Unknown length → flat-lay |
| 17 | `D16` or `D22` | Jumpsuit alone → figure; + top/bottom → flat-lay |
| 18 | `D31`, `D32`, `D33`, `D17`, `D23` | Composite set → figure alone; + layer → flat-lay |
| 19 | `A13 + D4` | Shoulder bag beside hip, not over dress |
| 20 | `A11 + T22 + P13` | Sunglasses at neckline, not above head |
| 21 | `A6 + T22 + P13` | Watch on garment edge (compromise) |
| 22 | `A2` vs a long necklace | Necklace height class differs |
| 23 | `SH7 + P14` | Knee-high boot/leg warmer with ankle trousers |
| 24 | `SH6 + SK5` | Knee boot shaft visible with midi skirt |
| 25 | `D12 + D26` (Indian + Western) | Flat-lay (two base anchors) |
| 26 | `P13 + SK12` (trousers + skirt) | Flat-lay (two lower-body anchors) |
| 27 | Same look in Studio / Lookbook / Day Planner | Identical class and proportions |

Add `data-silhouette` attributes and assert them in the browser during QA so a
misclassified piece is visible in DevTools, not only by eye.

---

## 8. Locked decisions & Phase A status

Decisions locked for Phase A:

1. **Unknown length:** flat-lay. Do not guess proportions from category alone
   when length materially affects the silhouette.
2. **Watches/sunglasses:** a small detail rail, separate from the body.
3. **Composite sets:** render on the figure when the set is the only base;
   flat-lay when another base layer makes the composition ambiguous.
4. **Crossbody bags:** flat-lay until actual crossbody items are added.

Phase A shipped in the three scoped files:

| File | Change |
| --- | --- |
| `src/lib/garmentSilhouette.ts` | New pure classifier/resolver. Deterministic, category-specific rules; returns confidence, matched token, source and reason. Also owns the flat-lay decision. |
| `src/components/LookMannequin.tsx` | Applies length/height modifiers, renders watch/sunglasses on a detail rail, exposes `data-silhouette-*` on every piece and `data-look-render` / `data-flat-lay-reason` on the look. |
| `src/styles.css` | Base slot + length modifiers, `contain` for garments, boot-only `cover`, detail-rail styles. |

Explainability: inspect any rendered look in DevTools for
`data-silhouette-kind`, `data-silhouette-length` (or `-height`), `-confidence`,
`-reason`, `-source`, `-match`, and `data-flat-lay-reason`. A wrong class can be
traced to the exact name/notes token without reading the classifier.

Verified against all 140 items; only `D13` is unresolved (flat-lay), and the
only low-confidence results are tops/knits that intentionally default to
regular. No schema or UI changes were made.

Permanent regression tests live in `tests/garmentSilhouette.test.mjs` and run
with `npm test` (Node's built-in test runner; no new dependency). The 48 tests
cover keyword priority, ambiguous metadata (`long sleeves`, `ankle strap`,
`layered`), missing notes, category defaults, flat-lay decisions,
determinism and the explainability fields.
