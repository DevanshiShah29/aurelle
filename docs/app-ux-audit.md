# Aurelle — App Overview & Current UI/UX Audit

> Handoff brief for a UI/UX enhancement pass. This describes the app **as it exists today**, page by page, including layout, interactions, strengths and friction points. It is based on the source in `src/`, not on a redesign.

---

## 1. What the app is

**Aurelle** is a personal wardrobe and trip outfit planner. It is a single-user, local-first web app with an editorial, feminine, minimal visual style.

The core promise:

1. Photograph the clothes you actually own.
2. Add a trip with dates and a day-by-day itinerary.
3. For each day, build a **primary outfit** and an independent **backup outfit** from your real wardrobe.
4. See every day's looks in one calendar.

Everything is stored on the device. There is no account, backend, sync, live weather or generative AI service.

### Stack

| Area | Current implementation |
| --- | --- |
| UI | React 19 + TypeScript |
| Build | Vite 8 |
| Routing | `react-router-dom` with `HashRouter` |
| Icons | `lucide-react` |
| Styling | One large hand-written CSS file (`src/styles.css`, ~7,100 lines) with design tokens |
| Persistence | IndexedDB (`aurelle-wardrobe`), with `localStorage` fallback |
| Images | Uploaded photos compressed to WebP (max 1500 px), stored as data URLs |
| Background removal | `@imgly/background-removal`, running on-device; model downloaded from the img.ly CDN |
| Stylist | Deterministic on-device scoring rules, no network or LLM |

### Routes

| Route | Screen |
| --- | --- |
| `/` | Redirects to `/trip` |
| `/trip` | Trip plan / itinerary overview |
| `/trip/day/:dayId` | Day planner for one day |
| `/wardrobe` | Digital wardrobe |
| `/calendar` | Outfit calendar |
| `*` | Redirects to `/trip` |

Because of `HashRouter`, real URLs look like `/#/trip/day/...`.

### Seeded content

- **91 wardrobe pieces** are bundled in `public/wardrobe/` (WebP cut-outs). Counts by category: Tops 26, Sweaters & knitwear 5, Bottoms 13, Skirts 8, Dresses 15, Outerwear 7, Shoes 5, Accessories 12.
- One seeded trip: **Uttarakhand Road Trip**, 5–13 December 2026, 9 days.
- Route: Delhi → Almora → Kausani → Bhimtal → Jim Corbett → Rishikesh → Mussoorie → Delhi.
- The README still says "75 wardrobe pieces"; the actual seed is 91. This is stale documentation.
- New users see the full seeded wardrobe and trip immediately. There is no "start empty" or demo-mode distinction.

### Outfit model

- Each day has selections per category: tops, knitwear, bottoms, skirts, dresses, outerwear, shoes, accessories.
- Each category can hold one **primary** item and one **backup** item, independently. The same item can be both.
- A look is considered **complete** when it has either a dress *or* a top + bottom/skirt, **and** shoes.
- Each look gets a 0–10 score and six sub-scores: colour, weather, comfort, walking, activity, style. The score is weighted and includes penalties for missing pieces or mixing a dress with separates.
- The stylist produces a primary recommendation and a deliberately different backup recommendation, each with per-piece reasons.

---

## 2. Global shell and design system

### Desktop layout (> 1024 px)

- Fixed left sidebar, 268 px wide.
- Main content is offset by the sidebar and capped at 1480 px.
- Sidebar contents, top to bottom:
  - Aurelle wordmark + circular "A" monogram.
  - Nav: **Trip plan**, **Wardrobe** (with item count badge), **Outfit calendar**.
  - Divider.
  - "Current journey" card: trip name, date range, trip switcher (only if more than one trip), "View itinerary ↗", and "Plan a new trip".
  - Footer: save status ("Saving…", "Saved on this device", "Save failed") and "Made for your real wardrobe."
- Save state is also shown in the mobile top bar as a dot + label.

### Mobile / tablet layout (≤ 1024 px)

- Sidebar is replaced by:
  - Sticky 64 px top bar: compact wordmark, save dot, circular "+" button for a new trip.
  - Fixed bottom navigation: dark translucent floating pill with **Trip**, **Wardrobe**, **Calendar**. It respects safe-area insets and has a raised active state.
- Content gets bottom padding so the fixed nav does not cover it.
- Page padding steps from `48px` to `26px` to `22px` to `15px` at breakpoints.
- Breakpoints in use: 1340, 1180, 1024, 820, 560, 420 px.

### Visual language

- **Palette:** cream/ivory backgrounds, ink brown text, dusty rose for primary accent, sage for backup/secondary, muted gold for accessory accents.
- **Type:** Newsreader serif for display headings; Inter for body and controls. Headings are large and editorial (page titles `48–68px`; trip hero up to `96px`). Eyebrows are uppercase, 12 px, with `0.19em` tracking.
- **Shape:** very rounded cards (`18–34px`), pill buttons, soft shadows, thin warm borders.
- **Texture:** subtle fixed SVG grain overlay on the body, plus soft radial washes of rose and sage.
- **Motion:** page fade-in, 1–4 px hover lifts, image zoom on hover, save pulse, toast slide-in. All wrapped by a `prefers-reduced-motion` block.
- **Controls:** primary buttons are dark ink pills, not rose. Rose is used for accents, links, selected states and the primary look. Sage denotes the backup look.

### Accessibility already present

- "Skip to content" link (focus moves to `<main>`).
- Visible focus rings on all interactive elements.
- Modal focus trap, Escape to close, backdrop click, and body scroll lock.
- `aria-label`, `aria-pressed`, `aria-expanded` in the key selection and accordion controls.
- 44 px minimum touch targets on mobile for the smallest controls.
- Status is not communicated by colour alone: labels such as "Both looks ready", "In progress", "Not planned" accompany the colour dots.
- Reduced-motion support.

### Global UX behaviour

- First paint shows a branded loading screen ("Opening your wardrobe") while IndexedDB loads.
- Saving is debounced by ~380 ms and reported globally, so there is no per-screen save button.
- Toasts appear bottom-centre for actions such as applying a look, clearing a look, undo, or deleting.
- No global search, settings, help, account menu, offline banner, error boundary or data export/import.
- No dark mode; `color-scheme: light` is hard-coded.

---

## 3. Trip plan — `/trip`

### Purpose

The landing screen and trip dashboard. It answers: where am I going, what does the route look like, what will I see, which days still need outfits, and how complete is the trip?

### Current UI, top to bottom

#### 3.1 Hero

- Large rounded editorial hero with decorative arches, a blurred sun, and a dotted pattern.
- Top line: countdown pill ("In X days", "Tomorrow", "Today", "A saved journey", or "Travel journal"), destination pill, and a trip switcher if multiple trips exist.
- Huge serif trip name, description, and a meta row: date range, day/night count, destination.
- Actions: **Continue styling** / **Start planning** (goes to the first incomplete day) and a glass **Edit trip** button.
- Right-side "Trip at a glance" card:
  - Conic-gradient progress ring with "% styled".
  - Three stats: looks complete (`x / 18`), wardrobe pieces, trip weather range.
  - Progress bar: days started and looks complete.
  - Contextual tip. If the wardrobe is empty, a "Build your wardrobe" link appears.

#### 3.2 The route (only for the bundled route trip)

- Section heading "Delhi to the hills, and back".
- Left: a custom stylised SVG map with contour lines, rivers, route legs, overnight stops, day-trip markers and numbered scene pins. Stops are clickable and can open a day.
- Right: one card per route leg (Day 01 …), with distance, drive time, "day trip" tag, scene colour dots, scene names, and an open arrow.
- This section is hidden for user-created trips.

#### 3.3 Sightseeing gallery (only for the bundled route trip)

- "Every stop, at a glance" grouped by day.
- Cards show a real reference photo (hotlinked from Wikimedia Commons), scene-kind badge, place name, styling cue, and photo credit.
- The whole card links to the Commons source page, opening in a new tab.
- Requires a network connection; images are not cached locally.

#### 3.4 Itinerary

- Day-by-day list of wide horizontal cards.
- Each card: date column (Day number, weekday, date), title, destination, first three activity pills (+n), truncated note, weather icon/temps/condition, two mini photo stacks (Primary and Backup), status ("Ready", "In progress", "Not planned"), and an arrow.
- Entire card is a link to `/trip/day/:dayId`.

#### 3.5 Extras

- **Style profile card:** a quote made from the first three preferences, chips for every preference, and "Refine my style notes".
- **Wardrobe notes card:** total pieces, top five category counts, and a link to the wardrobe. If empty, an empty-state prompt with an "Add pieces" CTA.

### Current UX flow

1. Arrive at the trip hero.
2. Scan route or itinerary.
3. Open the next incomplete day, or a specific day.
4. Style it.
5. Return and repeat; the glance ring and day statuses update.

### Strengths

- Strong editorial first impression; clearly communicates "trip" rather than "generic planner".
- Multiple useful entry points: next incomplete day, route stop, route leg card, itinerary card.
- Progress is visible in three places (ring, bar, per-day status).
- Empty-wardrobe and no-trip states are handled.
- Trip switching and creating a new trip are reachable from the shell and hero.

### Friction / opportunities

- **The page is very long and repeats the same nine days three times**: route leg cards, sightseeing cards, then itinerary cards. On mobile this is a large scroll before reaching the plan.
- No sticky in-page navigation or tabs (Overview / Route / Itinerary / Inspiration) to tame the length.
- No "today" anchor or auto-scroll to the current/next day.
- The sightseeing gallery is network-dependent and only exists for the bundled trip; user trips get no equivalent.
- Style profile is buried at the bottom; it should be globally reachable because it changes stylist output.
- Trip switching appears in the sidebar and hero only; no switcher in the top bar on mobile once the sidebar is gone.
- Weather range is aggregated, with no quick way to see or edit a day's forecast without opening that day's modal.
- No delete-trip affordance on the page itself (delete lives inside the edit-trip modal), and no duplicate/archive trip action.
- The hero headline can dominate the first viewport (up to 96 px desktop), pushing practical information below the fold.

---

## 4. Day planner — `/trip/day/:dayId`

### Purpose

The working screen. It combines the day's brief, weather, scene context, an AI-style recommendation, the two outfit boards, and the full wardrobe picker.

### Current UI, top to bottom

#### 4.1 Breadcrumb and day hero

- "← Back to itinerary" and "Day N of N".
- Day number badge, full date, very large serif day title, destination, distance/time if present.
- Activity pills; "On the list" places line.
- Actions: **Edit day details** (modal) and **Choose your pieces** (smooth-scroll anchor).
- Right panel: weather icon, condition eyebrow, temperature label, weather note, a calculated chip ("Bundle-up weather", "Layer-friendly", "Light layers", "Forecast pending"), and the day note.

#### 4.2 Briefing hints

- Up to three auto-generated, colour-coded hint pills: temple/modesty, cold, walking, travel day, rain, or "a skirt or dress would photograph beautifully here".
- Derived by regex rules over the title, activities and note.

#### 4.3 Today on the map (bundled trip only)

- Day-mode map with numbered scene pins that correspond to the styling brief.
- Heading shows distance and travel time.

#### 4.4 Daily stylist

- "Stylist · with reasons" card.
- A primary vs backup comparison control: each option shows a score out of 10 and a one-line summary. Selecting one switches the detail below.
- Scene chips for the day, each with a kind and note; selecting one shows the scene's note and styling cue.
- The current edit's picks, as photo cards with item ID, slot label and a per-piece reason.
- "Why this look" bullets and a "What it is tuned to" panel with weather, walking, scene and style scores.
- Primary CTA depends on role: **Wear this as primary** or **Save as backup idea**. Once applied, it becomes "Applied to primary/backup".
- Undo restores the previous selection for that role.
- Applying auto-scrolls to the look board.
- If the wardrobe is empty, this becomes a prompt to open the wardrobe.

#### 4.5 Today's looks

- Two large side-by-side cards on desktop, stacked on tablet/mobile: **Primary look** (rose) and **Backup look** (sage).
- Each card has a score ring, a photo collage of the chosen pieces (feature piece first), item IDs/names/categories on a dark caption overlay, completion status, a warning if incomplete, a summary, six metric bars, and up to two stylist suggestions.
- Empty cards are large clickable boards that jump to the picker.
- Actions above the cards: "Clear primary look" / "Clear backup look" when anything is selected.

#### 4.6 Sticky planner toolbar

- Sticks below the mobile top bar.
- Left: "Jump to" section chips (only sections that have items).
- Right: primary count, backup count, **Add piece**.
- On desktop it is a horizontal rail; on mobile it scrolls horizontally.

#### 4.7 Choose from your wardrobe

- Intro: "Tap Primary or Backup on each piece. The two choices are independent."
- Accordion sections: Tops (with knitwear block), Bottoms, Skirts, Dresses, Outerwear, Shoes, Accessories.
- Each section header has an icon, title, description, "Good for today" badge where relevant, selected counts, and a collapse control.
- Item cards: 4:5 photo, category-coloured ID badge, P/B flags, a reason ribbon ("Temple-friendly", "Cold-weather layer", "Walk-friendly", "Travel comfort", "Light & breezy", "Lovely for today", "Fits your style"), name, colour dot + style, and two role buttons.
- Clicking **Primary** or **Backup** adds the piece to that role; clicking again removes it. The card border turns rose for primary, sage for backup, and shows a double ring when both.
- An "Add another …" tile appears inside a block when it has fewer than four items.
- Missing categories are summarised in a "Room to grow" note with a link to the wardrobe.
- Bottom navigation: **Itinerary** and **Next day** (or **See the outfit calendar** on the last day).

### Current UX flow

1. Read the day brief and weather.
2. Read hints and scene context.
3. Review the stylist recommendation, compare primary vs backup, apply one.
4. Fine-tune manually in the picker.
5. Confirm completeness and scores in the look boards.
6. Move to the next day.

### Strengths

- The "primary + backup" concept is clear, visually differentiated and genuinely independent.
- Explaining *why* each piece was chosen is a differentiator versus a plain outfit grid.
- The stylist handles empty wardrobes gracefully.
- The sticky jump rail and accordions help a very long page.
- Apply + undo is a safe interaction.
- Scene context ties outfits to the actual places visited.
- Good empty and not-found states.

### Friction / opportunities

- **The page is extremely dense.** Hero, hints, map, stylist, look board and eight selection sections all live on one scroll. On a phone this can be several screens before the first pick.
- **No search, filter, sort or favourites inside the day picker.** A user with 26 tops scrolls a long grid to find one. Filtering by colour/season/style would help.
- The stylist is a large block above the manual picker; users who prefer to choose themselves must scroll past it.
- The stylist applies all picks at once. There is no per-piece accept/swap, and no inline "show me another option" for a single slot.
- **No copy/repeat/rewear tools.** Real trips reuse pieces; there is no "copy yesterday", "duplicate look", or "use this item again" shortcut.
- Only one item per category per look (except top + knitwear). Multiple accessories, layering two tops, or a bag + jewellery combination cannot be represented cleanly.
- No outfit-level notes ("dinner look", "keep the jacket in the car"), no worn/packed status, and no per-day packing list.
- Reason ribbons are rule-based and can occasionally feel repetitive or wrong; they are not editable.
- The two look boards show a photo collage rather than a styled mannequin/flat-lay preview, so proportions and how pieces sit together are not visible.
- No conflict awareness across days (same shoes on a trek day and a dinner day, laundry, repeat wear).
- "Complete" only checks dress-or-top+bottom plus shoes, so a look can read as complete while still missing a layer or accessories.
- Clearing a look has no confirmation, though it is undoable only via the stylist undo path, not a general undo.
- The bottom "Add piece" journey is a modal that interrupts styling; a quick-add drawer could be lighter.

---

## 5. Wardrobe — `/wardrobe`

### Purpose

The single source of truth for clothes. Add, photograph, categorise, describe, search, filter, edit and delete pieces.

### Current UI

#### 5.1 Header

- Eyebrow "Your closet, digitised", large serif "The wardrobe", explanatory lede, and a primary **Add a piece** button.

#### 5.2 Empty state

- Large empty-state card with icon, "A wardrobe waiting to be filled", explanatory copy, and "Add your first piece".
- Three-step "how it works" strip: 01 Upload a photo, 02 Add the details, 03 Style every day.

#### 5.3 Populated state

- Overview strip: total pieces, categories filled, and "A wardrobe made of your real favourites, nothing imagined."
- Filter toolbar:
  - Horizontally scrolling chips: All + the eight categories, each with a count and colour dot.
  - Search field across name, ID, category, colour, style, notes and season. Clear button when text is present.
  - A gradient edge fade indicates more chips to scroll.
- Results header: current filter and piece count, plus a sort select: Newest first, Oldest first, Name A–Z, Warmest first.
- Grid: four columns on wide desktop, three at ≤1340, two at ≤1180 and below (including phones).
- Card anatomy:
  - 4:5 photo, `object-fit: cover`, category-tinted ID badge top-left.
  - Circular edit pencil top-right (hidden until hover on mouse devices; always visible on touch).
  - Category label, item name, colour dot + colour name + style, warmth dots (1–5), season label.
  - The whole photo opens the edit modal.
- Final tile: dashed "Add another piece" card.

#### 5.4 Item form modal

- Two columns on desktop, stacked on mobile.
- Left: large photo dropzone with drag-and-drop, file picker, and pasted direct image URL. Shows progress for preparing, downloading the removal model, and processing. Toggle "Remove background automatically" (on by default). A read-only "Wardrobe ID" card shows the generated ID (e.g. `T1`, `SK2`, `SH1`).
- Right: item name, category, colour text + 24 colour swatches, style, season, warmth segmented control 1–5, comfort slider, walking slider, optional notes.
- Footer: Delete (edit mode only) + Cancel + Save. Delete uses a confirmation dialog.
- Validation and photo errors are inline.
- IDs use category prefixes: T, K, P, SK, D, O, SH, A.

### Current UX flow

1. Add a piece.
2. Upload or paste a photo.
3. Wait for background removal (first use may download the model).
4. Fill in the details.
5. Save; the item appears at the top under "Newest first" and can immediately be used in any day.
6. Find items later using chips, search and sort.

### Strengths

- Clear, fast scanning: big photos, IDs, categories, colour and warmth at a glance.
- Search covers many fields, so users can find "black midi" or "SK3".
- Category counts and colour coding make the wardrobe feel curated.
- On-device background removal produces a consistent clean cut-out look.
- Item edits propagate safely: changing a category moves existing selections; deleting an item removes it from day looks.
- Strong empty state and three-step explanation.
- Image compression keeps a 91-piece wardrobe around 7.3 MB in `public/wardrobe/`.

### Friction / opportunities

- **One-at-a-time upload.** Building or importing a wardrobe of 50–100 pieces is slow; batch upload and bulk tagging would be high value.
- **No bulk actions.** No multi-select, bulk delete, bulk recategorise, bulk season/warmth changes, or bulk background removal.
- **No favourites, archive, laundry, or "currently wearing" state.** There is no way to hide off-season or unavailable pieces.
- **No wear insights.** The app cannot show which pieces are used most, never used, or already packed.
- **Card text is small** (category 9–10 px, meta 10.5–11 px) and can feel cramped at two columns on a phone.
- Images use `object-fit: cover`, so tall garments can be cropped; background-removed cut-outs are not normalised to a consistent scale, which can make the grid feel uneven.
- No crop, rotate, or focal-point control after upload.
- The edit pencil is hover-only on desktop, which is discoverable for mouse users but not obvious at first glance; the photo itself is clickable, which mitigates this.
- No read-only detail view; opening a card always enters edit mode, which can feel heavy for quick browsing.
- No brand, size, purchase link, price, care, or "last worn" fields.
- Search and filter state reset when navigating away and back.
- URL paste only accepts direct image URLs; product pages are rejected with an explanatory error. Useful, but limits the "paste from Zara" instinct.
- No undo after delete; only a confirmation dialog.

---

## 6. Outfit calendar — `/calendar`

### Purpose

A trip-wide overview of outfit completion: which days are ready, which are in progress, and which still need work.

### Current UI

#### 6.1 Header

- Eyebrow "Every day, considered", large "The outfit calendar", and the trip name + date range.
- Primary **Style a day** button that jumps to the first day missing a primary or backup look.

#### 6.2 Summary card

- Conic progress ring with "% styled".
- Copy changes by state: "Your looks will gather here", "A work in progress, beautifully", "Everything is ready".
- Sub-line: "X of 9 days started · Y with both looks ready".
- Stats: looks complete `x/18`, wardrobe pieces, days to style.

#### 6.3 Month bar and legend

- Month/year + "9 days".
- Legend: "Both looks ready" / "In progress" / "Not planned" with status dots.

#### 6.4 Day grid

- Three columns on wide screens, two at ≤1180, one at ≤1024.
- Each card:
  - Date block: weekday, two-digit day, month abbreviation.
  - "Day 0N", title, destination with pin, open arrow.
  - Weather row: icon, low/high, condition.
  - Two columns: **Primary** and **Backup**, each with a check when complete and a mini photo stack (up to four photos + "+n").
  - Footer: status label and "Revisit day" / "Plan this day".
  - Ready cards get a soft green-tinted background; in-progress cards a warm tint.
- Bottom note if the wardrobe is empty: "Add your clothes to the wardrobe" + **Build wardrobe**.

### Current UX flow

1. Open the calendar to audit the whole trip.
2. Scan statuses and mini looks.
3. Click a day to fix or finish it.
4. Return; the summary and statuses update.

### Strengths

- Genuinely useful at-a-glance completion view.
- Clear status vocabulary and legend.
- Primary vs backup is visible per day, with real photos.
- Strong empty and no-trip states.
- The "Style a day" shortcut picks the first incomplete day, which is the right default.
- Consistent visual language with the trip page.

### Friction / opportunities

- **It is not a real calendar.** There is no month grid, week alignment, or day-of-week spacing; it is a card list. The name raises an expectation the layout does not meet.
- **The page is redundant with the trip itinerary**, which already shows each day, weather, mini looks and status. Users may not know which screen to use.
- **No today marker or past/upcoming distinction.** All days look equally current.
- **No filtering** by status, and the legend is not interactive.
- No month navigation, no cross-trip view, and no multi-trip calendar.
- Summary ring and stats duplicate the trip hero's glance card.
- Cards are visually heavy for a calendar; nine days is fine, but a two-week trip becomes a long page.
- No print, export, share, or PDF packing sheet.
- No quick actions on a card (clear look, copy from previous day, mark packed).
- Mini look photos are small and not interactive; there is no hover preview or lightbox.
- The "Style a day" CTA falls back to the first day if all looks are complete, which may be surprising; a "review" label would be clearer.
- No conflict or repeat-wear overview across days.

---

## 7. Overlays and transient UI

### Modals

Shared `Modal` component with portal rendering, focus trap, Escape, backdrop click, focus restoration, and counted body-scroll locking (supports stacked dialogs).

| Modal | Purpose | Current UX notes |
| --- | --- | --- |
| Trip form | Create or edit a trip: name, destination, start/end date, note. Shows a day-count preview. Delete when editing. | Date change reconciles existing days by date. Good validation. No trip cover image, travellers, budget or packing preferences. |
| Day edit | Title, destination, places, activities, weather low/high/condition/note, day note. | Practical and compact. Weather is manual; no "apply to all days" or live forecast. |
| Item form | Photo, URL, background removal, ID, name, category, colour, style, season, warmth, comfort, walking, notes. | Rich and well organised, but long on phones. Single-item only. |
| Preferences | Style profile chips, add custom note, suggested chips, save. | Simple and friendly. Only reachable from the trip page bottom; not global. |
| Confirm dialog | Destructive confirmation. | Used for item and trip deletion. No undo. |

### Toast

- Dark pill, bottom-centre, short message with a rose dot, auto-dismiss.
- Used for apply/undo/clear/delete feedback.
- Does not offer actions (e.g. "Undo" is only available inside the stylist block).

### Loading

- Full-screen cream loading state with the A monogram, "Aurelle", a rule, and "Opening your wardrobe".
- No skeleton screens for the actual pages.

---

## 8. Responsive behaviour summary

| Breakpoint | Behaviour |
| --- | --- |
| > 1340 | Full desktop: sidebar, 4-column wardrobe, 3-column calendar, 2-column look board, 4-up selection cards |
| ≤ 1340 | Wardrobe drops to 3 columns; itinerary columns tighten |
| ≤ 1180 | Trip hero narrows; calendar drops to 2 columns; journey weather hidden at one stage then restored |
| ≤ 1024 | Sidebar disappears; mobile top bar + floating bottom nav appear; page padding shrinks; look board stacks; day hero stacks; trip extras stack; planner toolbar sticks under the 64 px top bar |
| ≤ 820 | Page header stacks; header actions become full-width; wardrobe 2 columns; form grids collapse; typography scales down |
| ≤ 560 | Page padding 15 px; trip hero 50 px title; trip hero actions stack; journey cards become a compact 3-column layout; calendar single column; bottom nav remains |
| ≤ 420 | Further typography and spacing reductions |

Notable mobile decisions:

- Bottom nav uses a dark floating pill, which contrasts strongly with the cream page and gives a premium app feel.
- Active tab is a soft white fill, not a rose accent.
- Save state is compressed to a dot + "Saved" / "Not saved".
- The "+" new-trip action lives in the top bar, not the bottom nav.
- The planner toolbar sticks to the top on mobile and scrolls horizontally.
- Touch targets for role buttons, sort selects, jump chips and section toggles are lifted to 44 px.

---

## 9. Cross-cutting UX assessment

### What is working well

- **Clear product concept.** Wardrobe → trip → day → two looks → calendar is a coherent loop.
- **Distinctive visual identity.** Editorial serif, cream/rose/sage palette, generous rounding and subtle texture feel intentional and feminine without being childish.
- **Primary vs backup is genuinely independent** and communicated consistently through rose/sage, P/B labels and "dot" language.
- **Explainable recommendations.** Per-piece reasons and "Why this look" build trust.
- **Local-first privacy story.** Photos and data stay on-device; background removal is local.
- **Strong empty states** for no trip, no wardrobe, no search results, no pieces in a category, and no day.
- **Accessibility fundamentals** are better than typical for a small app: skip link, focus management, 44 px targets, reduced motion, non-colour status text.
- **Thoughtful small details:** seam-aware ID badges, scene colour coding, edge fades on horizontal scrollers, safe-area padding, undo after applying a stylist look, selection counts.

### Main friction themes

1. **Length and repetition.** The trip page repeats days three times; the day planner stacks six major modules; the calendar repeats the itinerary. Users do a lot of scrolling and may not know where to act.
2. **Navigation depth.** Only three top-level tabs. Style profile, trip switching on mobile, settings, help and packing are hard to reach or missing.
3. **Manual wardrobe setup.** One-photo-at-a-time entry is the biggest onboarding bottleneck for a 91-piece wardrobe.
4. **Picker overload.** The day picker shows every item with no local search/filter/favourites, so large categories become a long scroll.
5. **No real-world trip utilities.** No packing list, no repeat-wear/copy-day tools, no worn/packed status, no export/share/print, no live weather.
6. **Small type.** Many labels are 9–12 px, especially metadata, captions and eyebrows. On phones this is below comfortable reading size and may hurt accessibility.
7. **Demo ambiguity.** Seeded data looks like the user's own wardrobe and trip. There is no "sample data" badge, reset, or clean-start option.
8. **Calendar semantics.** "Calendar" implies a month/week grid; the current card list is more of a trip outfit dashboard.
9. **Error/offline resilience.** Sightseeing photos depend on external hosts; background removal depends on a CDN model download; there is no global error boundary or offline indicator.
10. **No dark mode.** The design is strongly light-mode; `color-scheme: light` is fixed.

---

## 10. Quick reference for an enhancement brief

### Screen inventory

| Screen | Primary job | Key components |
| --- | --- | --- |
| Trip plan | Orient and choose a day | Hero, glance card, SVG route map, sightseeing gallery, itinerary list, style profile, wardrobe snapshot |
| Day planner | Build two looks for one day | Day hero, weather panel, hint pills, day map, stylist, look board, sticky jump rail, accordion picker, bottom nav |
| Wardrobe | Manage clothes | Overview stats, filter chips, search, sort, photo grid, add tile, item form modal |
| Outfit calendar | Audit completion | Summary ring/stats, legend, day cards with weather + mini looks + status |
| Overlays | Create/edit data | Trip form, day form, item form, preferences, confirm dialog, toast |

### Data and state

- `AppState`: wardrobe, trips, activeTripId, selections by day ID, preferences, version/seed versions.
- Selections are keyed by day ID, then category, then `{ primary?, secondary? }`.
- Deleting an item cleans it from all day selections.
- Changing an item's category migrates its selections to the new category.
- Trip date changes reconcile days by date, preserving existing day data.
- All writes are debounced and persisted to IndexedDB, with localStorage fallback.

### Highest-leverage enhancement areas (not implemented, for discussion)

1. **Information architecture:** split the trip page into tabs or a sticky sub-nav; merge duplicated day representations; make the style profile global.
2. **Wardrobe onboarding:** batch upload, auto-categorisation suggestions, bulk edit, progress indicator.
3. **Day picker:** local search/filter/sort, favourites, "recently used", and quick-add without leaving the day.
4. **Trip utilities:** packing list generated from selections, copy-day, repeat-wear awareness, worn/packed checkboxes.
5. **Calendar:** true month/week view or rename to "Outfit overview"; today marker; status filters; print/export.
6. **Typography and density:** raise the minimum metadata size, especially on mobile; reduce hero dominance and vertical spacing on task screens.
7. **Trust and resilience:** sample-data labelling/reset, offline handling, image fallbacks, error boundary, data export/import.
8. **Stylist control:** per-slot reroll/swap, accept individual picks, editable reasons, and a clearer "why not" explanation.

---

## 11. Source map for the enhancement pass

| Concern | File |
| --- | --- |
| Routes and loading screen | `src/App.tsx` |
| Shell, sidebar, mobile nav | `src/components/AppShell.tsx` |
| Trip page | `src/pages/TripPage.tsx` |
| Day planner | `src/pages/DayPlannerPage.tsx` |
| Wardrobe page | `src/pages/WardrobePage.tsx` |
| Calendar page | `src/pages/CalendarPage.tsx` |
| Stylist card and comparison | `src/components/DailyStylist.tsx` |
| Look cards, weather, mini looks | `src/components/OutfitBits.tsx` |
| Route map SVG | `src/components/RouteMap.tsx` |
| Item form / upload / background removal | `src/components/ItemFormModal.tsx` |
| Trip form / day form / preferences | `src/components/TripFormModal.tsx`, `src/components/DayEditModal.tsx`, `src/components/PreferencesModal.tsx` |
| Modal, toast, empty state, photo | `src/components/ui.tsx` |
| Design tokens and all styling | `src/styles.css` |
| App state and persistence | `src/context/WardrobeContext.tsx`, `src/lib/storage.ts` |
| Scoring and completion rules | `src/lib/outfit.ts`, `src/lib/stylist.ts` |
| Categories, colours, presets | `src/data/categories.ts` |
| Seed trip and route data | `src/data/initialTrip.ts`, `src/data/route.ts`, `src/data/sightseeingImages.ts` |
| Seed wardrobe | `src/data/seedWardrobe.ts`, `src/data/seedWardrobeUploads.ts`, `src/data/seedWardrobeAdditions.ts` |

---

*Prepared as a current-state audit, not a design prescription. All observations reflect the code in this repository at the time of writing.*
