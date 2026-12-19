# Phase 4 — Occasion Styling: Discovery & Scope Draft

> Status: **DESIGN-LEVEL REVIEW APPROVED — Option B deviation approved. Source-level review and staging/commit approval remain pending. No staging or commit is authorised.**
> Baseline: `826155f` plus the current uncommitted Phase 2 Wishlist and Phase 3 Wardrobe Insights working tree (both under separate review). Phase 2 and Phase 3 remain separate decisions and must be preserved unchanged.
> Parent roadmap: `docs/ux-roadmap.md`. Phase 4 is not a fourth top-level destination.

---

## 1. Why this phase exists

Aurelle can already store wardrobe metadata, compose and save looks, tag saved looks with occasions, assign saved looks to trip days, and score a selected look against a day's weather and activities. What it cannot do is start from an **occasion** and help compose a look from the pieces the person owns.

Today an occasion is mostly a label on something already saved. Phase 4's purpose is to make occasion a useful starting point for styling — not another filter over the Lookbook.

**Guiding principle:** meaningful styling help, deterministically and locally derived from existing wardrobe metadata and rules. No generative AI, external services, retailer integrations, wear tracking, analytics or new scoring mythology.

---

## 2. Read-only discovery findings

### 2.1 What Aurelle can already do

| Capability | Evidence | Current role |
| --- | --- | --- |
| Wardrobe metadata | `src/types.ts` (`WardrobeItem`), `src/data/categories.ts`, `src/data/materials.ts` | Stores category, primary/secondary colour, style, season, warmth, comfort, walking, notes, materials, favourite and ownership. |
| Occasion vocabulary | `src/data/occasions.ts` | Ten presets (`Everyday`, `Work`, `Brunch`, `Date night`, `Dinner`, `Wedding guest`, `Party`, `Festival`, `Travel`, `Loungewear`) plus `normalizeOccasion` and `uniqueOccasions`. Free text is allowed. |
| Saved-look occasion tags | `src/types.ts` (`SavedLook.occasions`), `src/pages/LooksPage.tsx` | Occasion tags live on **saved looks only**. They are added/removed in the Lookbook studio and persisted with the look. |
| Lookbook filtering | `src/lib/lookbook.ts` (`filterLooks`, `distinctOccasions`, `matchesLookQuery`) | Filters already-saved looks by occasion, collection, favourite, search and sort. Does not generate, compose or rank pieces. |
| Lookbook composing | `src/pages/LooksPage.tsx` | Manual picker by category, draft mannequin, save/update, duplicate, collections, favourites, save-and-assign to a trip day. Picker can show wishlist pieces with markers. |
| Look assignment | `src/lib/lookAssignments.ts`, `src/components/AssignLookModal.tsx` | Copies a saved look's picks onto a trip day/role, previews changes and day fit, supports one-level undo. |
| Outfit evaluation | `src/lib/outfit.ts` (`evaluateOutfit`, `buildLook`, `outfitCompletion`) | Pure, deterministic six-metric evaluation (colour, weather, comfort, walking, activity, style), completeness rules, day-context heuristics and neutral suggestions. Reuses trip day weather/activities/notes and style preferences. |
| Day Planner stylist | `src/lib/stylist.ts` (`recommendSlotAlternative`, `validateSlotAlternative`), `src/components/OutfitBits.tsx` | Read-only per-slot alternatives scored by re-evaluating the whole look with `evaluateOutfit`; preview tray with explicit accept, validation and one-level undo. |
| Day Planner picker | `src/pages/DayPlannerPage.tsx` | Search, season, warmth, colour, ownership and favourite filters; suggestion ribbons; allows wishlist pieces with badges. |
| Wishlist styling preview | `src/lib/wishlist.ts` (`buildWishlistSuggestions`), `src/components/WishlistStyleModal.tsx` | Deterministic, read-only, owned-only pairing suggestions for one wishlist anchor. Uses its own colour/profile and pair scoring, separate from `outfit.ts`. |
| Ownership helpers | `src/lib/ownership.ts` (`isOwned`, `isWishlist`, `ownershipOf`) | Central ownership reads; missing ownership reads as owned. Used by Insights (owned-only) and Wishlist styling (owned-only); Lookbook/Day Planner allow mixed wardrobe with visible markers. |
| Read-only Insights | `src/lib/insights.ts`, `src/pages/WardrobeInsightsPage.tsx` | Existing Phase 3 surface; owned-only composition summary. Not a styling surface. |

### 2.2 What is missing

1. **No occasion-led composition.** The Lookbook can filter looks tagged with an occasion, but an empty lookbook or untagged looks yield nothing. There is no “show me what I could wear for Work / Wedding guest / Date night” path from the owned wardrobe.
2. **Occasion tags are disconnected from styling logic.** `evaluateOutfit` reads weather, day text, activities, notes and preferences, not `occasions`. `recommendSlotAlternative` reranks one slot of an existing look. `buildWishlistSuggestions` pairs one wishlist anchor with owned pieces. None starts from an occasion and builds a complete outfit.
3. **No occasion brief.** There is no way to express an occasion's practical character — e.g. modest/temple-ready, polished workwear, walking-heavy travel, evening/party, relaxed loungewear — and have it influence piece choice and explanations.
4. **Existing metadata is unused for occasion fit.** Category, style, season, warmth, comfort, walking, materials, colour, notes and favourite are available locally, but no helper maps them to occasion suitability.
5. **Risk of a third scoring dialect.** `outfit.ts`, `stylist.ts`, and `wishlist.ts` already contain overlapping colour/pairing logic. Phase 4 must reuse existing rules rather than add another disconnected scoring model.
6. **Ownership policy is not uniform across surfaces.** Insights and Wishlist styling are owned-only; Lookbook and Day Planner allow wishlist picks with explicit markers. Occasion suggestions need an explicit, consistent ownership rule.

### 2.3 What would make Occasion Styling meaningfully different

A Lookbook occasion filter answers “which saved looks did I tag for this?” Occasion Styling should answer **“what could I wear for this occasion from the pieces I own, and why?”**

Genuine value means:

- **Composes, not just filters** — works with zero saved looks and surfaces combinations the person has not saved yet.
- **Occasion-aware constraints and reasons** — uses occasion character plus existing piece metadata to prefer suitable categories/styles/comfort/modesty/warmth and explain each suggestion factually.
- **Reuses the wardrobe's existing truths** — ownership, categories, colour groups, materials, season/warmth/comfort/walking and existing evaluator logic where applicable, rather than inventing a parallel wardrobe model.
- **Stays honest about weak metadata** — complete looks are preferred; partial suggestions state what is missing; no invented reasons when metadata does not support one; no false confidence score.
- **Stays read-only until an explicit action** — previews compose from current state and write nothing; any save/assign uses the existing explicit Lookbook paths.
- **Stays local and deterministic** — stable ordering, no network, no generative AI, no random shuffle, no usage learning or wear tracking.

---

## 3. Proposed scope (for review)

| Included | Excluded |
| --- | --- |
| Occasion-led outfit suggestions composed from owned wardrobe pieces using existing metadata | New stored fields, migrations, schema changes or item occasion tags |
| Preset and free-text occasion input, using the existing `occasions.ts` vocabulary/normalisation | Replacing or changing Lookbook occasion tagging/filtering |
| Deterministic helper returning up to three complete looks, or an honest partial/empty state | AI-generated styling, external services, retailer links, image generation |
| Factual, metadata-grounded reason lines and missing-piece notes | Judgemental copy, targets, scores presented as authority, “you need” advice |
| Read-only preview with explicit path into existing Lookbook studio save flow | Auto-saving, auto-assigning, silent state writes or background sync |
| Owned pieces only for generated occasion looks, with wishlist exclusion stated plainly | Including wishlist pieces in generated occasion suggestions (revisit only if explicitly requested) |
| Surgical Lookbook entry point and reuse of existing visual tokens/mannequin components | New top-level nav item, new page section, Lookbook redesign, Day Planner changes |
| Pure helper tests and focused browser QA | Wear tracking, analytics, recommendations to buy, Phase 5 Trip utilities |

### 3.1 Open decisions for the reviewer

These are proposed defaults; each needs confirmation before implementation:

| # | Decision | Proposed default | Alternative |
| --- | --- | --- | --- |
| D1 | Entry point | Quiet **Style for an occasion** action inside the existing Lookbook (near Saved looks / Create a look), opening a read-only modal/sheet | Dedicated `/looks/occasions` sub-route |
| D2 | Composition output | Up to three deterministic complete looks with distinct bases; if none complete, show at most one meaningful partial with missing categories per §5.4; otherwise an honest empty state | Show more results or always show partials |
| D3 | Occasion input | Preset chips from `OCCASION_PRESETS` plus one free-text field (normalised with existing helper) | Presets only |
| D4 | Extra context | Optional quiet context toggles that map to existing metadata (e.g. “Lots of walking”, “Cold weather”, “Modest coverage”) rather than a full day form | Occasion only, no toggles |
| D5 | Ownership | Generated suggestions use `isOwned` only; the preview states wishlist pieces are excluded. Existing manual Lookbook picks stay unchanged | Allow wishlist pieces as suggestions with markers |
| D6 | Handoff | “Open in Lookbook studio” pre-fills an unsaved draft with the suggestion's picks per the contract in §5.5; existing unsaved drafts are never overwritten silently; user still explicitly saves/assigns | Direct “Save look” button in the preview |
| D7 | Place in trip flow | Phase 4 stays out of Day Planner; assigning a saved look to a day continues via existing Lookbook → Assign flow | Add an occasion entry to Day Planner (deferred; higher Phase 1–3 churn risk) |
| D8 | Reuse strategy | Reuse existing metadata helpers and the unchanged `evaluateOutfit` for colour/completeness/ranking rules per §5.2; no third scoring model or changes to existing evaluators | Separate lightweight occasion rule table only |

### 3.2 What is not proposed

- Not a fourth top-level tab and not a new destination competing with Lookbook.
- Not another saved-look filter or search field.
- Not a new wear-log, calendar, occasion reminder or outfit-history feature.
- Not an AI wardrobe stylist, image generator or shopping assistant.
- Not a change to Phase 2 Wishlist behaviour, Phase 3 Insights, current Lookbook tags/collections, or Day Planner stylist scoring.

---

## 4. Proposed UX sketch (draft only)

### 4.1 Entry and framing

- A quiet secondary action in the Lookbook — e.g. **Style for an occasion** — opens a modal/sheet. No new nav item.
- Header explains plainly: suggestions use pieces you own and existing wardrobe details; nothing is saved until you choose to.
- Empty wardrobe state: calm explanation that owned pieces are needed, with a link back to Wardrobe.

### 4.2 Occasion brief

- Preset chips from `OCCASION_PRESETS` plus a free-text occasion field using `normalizeOccasion`.
- Optional context toggles (if D4 approved) phrased plainly, e.g. walking-heavy, cold weather, modest coverage, elevated finish. These are inputs to the deterministic rule layer, not stored on the look or items.
- No weather API, no location, no date picker in Phase 4.

### 4.3 Suggestions

- Up to three suggestion cards, each showing:
  - a compact outfit preview using existing mannequin/photo components,
  - the owned pieces with category/ID/name,
  - one or two short factual reasons grounded in metadata and occasion constraints,
  - complete/partial status; partials follow §5.4 and name what is missing (e.g. “Missing: shoes”),
  - a quiet read-only label.
- Deterministic ordering per §5.3; ties broken by stable item ID. No random button, no usage history, no numeric occasion score in the UI or data model.
- One clear primary handoff (**Open in Lookbook studio** per D6 and §5.5) and Close. Saving/assigning remains an explicit later action.
- If the owned wardrobe cannot form even a meaningful partial per §5.4, show an honest empty state explaining what kinds of owned pieces would help — no padding with weak pairings.

### 4.4 Occasion character mapping

A small, reviewable rule table in the Phase 4 helper (not item data, not storage) would map each preset/free-text hint to neutral preferences over existing metadata — for example:

- **Work**: polished/classic/structured styles, tops + bottoms or dress, outerwear when context is cold, comfortable closed shoes.
- **Wedding guest**: Indian/Western dresses, skirts or elevated separates, accessories/shoes preferred; avoid loungewear/sporty cues.
- **Date night / Dinner / Party**: dresses, skirts, elevated tops, accessories; evening cues where metadata supports them.
- **Brunch / Everyday**: relaxed to smart-casual combinations, comfort and walking balance.
- **Festival**: comfortable walking/comfort, layered pieces, movement-friendly.
- **Travel**: comfort and walking priority, practical layers, closed shoes.
- **Loungewear**: soft/relaxed/knit/comfort cues.
- Free text: normalised and matched conservatively against the same keywords/metadata; no claim of understanding beyond explicit cues.

Exact mapping, tiers, cues and fallbacks must be included in the implementation review patch and tested against fixtures. The mapping must never fabricate a reason when the pieces carry no supporting cue.

---

## 5. Proposed architecture, composition and contracts

### 5.1 New pure helper

Proposed `src/lib/occasionStylist.ts` (name TBD):

- Input: occasion string, owned wardrobe items, optional context toggles, current style preferences (`state.preferences`), and existing helpers only.
- Output: immutable deterministic result with `occasion`, `suggestions[]` (pieces, completeness, missing, reasons) and an empty/partial reason where applicable.
- Filters with `isOwned` internally, so wishlist pieces cannot leak in even if called with the full wardrobe array.
- Does not mutate inputs, read storage, call network or use React/DOM.
- Does not add fields to `WardrobeItem`, `SavedLook`, `DaySelections`, `AppState` or storage.

### 5.2 Exact reuse contract (D8)

**Single styling engine.** The helper will not define a third colour model, pair score, weighting formula or hidden numeric ranking. It uses:

- `isOwned` from `src/lib/ownership.ts`.
- Existing category/style/season/material/colour metadata from `src/data/categories.ts`, `src/data/materials.ts`, `src/data/colourGroups.ts`.
- Existing occasion vocabulary and normalisation from `src/data/occasions.ts`.
- **Unchanged `evaluateOutfit`** from `src/lib/outfit.ts` as the sole source of colour harmony, existing pairing/evaluation metrics, completeness and warnings. Candidate selections are converted to a one-role `DaySelections` object and passed to `evaluateOutfit` with `state.preferences` and a context-only `TripDay` adapter derived solely from the occasion brief:
  - no invented date, location, places or activities; the adapter supplies only neutral empty fields (`id: 'occasion-context'`, `dayNumber: 0`, `date/title/destination/note: ''`, `places/activities: []`, `weather` with null low/high and empty condition/note), so `evaluateOutfit` uses its existing neutral fallbacks;
  - occasion/context preferences are applied outside `evaluateOutfit` through the transparent table below and never injected into day text or weather;
  - no evaluation metrics or score thresholds are modified or bypassed.

> **Contract deviation — Option B, approved at design-level review.** The earlier draft said normalised occasion text and selected context labels would populate the adapter's title/activities. The binding approval condition required the context-only `TripDay` adapter to satisfy the real type "without inventing dates, weather, locations or activities." Implementation follows that condition: the adapter remains neutral/empty (Option B), and all occasion/context matching happens exclusively in the separate lexicographic tuple. Rationale: injecting synthetic occasion/context terms into day fields would manufacture unused itinerary context, could trigger `evaluateOutfit`'s hidden text-regex activity/style heuristics, and would duplicate or obscure the explicit occasion table. Leaving the day adapter empty keeps one transparent source for occasion preferences while still using the unchanged evaluator for colour, comfort/walking metrics, style, score and completeness; day-context heuristics remain reserved for real Day Planner days. Option B was explicitly approved on design review; source-level sign-off remains pending.
>
> **Documented ordering refinement.** `traitMatches` is the net count of documented positive style/material cues minus documented discouraged style cues, replacing the earlier "positive cue count" wording. It is still an unweighted integer in the lexicographic tuple, not a composite score.

**Occasion preferences are separate, transparent, non-numeric inputs to candidate ordering.** A small reviewable table maps each preset/free-text cue to:

- preferred base shapes/categories in a fixed ordinal tier (preferred → accepted → discouraged),
- positive metadata cues against existing fields only (style tokens for non-modesty occasion preferences, categories, materials, explicit comfort/walking metadata, warmth bands, season; modesty cues come only from explicit coverage words in saved name/notes and are never inferred from generic style labels),
- explicit brief constraints only when the user selected a context toggle (e.g. walking comfort, cold-weather warmth, modest coverage).

No weights are multiplied into the outfit score, no new item attribute is inferred into storage, and no occasion score is persisted or shown. Occasion matching only creates the lexicographic ordering tuple in §5.3; the existing `evaluateOutfit` score is one component of that tuple and is never changed. Exact cue-to-metadata mappings and fallbacks must ship in the implementation review patch with fixture tests covering every preset and free-text fallback.

Existing evaluators and helpers (`outfit.ts`, `stylist.ts`, `wishlist.ts`, `lookbook.ts`, `lookAssignments.ts`) remain untouched.

### 5.3 Composition algorithm

**Pools and bounded search.**

1. Filter to owned pieces with `isOwned`; group by selection category.
2. Within each selection category, rank items using a transparent item-fit tuple (explicit brief-constraint misses ascending, occasion category/style tier ascending, documented positive cue matches descending, stable item ID ascending). Keep a bounded pool per slot (proposed: top four items per category, or all when fewer). The cap and rules must be tested; no random selection.
3. Construct only coherent base shapes using the same category groups as `outfit.ts`:
   - **Dress base:** one item from `Indian dresses` or `Western dresses`, never both.
   - **Separates base:** one `Tops` item plus one `Bottoms` or `Skirts` item. A `Sweaters & knitwear` item is an optional layer, never a substitute for the `Tops` slot (matching existing completeness).
   - Optional supports: at most one knitwear layer, one outerwear, one accessory and one shoes item. No duplicate item IDs across slots.
4. **Reject incoherent/duplicate combinations before evaluation:** no two dresses; no dress combined with a top, bottom or skirt; no duplicate piece; no same item in two categories; canonical base key is either `dress:<id>` or `separates:<topId>|<bottomId>`.
5. For every base, combine with each shoes candidate in the shoes pool and evaluate with unchanged `evaluateOutfit`. Keep the best complete base+shoes candidate per base under the ordering tuple below. Then consider optional knitwear, outerwear and accessories in that fixed order; add an optional piece only when it strictly improves the ordering tuple over omission (ties keep the simpler look). Re-evaluate the final selection with `evaluateOutfit`.
6. Deduplicate by canonical full configuration signature (sorted selection-category + item-ID pairs), then select **up to three** final complete looks with **distinct base keys** so the three suggestions differ in base silhouette rather than only swapping shoes or an accessory. Fewer than three valid bases returns fewer suggestions.

**Ranking tuple (lexicographic; no weighted sum).** Lower/earlier is better:

1. `constraintMisses` — count of explicit selected brief constraints (only those the user chose, e.g. walking comfort, cold warmth, modest coverage) not met by the look. Zero misses is preferred.
2. `categoryTier` — ordinal fit of the base shape against the occasion table (preferred/accepted/discouraged); never a number shown to the user.
3. `traitMatches` — net count of documented metadata cues matched (positive style/material cues minus documented discouraged style cues). Ties are not broken by fabricated signals.
4. Existing `evaluateOutfit` score descending — uses the existing colour/weather/comfort/walking/activity/style metrics unchanged, including the user's saved style preferences.
5. Canonical combination signature ascending (stable ID tie-break only as the final tie-break).

This means ranking is driven by occasion fit and the existing evaluator, with stable IDs only resolving exact ties.

### 5.4 Completeness and partial rules

**Completeness authority.** Complete has exactly the existing `evaluateOutfit` meaning:

- `hasDress || (hasTop && hasBottom)`, where
  - `hasDress` is an `Indian dresses` or `Western dresses` piece,
  - `hasTop` is a `Tops` piece,
  - `hasBottom` is a `Bottoms` or `Skirts` piece,
- **and** `hasShoes` (a `Shoes` piece).

Knitwear, outerwear and accessories are optional and never make an incomplete base complete. The helper must obtain `complete` from `evaluateOutfit(...).evaluation.complete` for complete candidates (no parallel completeness parser), and a parity test must compare helper completeness with `evaluateOutfit` for every generated complete candidate. `outfitCompletion` remains untouched.

**Partial suggestions.** Only when zero complete looks can be generated from the owned wardrobe:

- Allowed partials must be structurally coherent (same exclusions as §5.3) and missing **exactly one** required completion group:
  1. a valid dress or top+bottom/skirt base with shoes missing → missing `shoes`;
  2. a top plus shoes with no bottom/skirt → missing `a bottom or skirt`;
  3. a bottom/skirt plus shoes with no top → missing `a top`.
- Not allowed: a piece alone missing both a base counterpart and shoes; shoes/outerwear/accessory alone; dress + separates; two dresses.
- At most **one** partial is returned, ranked by the same tuple, and it must be explicitly flagged `complete: false` and labelled **Partial look** with the missing category named plainly in the UI. It is never counted as one of the three complete suggestions and never labelled “Complete look”. If no allowed partial exists, return the honest empty state.

### 5.5 Studio handoff contract (D6)

Handoff uses the existing Lookbook studio draft state only; no second draft store, hook, localStorage/sessionStorage key or persistence path is introduced.

1. **Revalidate at click.** Re-check that every suggestion item ID still exists in current `state.wardrobe` and still satisfies `isOwned`. If any piece disappeared or changed ownership, abort the handoff, keep the modal open and report that the suggestion is no longer available; write nothing.
2. **Never silently overwrite an existing draft.** Reuse the Lookbook's existing unsaved-draft guard and its explicit confirm pattern before touching studio state:
   - If `hasUnsavedChanges` is false, proceed directly.
   - If an unsaved new draft or unsaved edit to a saved look exists, keep the current studio state untouched, show the existing draft-guard confirmation explaining that opening the suggestion will discard current unsaved changes, and default to Cancel/Escape. Cancel returns to the occasion preview with the studio draft unchanged. Only explicit confirmation discards the existing draft and proceeds.
   - The modal remains open until the outcome is resolved; Cancel must not clear or alter the existing studio draft or close it.
3. **Populate an unsaved new draft.** On proceed, set the existing studio state to a new unsaved look:
   - `editingLookId = null`, so saving creates a new look rather than editing an existing one;
   - `picks` = a shallow copy of the suggestion's category → item ID map (no shared mutation of helper output);
   - `name = ''`, `notes = ''`, `draftCollectionId = null`, `draftFavourite = false` (lookbook defaults; the user may edit them before saving);
   - `draftOccasions = [normalizeOccasion(occasion)]` when non-empty, so the chosen occasion is an editable draft tag only;
   - clear transient input/collection-editor state, set `activeCategory` to the first populated category, open the existing studio composer and use its existing focus behavior.
4. **No write occurs.** The handoff does not call `createLook`, `updateLook`, `deleteLook`, `assignLook`, `setSelection`, storage or network. The look exists only as React draft state until the user explicitly presses the existing Save/Update/Save & assign action. Opening, changing or closing the occasion modal, including Cancel/Dismiss, also writes nothing.

### 5.6 Integration point

- Lookbook page gets a small entry action, modal state and handoff handler only. Existing tokens, modal and mannequin/photo components are reused.
- No routing, navigation, Day Planner, Wardrobe, Wishlist or Insights changes in Phase 4 unless the reviewer explicitly expands scope.

---

## 6. Accessibility, responsive and quality expectations

- One modal/sheet with existing focus trap/Escape/focus return; focus visible on every control.
- Selection chips expose pressed state; suggestion list has clear headings and visible text for every piece, status and reason; mannequin/photo images have accessible names.
- No reliance on colour or imagery alone; reasons and missing-piece notes are text.
- No required animation; any transitions respect reduced-motion.
- Layouts checked at 390, 768 and 1440 px with no horizontal overflow.
- Zero console errors and **zero network requests or storage/data writes** from opening, changing or closing the modal. The explicit studio handoff is also verified as local-only: it may update existing React studio draft state but triggers no network request, storage write, `createLook`/`updateLook`/assign call or automatic save.
- Pure helper unit tests: ownership exclusion, determinism, ordering, category-combination coherence, duplicate prevention, completeness parity with `evaluateOutfit`, allowed/forbidden partial cases, no mutation, presets + free-text normalisation, metadata-grounded reasons and no fabricated reasons.
- Existing tests, `npx tsc --noEmit` and `npm run build` remain green. Browser QA must use throwaway/isolated state or read-only checks, never the live Neon state.

---

## 7. Files expected to change (only after scope approval)

| File | Expected change |
| --- | --- |
| `docs/phase-4-occasion-styling.md` | This scope document. |
| `src/lib/occasionStylist.ts` *(new, proposed)* | Pure deterministic occasion composition and reason helpers. |
| `src/components/OccasionStylingModal.tsx` *(new, proposed)* | Read-only suggestion preview with explicit handoff. |
| `src/pages/LooksPage.tsx` | Surgical entry action + modal state; preserve all existing Lookbook behaviour. |
| `tests/occasionStylist.test.mjs` *(new, proposed)* | Helper and invariant tests. |
| `src/styles.css` | Append-only Phase 4 styles; preserve pre-existing and Phase 2/3 hunks. |

No expected changes to `src/types.ts`, `src/lib/outfit.ts`, `src/lib/stylist.ts`, `src/lib/wishlist.ts`, `src/lib/lookbook.ts`, `src/data/occasions.ts`, `src/pages/DayPlannerPage.tsx`, `src/pages/WardrobePage.tsx`, storage, server or Phase 2/3 files. If a shared scoring extraction proves necessary, it must be scoped and reviewed separately before touching existing Phase 1–3 evaluator files.

---

## 8. Regression risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Occasion suggestions duplicate or drift from existing styling rules | High | Reuse metadata helpers and the unchanged `evaluateOutfit`; use only the lexicographic ordering tuple, no separate hidden score; test completeness parity and fixture rankings. |
| Wishlist pieces leak into suggestions | High | Filter with `isOwned` inside helper; pass full wardrobe in tests and assert exclusion. |
| Feature collapses into a Lookbook filter | High | Require composed suggestions from owned wardrobe, working with zero saved looks; preview shows outfit, reasons and completeness. |
| Rule mapping produces judgemental or fabricated copy | High | Neutral wording only; reasons derived from matched metadata cues; fallback omits reason rather than inventing one. |
| Changes churn Phase 1–3 Lookbook/Day Planner/Insights | High | Surgical Lookbook integration only, append-only CSS, no changes to existing tags/filter/assignment/scoring paths; inspect diff before review. |
| Metadata is sparse or legacy | Medium | Honest partial/empty states, inference via existing helpers, no penalty presented as fault, no metadata migration. |
| Modal causes writes or network calls | High | Pure helper + local preview; explicit handoff only; verify no write/network in tests and browser QA. |
| Mobile layout overflows with multiple piece chips | Medium | Existing modal patterns, wrapping chips/thumbnails, QA at 390/768/1440. |

---

## 9. Approval status

- [x] Discovery report reviewed.
- [x] Conditional approval given; D1–D8 accepted with the three requested refinements and local-only handoff safeguard.
- [x] Refinements incorporated in §5.2–§5.5 and §6 (exact reuse contract, composition/ranking algorithm, completeness/partial rules, unsaved-draft handoff contract, zero-network scope).
- [x] Revised scope approved for implementation.
- [x] Design-level review approved, including explicit approval of the §5.2 Option B adapter deviation.
- [ ] Source-level review and independent staging-boundary verification.
- [ ] Separate staging and commit approval.

**Current gate:** design-level approval recorded; source review, staging-boundary verification and commit approval remain outstanding. Nothing is staged or committed. Phase 2 and Phase 3 working-tree changes remain separate, unmodified and unstaged.
