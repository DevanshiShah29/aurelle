# Aurelle — UX Backlog

> Deferred polish and pre-existing issues. Items here are **logged, not scheduled**. Promote one into a scoping document when it is ready for review.
>
> Source for the first entries: the Step 1 desktop visual review, 2026-11-30.

## Open

### B-01 — Sidebar trip name wraps to a lone “Trip” line

- **Status:** open, unscheduled.
- **Context:** at 1440 px the 268 px sidebar renders a long trip name at 22 px display serif. “Uttarakhand Road Trip” breaks into “Uttarakhand Road” / “Trip”.
- **Impact:** editorial polish; the isolated word looks unintentional.
- **Options:** reduce the sidebar trip-name size, clamp to two lines with an ellipsis, or widen the sidebar.
- **Guardrail:** do not shorten the user's trip name itself.
- **Not a Step 1 regression.**

### B-02 — Route leg list clips the final leg

- **Status:** open, unscheduled.
- **Context:** `.route-leg-list` uses `max-height: 590px` with internal scrolling. At a 1200 px viewport the last leg is partly hidden.
- **Impact:** the final drive day is easy to miss, although the map still exposes it.
- **Options:** let the list grow to the map height, add a visible fade/scroll affordance, or make the list collapsible.
- **Not a Step 1 regression.**

### B-03 — Main JS chunk crosses Vite’s 500 kB advisory

- **Status:** open, unscheduled, tracked. Step 2b sign-off did not promote it.
- **Context:** the main app chunk grew from 496.96 kB (gzip 148.41 kB) at `32afc99` before Step 2 to 504.92 kB (gzip 150.52 kB) at `ca62313` for the picker, filters and favourites (+1.6%). The Step 2b read-only swap tray (`946d446`) brought it to 511.81 kB (gzip 152.41 kB), another +6.9 kB. The Phase 4 polish finished at 515.78 kB (gzip 153.69 kB). Total growth is about 19 kB minified across Step 2 and 2b.
- **Impact:** a build advisory, not a failure. The background-removal WASM remains the dominant asset; first paint is unaffected by the few kilobytes.
- **Options:** split the day planner and wardrobe routes, or raise the warning limit when a deliberate code-splitting pass is scheduled.
- **Not a Step 2 or Step 2b blocker.** The advisory alone is not a reason to start optimisation work; leave it for a planned pass.

### B-04 — One-tap wishlist → owned conversion

- **Status:** open, unscheduled.
- **Context:** ownership is now independent of wardrobe status, and a wishlist piece can already be converted by editing it and choosing **I own this**. That works, but it still takes an edit-form round trip.
- **Impact:** buying a wishlist piece should feel like a natural end to the shopping loop rather than a separate wardrobe-entry task.
- **Proposal:** add a single **Mark as owned** action on wishlist cards and/or the item detail, updating the existing piece in place.
- **Guardrails:** never create a duplicate item or change the piece's ID. Preserve its photo, colours, notes, favourite state and any outfit selections. Keep ownership independent of status. Remove the wishlist marker and update ownership counts immediately.
- **Added:** 2026-11-30.

### B-05 — Normalise material names across stored data

- **Status:** open, unscheduled.
- **Context:** the material picker uses a canonical list, and read-time lookup already folds variants such as **Rayon**, **Viscose** and **Rayon/Viscose** into one label. Values imported from future sources could still use blends or vendor spellings such as “Cotton blend” or “Poly/cotton”, which would split one material family across several filter chips.
- **Impact:** fragmented material counts and filters as the wardrobe grows or is imported.
- **Proposal:** normalise material values on save, keep a single alias map for common variants, and run a one-off migration for existing stored values.
- **Guardrail:** never silently discard an unrecognised material — keep it under **Other** until it is explicitly mapped.
- **Added:** 2026-11-30.

### B-06 — Trip hero heading slightly overlaps `TripGlanceCard` at 1280 px

- **Status:** open, unscheduled.
- **Context:** at `1280×800` on `/#/trip`, the right edge of the large `"Uttarakhand"` `<h1>` in `.trip-hero` can sit slightly behind the left edge of `.trip-glance-card`.
- **Impact:** minor visual polish at narrow desktop widths (`~1025–1340 px`).
- **Proposal:** adjust the `.trip-hero h1` `clamp(...)` sizing or `.trip-hero` column gap/tracks at intermediate desktop widths so the title never crosses into `.trip-glance-card`.
- **Added:** 2026-12-01.

### B-07 — Wardrobe modal `Enter` submit-on-open & `.photo-replace` keyboard visibility

- **Status:** open, unscheduled.
- **Context:** pressing `Enter` on a focused `.wardrobe-photo-button` opens `ItemFormModal` and can immediately trigger form submission (`"… updated"` toast) because `autoFocus` moves focus to the item name `<input>` while the key event completes (`Space` opens without submitting). Inside the modal, `.photo-replace` is hidden at `opacity: 0` unless hovered, so keyboard-focus users on `.photo-dropzone` don't get a visible `"Replace photo"` label.
- **Impact:** keyboard navigation and accidental no-op saves when editing wardrobe pieces.
- **Proposal:** defer modal focus by a frame (`requestAnimationFrame`) or guard against the opening `Enter` key, and reveal `.photo-replace` on `.photo-dropzone:focus-visible` (and `:focus-within`) as well as `:hover`.
- **Added:** 2026-12-01.

### B-08 — Update assigned days after editing a saved look

- **Status:** open, unscheduled. Candidate from the Step 3c decision review (D-3 option C).
- **Context:** assignment records keep an honest "Last worn / edited since" state when a look is edited (Step 3c D-3 option A). Fixing a typo in a look therefore leaves its assigned days wearing the earlier version, with no way to propagate the correction from the lookbook.
- **Impact:** a user who edits a look to fix one piece must open each assigned day and swap the piece by hand.
- **Proposal:** an explicit "Update N assigned days to match" action on the saved look, with a per-day preview of changed slots, the same replace confirmation and one-level undo as assignment, and the same manual-choice protections. Never automatic.
- **Guardrails:** never rewrite a day without an explicit preview; never touch the day's other role; decline leaves every day unchanged; lower-fit results remain allowed.
- **Deferred because:** it adds a second lookbook-to-days write path and its own undo burden; Step 3c ships the honest record state first.

### B-09 — Modal focus lands one frame after open

- **Status:** open, unscheduled. Found during the Track 0 keyboard checks (2026-12-03); pre-existing, not introduced by Track 0.
- **Context:** `Modal` moves focus to its panel inside `requestAnimationFrame` after opening. A `Tab` pressed in that same frame runs before focus lands, so the key can move focus into the page behind the dialog; the trap only protects once focus is inside. Reproduced once while opening the discard dialog and pressing Tab immediately.
- **Impact:** very narrow race. Keyboard users who open with `Enter` rarely reach `Tab` within one frame, and `Escape` still works because the key handler is document-level. No data loss observed.
- **Proposal:** focus the panel in a layout effect (or focus the first focusable element on mount) so the dialog owns focus before the next paint; keep the existing trap, restore and `autoFocus` precedence.
- **Guardrails:** do not regress Escape, Tab/Shift+Tab wrapping, focus restore to the trigger, or `autoFocus`-first behaviour. Verify with the discard dialogs and the assign modal.
- **Added:** 2026-12-03.

### B-10 — Clearing a look leaves empty selection shells

- **Status:** open, unscheduled. Found during the 2026-12-03 test-data cleanup; pre-existing. The empty shells are **accepted for now** as the app’s current cleared representation; this item owns the source-level fix.
- **Context:** `clearSelection` deletes the role from a category but keeps the category object and the day key. Clearing a day that only had `tops.primary` leaves `uttarakhand-day-N: { tops: {} }` in persisted state. The four days cleared during cleanup now hold empty shells instead of no entry.
- **Impact:** data hygiene, not user-visible — the days render as empty looks. It makes “was this day ever styled?” ambiguous, makes state diffs noisy, and lets empty objects accumulate over time.
- **Proposal:** prune empty category and day objects when the last role is cleared (write-time), or normalise them on load before persisting.
- **Guardrails:** never drop a category or day that still holds any role; keep the Step 3 clear-look undo restoring the exact prior look; no migration needed if pruning happens on the next write or load.
- **Added:** 2026-12-03.

## Resolved

- **Step 1 mobile sub-nav placement** — moved above the glance card at ≤1024 px while keeping the full editorial hero. The nav is reachable within the first screen; the glance card follows it. (2026-11-30)
