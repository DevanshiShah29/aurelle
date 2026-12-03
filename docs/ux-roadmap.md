# Aurelle — UX Enhancement Roadmap

> Status: **Step 1 approved and closed. Step 2 approved and closed. Step 2b approved, implemented and signed off 2026-11-30. Day Planner experience review approved as the basis for Step 3. Step 3 scope approved 2026-11-30 with refinements to whole-look apply and clear-look undo; implementation not started. B-01–B-03 unscheduled. Steps 4–6 not started.**
> **Baseline drift, recorded 2026-12-03:** the Looks Studio shipped at `b587c2f` without an approved scope (the nav is now Trip / Looks / Wardrobe and the `/calendar` route is gone), the Step 3 Phase 1 reorder is already in the tree (`d96ca99`), and persistence moved to Neon Postgres (`8ebdc2e`, `bd587c2f`). The looks retrofit direction and all ten decisions (D-1–D-10) were approved on 2026-12-03; **Track 0 is signed off in `5c5eb4f`**, **Phase 1 in `2425768`**, and **Phase 2 in `7ffb634` and `2ae8037`**. Phases 3–4 remain **unauthorised**.
> Companion to `docs/app-ux-audit.md`, which remains a frozen snapshot of the app as it exists today. This document records *what we intend to change and in what order*; the audit records *what is there now*. Do not edit the audit to reflect planned work.

---

## 1. Guiding principle

> Improve the existing experience without turning Aurelle into an unnecessarily complicated wardrobe management system. Its editorial, personal-planner feel is part of its appeal.

In practice, that principle becomes these guardrails:

1. **Three top-level destinations, no more.** Trip, Wardrobe, Outfits. New capabilities live inside these, not beside them.
2. **Progressive disclosure over new screens.** Bulk tools, filters and advanced controls appear on demand (a "manage" state, a sheet, a disclosure), never on the default surface.
3. **Merge, don't delete.** Where the app repeats itself, consolidate into one canonical representation and demote the rest to a secondary view — don't remove content that gives the app its character.
4. **Editorial surfaces stay calm.** No persistent toolbars, counters or multi-select chrome on browse screens. The wardrobe should still read like a lookbook.
5. **Every addition must remove a scroll, a tap or a guess.** If it adds friction to the core loop (wardrobe → trip → day → two looks → calendar), it waits.
6. **Local-first and private by default.** No accounts, sync, cloud storage or generative AI service.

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

**Step 3c — Looks Studio retrofit.** The Create & assign looks page shipped without a scope; the retrofit plan reviews it and proposes lookbook-first hierarchy, a previewed and remembered assignment model, one continuous workspace, and quiet guidance. Fourteen findings, four experience changes, ten decisions — all approved on 2026-12-03. Track 0 is signed off in `5c5eb4f`; Phase 1 in `2425768`; Phase 2 in `7ffb634` and `2ae8037`; Phases 3–4 are unauthorised. Scope: `docs/step-3c-looks-studio.md`.

**Step 4 — Wardrobe.** Batch upload with a queue and per-item progress; multi-select behind an explicit "Manage" mode; bulk category/season/warmth edits. The default grid stays single-purpose and uncluttered.

**Step 5 — Trip utilities.** A packing list generated from the trip's selections, worn/packed checkboxes, repeat-wear awareness, copy-day, and print/export. Surface these as trip-level views, not as new top-level tabs.

**Step 6 — Polish & resilience.** Raise minimum metadata type on mobile, add a real sample-data badge/reset path, an error boundary, an offline indicator and image fallbacks.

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

---

## 5. Explicit non-goals

- No account, backend, sync or multi-user support.
- No generative-AI styling service; the stylist stays deterministic and on-device.
- No expansion into inventory management (purchase tracking, price, care schedules, barcode scanning) unless a later, separately approved scope argues for it.
- No fourth top-level tab. New surfaces must fit the existing three.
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

Two tracks, in this order:

1. **Phase 2 is signed off** (`7ffb634`, `2ae8037`). Phases 3–4 remain unauthorised in `docs/step-3c-looks-studio.md` §9.1; Phase 3 is the next candidate and depends on Phase 1's single navigator.
2. **Continue Step 3 implementation** in the approved phase order, resuming after the look-first reorder already in the tree (`d96ca99`). The approved scope is `docs/step-3-day-planner-workflow.md`; the review evidence is `docs/day-planner-experience-review.md`.

No UX source changes were made in the Track 0 pass; the looks-page work was confined to draft-loss correctness. B-01, B-02 and B-03 stay unscheduled; the 515.78 kB bundle advisory is recorded for a future deliberate optimisation pass, not a reason to start one now.
