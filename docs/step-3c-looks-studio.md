# Step 3c — Looks Studio: Create & Assign Looks UX

> Status: **D-1–D-10 APPROVED 2026-12-03. TRACK 0 SIGNED OFF (`5c5eb4f`). PHASE 1 SIGNED OFF (`2425768`). PHASE 2 SIGNED OFF (`7ffb634`, `2ae8037`). PHASES 3–4 NOT AUTHORISED.** This is a retrofit plan: the Looks Studio shipped at `b587c2f` without an approved scope, so this document supplies the missing review and scope before any further looks-page work.
> Approvals: D-1–D-4 with Phase 2 conditions; D-5–D-10 as recommended, each with the nuance recorded in §7. Decision approval is **not** implementation authority: each of the four phases needs its own explicit authorisation (§9.1). Phases 1 and 2 are signed off; Phases 3–4 remain unauthorised.
> Track 0 shipped as `5c5eb4f`: the two draft-loss paths plus the same-class "edit another look" path. Conditional sign-off passed all four follow-up checks — refresh, repeated modal cancels, keyboard/focus, and unchanged card assignment. Evidence in §9.
> Parent roadmap: `docs/ux-roadmap.md` · Frozen audit: `docs/app-ux-audit.md` (predates this page)
> Baseline: Looks Studio at `b587c2f`, on top of the Neon persistence migration (`bd587c2f`, `8ebdc2e`) and the Step 3 Phase 1 reorder (`d96ca99`).

---

## 1. Objective

Make the Create & assign looks page feel like one coherent lookbook workflow instead of a builder stacked on top of a results grid.

The page already has the right ingredients: a piece-by-piece studio, search, ownership and favourites filters, a saved lookbook, and a day assignment modal that reaches every trip. The problems are the ones the Day Planner review taught us to look for:

1. **The returning job is buried.** With saved looks, the page still leads with an empty studio; the lookbook starts below a full screen of builder chrome.
2. **Assignment is a blind, destructive replace.** It wipes a day's role, shows one small warning line, offers no preview, no confirmation and no undo.
3. **Assignment history is guessed, not remembered.** "Assigned" pills are recomputed by comparing picks to day selections, so editing a look erases its own history.
4. **The workspace is split.** Two identical category navigators, a collage far from the grid on mobile, and sub-44px targets.

This step changes the page's hierarchy, its assignment decision model, and its continuity. It does **not** add a new styling engine, a new top-level destination, or a new persistence model beyond one optional, guarded field.

---

## 2. Guiding principle

> **A saved look is a promise about a day. Composing it should be effortless; assigning it should be an informed decision; the lookbook should remember its promises.**

In practice:

1. **Current state leads.** With saved looks, the lookbook is the first thing on the page — the mirror of Step 3's "current look first". The studio follows, and leads only when the lookbook is empty.
2. **One control per job.** The canvas slots become the only category navigator; the duplicate picker tab row goes away.
3. **Assignment is a decision, not a click.** Replacing a day's look shows what changes, what stays, and whether the look suits that day before anything is written. Fit is guidance: a thin-for-the-weather look stays assignable.
4. **History is stored, not inferred.** Assignment records persist, so editing a look never erases where it has been worn.
5. **The studio advises, never blocks.** Completeness and mixing notes reuse the day engine's existing rules. Save is always allowed; a one-piece look is a legitimate draft.
6. **Editorial calm stays.** No new persistent chrome, no counters on the cards at rest, serif display type and warm palette untouched.

---

## 3. Baseline & governance

Recorded so the roadmap can be reconciled; none of it is reopened by this plan.

- **The page shipped ahead of the planning gate.** `b587c2f` added `/looks`, the studio, the lookbook and `AssignLookModal` in one commit. The delivery process in `docs/ux-roadmap.md` §3 requires an approved scope first. This document is the retrofit.
- **Navigation drifted from the roadmap.** The nav is now Trip / Looks / Wardrobe; the Looks tab replaced Outfits and the `/calendar` route no longer exists in `src/App.tsx`. The roadmap still describes Trip / Wardrobe / Outfits as the three destinations. The guardrail holds — there are still three — but the roadmap text is stale.
- **Persistence moved to Neon Postgres.** `8ebdc2e` and `bd587c2f` moved wardrobe storage behind `/api` with IndexedDB caching. The roadmap's "local-first, no backend" non-goal is now factually out of date. This plan works within the shipped storage model and does not depend on either direction being final.
- **Roadmap status lags the repo.** The roadmap says Step 3 implementation has not started, while `d96ca99` (look-first reorder) and a Step 3 Phase 1 review pack are already in the tree.
- **The frozen audit predates the page.** `docs/app-ux-audit.md` does not describe the Looks Studio, the current nav, or Neon persistence. Per its own rule it stays unedited; a refresh is a separate, deliberate decision.

---

## 4. Findings

Fourteen findings, grouped into four experience changes. Severity uses the review scale.

| ID | Finding | Severity |
| --- | --- | --- |
| L-01 | Studio-first order buries the lookbook; the returning job (assign or edit a saved look) starts below a full screen of builder | **High** |
| L-02 | Two identical category navigators: the canvas slot strip and the picker tab row both list all nine categories and both set the active one | Medium |
| L-03 | Silent draft loss on two paths: "New look" mid-edit discards changes with no confirm; "Save & assign" resets the studio before the modal resolves, so cancelling ends the editing session | **High** |
| L-04 | Assignment is a blind, destructive replace: `applyLook` clears every slot of the role, the only warning is one small status line, and there is no preview, no changed-slot list, no fit signal, no confirm step and no undo | **High** |
| L-05 | Assignment history is inferred by exact picks equality, so editing a look erases its pills while the day still wears the old outfit; no un-assign or re-sync affordance exists | **High** |
| L-06 | Mobile workspace is split by a full card: collage and grid are separated at ≤980 px, and picking a piece gives no visible confirmation without a long scroll | Medium-high |
| L-07 | Nested scroll: the picker grid is capped at 520 px with internal scroll inside the page scroll; canvas and grid heights are unrelated | Low-medium |
| L-08 | Sub-44px targets: slot pills (~26 px), picker tabs (~29 px) and collage remove buttons (24 px); the ≤640 px bump covers `.icon-button` and `.filter-chip` but none of the looks-specific classes | Medium |
| L-09 | Incomplete keyboard semantics: the category tablist has no `aria-controls` or arrow keys; the day radiogroup is not arrow-key navigable | Medium |
| L-10 | No announcement when pieces are added or removed in the studio; the toast fires only on save | Low-medium |
| L-11 | Completeness is invisible: the engine's complete rule and its mixing warnings exist but neither the studio nor the cards show anything beyond a piece count | Medium |
| L-12 | Wishlist pieces enter days silently: the studio notes the count while drafting, but the modal and saved cards say nothing | Medium |
| L-13 | Naming, duplicates and copy polish: auto-name `Look ${length + 1}` collides after deletions; identical picks save repeatedly with no signal; the picker empty state always blames "your current filter"; saved collages omit the category label the studio shows | Low |
| L-14 | The model is one-way: a beautifully styled day cannot be captured into the lookbook | Medium |

### Evidence notes

- **L-01.** In `LooksPage`, the studio `section` renders before `looks-saved-section`. At 390 px the canvas card (two form fields, collage, slot strip, actions) plus the picker card (two pill rows, toolbar, 520 px-capped grid) precede the "Saved looks" heading — roughly 1,600–2,000 px of content. The exact figure is to be confirmed in the Phase 1 visual pass; the structure alone is the finding.
- **L-03.** `startNewLook` calls `resetStudio()` unconditionally. `handleSaveAndAssign` persists, opens the modal and calls `resetStudio()` immediately — cancelling the modal leaves a blank studio and drops `editingLookId`. **Resolved by Track 0, 2026-12-03.**
- **L-04.** `applyLook` deletes the role from every existing category, then writes the look's picks — including clearing slots the look leaves empty. Assigning a 3-piece look over a 6-slot day removes three pieces, and the modal never says so. This contradicts the Step 3 decision model approved on 2026-11-30: changed slots, retained pieces, current-vs-suggested score, better/worse, nothing replaced without an explicit preview. This plan keeps the preview and the explicit confirm, but replaces the numeric delta with a day-fit note (D-4).
- **L-05.** `getAssignedDayLabels` recomputes equality per render, including empty categories. The delete dialog's copy ("days you already assigned it to will keep their current outfits") is accurate — assignment is a snapshot copy — but the card gives no persistent hint of the relationship.
- **L-08.** `.looks-slot-pill` is 5px/10px padding at 12px text (~26 px tall); `.looks-category-tab` 7px/12px (~29 px); `.looks-piece-remove` is 24×24. The ≤640 px `min-height: var(--touch-target)` bump at `styles.css` ~6275 covers `.filter-chip`, `.search-field`, `.button-small`, the sort select and `.icon-button` — no looks-specific selector appears.

---

## 5. Scope

| Included | Deferred / excluded |
| --- | --- |
| **Track 0 (separate, ships first):** draft-loss correctness — guards on "New look" and "Cancel edit"; a cancelled assign keeps the studio draft | Drag-and-drop collage reordering |
| Lookbook-first page order with the studio leading only when empty | Multi-day or bulk assignment |
| One category navigator (slots), picker heading names the active slot | Automatic day re-sync after editing a look (D-3 option C, backlog) |
| Assign modal before/after preview: changed slots, retained pieces, wishlist count, completeness, day-fit note (D-4) | Outfit calendar restoration |
| Explicit replace confirmation and one-level inline undo | New scoring engine (reuses `evaluateOutfit` as-is) |
| Stored assignment records with wearing/edited-since card states | Provenance machinery beyond one record per look/day/role |
| Save-to-lookbook capture from the Day Planner look board | Season/warmth filters in the studio picker |
| Studio completeness and mixing advisories from existing rules | Generative AI, sharing, export |
| Mobile sticky draft strip; sticky desktop picker; single scroll context | Dark mode, offline/error handling (Step 6) |
| 44px targets, tab/radio keyboard semantics, pick announcements | Wardrobe batch tools (Step 4) |
| Naming, duplicate hint, empty-state and caption copy fixes | B-01, B-02, B-03 beyond the optional lazy-route item |
| Optional: lazy-load the `/looks` route (a down-payment on B-03's split option) | |

No new dependency is expected. Storage gains one optional, guarded field (§6, E2); no version bump is required, following the `looks?` / `removedItemIds?` optional-field precedent.

---

## 6. Experience changes

### E1 — Lookbook-first hierarchy & an honest studio

**Findings addressed:** L-01, L-02, L-03.

**What changes.**

- With one or more saved looks, the lookbook section renders first; the studio follows it. With none, the studio leads and a quiet "your saved looks will gather here" empty state takes the lookbook's place — the same state-copy pattern the calendar and trip pages use.
- The page header keeps "Create & assign looks" and the "New look" action. "New look" scrolls to the studio and focuses the name field, as it does today.
- The canvas slot strip becomes the **only** category navigator. The picker tab row is removed; the picker card's heading names the active slot ("Tops · pick one", "Shoes · pick one") with the match count beneath, so the picker never loses its sense of place.
- Draft integrity is a prerequisite, not part of this change: the "New look" / "Cancel edit" guards and the survive-cancelled-assign behaviour are fixed in **Track 0** (§9) and ship before Phase 1. E1 assumes they exist and does not re-specify them.

**Desktop shape (with saved looks):**

```
Create & assign looks                                 [＋ New look]
────────────────────────────────────────────────────────────────
YOUR LOOKBOOK   Saved looks (4)
┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐
│ look card   │ │ look card   │ │ look card   │ │ look card   │
│ assign-first│ │             │ │             │ │             │
└────────────┘ └────────────┘ └────────────┘ └────────────┘

────────────────────────────────────────────────────────────────
LOOK STUDIO   Compose a look
┌ Compose a look ────────────────┐ ┌ Tops · pick one ────────────┐
│ name / styling note            │ │ [search] Owned Wish ★      │
│ ┌ collage ┐                    │ │                              │
│ └─────────┘                    │ │  grid, sticky, viewport-     │
│ ◉ Tops ✓ ◉ Indian ✓ ○ Shoes    │ │  capped (one scroll context)│
│ Missing shoes · 1 wishlist     │ │                              │
│ [Save] [Save & assign] [Clear] │ └─────────────────────────────┘
```

### E2 — Assignment as a previewed, remembered decision

**Findings addressed:** L-04, L-05, L-12, L-14.

**What changes.**

The assign modal becomes the Step 3 decision model, applied to looks — with one deliberate departure: no numeric score delta (D-4).

- **Before/after panel.** Selecting a day shows the current role look and the incoming look side by side — small collages, plus the changed-slot list: "Replaces 4 planned pieces · keeps 2 · clears 1" (the cleared count is the honesty the current modal lacks). A wishlist line reads "1 wishlist piece included"; an incomplete incoming look reads "Missing shoes".
- **Day-fit note (D-4).** The incoming picks are evaluated against the same day with the existing `evaluateOutfit`; the modal states the fit in words — "Suits 9° and light rain" or "Thin for 9° and rain" — never as a numeric delta or a better/worse ranking. Incomplete looks carry "Missing shoes"; missing weather falls back to the completeness and replacement summary. Assignment is never blocked by fit; the note is guidance, not a gate.
- **Stateful confirm.** The action button names the consequence: "Assign to Day 3" for an empty role, "Replace primary look on Day 3" when pieces exist. Replacing requires this explicit labelled action; there is no separate wizard step.
- **One-level undo.** After a replace, a slim inline strip on the page — "Replaced Day 3 primary with 'Lakeside Linen & Knit'. Undo" — restores the exact prior role selections and removes the record. Single level, following the Step 3 clear-look precedence rules: invalidated by any later selection change on that day/role, another assignment, or leaving `/looks`. The house precedent is Step 2b's inline undo row, not a toast action (the toast is text-only).
- **Stored records.** Assignment state gains an optional array, validated like `looks`:

  ```ts
  interface LookAssignment {
    id: string
    lookId: string
    dayId: string
    role: SelectionRole
    assignedAt: string
  }
  ```

  One record per (day, role) — a day's role can only wear one look — upserted on assignment. Records are metadata only: day selections remain the single source of truth, a record never rewrites a day, and deleting a look removes its records. The saved card derives the D-3 states: record + equality → "Wearing now · Day 3 primary" (sage); record + inequality → "Last worn Day 3 · assigned 2 Dec" (muted, links to the day), with "Edited since — Day 3 still wears the earlier version." `getAssignedDayLabels` is retired.
  A new context method `assignLook(dayId, role, picks, lookId)` writes the role and its record atomically and returns the prior role picks and record for undo, so there is exactly one write path.
- **Capture, the other direction.** Each look card on the Day Planner gains a quiet "Save to lookbook" action. It calls `createLook` from the day's current role selections, defaulting the name to "Day 3 · Almora", with the guard: if a look with identical picks exists, notify "Already in your lookbook as 'X'" and create nothing. Never auto-overwrite.

**Modal shape:**

```
┌ Assign “Lakeside Linen & Knit” ──────────────────────────┐
│ Trip [Uttarakhand ▾]      Assign as ( Primary | Backup ) │
│ ┌ Days ──────────────────┐ ┌ Day 3 preview ──────────────┐ │
│ │ ◉ Day 3 · Almora  9°  │ │  CURRENT      INCOMING      │ │
│ │ ○ Day 4 · Kausani     │ │  [thumbs]     [thumbs]      │ │
│ │ ○ Day 5 · Bhimtal     │ │  Suits 9° and light rain    │ │
│ │ …                      │ │  Replaces 4 · keeps 2       │ │
│ └────────────────────────┘ │  1 wishlist piece           │ │
│                            └─────────────────────────────┘ │
│ [Open Day 3]              [Cancel] [Replace primary look] │
└──────────────────────────────────────────────────────────┘
```

### E3 — One continuous workspace

**Findings addressed:** L-06, L-07, L-08, L-09, L-10.

**What changes.**

- **Desktop.** The picker card is `position: sticky` beside the canvas, its grid height viewport-capped (`min(52vh, 640px)`), so the page owns the scroll and the double-scroll feeling disappears. The collage is always reachable in one glance.
- **Mobile (≤980 px).** A compact sticky draft strip sits above the grid: slot pills with piece thumbnails, filled slots check-marked, always visible while the grid scrolls — the Step 2 "selected pieces always visible" precedent applied here. The strip respects the bottom navigation offset.
- **Targets.** Slot pills, picker-heading controls and collage remove buttons reach a 44px hit area on touch (visual size may stay smaller with padding; remove buttons keep a 24px glyph inside a 44px target).
- **Keyboard.** With tabs gone (E1), the remaining navigator is the slot group and the day radiogroup: both gain roving arrow-key movement and correct `aria-controls`/`aria-checked` wiring. Modal focus trapping and restore already work and are preserved.
- **Announcements.** Adding or removing a piece announces politely ("Added Ivory silk top to Tops", "Removed Shoes — Brown ankle boots"), mirroring the Step 2 debounced announcements.

```
390 px
┌──────────────────────────────┐
│ ◉ Tops ✓ │ ○ Knit │ ○ Shoes  │  ← sticky draft strip (44px)
├──────────────────────────────┤
│ [grid of matching pieces…]   │
```

### E4 — Quiet guidance & polish

**Findings addressed:** L-11, L-13.

**What changes.**

- **Studio status line.** Under the collage, a calm line reuses the engine's existing rules: "Missing shoes" or "Complete look", and the advisory "Dress and separates both selected" when it applies — chips in sage and amber, never a block. Save stays available at every piece count; a one-piece look is a draft, not an error.
- **Card status.** Each saved card gains the same completeness chip and a wishlist count ("1 wishlist piece") when relevant. No scores on cards — scores belong to days.
- **Naming.** An untitled save becomes "Untitled look", then "Untitled look 2", never a colliding number. The notes field grows into a two-row textarea.
- **Duplicate hint.** On save, if another look has identical picks, a neutral `ConfirmDialog`: "Same pieces as 'Winter Café Layers'. Save as a separate look?" — Save anyway / Cancel.
- **Copy fixes.** The picker empty state distinguishes "No tops in your wardrobe yet" (with a link to the wardrobe) from "No tops match your filters". Saved collages regain the category label the studio shows. ID chips stay — they are a deliberate, searchable design — toned consistently.

---

## 7. Decision review

The four assignment decisions are reviewed in full; the remaining six are compact. Each recommendation states what it costs and what it forecloses.

**Approval semantics.** All ten decisions are closed. Track 0 is signed off. D-1–D-4 gate Phase 2 (assignment); D-5 and D-7 gate Phase 1 (hierarchy); D-9 also sits in Phase 2; D-6, D-8 and D-10 gate Phase 4. No phase is authorised until it is approved individually in §9.1.

### D-1 — Assignment records and persistence

**Question.** Should "which look was assigned to which day" be stored, and where?

**Recommendation.** Store it as one optional array on `AppState`, validated exactly like `looks`:

```ts
interface LookAssignment {
  id: string
  lookId: string
  dayId: string
  role: SelectionRole
  assignedAt: string
}
// state.lookAssignments?: LookAssignment[]
```

One record per (day, role) — a day's role can only wear one look — upserted on assignment. Records are metadata only: day selections remain the single source of truth, a record never rewrites a day.

**Why.** Equality inference is fragile by construction: `getAssignedDayLabels` compares picks to selections including empty categories, so any edit to the look erases its history while the day keeps wearing the old outfit. Storing the relationship is the only way to answer "where has this look been?" honestly.

**Implementation notes (these decide whether the feature works at all).**

- `normalizeState` reconstructs `AppState` key by key. A new field that is not added there is **silently dropped on every load** — this is the single highest-risk detail in the step.
- No version bump: the field is optional; absent means "no records", following the `looks?` / `removedItemIds?` precedent.
- Pruning at the existing write points: `deleteLook` removes its records; `deleteTrip` removes its days' records; `updateTrip` removes records for day IDs dropped by a shorter date range. Read paths also ignore records whose look or day no longer resolves, as a cheap defensive layer.
- Synchronisation: the field rides the existing save pipeline (`queueStateSave`, server subscription, conflict flush), so it follows the same last-write-wins semantics as selections today. No new conflict model.
- Failure handling: a failed save is already surfaced by the save indicator; records need no separate error UI.

**Alternatives.** (a) Keep inference — zero cost, history silently erases on edit, the exact bug this step exists to remove. (b) Derive history from selections only — impossible once a day is edited, and it cannot distinguish "assigned" from "happens to match". **Cost:** one optional field, one context method, one validator block, three prune sites.

### D-2 — Assignment preview and undo behaviour

**Question.** What must the user see before a role is replaced, and how is a replace reversed?

**Recommendation.** One modal, one confirmation, one undo level.

- **Preview.** Selecting a day shows current vs incoming collages plus the exact change summary: "Replaces 4 planned pieces · keeps 2 · clears 1". The *clears* count is the honesty the current modal lacks — a three-piece look over a six-slot role removes three pieces, and nothing says so today. Wishlist pieces add "1 wishlist piece included"; an incomplete incoming look adds "Missing shoes".
- **Confirm.** The action button names the consequence: "Assign to Day 3" for an empty role; "Replace primary look on Day 3" when pieces exist. No second wizard step.
- **Undo.** After a replace, an inline strip on the page: "Replaced Day 3 primary with 'Lakeside Linen & Knit'. Undo". Undo restores the **entire prior role** — because the underlying write is a full-role replace, a per-slot undo would be the wrong granularity. Single level; the house precedent is Step 2b's inline undo row (the toast is text-only and cannot carry an action).
- **Precedence and lifetime.** Invalidated by any later change to that day/role — including one made in another tab, since undo revalidates against current selections before applying — by another assignment, or by leaving `/looks`. Undo returns focus to the strip's trigger, following the Step 2b focus-return pattern.

**Alternatives.** No undo (leaves replaces destructive — rejected). A toast action (no precedent, requires extending the toast primitive — rejected). Per-slot undo (wrong granularity for a whole-role write — rejected). **Cost:** the modal gains a preview panel; one `assignLook` wrapper returns the prior role picks; one strip.

### D-3 — What happens to existing assignments when a look is edited

**Question.** A look is assigned to Day 3, then edited. Do its records survive, change, or disappear?

**Recommendation (A — immutable history).** Records persist untouched. The card derives one of three states from record + equality:

| Record | Day matches the look's picks | Card state |
| --- | --- | --- |
| none | — | no assignment label |
| present | yes | "Wearing now · Day 3 primary" (sage) |
| present | no | "Last worn Day 3 · assigned 2 Dec" (muted, links to the day) |

Microcopy for the edited case: "Edited since — Day 3 still wears the earlier version." If the look is edited *back* to the same picks, equality restores "Wearing now" automatically. No prompt, no silent write into the day.

**Alternatives.**
- (B) Editing invalidates records — history disappears exactly when it is most useful. Rejected.
- (C) Editing prompts "Update 2 assigned days to match?" — genuinely useful for fixing a typo across days, but it is a lookbook-to-days write path with its own preview and undo burden. Defer to a follow-up (backlog candidate B-08) after Track 0 and the phases land.
- (D) Versioned snapshots per assignment — maximum fidelity, disproportionate model and migration cost. Rejected for this step.

**Why A.** The record is the promise; the day is the source of truth. Honest decay beats either silent erasure or silent overwriting.

### D-4 — Whether the score comparison earns its complexity

**Question.** Should the assign modal show the numeric current → incoming score with better/worse, as Step 3's whole-look apply does?

**Recommendation (B — a day-fit note, no numbers).** Replace the numeric delta with one quiet sentence derived from the same evaluation: "Suits 9° and light rain" / "Thin for 9° and rain" — plus the completeness and replacement lines already specified.

**Why this is not the obvious answer.** Step 3 approved numeric current-vs-suggested scoring for the *stylist apply*, where a suggestion competes with the user's look on the same day. This surface is different: a look is composed without a day in mind, so a low score can be correct for another trip, and a second numeric surface re-imports the exact authority problem the Day Planner review flagged (D-03: two panels showing scores, and they can disagree). What actually helps here is fit to *this* day's weather and activities. That is one sentence, not a ranking.

**Cost and reversibility.** Both A and B read the same `evaluateOutfit` metrics, so this is a rendering choice, not an architectural one: if parity is preferred later, A can be reinstated without structural change. Missing weather or a tie falls back to the completeness and replacement summary.

**Alternatives.** (A) Numeric delta with better/worse — parity with Step 3, higher authority risk and cognitive load. (C) Nothing — leanest, but a summer look can be assigned to a cold day with no signal. **Cost:** one sentence; no new engine.

### D-5 to D-10 — Remaining decisions

| # | Decision | Recommendation | Cost of the alternative |
| --- | --- | --- | --- |
| D-5 | Page order with saved looks | **Lookbook first**; studio first only when empty | Studio-first with a collapsible builder keeps the composer one tap closer but repeats the buried-state mistake |
| D-6 | Duplicate detection | **Quiet hint on identical picks** before saving a duplicate | Silent duplicates accumulate with no signal |
| D-7 | Category navigation | **Slots only**; the picker heading carries the active slot | Keeping both rows preserves familiarity at the cost of one redundant control |
| D-8 | Studio filters | **Keep Owned / Wishlist / Favourites** | Season/warmth helps weather-aware composing, but a look is day-agnostic and the chrome grows |
| D-9 | Day-planner capture | **Include** — small, and it closes the loop | Deferring keeps the step tighter but leaves the model one-way |
| D-10 | Lazy-load `/looks` | **Include** (one `React.lazy` route) as a B-03 down-payment | Deferring keeps the change purely visual |

### Approval record — 2026-12-03

| Decision | Call | Conditions attached |
| --- | --- | --- |
| D-1 — records & persistence | Approved | `normalizeState` must round-trip `lookAssignments`; every trip/look/date-range deletion path must prune records; state saved before this field existed must load unchanged (absent = no records) |
| D-2 — preview & undo | Approved | Full-role undo, one level, revalidated before applying; no partial restoration |
| D-3 — editing history | Approved | One shared derivation for "Wearing now" / "Edited since"; no second equality mechanism alongside the one being retired |
| D-4 — score comparison | Approved | Day-fit note in words; no numeric delta; score remains guidance |
| D-5 — page order | Approved | Lookbook primary; studio leads only when the lookbook is empty |
| D-6 — duplicate detection | Approved | Quiet, non-blocking hint; duplicates are always allowed, never blocked |
| D-7 — category navigation | Approved | One row of slots; the picker heading names the active category; no second navigation system |
| D-8 — studio filters | Approved | Keep Owned / Wishlist / Favourites; season and warmth stay in day-specific planning |
| D-9 — day-planner capture | Approved | Include, lightweight; no additional workflow |
| D-10 — lazy loading | Approved | One `React.lazy` route; no new routing architecture and no change to navigation behaviour |

**Authorised:** Track 0 only (`5c5eb4f`, signed off). **Not authorised:** UX Phases 1–4. Each phase is presented for approval in §9.1 and starts only when explicitly authorised.

---

## 8. Responsive & accessibility requirements

- **Widths:** 390, 768, 1000, 1440 px, plus the B-06 intermediate band (~1025–1340) for the sticky picker.
- **Touch:** every interactive target on the page ≥44px on touch, including slot pills, remove buttons and day rows.
- **Keyboard:** slots and day rows operable with arrows and Enter/Space; focus returns to the trigger after modal close and after undo (the Step 2b focus-return pattern).
- **Screen readers:** pick changes and undo state announced politely; the preview panel's changed-slot summary is text, not colour alone; wearing/edited-since states carry text labels, not just pill tints.
- **Sticky behaviour:** the draft strip must not overlap the bottom nav at ≤1024 px; the desktop picker must never stick over the page header.

---

## 9. Delivery plan

Track 0 plus four phases. Each lands with its own commit, visual check at the four widths, and a console-clean pass, per the Step 2/2b QA pattern. Track 0 needs no decision from §7 and may be authorised and shipped on its own; each UX phase closes separately.

**Track 0 — Draft-loss correctness (separate, first). Status: SIGNED OFF 2026-12-03 — `5c5eb4f`.**

Two real bugs, not enhancements:

- "New look" and "Cancel edit" are guarded by the existing `ConfirmDialog` only when there are unsaved changes: "Start a new look? Your changes to 'Lakeside Linen & Knit' aren't saved yet." — Keep editing / Start new look. A pristine studio shows no dialog. "Unsaved changes" means, for an edit, that name, notes or picks differ from the saved look; for a new draft, that any of them is non-empty.
- "Save & assign" preserves the studio's editing state until the modal resolves. Assigning resets the studio with the usual toast. Cancelling keeps the draft with a quiet inline note in the canvas head: "Saved to your lookbook — assign it any time."

One same-class path was found while wiring the guards and is included: opening **Edit** on a different saved look while a dirty draft is open. It now asks "Open 'Second look'? … will discard them." instead of silently replacing the studio.

Implementation notes. All changes are confined to `src/pages/LooksPage.tsx` plus one quiet note style. After persisting in "Save & assign", the studio switches to editing the saved look (so a later Save updates rather than duplicates). The modal resolves on close: an assignment resets the studio only when the flow began there, so a card-initiated assign never clears an unrelated draft; a cancellation restores the note. Focus moves to the name field after a confirmed discard instead of dropping to the document body.

Verified in the running app (HMR against `npm run dev`, console clean):

| Path | Result |
| --- | --- |
| Dirty draft → New look | Dialog shown; Keep editing preserves name + collage |
| Dirty draft → New look → Start new look | Studio cleared |
| Dirty edit → Cancel edit | Dialog shown; Keep editing preserves edits |
| Dirty edit → Cancel edit → Discard changes | Studio cleared, focus on the name field |
| Dirty draft → Edit another card | "Open '…'?" dialog; discard switches looks |
| Save & assign → Cancel | Stays in editing mode, draft intact, note shown |
| Save & assign → Assign | Studio resets, note cleared, day updated |
| Clean studio → New look | No dialog |
| Card-initiated assign with a dirty draft | Draft preserved |

Sign-off checks (2026-12-03, against a live dev instance):

| Check | Result |
| --- | --- |
| Refresh does not introduce draft state | Pristine studio, no note, no dialog; lookbook intact |
| Repeated open/cancel of the assign modal | Note never resurrected; card-initiated cancels leave it null; a set note stays a single instance; editing clears it for good |
| Keyboard and focus across discard actions | Dialog receives focus on open; Tab/Shift+Tab wrap inside; Escape restores the trigger; confirming lands focus on the name field — verified for new look, cancel edit and edit-another |
| Card-initiated assignment unchanged | Same modal, default day, role group, "Open Day N" link, toast and day pills; an unrelated dirty draft is preserved |

*Regressions:* guards never fire on a pristine studio; Escape or backdrop dismissal keeps the draft; layout and sizing are untouched, so the existing four-width checks stand — re-run at 390/768/1000/1440 during sign-off. Scope is one component file; no design decisions, no storage change, no new dependency.

Post-sign-off note: the live-instance smoke tests added five test looks and four day selections to the seeded trip. The cleanup ran through the UI on 2026-12-03 and the user-visible state is restored: the test looks are gone and Days 1/5/7/9 show no look. The four days keep empty `{tops:{}}` shells (accepted, B-10), and a Day 4 edit of unresolved origin is preserved unchanged. The live state is **not** certified byte-identical to snapshot 32. Full detail: `docs/looks-smoke-test-recovery.md`. Future persistence or destructive smoke tests run against a throwaway database/branch.

**Phase 1 — Hierarchy (E1 + targets). Status: SIGNED OFF 2026-12-03 (`2425768`).** *(gated by D-5, D-7)*
Reorder sections, remove the tab row, wire the picker heading, extend the ≤640 px target bump to looks-specific classes.
*Regressions:* lookbook-first with looks, studio-first empty; nav count badge unchanged; keyboard path through slots; 390/768/1000/1440 clean.

*Evidence (656 px viewport, live app, console clean):* the lookbook renders before the studio and the “Saved looks” heading sits at ~346 px; “New look” scrolls the studio to the top and focuses the name field; no picker tab row remains; the picker heading reads “Tops · pick one — 40 pieces” and follows the slot selection (“Shoes · pick one — 6 pieces”); the collage remove button measures 44×44; the grid is labelled by the heading.

*Sign-off checks (2026-12-03, isolated fixture — no Neon writes):*

| Check | Result |
| --- | --- |
| 390 / 768 / 1000 / 1440 | No horizontal overflow; lookbook heading at 361 / 320 / 243 / 211 px; gutters 15 / 20 / 26 / 48 px; sidebar at 1440, fixed bottom nav at ≤1000 |
| Bottom-nav clearance (scrolled to end) | 44 / 52 / 54 px at 390 / 768 / 1000; no content hidden |
| Empty-lookbook branch | Studio-first at all four widths, empty state present, no tab row — exercised on a local fixture serving the built app against a cloned state with `looks: []`; fixture writes were acknowledged but not persisted |
| Data integrity | Live revision stayed 171; `looks` and `selections` md5 unchanged; all 9 looks preserved in order (the lookbook had grown from 7 to 9 through concurrent activity before the check) |

**Phase 2 — Assignment decision model (E2). Status: SIGNED OFF 2026-12-03 (`7ffb634`, `2ae8037`).** *(gated by D-1–D-4, D-9)*
Preview panel with changed/retained/cleared summary, wishlist and completeness lines, the D-4 day-fit note, stateful confirm, the `assignLook` write path, `lookAssignments` + `normalizeState` and validator support, pruning on look/trip/range changes, the D-3 card states, one-level undo, and day-planner capture.
*Regressions:* assign to an empty role vs a filled one; undo restores the exact prior role; record upsert on re-assign; **records survive reload and a multi-tab round-trip** (the `normalizeState` trap); edited-look state shows "Last worn" not "Wearing now"; editing a look back to its picks restores "Wearing now"; delete look, delete trip and a shrunk date range each prune records; capture never duplicates identical picks; focus returns after modal and undo.

*Fixture QA (in-memory server, no Neon writes):*

| Check | Result |
| --- | --- |
| Legacy load without `lookAssignments` | 9 cards, no pills, clean console; field defaults to `[]` |
| Assign to an empty role | Preview “Adds 1”; confirm “Assign to Day 3”; record written; “Wearing now” |
| Replace | Preview “Adds 1 · Clears 3”, warning “No shoes”, fit “Workable for 18° and partly sunny”; confirm “Replace primary look on Day 3”; undo restores the exact prior selections |
| Edit after assign | “Last worn Day 3 · assigned 3 Dec” + “Edited since” note; editing back restores “Wearing now” |
| Re-assign another look | Record replaced, first card loses its pill; undo restores the prior record |
| Pruning | Delete look removes its record; shrinking a temp trip’s range removes only the dropped day’s record; deleting the temp trip removes the rest |
| Capture | Double-click created one look (guard); second capture showed “Already in your lookbook — Save another look?” with **Keep one** / **Save anyway**; Keep one = no new look, Save anyway = intentional duplicate; day selections unchanged |
| Normalize | Injected duplicate + malformed records: newest kept per day/role, malformed dropped, persisted after the next save |
| Cross-tab undo | B received the assignment over SSE; B cleared the role; A’s undo did **not** restore; record survived and the card showed “Last worn” |
| Live data | Revision stayed 171 during the fixture QA; no live writes were made. A concurrent edit later moved it to 172 (Look 9 + accessory A1, 07:24Z) — recorded in the visual-pass note, not attributed. |

A real bug was caught by the fixture: `formatDate` appends `T00:00:00`, so formatting an ISO `assignedAt` produced `RangeError: Invalid time value` and blanked the page. Replaced with a dedicated timestamp formatter. Build passes; main JS 632.62 kB (gzip 194.92 kB), +7.6 kB — B-03 noted.

*Visual pass (fixture only — no live writes):* 656 px shows the undo strip, both pill states and the preview summary/fit/warning; 1440 px shows “Wearing now” and “Last worn · assigned 3 Dec” with the edited note and no overflow; 390 px shows a single-column preview and a stacked footer with no clipping. The pass caught a narrow-width defect: the long confirm label wrapped to three lines and clipped the footer, and the segmented control wrapped. Fixed in `2ae8037` (footer stacks below 640 px, segment labels no longer wrap, the scroll body can shrink, single-column preview below 480 px) and re-verified at 390.

No live assignment or write was made by the pass. The live lookbook did change **concurrently** during it: Look 9 gained `accessories: A1` at 07:24:19Z (revision 172). Origin is not attributed; the fixture only read the live state.

**Phase 3 — Workspace continuity (E3).** *(depends on Phase 1's single navigator; no open decisions)*
Sticky desktop picker with viewport-capped grid, mobile sticky draft strip, single-navigator polish, announcements, radiogroup arrows.
*Regressions:* one dominant scroll context at 1440 and 1000; strip offset above the bottom nav at 390/768; announcements fire once per change; arrow keys cycle days and slots in both directions.

**Phase 4 — Guidance, polish & QA (E4 + D-10).** *(gated by D-6, D-8, D-10)*
Status chips in studio and cards, naming, duplicate hint, empty-state and caption copy, optional lazy route, then the full regression pack: cross-page favourite/edit/reload checks, keyboard-only pass, rapid-interaction pass, bundle measured before/after with B-03 noted.

### 9.1 Phase approval

All ten decisions are closed, but **no phase is authorised**. Each phase is proposed below for separate approval; authorising one does not authorise the next.

| Phase | Scope | Decisions | Depends on | Status |
| --- | --- | --- | --- | --- |
| 1 — Hierarchy | Lookbook-first order (studio first only when empty), one slot navigator, picker heading, touch targets | D-5, D-7 | — | **Signed off 2026-12-03 (`2425768`)** |
| 2 — Assignment | Preview (changed/retained/cleared), day-fit note, stateful confirm, records + `normalizeState`, pruning, card states, full-role undo, day-planner capture | D-1–D-4, D-9 | Independent of Phase 1 | **Signed off 2026-12-03 (`7ffb634`, `2ae8037`)** |
| 3 — Workspace | Sticky desktop picker, mobile draft strip, single scroll context, announcements, radiogroup keys | — | Phase 1 (single navigator) | **Proposed — not authorised** |
| 4 — Guidance & QA | Completeness/mixing chips, card status, naming, duplicate hint, copy, lazy `/looks` route, full regression pack | D-6, D-8, D-10 | Phases 1–3 | **Proposed — not authorised** |

Sequencing recommendation: **1 → 2 → 3 → 4**. Phase 2 is independent of Phase 1 and may run in parallel if capacity allows; Phase 3 requires the tab-row removal from Phase 1; Phase 4's QA pack needs the final layout. D-8 is a constraint on every phase (no season/warmth filters in the studio), not a work item. Phase 2 is the only phase that touches storage, and it carries the D-1 and D-3 conditions from §7.

### 9.2 Phase 2 implementation plan (pre-authorisation)

**Status: proposed. Not authorised; no code written.** This confirms the exact files, write paths and test plan requested before Phase 2 begins.

#### Files

| File | Change |
| --- | --- |
| `src/types.ts` | `LookAssignment` interface; `AppState.lookAssignments?: LookAssignment[]` |
| `src/lib/lookAssignments.ts` *(new)* | Pure helpers: `samePicks`, `buildIncomingSelections`, `summariseAssignment`, `lookAssignmentState`, `wishlistPickCount`, `dayFitNote` |
| `src/lib/storage.ts` | `normalizeState`: validate and dedupe `lookAssignments`; no version bump |
| `src/context/WardrobeContext.tsx` | `assignLook`, `undoLookAssignment`; pruning in `deleteLook`, `deleteTrip`, `updateTrip`; shared role-write helper |
| `src/components/AssignLookModal.tsx` | Preview panel (current vs incoming, changed/kept/cleared, wishlist, warnings, day-fit note); calls `assignLook`; returns the prior role and record to the page |
| `src/pages/LooksPage.tsx` | Card states from records; inline undo strip; retire `getAssignedDayLabels`; remove the local `samePicks` |
| `src/components/OutfitBits.tsx` | `onCapture` prop and a quiet “Save to lookbook” action on `OutfitLookCard` |
| `src/pages/DayPlannerPage.tsx` | Capture handler (`createLook`) with identical-picks dedupe |
| `src/styles.css` | Preview panel, undo strip, record pills, capture link |
| `server/*` | **No change** — `prepareState` spreads unknown keys; `isAppState` accepts them |

#### Write paths

| Path | Writes | Atomic |
| --- | --- | --- |
| `assignLook(dayId, role, picks, lookId)` | selections (full-role replace) + records: remove any record for (dayId, role), insert the new one; returns `{ previousPicks, previousRecord }` | one `applyState` |
| `undoLookAssignment(dayId, role, previousPicks, previousRecord)` | restores the prior role selections; restores the prior record (or removes the new one) | one `applyState` |
| `deleteLook` | removes records with `lookId` | one `applyState` |
| `deleteTrip` | removes records whose `dayId` belongs to the trip | one `applyState` |
| `updateTrip` | removes records for day IDs dropped by a shorter range; other trips untouched | one `applyState` |
| `createLook` (capture) | looks only; no records | existing |
| `updateLook`, `setSelection`, `clearSelection`, `applyLook` | unchanged | — |

**Clarification to confirm:** at most **one record per (day, role)** — a day's role can only wear one look. Assigning a second look replaces the first look's record on that day; undo restores it. This refines §6's wording without changing intent.

**Storage round-trip.** `normalizeState` rebuilds the state key by key, so `lookAssignments` must be added there or it is dropped on every load. Validation mirrors `looks`; dedupe per (day, role), keep newest; absent → `[]`; no version bump. Read paths ignore records whose look or day no longer resolves. The server preserves the field (`prepareState` only rewrites wardrobe images; `isAppState` checks wardrobe/trips/selections only).

#### Derivation contract (D-3)

`lookAssignmentState(record, lookPicks, daySelections, role)` returns `'wearing' | 'edited'`:

- no record → no label;
- `samePicks(lookPicks, roleSelections(daySelections, role))` → “Wearing now · Day N role”;
- otherwise → “Last worn Day N · assigned {date}” plus “Edited since — Day N still wears the earlier version.”

One helper serves the card and the modal's “Current look” chip; the modal's `picksMatchDay` is replaced, not duplicated.

#### Capture contract

`OutfitLookCard` gains `onCapture?`, shown only when the role has pieces. The handler builds picks from the day's role selections; if an existing look has identical picks (`samePicks`), notify “Already in your lookbook as ‘X’.” and create nothing; otherwise `createLook({ name: 'Day N · Title', notes: '', picks })`. It never writes day selections.

#### Test plan

All persistence tests run against an in-memory fixture server that serves the built app with a cloned state — writes stay in memory, Neon is untouched. Build/typecheck first, then:

1. **Legacy load:** fixture without `lookAssignments` → app loads, field defaults `[]`, console clean.
2. **Assign to empty role:** preview shows added pieces only; confirm reads “Assign to Day N”; record written; card shows “Wearing now”.
3. **Replace:** summary shows replaced/kept/cleared; confirm reads “Replace …”; undo restores the exact prior selections and prior record.
4. **Edit after assign:** card shows “Last worn … edited since”; editing back restores “Wearing now”.
5. **Re-assign another look** to the same day/role: prior record replaced, first card loses its pill; undo restores it.
6. **Pruning:** delete look / delete temp trip / shrink temp range → only the affected records removed.
7. **Persistence:** reload the fixture → records survive; a second tab sees them.
8. **Capture:** creates a look; a repeat is blocked as a duplicate; day selections unchanged.
9. **Undo invalidation:** a later day/role change hides undo; a second assign replaces it.
10. **Fit note:** warm and cold days read in words; no numeric delta; an incomplete look shows “Missing shoes”.
11. **A11y/focus:** preview text, undo label, focus after modal close and undo; the modal trap is unchanged.
12. **Data safety:** live Neon revision and md5s unchanged after the whole run.
13. **Regression:** Track 0 guards, Phase 1 order and navigator, and the Day Planner's clear/swap/undo.

#### Out of scope

Phase 3 (sticky picker, mobile draft strip, announcements, arrow keys), Phase 4 (completeness chips, naming, duplicate hint, lazy route), any new scoring engine, and any server change.

---

## 10. Success signals

- No draft can be lost without an explicit confirm; cancelling an assign never ends the editing session.
- With saved looks, `/looks` shows the lookbook in the first screen at all four widths.
- No assignment ever replaces a day's look without showing what changes — and every replace is undoable once, restoring exactly the prior role.
- Editing a saved look never erases its assignment history; the card says which version the day still wears.
- Assigning shows whether the look suits that day's weather, without a second numeric score or a better/worse ranking.
- One navigator reaches all nine categories.
- Every target on the page is ≥44px on touch; slots and days are arrow-key operable; picks are announced.
- A styled day becomes a saved look in two taps, and identical picks are never saved silently twice.
- The studio advises but never blocks; a one-piece look saves.
- No new top-level destination; storage gains one optional, guarded field; bundle growth is measured and B-03 is either paid down (D-10) or consciously re-noted.

---

## 11. Explicit non-goals

- No new scoring engine — the day-fit note reuses `evaluateOutfit` against a real day, unchanged.
- No generative-AI styling, sharing, or export.
- No drag-and-drop collage reordering, bulk multi-day assignment, or automatic day re-sync after editing a look (D-3 option C is a backlog candidate).
- No versioned look snapshots per assignment (D-3 option D).
- No outfit calendar restoration and no fourth top-level destination.
- No dark mode, offline/error handling, or sample-data reset (Step 6).
- No schema rewrite — one optional field, guarded by the existing `storage.ts` validator pattern.

---

## 12. Risks & regressions

| Risk | Mitigation |
| --- | --- |
| `applyLook` is the sole writer of role-wide changes; a bug in `assignLook` could corrupt a day's other role | The wrapper only touches one role; the day's other role selections are copied through untouched, and Phase 2 regression covers mixed-role days |
| Records drift from reality if a day is edited in the planner | Drift is expected and surfaced as "Last worn / edited since" (D-3), never auto-corrected; days remain the source of truth |
| `normalizeState` silently drops `lookAssignments` on load, making records vanish after reload | Explicitly add the field to `normalizeState` and the validator; Phase 2 requires a reload and multi-tab round-trip before sign-off |
| Orphaned records after a trip is deleted or its date range shrinks | Prune at `deleteTrip`, `deleteLook` and `updateTrip`; read paths ignore unresolvable records defensively |
| Sticky picker overlapping the page header or the strip overlapping the bottom nav | Explicit offsets in §8; checked at the B-06 intermediate band and at 390/768 |
| Undo outliving its day/role state | Single level, revalidated against current selections before applying; invalidated by another assign, a later day/role change (including from another tab) or leaving `/looks` |
| Bundle growth on top of B-03 | Per-phase measurement; D-10 keeps `/looks` out of the initial chunk |
| The reorder making the studio feel unreachable on mobile | "New look" scrolls and focuses the name field; the Phase 1 visual pass verifies the tap distance from lookbook to composer at 390 px |
