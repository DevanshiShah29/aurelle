# Aurelle — UX Enhancement Roadmap

> Status: **Steps 1, 2, and 2b closed. Step 3c (Looks Studio) Phases 1–3 and D-10 lazy routing are shipped (`2425768`, `7ffb634`, `2ae8037`, `133f64d`, Phase D1); lookbook organisation, wishlist enhancements, insights, occasion styling, and mobile bottom sheets shipped (`826155f`, `f60d6c7`, `4fed18a`, `0d8421a`, `60300a3`). Phases A–C shipped Step 5 trip utilities, actionable insights, and look filters (`07f2417`, `a07df5b`, `cc15dd1`). Phase D (`3767f67`) shipped D1 lazy routes, D2 a11y/polish/unified day undo, and D3 Wardrobe Manage mode & bulk edit. Phase E1 (B-08 look-to-day propagation) is implemented and verified (pending commit). Remaining Phase E tracks: Wardrobe batch upload, bulk ownership, and bulk deletion.**
> **Architecture reconciled 2026-12-21:** Navigation now has four top-level destinations (`Lookbook`, `Wardrobe`, `Wishlist`, `Trips`, plus `/wardrobe/insights`). Persistence runs behind Neon Postgres `/api` with single-user authentication (`2759c6a`) and offline IndexedDB/local fallback.
> Companion to `docs/app-ux-audit.md`, which remains a frozen snapshot of the app as it exists today. This document records *what we intend to change and in what order*; the audit records *what is there now*. Do not edit the audit to reflect planned work.

---

## 1. Guiding principle

> Improve the existing experience without turning Aurelle into an unnecessarily complicated wardrobe management system. Its editorial, personal-planner feel is part of its appeal.

In practice, that principle becomes these guardrails:

1. **Four top-level destinations (Lookbook, Wardrobe, Wishlist, Trips), no further expansion.** New capabilities live inside these (e.g. `/wardrobe/insights`), not beside them.
2. **Progressive disclosure over new screens.** Bulk tools, filters and advanced controls appear on demand (a "manage" state, a sheet, a disclosure), never on the default surface.
3. **Merge, don't delete.** Where the app repeats itself, consolidate into one canonical representation and demote the rest to a secondary view — don't remove content that gives the app its character.
4. **Editorial surfaces stay calm.** No persistent toolbars, counters or multi-select chrome on browse screens. The wardrobe should still read like a lookbook.
5. **Every addition must remove a scroll, a tap or a guess.** If it adds friction to the core loop (wardrobe → trip → day → two looks → calendar), it waits.
6. **Private by default with Neon Postgres `/api` persistence and offline fallback.** Single-user authentication gates the wardrobe when online; all styling remains deterministic and on-device with no generative AI service.

---

## 2. Agreed priority order

| Step | Theme | Why it is in this position |
| --- | --- | --- |
| 1 | **Navigation & information architecture** | A dependency for almost everything else. Picker filters, bulk wardrobe tools, packing lists and export all need a home. Doing this first avoids a second reshuffle. |
| 2 | **Day planner improvements** | The highest-frequency screen. Picker search, filters, favourites and per-slot reroll directly reduce the biggest in-flow friction. |
| 3 | **Day Planner hierarchy & unified outfit workspace** | The review found that the features are present but the workflow is fragmented and too long. Fix the page hierarchy, unify choosing and refining, and make the stylist an assistant before adding more surfaces. |
| 4 | **Wardrobe management** | Batch upload and bulk edit remove the largest onboarding bottleneck, but are only worth building once the Day Planner workflow is settled. |
| 5 | **Trip utilities** | Packing list, rewear tracking, copy-day and export turn the planner into something useful *during* the trip. |
| 6 | **Polish & resilience** | Mobile typography, demo-data onboarding, offline/error handling. Cross-cutting, lower structural risk, best done once the layout stops moving. |

### Phase sketches

**Step 1 — Navigation & information architecture.** Split the trip page into a sticky sub-navigation so the nine days are not rendered three times. Make the style profile globally reachable. Give mobile a single "more" surface for trip switching, style profile and new trip. Clarify the "calendar" so it stops competing with the itinerary. Detailed scope: `docs/step-1-navigation-ia.md`.

**Step 2 — Day planner.** Local search and filters inside the picker, plus favourites. Keep the manual picker as the default; filters are a disclosure above the grid, not a permanent toolbar. Per-slot reroll is scoped separately in `docs/step-2b-reroll.md`. Scope: `docs/step-2-day-planner.md`.

**Step 3 — Day Planner hierarchy & unified outfit workspace.** Make the current look the centre of the page, merge choosing and refining into one workspace, and turn the stylist into an assistant with explicit current-vs-suggested previews. Group the review findings into four experience changes rather than eleven isolated fixes. Scope approved 2026-11-30: `docs/step-3-day-planner-workflow.md`.

**Step 3c — Looks Studio retrofit.** Phases 1–3 (`2425768`, `7ffb634`, `2ae8037`, `133f64d`), Phase 4 items (completeness chips, `duplicateLookName`, lookbook filters in `826155f`/`a07df5b`, and lazy `/looks` route in Phase D1), and look-to-day propagation (**B-08** in Phase E1) are shipped. Scope: `docs/step-3c-looks-studio.md`.

**Step 4 — Wardrobe.** Multi-select behind an explicit **Manage** mode and atomic bulk editing (Category, Season, Warmth, Colour, Materials, Favourite) with preview and one-level undo shipped in **Phase D3**. **Batch upload**, **bulk ownership changes**, and **bulk deletion** are deferred to **Phase E**.

**Step 5 — Trip utilities.** Shipped in **Phases A & C** (`07f2417`, `cc15dd1`): packing list with packed checkboxes, rewear day badges, day lookbook apply, copy-day, and printable trip plan (`TripPrintView`).

**Step 6 — Polish & resilience.** `AppErrorBoundary`, offline `CloudOff` indicator, mobile bottom-sheet modals/iOS keyboard lift (`0d8421a`, `60300a3`), and accessibility/responsive fixes (**B-01, B-02, B-06, B-07, B-09** in **Phase D2**) are shipped. Sample-data reset and `B-05` load-time material migration remain unscheduled.

### Candidate pull-forwards

These sit in Step 6 but are small, self-contained and improve trust immediately. They are **not committed** to Step 3; they are the first candidates to pull forward if capacity allows:

- Sample-data badge + "start clean" reset (the seeded 91 pieces currently look like the user's own).
- Global error boundary and an offline indicator.
- Image fallbacks for the externally hosted sightseeing photos.

---

## 3. Delivery process

Every step follows the same gate:

1. Write or update the scoping document.
2. Define the change and its target structure.
3. Identify affected components, dependencies and regression risks.
4. **Review and approve the plan.**
5. Implement in small, independently testable changes.

**No implementation begins until the scope for that step is reviewed and approved.** Steps 1, 2 and 2b are complete. The Day Planner review and Step 3 scope are approved; implementation may begin in the approved phase order. Steps 4–6 have not started.

---

## 4. Decision log

| Date | Decision | Notes |
| --- | --- | --- |
| 2026-11-30 | `docs/app-ux-audit.md` is frozen as a current-state reference. | Planned work lives here instead, so the audit stays trustworthy. |
| 2026-11-30 | Navigation & IA is sequenced first. | It is a structural dependency for later steps. |
| 2026-11-30 | "Reduce repetition" means merge and demote, not delete. | Route legs and the sightseeing gallery keep their content, moved into secondary views. |
| 2026-11-30 | Bulk wardrobe tools belong behind a "Manage" mode. | Protects the editorial default surface. |
| 2026-11-30 | No code changes until the Step 1 scope is approved. | Enforced as the gate above. |
| 2026-11-30 | Step 1 direction approved. | Enriched itinerary is the day-level source of truth; Route and Inspiration add depth only. View switches must preserve scroll sensibly. Baseline commit `542d04a` made before source changes. |
| 2026-11-30 | Step 1 implemented in seven phases. | See `docs/step-1-navigation-ia.md` §13 for commits and regression checks. |
| 2026-11-30 | Step 1 approved with one mobile refinement. | Sub-nav moved above the glance card at ≤1024 px (`5c652b3`). Desktop unchanged. Sidebar trip-name wrap and route-leg clipping logged in `docs/ux-backlog.md`. |
| 2026-11-30 | Step 2 decisions approved; search implemented first. | Season + warmth + favourites, favourite in the picker title row and wardrobe footer, wardrobe Favourites chip, auto-expand only while searching, filters reset per day, selected pieces always visible. Phase 1 search committed as `6e61b17`. Per-slot reroll remains Step 2b. |
| 2026-11-30 | Step 2 picker, filters and favourites implemented. | Season/warmth disclosure (`cf72051`) and favourites (`e825b5a`) complete the approved slice. Selected pieces bypass every filter; the jump rail follows matches; filters reset per day. Polish and the visual review pass remain; reroll is still Step 2b. |
| 2026-11-30 | Step 2 final QA passed. | `ca62313` fixed punctuation-safe search, debounced result announcements and two-line mobile titles. Cross-view favourite, edit and reload checks passed; keyboard and live-region checks passed. Main JS grew about 8 kB (+1.6%); tracked as B-03. Ready for sign-off. |
| 2026-11-30 | Step 2 approved and closed. | Picker search, season/warmth/favourites filters and favourite stars are signed off. B-01–B-03 remain unscheduled. Per-slot reroll is a separate Step 2b scope: change only the chosen slot, preserve every other piece, and never silently discard a manual choice. No reroll code until that scope is approved. |
| 2026-11-30 | Step 2b approved; helper phase implemented. | All seven recommendations approved, with explicit candidate-integrity, read-only-preview, safe-undo, score-transparency and failure-handling constraints. `0c7c86e` adds the pure ranking and validation helpers; phases 2–4 remain. |
| 2026-11-30 | Step 2b read-only tray implemented. | `946d446` adds the “Swap a piece” row and preview tray. Opening and Try another are read-only; Escape, Keep current and day changes dismiss without writing; no-alternative slots show a quiet empty state. `9fbabf2` closes it if the slot or selections change. `setSelection` remains absent until Phase 3. |
| 2026-11-30 | Step 2b accept and one-level undo implemented. | `8ea23c1` wires Use this piece to revalidated `setSelection` for exactly one category + role. Accepting shows a toast and a single undo; undo restores only the previous piece while the slot still holds the replacement, and is cleared by another slot change, the target slot, a day change or a whole-look stylist apply. A lower-scoring 8.5 alternative was accepted over 8.6, confirming score is guidance. No persistence change. Phase 4 remains. |
| 2026-11-30 | Step 2b regression and polish complete. | `b8e1e43` returns focus to the slot after undo and stacks the mobile actions so Use this piece is full-width above Try another / Keep current. Cross-page, keyboard, state, empty, stale, rapid-interaction and 390/768/1440 checks passed with no console errors. Bundle 515.78 kB (gzip 153.69 kB); B-03 stays tracked. |
| 2026-11-30 | Step 2b signed off and closed. | Slot-level isolation and undo survive navigation; focus returns after both dismissal and undo; rapid interactions produce no unintended writes; empty states explain why alternatives are unavailable; mobile actions stay usable without compromising the editorial layout. B-01–B-03 remain unscheduled. |
| 2026-11-30 | Feature work pauses for a Day Planner experience review. | Search, filters, favourites and slot swapping are all in place. Review the whole Day Planner for remaining friction before defining Step 3. The 515.78 kB bundle advisory (B-03) is not a trigger for unrelated optimisation work. |
| 2026-11-30 | Whole Day Planner experience review completed. | `docs/day-planner-experience-review.md` records 11 findings with evidence and severity. The highest-priority themes are the buried current look, ambiguous recommended-vs-current scoring, the separated picker and look workspaces, and the one-up tablet picker. Review only: no Step 3 scope and no source changes. Approved as the basis for Step 3 the same day. |
| 2026-11-30 | Day Planner review approved as the basis for Step 3. | The user's current look is the source of truth; the stylist is an assistant, not a competing authority. Step 3 is re-scoped around the Day Planner hierarchy and a unified outfit-building workflow. The scope proposed moving Wardrobe, Trip utilities and Polish to Steps 4–6. The 11 findings are grouped into four experience changes; no code until the scope was approved. |
| 2026-11-30 | Step 3 scope approved with two refinements. | All eight decisions resolved. Whole-look apply must show changed slots, retained pieces, current vs suggested score and better/worse; lower-scoring suggestions remain selectable and declining changes nothing. Clear-look undo precedence: slot swap, then clear invalidates it, then any other selection change invalidates clear-look undo; restore exactly the cleared look; one undo at a time. Product direction approved; technical details remain subject to build/review gates. No source changes made. |
| 2026-12-03 | Looks Studio shipped ahead of the planning gate. | `b587c2f` added `/looks`, the Looks nav tab (replacing Outfits) and removed the `/calendar` route without an approved scope. `docs/step-3c-looks-studio.md` is the retrofit review and plan, open for approval; no looks-page source changes until it is approved. |
| 2026-12-03 | Persistence moved to Neon Postgres. | `8ebdc2e` and `bd587c2f` moved wardrobe storage behind `/api` with IndexedDB caching. The "local-first, no backend" non-goal is recorded as stale rather than silently rewritten; a deliberate reconciliation is a separate decision. |
| 2026-12-03 | Looks direction approved; decision review open. | The retrofit direction (lookbook-first, previewed and remembered assignment, one workspace) is approved. Implementation is **not** authorised: D-1–D-4 are reviewed first, the other six close individually. Track 0 (two draft-loss bugs) is separated as a correctness fix because it needs no product decision; it may be authorised on its own. |
| 2026-12-03 | D-1–D-4 approved; Track 0 implemented. | Records (D-1), preview + full-role undo (D-2), immutable history (D-3) and the day-fit note (D-4) are approved. Conditions bind Phase 2: `normalizeState` round-trip plus pruning on every trip/look/date deletion path with backward-compatible loading (D-1), and one shared "wearing now / edited since" derivation (D-3). Track 0 implemented the two draft-loss fixes plus the same-class "edit another look" path, verified in the running app; it contains no UX, storage or hierarchy changes. UX phases remain gated on D-5–D-10. |
| 2026-12-03 | Track 0 signed off and committed. | `5c5eb4f` is the isolated patch: draft guards, draft retention through a cancelled assign, the edit-another guard and focus restoration. Conditional sign-off passed refresh, repeated-cancel, keyboard/focus and card-assignment checks. UX phases still gated; no assignment-record or storage work entered this commit. |
| 2026-12-03 | Smoke tests must use throwaway state. | Track 0 testing against the live Neon state added five test looks and four day selections to the seeded trip. A read-only diff against snapshot 32 and a minimal recovery plan are recorded in `docs/looks-smoke-test-recovery.md`; nothing has been written or restored. Persistence, assignment and destructive smoke tests now run against a disposable database/branch, never the live state. |
| 2026-12-03 | Test-data cleanup executed through the UI. | The five test looks were deleted and Days 1/5/7/9 cleared via the normal save pipeline (Option A). Looks are byte-identical to snapshot 32. Two residuals are recorded: four empty `{tops:{}}` shells left by `clearSelection` (B-10), and a Day 4 edit written at 06:13:56Z whose origin is unresolved — preserved unchanged, not certified as legitimate work. No restore or full-state replacement was used. |
| 2026-12-03 | Cleanup accepted with two residuals. | The four `{tops:{}}` shells are accepted as the app's current cleared representation; no API write was made to force byte equality, and B-10 owns a source-level fix. The Day 4 edit stays untouched with unresolved origin. The live state is recorded as **user-visible restored**, not as identical to snapshot 32. Phase 1 remains unauthorised. |
| 2026-12-03 | D-5–D-10 approved; phases presented, not authorised. | Lookbook primary with studio-first only when empty (D-5); quiet non-blocking duplicate hint (D-6); one slot row with the active category in the picker heading (D-7); keep Owned/Wishlist/Favourites and leave season/warmth to day planning (D-8); lightweight day-planner capture (D-9); one `React.lazy` route with no routing-architecture or navigation change (D-10). All ten decisions are now closed. The four UX phases are presented for separate approval in `docs/step-3c-looks-studio.md` §9.1; **no phase is authorised**. |
| 2026-12-03 | Phase 1 authorised and implemented. | `2425768` makes the lookbook primary (studio first only when empty), removes the duplicate picker tab row so slots are the single navigator, adds the category heading with its match count, and restores touch targets. Verified at the available 656 px viewport with a clean console; the empty branch is code-verified and the four-width visual pass remains for sign-off. No storage, assignment or capture changes. Phases 2–4 remain unauthorised. |
| 2026-12-03 | Phase 1 signed off. | Viewport pass at 390/768/1000/1440 on an isolated fixture: no horizontal overflow, lookbook heading in the first screen, bottom-nav clearance 44–54 px, studio-first empty branch verified, no tab row. Live data untouched: revision 171 and both `looks`/`selections` md5s unchanged across the checks; all 9 looks preserved in order. Phases 2–4 remain unauthorised. |
| 2026-12-03 | Phase 2 implemented. | `7ffb634`: assignment preview/confirm/full-role undo, `lookAssignments` with `normalizeState` support and all three pruning paths, one shared wearing/last-worn derivation, and Day Planner capture with a non-blocking duplicate hint (D-6: saving is always allowed). Fixture QA covered legacy load, replace/undo, edit-after-assign, re-assign, look/trip/range pruning, capture duplicates, normalize dedupe and cross-tab refusal; live Neon stayed at revision 171. Awaiting sign-off; Phases 3–4 remain unauthorised. |
| 2026-12-03 | Phase 2 signed off. | Fixture-only visual pass at 390/656/1440: preview, both pill states and the undo strip render cleanly. The pass caught a narrow-width footer clip and segment wrap, fixed in `2ae8037` and re-verified. No live assignment or Neon write was made. The live lookbook changed concurrently during the pass (Look 9 gained accessory A1 at 07:24Z, revision 172); recorded, origin not attributed. Phases 3–4 remain unauthorised. |
| 2026-12-03 | Roadmap status lags the repo. | Step 3 Phase 1 work (`d96ca99`, look-first reorder) and its review pack are already in the tree while the status line above still says implementation has not started. Reconcile status lines at the next approval boundary. |
| 2026-12-21 | Phases A–C and Phase D (D1–D3) reconciled. | Phases A–C (`07f2417`, `a07df5b`, `cc15dd1`) shipped Step 5 trip utilities, actionable insights, direct wishlist entry and look studio filters. Phase D (`3767f67`) shipped: **D1** route-level lazy loading (`760.46 kB` → `458.72 kB` main chunk, `147.02 kB` gzip); **D2** B-01/B-02/B-06/B-07/B-09 fixes, `DayLookbookModal` `collectionId` filter fix, and unified role-scoped Day Planner undo including `clearRole`; **D3** Wardrobe Manage mode and atomic bulk editing with shared `migrateItemCategoryInState` and one-level undo. 120/120 unit tests pass; browser QA verified D1–D3 (noting Chrome's `resize_page` 500 px minimum window width leaves live 390 px verification of D3 Manage mode unverified in desktop tooling). B-08, batch upload, bulk ownership and bulk deletion are deferred to Phase E. |
| 2026-12-21 | Phase E1 (B-08) implemented and verified. | Added explicit `"Update N assigned days…"` propagation via `PropagateLookModal`, atomic `propagateLookToDays`, strict all-or-nothing `undoLookPropagation` (`lookAssignments.ts`, `WardrobeContext.tsx`), and unified `LookbookUndo` banner (`LooksPage.tsx`). 124/124 unit tests pass; browser QA verified per-day preview, `Wearing now` update, and undo restoration. Wardrobe batch upload, bulk ownership and bulk deletion remain deferred. |

---

## 5. Explicit non-goals

- No multi-user support (single-user login gates the Neon-backed wardrobe).
- No generative-AI styling service; the stylist stays deterministic and on-device.
- No expansion into inventory management (purchase tracking, price, care schedules, barcode scanning) unless a later, separately approved scope argues for it.
- No fifth top-level tab. New surfaces must fit the existing four (`Lookbook`, `Wardrobe`, `Wishlist`, `Trips`).
- No dark mode in this roadmap. It can be proposed separately if the visual language can support it.
- No live weather integration in this roadmap.

---

## 6. Success signals

We will judge the roadmap by whether the core loop gets shorter and clearer, not by feature count:

- Fewer taps from landing to styling a specific day.
- The current look is reachable without traversing day context or a recommendation board.
- No stylist action replaces a manual look without an explicit preview.
- No day rendered more than once on a single screen.
- Style profile reachable in two taps or fewer from any screen.
- Trip switching possible on mobile without the sidebar.
- The wardrobe still feels like a curated lookbook at rest.
- No increase in first-paint complexity or in the number of top-level destinations.

---

## 7. Next action

Phase E1 (**B-08**) is implemented and verified. Remaining candidates for **Phase E** and future scoping:

1. **Wardrobe batch upload** — queued multi-photo upload with per-item progress and memory-safe background removal.
2. **Bulk ownership transitions & bulk deletion** — scoped separately on top of Phase D3's Manage mode.
3. **Remaining Step 3 / Step 6 residuals** — `B-05` load-time material normalization, sample-data reset path, and any remaining Day Planner Step 3 refinements.
