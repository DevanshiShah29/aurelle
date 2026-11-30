# Step 1 — Navigation & Information Architecture

> Status: **APPROVED 2026-11-30.** Mobile sub-nav refinement applied (`5c652b3`); Step 2 may begin.
> Git baseline: commit `542d04a` (clean build) before any source change. Phase commits are listed in §13.
> Scope for the first roadmap step. Approved direction lives in `docs/ux-roadmap.md`; the current state lives in `docs/app-ux-audit.md`.

---

## 1. Objective

Make the app shorter to navigate without adding destinations:

1. Stop rendering the same nine days three times on `/trip`.
2. Make the style profile reachable from anywhere, not only the bottom of the trip page.
3. Give mobile a single surface for trip switching, style profile and new trip.
4. Clarify the "outfit calendar" so it reads as the completion audit rather than a duplicate itinerary.

The core loop (wardrobe → trip → day → two looks → calendar) and the editorial visual language stay unchanged.

**Source-of-truth principle (approved):** the enriched itinerary is the single source of truth for day-level planning context. Route and Inspiration add depth; they must not hold information a user needs to make an outfit decision.

---

## 2. Current structure

| Route | Screen | Notes |
| --- | --- | --- |
| `/` | Redirect → `/trip` | |
| `/trip` | Trip plan | Hero, route legs, sightseeing gallery, itinerary, style profile, wardrobe snapshot — all on one scroll |
| `/trip/day/:dayId` | Day planner | Unchanged in this step |
| `/wardrobe` | Wardrobe | Unchanged in this step |
| `/calendar` | Outfit calendar | Card list that repeats the itinerary's day data |

Navigation (`src/components/AppShell.tsx`):

- Desktop sidebar: **Trip plan**, **Wardrobe** (+ count), **Outfit calendar**. Then current-journey card and save footer.
- Mobile: top bar (wordmark, save dot, "+" new trip) and a 3-item bottom nav using derived labels (`label.replace(' plan', '')`, with a special case for "Outfit calendar" → "Calendar").
- Style profile has no global entry; `PreferencesModal` is mounted and controlled inside `TripPage`.

Relevant anchors:

- `src/components/AppShell.tsx` — `navItems` (17–26), sidebar (59–142), mobile top bar (144–168), mobile nav (174–185).
- `src/pages/TripPage.tsx` — hero (97–225), route (227–287), sightseeing (289–359), itinerary (361–440), extras + style profile (442–521), modals (523–524).
- `src/pages/CalendarPage.tsx` — header/nav copy (58–70), summary (72–112), day grid (128–213).
- `src/pages/DayPlannerPage.tsx` — breadcrumb (316–322), bottom nav "See the outfit calendar" (665–668).
- `src/styles.css` — sidebar (286+), mobile nav (555+), page spacing (568+), trip sections (2506+), trip extras (2913+).
- `src/App.tsx` — route table (31–41).

---

## 3. Target IA (recommended)

### 3.1 Top level — still three destinations

| Nav label | Route | Role |
| --- | --- | --- |
| **Trip plan** | `/trip` | Orient, then browse the itinerary |
| **Wardrobe** | `/wardrobe` | Manage pieces |
| **Outfits** | `/calendar` | Audit completion across the trip |

Only the label changes for the third item (`Outfit calendar` → `Outfits`). No route changes, no fourth tab.

### 3.2 Trip page — sticky sub-navigation

Add a sticky sub-nav under the trip hero:

`Itinerary` (default) · `Route` · `Inspiration`

- **Itinerary** — hero, glance card, the canonical day list, then style-profile and wardrobe summary cards.
- **Route** — the SVG map, map-first, with route legs as secondary detail. Route-trip only.
- **Inspiration** — the sightseeing gallery. Route-trip only.

Rules:

- The sub-nav renders **only** for the bundled route trip (`activeTrip.id === ROUTE_TRIP_ID`). User-created trips keep today's simpler hero + itinerary + extras, with no empty tabs.
- **The itinerary view must remain self-sufficient.** Each day card absorbs the day-scoped route essentials — distance, drive time, day-trip tag and up to two scene chips — so Route and Inspiration are deep dives, not prerequisites for choosing a day. See §11.
- The selected view is stored in the URL as a query param: `/trip?view=route`, `/trip?view=inspiration`. No view param means itinerary. This survives refresh and makes back/forward work. Back/forward and refresh are explicit acceptance criteria, not assumptions: open a view, press back, refresh, and reopen the URL — each must restore the expected view.
- **View switches preserve scroll sensibly.** Each trip view remembers its own scroll offset. Returning to a view restores that offset; entering a view for the first time starts at its top. Query-only changes must **not** trigger the global scroll-to-top in `AppShell`. Opening a day still starts at the top, as today.
- Switching trips resets to `/trip` (itinerary).
- The hero can stay full-size on **Itinerary**; on Route/Inspiration it collapses to a compact header (trip name, dates, progress) so the content is not pushed below the fold. Exact visual treatment to be agreed at review.

Rationale: the itinerary card already carries date, destination, activities, weather, mini looks and status, and after enrichment it carries the day-scoped route essentials too. It is the canonical day representation. Route legs and sightseeing become *views of the same days*, not additional copies stacked in the same scroll.

### 3.3 Style profile — global entry

- Desktop: add **Style profile** to the sidebar footer, above the save indicator. Opens the existing `PreferencesModal`.
- Mobile: the new "more" sheet (see 3.4) includes **Style profile**.
- The trip page keeps its style-profile summary card; "Refine my style notes" opens the same modal instance.

Implementation: mount `PreferencesModal` once in `AppShell` and expose an `openStyleProfile` callback through React Router's `useOutletContext`, rather than duplicating modal state in `TripPage`. No new context provider or state schema is needed.

### 3.4 Mobile "more" sheet

Replace the bare "+" in the mobile top bar with a single **More** button (ellipsis) that opens a lightweight sheet:

- Current journey: name + date range.
- **Switch trip** (only when more than one trip exists).
- **Plan a new trip** (existing `TripFormModal`).
- **Style profile** (existing `PreferencesModal`).

This consolidates three needs into one surface, keeps the top bar uncluttered, and removes the sidebar dependency for trip switching on mobile. The left-hand wordmark remains a link to `/trip`.

Guardrail: the sheet is a **shortcut surface, not a settings hub**. A flat list of at most four actions, no nested menus, no new destination. Anything that would add a second level or a fifth item belongs in a separate, explicitly approved scope.

### 3.5 Outfits page — clarify, don't rebuild

- Rename the nav label and page heading to reflect a completion audit: nav **Outfits**, heading **Outfit overview** (or similar), keeping the existing summary ring, legend and day cards.
- Update the day planner's last-day CTA from "See the outfit calendar" to match.
- Do **not** build a month grid in this step. Status filters and a "today" marker are deferred to a later step; they are listed as optional below.

---

## 4. Changes by file

| File | Change | Risk |
| --- | --- | --- |
| `src/components/AppShell.tsx` | Explicit `shortLabel` on nav items (remove brittle string transforms); rename third item; add sidebar "Style profile" button; replace mobile "+" with a More button + sheet; mount `PreferencesModal`; provide `openStyleProfile` via `<Outlet context>`; keep the pathname-only scroll reset intact (no `location.search`). | Medium — touches every screen's chrome |
| `src/pages/TripPage.tsx` | Read `?view=`; conditionally render Route/Inspiration; add sticky sub-nav; accept `openStyleProfile` from outlet context; keep hero/glance/itinerary/extras; delete the now-duplicate inline route and sightseeing blocks from the default view (moved, not lost); add compact route meta (distance, drive time, day-trip tag) and up to two scene chips to each itinerary day card. | Medium — largest page |
| `src/pages/CalendarPage.tsx` | Heading and lede copy only. | Low |
| `src/pages/DayPlannerPage.tsx` | Last-day CTA copy only. | Low |
| `src/App.tsx` | No route changes expected. Only touched if review prefers nested routes over query params. | Low |
| `src/styles.css` | Additive styles for the sub-nav, compact trip header, mobile More button and sheet. Adjust `scroll-margin-top` for sticky offsets. No redesign of existing selectors. | Medium — 7,100-line file |
| `src/components/PreferencesModal.tsx` | No internal change expected; only its mount point moves. | Low |

No changes to `WardrobeContext`, storage, types or seeding. No data migration. No new dependencies.

---

## 5. Dependencies

1. **`PreferencesModal` relocation** — it is currently opened from `TripPage`. Moving the single instance to `AppShell` requires the trip page to receive an opener. Preferred: `useOutletContext`. Alternative: lift a boolean into `AppShell` and pass via context. Decide at review.
2. **Query-param tabs** depend on `react-router-dom`'s `useSearchParams`, which works under `HashRouter` (URLs become `/#/trip?view=route`).
3. **Scroll reset** currently keys only on `location.pathname` (`AppShell` line 34–36). That is the desired behaviour: leave it pathname-only. Per-view scroll memory is handled locally in `TripPage`; adding `location.search` to the global effect would violate the approved scroll-preservation criterion.
4. **Sticky offsets** must clear the 64 px mobile top bar. The day planner's `.planner-toolbar` already establishes the pattern; reuse its `top`/z-index approach rather than inventing a new one.
5. **Route data** (`ROUTE_LEGS`, `scenesForDay`, `sightImagesFor`, `RouteMap`) already exists and is already imported by `TripPage`; the work is re-arrangement, not new data.

---

## 6. Regression risk register

| # | Risk | Impact | Mitigation |
| --- | --- | --- | --- |
| 1 | Deep links / refresh on `/trip` lose the expected view | Medium | Default (no `view`) must be Itinerary; unknown `view` values fall back to Itinerary. |
| 2 | Back/forward between tabs behaves unexpectedly | Medium | Use `setSearchParams` with push (not replace) so history entries exist; test browser back. |
| 3 | Sticky sub-nav overlaps the mobile top bar or hides anchors | Medium | Explicit `top: 64px`, matching z-index scale, `scroll-margin-top` on anchored sections; test at 390/768/1024. |
| 4 | User-created trips show empty Route/Inspiration tabs | High | Render the sub-nav only when `activeTrip.id === ROUTE_TRIP_ID`. |
| 5 | Duplicate `PreferencesModal` instances (trip page + shell) cause focus-trap or scroll-lock conflicts | High | Single mount in `AppShell`; remove the trip page's local instance. |
| 6 | Trip switch while on a secondary view lands on a view that no longer exists | Medium | Switching always navigates to `/trip` (Itinerary). |
| 7 | Renaming "Outfit calendar" breaks the brittle mobile label transform | Low | Replace derived labels with explicit `shortLabel` values. |
| 8 | Bottom-nav active state fails on `/trip?view=route` | Low | Match on `pathname` only, which already covers `/trip*`. |
| 9 | Sightseeing images no longer lazy-load correctly when remounted | Low | Keep `loading="lazy"`; verify tab switching does not trigger eager loads. |
| 10 | CSS additions collide with existing `.trip-section` spacing | Medium | Additive, scoped selectors; visual diff at all breakpoints. |
| 11 | Keyboard users cannot perceive the active tab | Medium | Use links with `aria-current="page"` inside `<nav aria-label="Trip sections">`; avoid a half-implemented ARIA tab pattern. |
| 12 | No version control, so a bad change is hard to undo | High | Phase 0: initialise a git repository or take a full snapshot before any code change. |
| 13 | Itinerary cards become too dense once route meta and scene chips are added | Medium | One meta line, two chips maximum, truncate rather than wrap; keep activities, weather, mini looks and status visible at 390 px. |

---

## 7. Implementation phases

Each phase is independently reviewable and testable. Phase 1 is a behaviour-neutral refactor.

- **Phase 0 — Safety & baseline.** Initialise version control (none currently), confirm `npm run build` passes, and record a screenshot baseline of `/trip`, `/wardrobe`, `/calendar`, `/trip/day/:id` at 390 px and 1440 px.
- **Phase 1 — Extract, don't change.** Move the Route block, Sightseeing block, Itinerary block and Extras into separate components (files or local components). Verify pixel-identical output.
- **Phase 2 — Sub-nav, view state and itinerary context.** Add the sticky sub-nav and `?view=` handling; render Route/Inspiration only on their views and only for the route trip; hide the sub-nav for user trips; add the compact route meta and scene chips to each itinerary card so the default view stands alone.
- **Phase 3 — Compact header for secondary views.** Collapse the hero on Route/Inspiration; keep the full hero on Itinerary.
- **Phase 4 — Global style profile.** Move `PreferencesModal` to `AppShell`, wire `useOutletContext`, add the sidebar footer entry.
- **Phase 5 — Mobile More sheet.** Replace "+" with More; add trip switch, new trip and style profile; verify the sheet's focus trap and scroll lock.
- **Phase 6 — Labels and cleanup.** Rename the calendar, add explicit `shortLabel`, update the day-planner CTA, include `location.search` in scroll reset.
- **Phase 7 — QA and polish.** Keyboard pass, reduced-motion pass, sticky-offset pass, and a final build.

---

## 8. Manual test plan

No automated test runner exists in `package.json`; `npm run build` (which runs `tsc --noEmit`) is the automated gate. Manual matrix:

**Routes**
- `/`, `/trip`, `/trip?view=route`, `/trip?view=inspiration`, `/trip?view=bogus`, `/trip/day/:id`, `/wardrobe`, `/calendar`, unknown path.
- Refresh on each view; browser back/forward across views.
- Scroll memory: scroll deep into Itinerary → Route → back to Itinerary restores the offset; first visit to Route starts at its top; opening a day starts at the top.

**Trips**
- Seeded route trip (sub-nav visible).
- A user-created trip (no sub-nav, no empty tabs).
- One trip vs two trips (trip switcher visibility).
- Switch trips from the desktop sidebar, trip hero, and mobile More sheet.

**Style profile**
- Open from the sidebar footer, from the trip summary card, and from the mobile More sheet.
- Escape, backdrop click, focus trap, focus restoration, body scroll lock.

**Responsive**
- 390, 560, 768, 1024, 1340, 1440 px.
- Sticky sub-nav under the 64 px top bar; no overlap with content or toasts.
- Bottom nav active state on `/trip?view=route`.

**Accessibility**
- Keyboard-only traversal of nav, sub-nav and More sheet.
- Visible focus rings; `aria-current` on the active sub-nav link.
- `prefers-reduced-motion` respected.

**Regression**
- Empty wardrobe states on trip, day and calendar.
- "Continue styling" still opens the correct next day.
- Day planner "Back to itinerary" and last-day CTA still resolve.

---

## 9. Explicitly out of scope for Step 1

- Picker search, filters, favourites and reroll (Step 2).
- Bulk wardrobe upload and editing (Step 3).
- Packing list, rewear tracking, copy-day, export (Step 4).
- Typography scale changes, demo-data reset, error boundary, offline banner (Step 5; candidates to pull forward later).
- A real month-grid calendar, status filters, or a "today" marker. These may be proposed as a follow-up once the rename lands.
- Any change to styling logic, scoring, storage or seeded data.

---

## 10. Decisions needed at review

1. **Trip sub-nav default** — Itinerary (recommended) vs an Overview dashboard that separates hero/glance from the day list.
2. **Tab state** — query params (recommended: low risk, deep-linkable) vs nested routes (`/trip/route`).
3. **Hero on secondary views** — compact header (recommended) vs repeat the full hero on every tab.
4. **Calendar naming** — "Outfits" / "Outfit overview" (recommended) vs folding the calendar into the trip page and freeing the third tab.
5. **Mobile surface** — a single More sheet (recommended) vs separate trip-switch and profile buttons in the top bar.
6. **Version control** — approve initialising git (recommended) or taking a snapshot before Phase 1.
7. **Itinerary context** — approve enriching each itinerary card with route meta and scene chips (recommended), so Route and Inspiration can be genuine deep dives rather than required reading. See §11.

---

## 11. Pressure test: Route & Inspiration as views

### The question

Does turning Route and Inspiration into separate views make the trip page genuinely easier, or simply hide useful content behind extra clicks? The acceptance bar is strict: **the default itinerary must let a user understand the trip and choose a day without opening Route, Inspiration, or the day planner.**

### What the itinerary already carries

Day number, weekday and date; title; destination; first three activities plus a count; a truncated note; weather icon, low/high and condition; primary and backup mini photos; and a status label. That is a strong "which day do I open?" card.

### What only Route and Inspiration carry today

| Missing from the itinerary | Source | Why it matters | Scope |
| --- | --- | --- | --- |
| Distance, drive time, day-trip tag | `ROUTE_LEGS` | Affects shoes, layers and comfort; signals how heavy the day is | Day |
| Scene names and kinds (temple, lake, market) | `scenesForDay` | Drives modesty, walking and photo-worthiness | Day |
| Scene styling cues | `scenesForDay` | Directly informs the outfit | Day |
| Spatial map | `RouteMap` | Orientation across the whole trip | Trip |
| Sightseeing photos, credits, Commons links | `sightImagesFor` | Inspiration — light, ground and crowd | Trip |

### The distinction that settles it

The hidden content is two different things:

- **Day-scoped decision content** — how far I drive, what kind of place I visit, whether it is a temple or a trek. This changes what I wear and which day I choose. It must stay in the itinerary.
- **Trip-scoped exploratory content** — the map and the photo gallery. Valuable, distinctive, but not required to plan a day. This belongs in secondary views.

Pure tabs, as drafted in §3.2, would hide both. That would make the itinerary *less* self-sufficient than today — a real regression, exactly the risk you raised.

### Recommended interaction: task inline, reference on demand

1. **Enrich the itinerary card** with a compact meta line — `220 km · 5h 30m · day trip` — and up to two scene chips (colour dot + name, `+n`). The data already exists in `ROUTE_LEGS` and `scenesForDay`; this is presentation, not new modelling. Route-trip only.
2. **Make the Route tab map-first.** Once the cards carry the route essentials, the route leg list is largely redundant; demote it to a side list or map detail instead of a second full day list.
3. **Keep Inspiration photo-first and unchanged.** It remains the place to browse light, ground and crowd.
4. **Keep the sub-nav sticky and visible** so the deep dives are discoverable without being required reading.

This preserves the original win — nine days rendered once instead of three times — without making context a click away.

### Options compared

| Option | Scroll length | Context retained | Repetition | Mobile cost | Verdict |
| --- | --- | --- | --- | --- | --- |
| A. Pure tabs (draft) | Short | **Lost** | Low | Low | Rejected — regression |
| B. Tabs + enriched itinerary | Short | Retained | Low | Low–medium | **Recommended** |
| C. One scroll + sticky anchors | Long | Retained | High (still 27 day entries) | High | Rejected — does not fix repetition |
| D. Fully merged (photos/route inline per card) | Medium | Retained | Low | High (large, network-heavy images) | Rejected — bloats the task view |

### Acceptance test

Before approval, the enriched itinerary must pass this test: from the itinerary alone, a user can answer **which day, where, what is happening, how far they travel, what kind of place it is, the weather, what is planned to wear, and whether it is done.** If any answer requires opening Route, Inspiration or a day, the enrichment is incomplete.

Mobile check: at 390 px, the meta line and two chips must not push the status label or mini looks off the card. Chips truncate rather than wrapping to a third row.

Scroll check: switching views must not throw the user to the page top; each view remembers its own offset and restores it on return.

### Residual concerns

- **Density.** The card gains one line and up to two chips. If it reads as noisy, the fallback is a single scene-kind icon plus drive time — smaller, still decision-relevant.
- **Data coverage.** Scene and route data exist only for the bundled trip; user-created trips simply omit the extra line.
- **Naming.** "Inspiration" is warmer; "Sights" is clearer. Worth a quick preference check during Phase 2, not a blocker.

This amendment is folded into Phase 2; it does not add a phase.

---

## 12. Approval checklist

- [x] Target IA in section 3 agreed.
- [x] Pressure-test verdict and itinerary enrichment in section 11 agreed.
- [x] File-level changes in section 4 agreed.
- [x] Regression risks in section 6 accepted or mitigated.
- [x] Phase order in section 7 agreed.
- [x] Decisions in section 10 resolved.
- [x] Back/forward and refresh behaviour confirmed as acceptance criteria, not assumptions.
- [x] Scroll preservation on view switches added as an acceptance criterion.
- [x] More sheet confirmed as a flat shortcut surface of at most four actions.
- [x] Version-control / rollback approach confirmed — baseline commit `542d04a`.

**Approved 2026-11-30.** Implementation proceeds phase by phase, with a build and regression check after each independently testable phase.

---

## 13. Implementation log

### Commits

| Phase | Commit | Change |
| --- | --- | --- |
| 0 | `542d04a` | Baseline snapshot; build passing before any source change |
| 1 | `11866f7` | Extract trip sections into components (no behaviour change) |
| 2 | `a8dd0d3` | Sub-navigation, query-param views, scroll memory, itinerary context |
| 3 | `21f0e7e` | Compact header on Route and Inspiration |
| 4 | `25616e4` | One global style-profile modal, sidebar entry |
| 5 | `ca0cf77` | Mobile More sheet |
| 6 | `fd5c2c6` | Outfits rename, explicit short labels |
| 7 | `7773ed6` | Sheet anchors on tablets; final polish |
| 7b | `dcd299c` | Sticky sub-nav made fully opaque for legibility |
| 8 | `5c652b3` | Mobile sub-nav moved above the glance card at ≤1024 px |

### Regression checks (2026-11-30)

- `npm run build` (`tsc --noEmit` + Vite) passed after every phase.
- `/trip`, `/trip?view=route`, `/trip?view=inspiration`, `/trip?view=bogus`, `/trip/day/:id`, `/wardrobe` and `/calendar` render with no console errors.
- An unrecognised `view` value falls back to Itinerary.
- Browser back/forward moves between views and restores the matching content.
- Scroll memory verified: Itinerary at 1200 px → Route (first visit 0) → Itinerary (1200) → Route (300) → Inspiration (0). Query-only changes do not trigger the pathname scroll reset.
- Itinerary cards carry distance/duration/day-trip and up to two scene chips; chips stay on one row and truncate rather than pushing status or mini looks.
- A user-created trip renders without a sub-nav and with no empty tabs; the test trip was deleted afterwards.
- Mobile: the sub-nav sits after the hero copy and before the glance card at ≤1024 px. The hero card moves into the follow position only when the sub-nav is present; user trips keep the glance card inside the hero.
- Last-day CTA reads “See the outfit overview”.
- Style profile opens from the trip summary card, the sidebar footer and the More sheet; one modal instance, with focus trap, Escape and scroll lock working.
- The More sheet is a flat list (journey, plan a trip, style profile) and is bottom-anchored at ≤820 px.
- Reduced motion is covered by the existing global `prefers-reduced-motion` rule.

**Visual review pack:** full-resolution captures at 1440 px (desktop) and 390 px (mobile) are in `docs/review/step-1/index.html`. These are local review artifacts and are gitignored. The desktop pass is the approval gate.
