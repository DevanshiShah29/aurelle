# Step 3 — Day Planner Hierarchy & Unified Outfit Workspace

> Status: **APPROVED 2026-11-30 for Step 3 planning and implementation scope. Product direction approved; individual technical implementation details remain subject to the normal build and review gates. Implementation has not started.**
> Parent roadmap: `docs/ux-roadmap.md` · Evidence: `docs/day-planner-experience-review.md`
> Baseline: Step 2b signed off at `eb7319c`; review committed at `e40c7e4`; scope committed at `2532e38`.

---

## 1. Objective

Make the Day Planner feel like one coherent outfit-building workflow instead of a long page of adjacent features.

The page already has the right ingredients: picker search, season/warmth/favourites filters, favourite stars, a deterministic stylist, independent primary and backup looks, and a safe per-slot swap. The problem is that the user has to move between disconnected surfaces to use them, and the stylist currently reads as a competing authority rather than an assistant.

This step changes the information hierarchy, the relationship between the current look and the picker, and the way stylist suggestions are presented. It does **not** add a new styling engine, a new top-level destination, or a new persistence model.

---

## 2. Guiding principle

> **The user’s current look is the source of truth. The stylist is an assistant, not a competing authority. It can recommend, explain and assist, but it never takes control.**

In practice:

1. **Current look first.** The applied primary and backup looks are the anchor of the page, not a result buried below context and recommendation.
2. **Manual choices survive.** No stylist action, day load or layout change may silently replace a piece the user chose.
3. **Suggestions are explicit.** A stylist recommendation is labelled as a suggestion, compared with the current look, and applied only after a preview.
4. **One workspace.** Choosing, searching, filtering, favouriting and swapping all happen in the same outfit-building surface.
5. **Editorial calm stays.** The fix is hierarchy and proximity, not more permanent chrome. The page should still read like a personal planner, not an inventory dashboard.

This step should be judged by whether the workflow gets shorter and clearer, not by how many findings are closed.

---

## 3. Problem statement

The review found that the individual controls work but the overall workflow is fragmented:

- The current look begins around 2,534 px down at 1440 and 3,685 px down at 390. The user passes hints, a map and a full stylist recommendation before reaching the thing they came to adjust.
- The stylist and the look board both render a six-piece outfit and both show a score. After a swap they can disagree (8.6 recommended vs 9.0 current), and “Wear this as primary” still offers to replace the better current look.
- The picker is 11,552 px at 1440 and 16,370 px at 390; search and filters sit at its top, while the swap row sits at the bottom of a 1,269–1,503 px look card.
- At 768 px the picker is one card per row in a 694 px grid, producing a 48,264 px selection area.

These are not eleven separate control defects. They are four experience problems: hierarchy, workspace continuity, stylist authority and responsive density.

---

## 4. Scope

| Included | Deferred / excluded |
| --- | --- |
| Page reordering so the current look is the anchor | Wardrobe batch upload, manage mode and bulk edit (now Step 4) |
| One outfit-building workspace containing the look, picker, search, filters, favourites and swap | Packing list, rewear tracking, copy-day and export (now Step 5) |
| Stylist suggestions as an assistant layer with preview and score transparency | New scoring model, AI service or live data |
| Current-vs-suggested decision model and protection of manual choices | New persisted schema or migration |
| Responsive density at 390, 768, 1000 and 1440 px | Global navigation redesign or a fourth top-level tab |
| Primary/backup comparison at a glance | Calendar redesign beyond links needed for consistency |
| Clear-look protection and undo | Multi-slot reroll, swap history beyond one level, provenance badges |
| Selected-piece search explanation and count clarity | B-01, B-02 and B-03 optimisation work |
| 44 px touch targets and mobile toolbar simplification | Dark mode, offline/error handling, sample-data reset (Step 6) |

No new dependency is expected. No storage or schema change is expected.

---

## 5. Grouped experience changes

The eleven review findings are grouped into four changes. This prevents a checklist of isolated fixes and keeps the work focused on the workflow.

### E1 — Look-first hierarchy

**Findings addressed:** D-01, D-02, D-10.

**What changes.**

- The current primary and backup looks become the first major content after a compact day header.
- The day header keeps the title, date, destination, weather and essential travel metadata, but stops competing with the styling action. “Style this day” / “Choose pieces” becomes the primary action; “Edit day details” becomes quiet.
- Hints, map, places and notes move below the outfit workspace, or into a collapsible “Day context” block on mobile. They remain available, but they no longer push the look several screens down.
- Route metadata appears once, not in both the hero and the map aside.
- The page has a clear reading order: **day → current look → build/refine → suggestion → context**.

**Target behaviour.**

A user landing on the day can see the current look, or a compact summary of it, without traversing the map and recommendation. On mobile, the current look starts within the first viewport after the day header; at desktop, it is the first content section after the header.

### E2 — One outfit-building workspace

**Findings addressed:** D-04, D-07, D-08, D-11, and the density half of D-05.

**What changes.**

- The current look and the picker become one continuous workspace, not two destinations separated by a long scroll.
- A compact current-look rail stays with the user while they are in the picker: role, score, piece count and a “View look” jump. It is a quiet summary, not a new toolbar of controls.
- Search, filters, favourites and the jump control remain reachable at any depth in the picker. The mobile jump rail becomes a compact disclosure rather than a 653 px horizontal strip.
- “Swap a piece” moves to the look header or a per-piece affordance, so refining a slot does not require scrolling through the entire collage first.
- Selected pieces continue to bypass search and filters, but the UI explains it and the match count excludes them.
- The picker uses a responsive density that does not collapse to one card per row at tablet widths.
- Favourite, filter and other repeated controls meet the app’s 44 px touch standard.

**Target behaviour.**

From any point in the picker, the user can see what the current look contains, search/filter, and return to the full look without going back to the top of the page. Choosing a piece and seeing its effect feel like one loop.

### E3 — Stylist as assistant

**Findings addressed:** D-03, D-09.

**What changes.**

- The stylist no longer presents a second full outfit board that competes with the current look. It becomes a suggestion layer attached to the current look workspace.
- The suggestion shows **current vs suggested**: score delta, changed slots and a short reason. It does not show two unexplained scores in two places.
- “Wear this as primary” is replaced by an explicit preview step — for example, “Preview suggested changes” — showing which slots would change and what the current look would become.
- If the current look already scores at or above the recommendation, the UI does not offer a one-tap replacement. It says the current look is stronger and offers per-slot alternatives instead.
- Whole-look apply remains possible, but only through the explicit preview and with undo. The stylist never auto-applies on load or day change.
- Clearing a look becomes protected: a one-step undo, and a confirmation or quieter control for the destructive action. Clear-look undo and slot-swap undo must not conflict.

**Target behaviour.**

A user can compare the assistant’s suggestion with their current look and choose deliberately. No stylist action can silently replace a manually improved look.

### E4 — Responsive density and comparison

**Findings addressed:** D-05, D-06, D-11.

**What changes.**

- The picker keeps at least two cards per row across the tablet range, and increases density on larger screens. The 768 px one-up defect is treated as a structural bug, not a polish item.
- Primary and backup remain comparable at every width. On mobile and tablet, a compact two-up summary carries role, score and piece count; the full cards can expand one at a time if needed.
- The stylist rationale is not clamped to two lines on mobile. It expands, wraps or opens on demand.
- The mobile sticky workspace is compact and opaque, and does not cover the search field or section headings.
- Touch targets are consistent across favourites, filters and role controls.

**Target behaviour.**

The page is shorter and denser without losing the lookbook feel. Tablet does not have the worst layout of the three form factors.

---

## 6. Target page structure

Recommended structure, top to bottom:

```text
Day header
  Day 01 · date · destination · weather · travel meta
  [ Style this day ]        Edit day details (quiet)

Today's look — source of truth
  Primary / Backup compact summary
    role · score · pieces · completion
  Full look cards or expandable look detail
  Swap / refine affordance at the look level

Build and refine — same workspace
  Search · Filters · Favourites · Jump to
  Current-look rail (compact, persistent while in picker)
  Picker grid

Stylist suggestion — assistant
  Current 9.0 vs Suggested 8.6 / 9.1
  Changed slots and reasons
  [ Preview suggested changes ]   [ Keep current ]

Day context — secondary
  Hints · map · places · notes
```

### Structures considered

| Structure | Verdict | Why |
| --- | --- | --- |
| Look-first single surface with a compact current-look rail | **Recommended** | Shortens the loop without turning the planner into an app dashboard; works on mobile and desktop. |
| Desktop two-pane, mobile tabs | Rejected for this step | More app-like, duplicates navigation, and risks shrinking the editorial look card. |
| Keep the current order and add jump links | Rejected | Treats the symptom; the current look would still be structurally secondary. |
| Separate “Look” and “Wardrobe” screens | Rejected | Adds a destination and breaks the one-workspace goal. |

---

## 7. Decision model

### Current look

- The current look is always rendered as the primary state.
- It is never replaced by a recommendation without an explicit user action.
- Current score is labelled “Current”; suggestion score is labelled “Suggested” or shown only as a delta.
- Empty primary/backup looks keep their friendly empty state and direct “Browse your wardrobe” action.

### Stylist suggestion

- The stylist remains deterministic and on-device.
- Suggestions are compared against the current selections, not presented as an alternative universe.
- The suggestion preview must clearly show:
  - which slots will change;
  - which existing pieces will be retained;
  - the current score versus the suggested score;
  - whether the suggestion is better or worse.
- The user must explicitly confirm a whole-look apply. A lower-scoring suggestion remains selectable; declining it leaves the current look untouched.
- The diff is the user’s basis for consent. Applying a whole look must not silently erase manual choices.
- If the current look is empty, the stylist may offer “Start with this look”.
- Applying a suggestion is undoable and does not clear the slot-swap undo without a clear reason.

### Clearing a look

- Clearing primary or backup is destructive and must be recoverable.
- One-step undo is preferred over a modal, with a confirmation or quieter control if the action remains prominent.
- Clear-look undo and slot-swap undo follow one precedence rule:
  1. A slot swap creates slot-swap undo.
  2. Clearing a look invalidates slot-swap undo and creates clear-look undo.
  3. Any other selection change invalidates clear-look undo.
  4. Undo restores exactly the cleared look, without overwriting subsequent changes.
  5. Only one undo operation is available at a time.

### Search and filters

- Selected pieces stay visible so they can be removed.
- The UI explains why a selected non-match is present.
- The result count reports matches separately from selected pieces.
- Filters and search reset per day, as they do today.

---

## 8. Responsive model

| Width | Current look | Picker | Workspace chrome |
| --- | --- | --- | --- |
| 390 px | Compact two-up summary; expand one full look | Two cards per row | One compact sticky row; jump/filter in a disclosure; 44 px targets |
| 768 px | Compact two-up summary; full cards stack or expand | At least two cards per row; no half-empty rows | Compact sticky row; search/filter reachable |
| 1000 px | Primary and backup comparable; full cards may sit side by side if they fit | Three cards per row | Reduced sticky chrome |
| 1440 px | Primary and backup side by side | Four cards per row | Full jump rail where it fits; no persistent clutter |

These are targets, not a CSS prescription. The acceptance gate is density and comparison, not a specific breakpoint value.

---

## 9. Affected components and dependencies

| File | Expected change |
| --- | --- |
| `src/pages/DayPlannerPage.tsx` | Page order, workspace composition, current-look rail state, search/filter placement, clear-look protection, scroll/jump behaviour. |
| `src/components/OutfitBits.tsx` | Look card variants, compact summary, look-level swap placement, score labelling, primary/backup comparison. |
| `src/components/DailyStylist.tsx` | Suggestion-layer presentation, current-vs-suggested comparison, explicit preview, removal of the competing whole-look CTA. |
| `src/styles.css` | Look-first layout, responsive picker density, compact sticky rail, mobile toolbar, touch targets, editorial spacing. |
| `src/lib/stylist.ts` | Possibly a pure diff helper for changed slots and score deltas. No scoring-model change. |
| `src/context/WardrobeContext.tsx` | No schema change expected. `setSelection` / `clearSelection` / `applyLook` remain the write paths; clear undo may be owned by the page. |
| `src/types.ts` | No persisted type change expected; local UI types live with the components. |
| `src/components/ui.tsx` | Only if a disclosure/undo pattern needs to be shared. |

No new dependencies. No route, storage, seed or preference change is expected.

---

## 10. Regression risks

| # | Risk | Impact | Mitigation |
| --- | --- | --- | --- |
| 1 | A stylist suggestion silently replaces a manual look | High | Preview-before-apply; current-vs-suggested diff; no auto-apply. |
| 2 | Step 2b slot isolation or undo breaks during the layout change | High | Preserve `setSelection`-only slot writes; re-run the Step 2b regression pack. |
| 3 | Moving the picker loses search/filter/selection state | High | Keep picker state owned by the day workspace; reset only on day change. |
| 4 | The compact current-look rail becomes another permanent toolbar | Medium | Cap it to a few quiet lines; show it only in the picker; test the editorial feel. |
| 5 | Mobile sticky chrome still covers content | Medium | One compact, opaque row; no search field underneath it; safe-area check. |
| 6 | Tablet still collapses the picker | High | Test 600–820 px explicitly; require at least two cards per row. |
| 7 | Primary/backup comparison regresses at 768/1000 | Medium | Compact two-up summary at every width; full cards side by side only where they fit. |
| 8 | Clear-look undo conflicts with slot-swap undo | Medium | Define one precedence rule; invalidate the older action when the newer one is used. |
| 9 | Search still shows unexplained selected pieces | Medium | Label selected non-matches and separate the count. |
| 10 | Clear-look remains destructive without recovery | Medium | One-step undo and/or confirmation; test rapid interactions. |
| 11 | The redesign loses the editorial lookbook feel | High | Visual review at 390/768/1000/1440; keep serif display, warm palette and calm default surface. |
| 12 | Accessibility regresses during reordering | Medium | Keyboard-only pass; focus order; live-region checks; 44 px targets. |
| 13 | Bundle grows further past the advisory | Low | Do not start optimisation work; keep B-03 tracked and unscheduled. |
| 14 | Accidental schema or persistence change | High | No schema change; verify IndexedDB before/after and reload behaviour. |

---

## 11. Implementation phases

Each phase is independently testable and committed separately. The scope is approved; implementation begins with Phase 1 after the final scope consistency check.

1. **Look-first hierarchy.** Reorder the page, compact the day header, move map/hints below or into disclosure, make the current look the first content section. No new interaction model yet.
2. **Unified workspace.** Bring the picker into the look workspace, add the compact current-look rail, keep search/filter/jump reachable, move swap to the look level, fix picker density including 768 px.
3. **Stylist as assistant.** Replace the competing full recommendation with a current-vs-suggested layer, add preview/diff, protect manual choices, clarify score labels.
4. **Protection and polish.** Clear-look undo/confirmation, selected-piece search explanation, touch targets, mobile toolbar polish, empty states, accessibility and final responsive pass.
5. **Regression and sign-off.** Cross-page, keyboard, state, rapid-interaction, 390/768/1000/1440, build and bundle check.

---

## 12. Acceptance criteria

**Hierarchy**

- The current look is the first major content section after the day header.
- On mobile, the current look or its compact summary is visible within the first viewport after the header.
- Hints/map/places do not sit between the header and the current look.
- The primary styling action is visually stronger than “Edit day details”.
- Route metadata is not repeated in the hero and map aside.
- The current look remains the visual source of truth even when a stylist suggestion exists.
- No duplicate full outfit boards appear anywhere on the page.

**Unified workspace**

- Search, filters, favourites and a “View look” action are reachable from any depth in the picker.
- Search, filters, favourites and slot swapping remain accessible without leaving the outfit-building workspace.
- The current look’s role, score and piece count stay visible while choosing pieces.
- The compact current-look rail stays synchronized after a slot swap, whole-look apply, clear and undo.
- “Swap a piece” is reachable without scrolling through the full collage.
- Selected non-matches in search are explained and excluded from the match count.
- The picker shows at least two cards per row at 768 px.
- At 768 px, two columns do not create cramped cards or horizontal overflow. If needed, gaps and card content are adjusted before forcing the grid.
- The page has no horizontal overflow at 390, 768, 1000 or 1440 px.

**Stylist trust**

- A stylist suggestion never changes selections without an explicit preview/accept action.
- The preview shows which slots will change, which existing pieces will be retained, and the current/suggested score.
- The preview states whether the suggestion is better or worse.
- A lower-scoring suggestion remains selectable; declining it leaves the current look untouched.
- The diff is the user’s basis for consent; a whole-look apply does not silently erase manual choices.
- If the current look scores at or above the recommendation, a whole-look replacement is not offered as a one-tap action.
- Applying a suggestion is undoable; the current look remains recoverable.
- The stylist does not auto-apply on load, day change or reload.

**Protection and access**

- Clearing a look offers a one-step undo plus a quieter or confirmed destructive action.
- Undo precedence is: slot swap creates slot-swap undo; clearing a look invalidates it and creates clear-look undo; any other selection change invalidates clear-look undo; undo restores exactly the cleared look without overwriting later changes; only one undo is available at a time.
- Favourite, filter and role controls meet 44 px touch targets.
- Keyboard focus, live-region announcements and the Step 2b swap behaviour remain intact.

**Editorial identity**

- The serif display type, warm palette, rose/sage role coding and calm surfaces remain.
- The page does not acquire a permanent toolbar, dashboard chrome or a fourth top-level destination.
- No schema, storage, seed or preference change is made.

---

## 13. Out of scope

- Wardrobe batch upload, manage mode and bulk editing.
- Packing list, rewear tracking, copy-day, print/export.
- New scoring dimensions, AI styling, weather integration or cloud sync.
- Multi-slot reroll, swap history beyond one level, or provenance badges.
- Calendar redesign beyond any link needed to keep “See the outfit overview” consistent.
- B-01 sidebar wrap, B-02 route-leg clipping and B-03 bundle optimisation.
- Global visual redesign, dark mode, sample-data reset and error/offline handling.

---

## 14. Decisions resolved

Approved 2026-11-30 for Step 3 planning and implementation scope. The product direction is approved; individual technical implementation details remain subject to the normal build and review gates.

| # | Decision | Verdict | Resolution |
| --- | --- | --- | --- |
| 1 | Step order | **Approve** | Day Planner becomes Step 3; Wardrobe, Trip utilities and Polish move to Steps 4–6. |
| 2 | Page order | **Approve** | The current look immediately follows the day header. |
| 3 | Mobile presentation | **Approve** | Compact primary/backup summaries; expand one full look at a time. |
| 4 | Workspace | **Approve** | One continuous surface; no tabs or desktop split-pane. |
| 5 | Stylist placement | **Approve** | Suggestions live inside the workspace. |
| 6 | Whole-look apply | **Approve with refinement** | Explicit preview, diff and confirmation. The preview shows changed slots, retained pieces, current vs suggested score and whether the suggestion is better or worse. A lower-scoring suggestion remains selectable; declining leaves the current look untouched. |
| 7 | Clear-look protection | **Approve with refinement** | One-step undo and a quieter destructive action. The precedence is defined below. |
| 8 | Tablet density | **Approve** | Two, three and four columns at the proposed widths, subject to minimum card width. At 768 px, two columns must not create cramped cards or horizontal overflow; adjust gaps and card content before forcing the grid. |

### 14.1 Whole-look apply refinement

The preview must clearly communicate:

- which slots will change;
- which existing pieces will be retained;
- the current score versus the suggested score;
- whether the suggestion is better or worse.

The user must explicitly confirm. A lower-scoring suggestion must remain selectable, and declining it must leave the current look untouched. Applying a whole look must not silently erase manual choices; the diff is the user’s basis for consent.

### 14.2 Clear-look undo precedence

1. A slot swap creates slot-swap undo.
2. Clearing a look invalidates slot-swap undo and creates clear-look undo.
3. Any other selection change invalidates clear-look undo.
4. Undo restores exactly the cleared look, without overwriting subsequent changes.
5. Only one undo operation is available at a time.

This avoids competing undo states and ambiguous restoration.

---

## 15. Approval checklist

- [x] Objective and principle in sections 1–2 agreed.
- [x] Scope in section 4 agreed, including the Step 4–6 renumbering.
- [x] Grouped changes E1–E4 and their priority agreed.
- [x] Target page structure in section 6 agreed or amended.
- [x] Current-vs-suggested decision model in section 7 agreed.
- [x] Responsive targets in section 8 agreed.
- [x] Affected components and dependencies in section 9 agreed.
- [x] Regression risks in section 10 accepted or mitigated.
- [x] Phase order in section 11 agreed.
- [x] Acceptance criteria in section 12 agreed, including the five additional criteria.
- [x] Decisions in section 14 resolved with the refinements to 6 and 7.

Approved on: 2026-11-30 · Approved by: Product owner

**Approval verdict: Approved for Step 3 planning and implementation scope.**

The product direction is approved. Individual technical implementation details remain subject to the normal build and review gates. The final scope consistency check is recorded below.

**Final scope consistency check:** complete (2026-11-30). No source changes were made during approval. Implementation may begin in the phase order in §11.
