# Aurelle — UX Backlog

> Deferred polish and pre-existing issues. Items here are **logged, not scheduled**. Promote one into a scoping document when it is ready for review.
>
> Source for the first entries: the Step 1 desktop visual review, 2026-11-30.

## Open

### B-05 — Normalise material names across stored data

- **Status:** open, unscheduled.
- **Context:** the material picker and Phase D3 bulk edits normalize via `canonicalMaterial`, and read-time lookup already folds variants such as **Rayon**, **Viscose** and **Rayon/Viscose** into one label. There is still no load-time migration rewriting legacy stored `item.materials` arrays.
- **Impact:** fragmented material counts and filters if legacy or future imported records hold unnormalized strings.
- **Proposal:** normalise material values on load/save and run a one-off migration for existing stored values.
- **Guardrail:** never silently discard an unrecognised material — keep it under **Other** until it is explicitly mapped.
- **Added:** 2026-11-30.

### B-08 — Update assigned days after editing a saved look

- **Status:** open, **deferred to Phase E**. Candidate from the Step 3c decision review (D-3 option C).
- **Context:** assignment records keep an honest "Last worn / edited since" state when a look is edited (Step 3c D-3 option A). Fixing a typo in a look therefore leaves its assigned days wearing the earlier version, with no way to propagate the correction from the lookbook.
- **Impact:** a user who edits a look to fix one piece must open each assigned day and swap the piece by hand.
- **Proposal:** an explicit "Update N assigned days to match" action on the saved look, with a per-day preview of changed slots, the same replace confirmation and one-level undo as assignment, and the same manual-choice protections. Never automatic.
- **Guardrails:** never rewrite a day without an explicit preview; never touch the day's other role; decline leaves every day unchanged; lower-fit results remain allowed.
- **Deferred because:** it adds a second lookbook-to-days write path and multi-day undo burden; deferred to Phase E alongside Wardrobe batch upload, bulk ownership transitions and bulk deletion.

## Resolved

- **Step 1 mobile sub-nav placement** — moved above the glance card at ≤1024 px while keeping the full editorial hero. The nav is reachable within the first screen; the glance card follows it. (2026-11-30)
- **B-04 — One-tap wishlist → owned conversion** — implemented in `f60d6c7` (`WishlistPage.tsx`, `WardrobeContext.tsx`) with one-level undo preserving item ID, photo, notes, favourite state and selections. (2026-12-20)
- **B-10 — Clearing a look leaves empty selection shells** — resolved in `WardrobeContext.tsx` (`clearSelection`, `clearRoleSelections`) and `src/lib/packing.ts` (`pruneEmptySelections` called on load in `storage.ts` and on copy in `copyDay.ts`). (2026-12-21, Phases A/C)
- **B-03 — Route-level lazy loading & bundle size** — resolved in Phase D1 (`src/App.tsx`): all 6 page routes (`DayPlannerPage`, `LooksPage`, `TripPage`, `WardrobeInsightsPage`, `WardrobePage`, `WishlistPage`) are lazy-loaded via `React.lazy`, keeping `LoginPage` eager. Main JS chunk dropped from `760.46 kB` (`227.56 kB` gzip) at `cc15dd1` to `458.72 kB` (`147.02 kB` gzip) after D1–D3, with zero Vite >500 kB chunk warnings. Deep links, `LoginPage` flash-free load and `TripPrintView` verified in browser. (2026-12-21, Phase D1)
- **B-01 — Sidebar trip name wraps to a lone “Trip” line** — resolved in Phase D2 (`src/styles.css`, `.sidebar-trip-name` `clamp(19px, 1.4vw, 21px)` + `text-wrap: balance`); browser-verified on 1 line at `1440 px`. (2026-12-21, Phase D2)
- **B-02 — Route leg list clips the final leg** — resolved in Phase D2 (`src/styles.css`, removed `max-height: 590px` / `560px` caps on `.route-leg-list`); browser-verified all 9 legs visible with no clipping at `1440 px`. (2026-12-21, Phase D2)
- **B-06 — Trip hero heading overlaps `TripGlanceCard` at 1280 px** — resolved in Phase D2 (`src/styles.css`, `.trip-hero h1` `clamp(50px, 6.2vw, 92px)` and `clamp(48px, 6vw, 76px)` at `≤1180 px`); browser-verified no overlap or horizontal overflow at `1025`, `1180`, `1340` and `1440 px`. (2026-12-21, Phase D2)
- **B-07 — Wardrobe modal `Enter` submit-on-open & `.photo-replace` keyboard visibility** — resolved in Phase D2 (`ItemFormModal.tsx` deferred focus via `requestAnimationFrame`; `styles.css` `.photo-dropzone:focus-visible` / `:focus-within`); browser-verified with `Enter` open and keyboard focus. (2026-12-21, Phase D2)
- **B-09 — Modal focus lands one frame after open** — resolved in Phase D2 (`src/components/ui.tsx` `useLayoutEffect` panel focus before paint); browser-verified Tab/Shift+Tab trapping, Escape close and focus restoration. (2026-12-21, Phase D2)
