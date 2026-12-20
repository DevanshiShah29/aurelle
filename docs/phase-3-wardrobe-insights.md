# Phase 3 — Wardrobe Insights: Colour, Category & Data Coverage

> Status: **SCOPE APPROVED 2026-12-18 — implementation authorised with two incorporated conditions.**
> Final review conditions incorporated below: category reconciliation with an explicit fallback bucket, and colour coverage wording that makes clear the missing-colour note is not an additional count.
> Baseline: Phase 2 working tree (uncommitted, awaiting separate commit approval) on top of Phase 1 commit `826155f`. This scope is read-only against the current codebase and does not depend on Phase 2's wishlist changes beyond the shared `isOwned` ownership selector.
> Parent roadmap: `docs/ux-roadmap.md`. Phase 4 Occasion Styling remains deferred.

---

## 1. Objective

Give the person a calm, factual view of what their **owned** wardrobe is made of:

1. **Colour distribution** — how owned pieces fall across the app's existing colour groups and swatches.
2. **Category distribution** — how owned pieces are spread across the app's existing wardrobe categories.
3. **Data-coverage notes** — where colour or material metadata is missing or incomplete, so distribution numbers can be read honestly.

**Principle:** help the person *understand* their wardrobe, not manage it. This is a lightweight mirror of existing data, not inventory management, analytics, scoring, or advice. It must never tell the person what to own, buy, wear, or declutter.

---

## 2. Guardrails (already agreed)

| Topic | Decision |
| --- | --- |
| Ownership scope | **Owned pieces only.** Wishlist pieces are excluded from every count, distribution, bar and coverage note. Use the central `isOwned` selector; never duplicate ownership logic. |
| No wear-derived data | No wear history, wear counts, "last worn", cost-per-wear, utilisation, or any tracking. The app has no wear log and this phase does not add one. |
| No recommendations | No prescriptive, evaluative or goal-oriented copy such as "you need more dresses", "add colour", "you have too many tops", gaps to fill, scores, targets or nudges. Observations stay descriptive and neutral. |
| Existing metadata only | Read existing `WardrobeItem` fields and existing helpers (`colourGroups.ts`, `categories.ts`, `materials.ts`, `ownership.ts`). No new stored fields, no migration, no schema/version bump, no seed changes. |
| Existing visuals only | Use existing colour-group swatches (including gradient for multicolour/metallics), existing category accent metadata, existing typography tokens and CSS custom properties. No chart library, no new dependency, no new palette. |
| No backend or services | No new API calls, no fetching, no analytics, no external chart/embed services, no storage writes. Pure client-side derivation from already-loaded wardrobe state. |
| No Phase 1/2 churn | Do not modify Phase 1 navigation or Phase 2 wishlist behaviour. Do not touch existing unstaged work (`README.md`, `docs/look-mannequin-audit.md`, pre-existing `src/data/colourGroups.ts` edits, Wardrobe colour-sort/default edits, the `.slot-outer.is-long` CSS hunk). |
| Implementation gate | No implementation until this scope is explicitly approved. |

### 2.1 Final review conditions (incorporated)

| Condition | Resolution |
| --- | --- |
| **Category reconciliation** | Every supported category in `WARDROBE_CATEGORIES` maps to its own `CATEGORY_META` entry and is counted in that canonical row. Any unexpected or legacy category value is counted in an explicit **Other** category row (neutral metadata, after the canonical rows), so category totals always reconcile to the owned count. Tests cover every supported category plus an unexpected/legacy value. |
| **Colour coverage wording** | The missing-colour note explicitly says those pieces are **already counted in the Other row above** and that the note is **not an additional count**. The same wording is used in the UI and asserted in helper tests via the derived counts. |

---

## 3. Read-only baseline findings

- `src/data/colourGroups.ts` already exports `COLOUR_GROUPS` (12 groups in rainbow → neutrals/browns/metallics/multicolour/other order with `label`, `swatch`, `soft`, `textColor`, optional `gradient`), `COLOUR_GROUP_META`, `itemColourGroups`, `primaryColourGroup`, `needsColour` and colour name resolution. It also carries pre-existing unstaged rainbow-order edits that must not be modified.
- `src/data/categories.ts` already exports `WARDROBE_CATEGORIES` (9 canonical categories) and `CATEGORY_META` (`prefix`, `singular`, `color`, `textColor`, `softColor`). `ITEM_COLORS` provides colour names/swatches used by the form.
- `src/lib/ownership.ts` centralises `ownershipOf`, `isOwned`, `isWishlist`; missing ownership reads as owned.
- `src/data/materials.ts` exposes `itemMaterials`, which honours explicit `materials` when present and otherwise infers from name/notes and category/colour cues. `materials` is optional on legacy records.
- The Wardrobe page already groups by `primaryColourGroup` in Rainbow colour sort and computes colour/category counts for filters, but those counts follow the active ownership/filter state and are not a standalone composition view.
- Navigation lives in `src/components/AppShell.tsx`: four top-level items (Lookbook, Wardrobe, Wishlist, Trips) in the sidebar and mobile bottom bar. The Wardrobe matcher is `path.startsWith('/wardrobe')`, so a `/wardrobe/insights` sub-route keeps the Wardrobe item active without adding a fifth top-level destination.
- `src/App.tsx` uses `HashRouter` with `/wardrobe` as a flat route; a sibling `/wardrobe/insights` route fits the existing routing pattern.
- Shared visual foundations already exist in `src/styles.css`: `.page`, `.page-header`, `.page-lede`, `.eyebrow`, cards/panels, pill/count styles, light/dark-free parchment tokens, and responsive breakpoints at 1024/820/560. `TripGlanceCard` shows the existing restrained card/stat treatment.

---

## 4. Scope

| Included | Excluded |
| --- | --- |
| Read-only Wardrobe Insights view over all owned pieces | Any wishlist count or wishlist piece in distributions |
| Colour distribution using existing colour groups/swatches | New colour taxonomy, new swatches, per-shade breakdown beyond groups |
| Category distribution using existing categories and accents | New categories, sub-categories, silhouette/season/style charts |
| Neutral data-coverage notes for missing colour/material metadata | Recommendations, targets, gap-shaming, scores, ratings, trends |
| Pure helper module plus unit tests | Storage writes, migrations, new `WardrobeItem` fields, API/backend work |
| Quiet entry link from Wardrobe header to `/wardrobe/insights` | Fifth top-level nav item or changes to Lookbook/Wishlist/Trips nav |
| Responsive, accessible CSS bars built from existing tokens | Chart library, SVG/canvas charting dependency, new design tokens |
| Focused browser QA at 390/768/1440 | Wear tracking, cost-per-wear, outfit usage, Phase 4 Occasion Styling |

---

## 5. UX design

### 5.1 Placement and navigation

- Add a dedicated read-only route **`/wardrobe/insights`**.
- Reach it from a quiet secondary link/button in the Wardrobe page header (e.g. "Wardrobe insights"), not from the main nav. The existing Wardrobe nav matcher keeps Wardrobe highlighted; no sidebar or mobile-nav item is added.
- The insights page includes a simple back link to `/wardrobe` and a short one-line reminder that the view uses owned pieces only.
- Insights always summarise the **whole owned wardrobe**, not the Wardrobe page's current search, category, colour, material, favourite or sort filters. The page states the scope plainly: "Across N owned pieces".

### 5.2 Page structure

- Standard `.page` / `.page-header` shell with eyebrow, display title, and a short lede (e.g. "A quiet look at what you own, using the colours and categories already in your wardrobe.").
- Two main panels, side by side on wide screens and stacked below 820px:
  1. **Colour distribution**
  2. **Category distribution**
- A compact **Data coverage** panel beneath them with factual notes.
- No controls that mutate data, no filter controls, no save/share/export actions, no settings.

### 5.3 Colour distribution

- Count each owned piece **once**, under its `primaryColourGroup(item)`, so rows always reconcile to the owned-piece total.
- Blank or unrecognised colours fall into the existing `other` group ("Other"); secondary colours are not double-counted in this composition view.
- Order rows by the existing `COLOUR_GROUPS` order (rainbow family order then neutrals, browns, metallics, multicolour, other). Show rows with count > 0 only.
- Each row shows: the existing group swatch (gradient background for metallics/multicolour via the existing swatch style), group label, count, a percentage of owned pieces, and a horizontal CSS bar whose width represents the share.
- Percentages round to whole numbers for display; counts are primary. No animation is required (keep it calm; if any transition is added it must respect `prefers-reduced-motion`).

### 5.4 Category distribution

- Count each owned piece **once**, under its existing `item.category`.
- Every supported category in `WARDROBE_CATEGORIES` is represented by its canonical `CATEGORY_META` entry; the helper resolves membership against that canonical list.
- Order canonical rows by `WARDROBE_CATEGORIES` order. Show rows with count > 0 only; zero-count categories are omitted rather than presented as gaps.
- **Unexpected or legacy category values** are counted in an explicit **Other** row appended after the canonical rows, using neutral metadata. They are never dropped, so category totals always equal the owned count.
- Each row uses the category's existing accent (`CATEGORY_META[key].color` / `softColor`), label, count, percentage and a horizontal CSS bar. The Other row uses the neutral group palette.
- Same count-and-percentage treatment as colours; no ranking commentary or "largest/smallest" callouts that imply judgement.

### 5.5 Data coverage notes

Short, neutral, factual bullet-style notes derived from the same owned set, surfaced so the distributions above are not over-read:

- **Colour coverage:** number of owned pieces with no recognised colour group, using `needsColour` (blank primary colour or unresolved text). The note must state that these pieces are **already counted in the Other row above** and that the note is **not an additional count**.
- **Material coverage:** number of owned pieces for which `itemMaterials(item)` returns nothing — i.e. no recorded material and none inferred from name/notes/category/colour. The note may mention that legacy pieces can rely on inferred materials.
- **Category coverage:** number of owned pieces whose category is outside the supported `WARDROBE_CATEGORIES` list. The note must state that these pieces are already counted in the Other category row, not an additional count.
- Notes adapt when counts are zero (e.g. "Every owned piece has a recognised colour group." / "Every owned piece has a recorded or inferred material." / "Every owned piece uses a standard wardrobe category.").
- Copy is descriptive only. No "add details", "fix these", "complete your wardrobe", progress meters, or action buttons that edit data. A single neutral link back to Wardrobe is fine.
- Wishlist pieces are not mentioned as gaps; the owned-only scope is stated once.

### 5.6 Empty and edge states

- **Zero owned pieces:** show the standard calm empty state ("Nothing to summarise yet" / "Insights appear once you own pieces in your wardrobe.") with a link to `/wardrobe`; render no charts and no zero-length bars. Legacy/missing ownership still reads as owned via `isOwned`.
- **One owned piece:** distributions and 100% share display normally without dividing by zero.
- **Many pieces / long labels:** bars use flexible tracks that shrink cleanly; label and count wrap or truncate without horizontal overflow at 390px.
- **All pieces in `other`:** colour panel shows the Other row and the colour-coverage note explains why; no special-case error styling.

---

## 6. Data and helpers

### 6.1 New pure helper module: `src/lib/insights.ts`

A small, side-effect-free module with no React, storage, network or DOM dependencies:

- `buildWardrobeInsights(items: WardrobeItem[])` returns a derived summary containing:
  - `ownedCount`
  - `colours`: rows `{ key, label, swatch, soft, textColor, gradient?, count, share }` in `COLOUR_GROUPS` order, non-zero only, using primary colour groups
  - `categories`: rows `{ key, label, color, textColor, softColor, count, share }` — canonical `WARDROBE_CATEGORIES` rows in canonical order plus an explicit neutral `Other` row (`key: 'other'`) only when unexpected/legacy category values exist
  - `coverage`: `{ colourMissing, materialMissing, categoryMissing }`
- Category reconciliation: membership is checked against `WARDROBE_CATEGORIES`; every supported category resolves to its own canonical row and unexpected/legacy values resolve to the Other row so nothing disappears from totals.
- The builder filters with `isOwned` internally so wishlist pieces can never leak into counts, even if the caller passes the full wardrobe array.
- `share` is a 0–1 fraction (callers format the percentage); totals are guaranteed to equal `ownedCount` for both distributions.
- Pure and deterministic: never mutates input arrays/objects, never writes to state or storage.
- No changes to `colourGroups.ts`, `categories.ts`, `materials.ts`, or `ownership.ts`.

### 6.2 Storage / persistence

- None. No `AppState` changes, no new `WardrobeItem` fields, no migration, no API calls, no localStorage/Neon writes. The page reads `useWardrobe().state.wardrobe` only.

---

## 7. Accessibility and interaction

- Semantic structure: one `h1` per page, each panel an accessible `section` with a heading; distribution rows use a list/table-like structure with visible text labels and counts.
- Bars are decorative (`aria-hidden`); meaning is always available as text (label, count, percentage), so nothing is conveyed by colour or bar length alone.
- Existing colour group `textColor` and category `textColor` are used for text where needed to keep contrast; swatches are visual only.
- Keyboard: only standard links are interactive (back to Wardrobe, empty-state link); visible focus uses existing focus-ring tokens.
- Motion: no required animation; if bars animate on mount, disable under the existing `prefers-reduced-motion` rule.
- Responsive checks at 390, 768 and 1440 widths: no horizontal overflow, readable bars, panels stack cleanly, page matches existing Aurelle spacing and typography.
- Zero console errors, zero network requests triggered by the page beyond normal app load.

---

## 8. Files expected to change (only after approval)

| File | Change |
| --- | --- |
| `docs/phase-3-wardrobe-insights.md` | This scope document. |
| `src/lib/insights.ts` | **New** pure derivation helpers and types. |
| `src/pages/WardrobeInsightsPage.tsx` | **New** read-only insights page. |
| `src/App.tsx` | Import the page and add the `/wardrobe/insights` route (surgical). |
| `src/pages/WardrobePage.tsx` | Add a quiet link/button to `/wardrobe/insights` in the header (surgical; leave pre-existing hunks untouched and unstaged). |
| `src/styles.css` | Append-only insights styles using existing tokens; do not touch the pre-existing `.slot-outer.is-long` hunk or other existing rules. |
| `tests/insights.test.mjs` | **New** helper tests (ownership exclusion, counting, ordering, shares, coverage, zero-owned). |

No changes expected to `src/data/colourGroups.ts`, `src/data/categories.ts`, `src/data/materials.ts`, `src/lib/ownership.ts`, `src/types.ts`, storage, context, navigation, seed data or Phase 2 files.

---

## 9. Implementation phases (only after scope approval)

1. **Pure helpers + tests** — implement `src/lib/insights.ts` and `tests/insights.test.mjs`; run tests first.
2. **Read-only page** — build `WardrobeInsightsPage.tsx` using existing tokens/components, add route in `App.tsx`, add quiet Wardrobe header link.
3. **Styles and responsive polish** — append CSS only; verify 390/768/1440 layouts.
4. **QA** — `npx tsc --noEmit`, `npm test`, `npm run build`; browser QA for owned-only filtering, wishlist exclusion, empty state, zero console errors, no network writes, and confirmation that pre-existing unstaged work is intact. Prepare a review patch before any commit; do not stage or commit without separate approval.

---

## 10. Acceptance criteria

### Data and ownership
- [ ] All counts and distributions include only pieces where `isOwned(item)` is true; wishlist pieces are excluded everywhere.
- [ ] Colour distribution uses each owned piece's primary colour group only; rows are non-zero, in `COLOUR_GROUPS` order, and sum to the owned count.
- [ ] Category distribution uses each owned piece's category only; every supported `WARDROBE_CATEGORIES` entry has a canonical row, unexpected/legacy values appear in an explicit Other row, and rows sum to the owned count.
- [ ] A test proves every supported category maps to `CATEGORY_META`, and an unexpected/legacy category is counted in Other rather than silently dropped.
- [ ] Blank/unrecognised colours appear under Other and are reported in the colour-coverage note; the note states they are already counted in Other and are not an additional count.
- [ ] Material coverage uses `itemMaterials` (explicit or inferred) and reports only when neither exists.
- [ ] Category coverage reports unexpected/legacy categories as already counted in Other, not an additional count.
- [ ] No `WardrobeItem`, `AppState`, storage or persistence shape changes; no network calls or state mutations from the page.

### UX and guardrails
- [ ] No wear history, wear counts, cost-per-wear or usage statistics anywhere.
- [ ] No prescriptive or judgemental copy, targets, scores, nudges or "you need..." messaging.
- [ ] Uses existing colour-group swatches, category accents, typography and CSS tokens; no chart library or new dependency.
- [ ] Insights view is reachable from Wardrobe and returns to Wardrobe; no fifth top-level nav item is added.
- [ ] Zero-owned state is calm and renders no distributions; one-owned and many-owned cases render sensibly.
- [ ] Accessible text labels, counts and percentages accompany every bar; no colour-only meaning; keyboard focus visible.

### Quality and preservation
- [ ] TypeScript check, full test suite (including new insights tests) and production build pass.
- [ ] Browser QA passes at 390/768/1440 with zero console errors and no horizontal overflow.
- [ ] Pre-existing unstaged work (`README.md`, `docs/look-mannequin-audit.md`, `src/data/colourGroups.ts`, Wardrobe colour-sort/default edits, `.slot-outer.is-long` CSS hunk) is untouched and remains unstaged.
- [ ] Phase 1 and Phase 2 behaviour is unchanged; no Phase 4 Occasion Styling work is included.

---

## 11. Regression risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Wishlist pieces leak into counts via full wardrobe array | High | Filter with `isOwned` inside the helper; unit tests pass mixed owned/wishlist fixtures; UI reads derived rows only. |
| Secondary colours cause double counting or mismatched totals | High | Count only `primaryColourGroup` per piece; assert row counts sum to `ownedCount`. |
| Unexpected or legacy category value disappears from totals | High | Check category membership against `WARDROBE_CATEGORIES`; count unknown values in an explicit Other row; test with an unexpected category value and assert reconciliation. |
| Colour coverage note is read as an extra count | Medium | Wording explicitly says those pieces are already counted in Other and the note is not an additional count; test derives the same count from `needsColour` and the Other row. |
| Coverage note contradicts material filter because of inference | Medium | Use `itemMaterials` consistently with the Wardrobe filter; document inference in the note. |
| Copy drifts into recommendations or judgement | High | Neutral wording reviewed against guardrails; no targets/scores/actions; include copy in review patch. |
| Editing `colourGroups.ts` clashes with pre-existing unstaged edits | High | Do not edit data files; consume existing exports only. |
| CSS append lands near or alters `.slot-outer.is-long` hunk | Medium | Append new block at end of `styles.css`; verify diff before review; never whole-file stage. |
| Adding a fifth nav item crowds mobile bar and changes Phase 1 nav | Medium | Use `/wardrobe/insights` sub-route with header link only; no nav arrays changed. |
| Long labels/bars overflow at 390px | Medium | Flexible grids/tracks, wrapping labels, responsive breakpoints; browser QA at 390/768/1440. |
| Page triggers writes or fetches unexpectedly | High | Pure helper + read-only component; browser network check during QA. |

---

## 12. Explicit non-goals

- Wear tracking, outfit history, last-worn dates, cost-per-wear, utilisation, or usage-based insights.
- Recommendations, capsule/target counts, wardrobe scores, gap analysis, decluttering prompts, shopping advice, or any "you need more X" language.
- Wishlist insights or wishlist pieces inside owned distributions.
- New colour groups, swatches, categories, metadata fields, filters, sorting, or editing controls inside Insights.
- New top-level navigation, sidebar redesign, mobile-nav changes, or Phase 1/2 rework.
- Chart libraries, new dependencies, backend endpoints, APIs, external services, analytics, export or sharing.
- Changes to `AppState`, `WardrobeItem`, storage, migrations, seed data, or server code.
- Phase 4 Occasion Styling or any Lookbook/Day Planner workflow changes.

---

## 13. Approval status

Scope approved 2026-12-18 with two conditions, both incorporated above.

- [x] Scope document reviewed.
- [x] Placement (`/wardrobe/insights` sub-route with Wardrobe header link, no fifth nav item) approved.
- [x] Distribution rules (primary colour group only, non-zero rows in canonical order, counts + percentages + CSS bars) approved.
- [x] Data-coverage notes (colour via `needsColour`, materials via `itemMaterials`) approved.
- [x] Category reconciliation condition incorporated: supported categories map to canonical `WARDROBE_CATEGORIES` rows; unexpected/legacy values counted in an explicit Other row with a covering test.
- [x] Colour-coverage wording condition incorporated: the missing-colour note states the pieces are already counted in Other and is not an additional count.
- [x] Explicit approval to begin Phase 3 implementation given (with the two incorporated conditions).

**Current gate:** implementation authorised for Phase 3 only. Phase 2 remains uncommitted and unstaged; commit approval is separate and still required. Preserve all pre-existing unstaged work.
