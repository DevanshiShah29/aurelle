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

## Resolved

- **Step 1 mobile sub-nav placement** — moved above the glance card at ≤1024 px while keeping the full editorial hero. The nav is reachable within the first screen; the glance card follows it. (2026-11-30)
