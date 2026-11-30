# Aurelle — Day Planner Experience Review

> Status: **APPROVED 2026-11-30 as the basis for Step 3 scoping. Review only; not an implementation plan. No source changes.**
> Date: 2026-11-30 · Baseline: Step 2b signed off at `eb7319c` · Parent roadmap: `docs/ux-roadmap.md` · Step 3 scope: `docs/step-3-day-planner-workflow.md`

---

## 1. Scope and method

This review looks at the Day Planner as one experience, not as a feature audit. It covers the day header, hints, map, stylist recommendation, applied looks, swap flow, picker, search, filters and favourites at 390, 768, 1000 and 1440 px.

The review used the real app with the seeded 91-piece wardrobe on Day 1 (“Delhi to Almora”). The primary look was populated and the backup was empty for the populated-state checks; the empty look state was also reviewed before applying a look. Measurements are CSS pixels from the running app. Screenshots are in `docs/review/day-planner/`.

Step 2b’s mechanics — slot isolation, preview safety, undo and focus return — were signed off separately and are treated as working here. This review asks whether the whole page makes sense around them.

---

## 2. Verdict

The Day Planner still feels like Aurelle: editorial, warm and visually distinctive. The individual pieces are not the problem. Search, filters, favourites and swapping each work, and the primary/backup language is consistent.

The friction is structural:

1. **The current look is not the centre of the page.** Context, map and the stylist recommendation come first. On mobile, the current looks begin around 3,700 px down a 22,280 px page.
2. **The page shows the outfit in more than one place without making the relationship clear.** The stylist recommendation and the applied look both render a six-piece collage and both show a score. After a swap, those scores can disagree (8.6 recommended vs 9.0 current), and the “Wear this as primary” action still offers to replace the current look with the lower-scoring recommendation.
3. **Choosing pieces and refining a look are two separate workspaces.** The picker is 11,552 px tall at 1440 and 16,370 px at 390; search and filters sit at its top, while swapping sits at the bottom of a 1,269–1,503 px look card. The user has to move between them with no compact “look” anchor.
4. **Tablet is the weakest layout.** At 768 px the picker becomes one card per row in a 694 px grid, producing a 48,264 px selection area — worse than either mobile or desktop.

None of this argues for a redesign. It argues for a clearer hierarchy, a shorter distance between choosing and seeing, and one unambiguous “current vs suggested” model.

### The six review questions, answered

| Question | Short answer | Findings |
| --- | --- | --- |
| Clear visual and decision-making hierarchy? | Not fully. The current look is below context and recommendation, and editing beats styling in the hero. | D-01, D-02, D-03 |
| Easy to understand and complete a day’s outfit? | The individual steps are clear, but choosing and seeing are too far apart, especially deep in the picker. | D-04, D-05 |
| Do search, filters, favourites and swapping feel cohesive? | Each is visually consistent, but search results are ambiguous and swapping sits in a different workspace. | D-04, D-07 |
| Are primary and backup understandable at a glance? | Yes at 1440; no below 1180, where they stack, and the mobile rationale is clipped. | D-03, D-06 |
| Is anything repetitive, unnecessarily prominent or buried? | Two outfit collages and two scores; route metadata repeats; clear-look is prominent; swap is buried. | D-03, D-08, D-09, D-10 |
| Calm and usable on mobile? | Mostly. No horizontal overflow, but the sticky toolbar is heavy, the jump rail clips and targets are small. | D-06, D-08, D-11 |

---

## 3. Severity key

- **High** — distorts the core loop or can lead to a wrong/destructive action; should be resolved before Step 3 scope.
- **Medium** — clear friction or ambiguity with a workaround; worth carrying into Step 3 planning.
- **Low** — polish, consistency or small accessibility issue; can wait.

---

## 4. Findings at a glance

| ID | Finding | Severity |
| --- | --- | --- |
| D-01 | The current look sits below context and recommendation; the core task starts several screens down | **High** |
| D-02 | “Edit day details” is visually stronger than “Choose your pieces” in the day hero | Medium |
| D-03 | The recommendation and the current look duplicate the outfit and compete with two scores; applying the recommendation can overwrite a better current look | **High** |
| D-04 | Picker and looks are separate workspaces; search/filter are not reachable deep in the picker, and the swap row is buried at the bottom of the look card | **High** |
| D-05 | At 768 px the picker collapses to one card per row and wastes half the width | **High** |
| D-06 | Primary and backup cannot be compared at a glance below 1180 px; at 390 the recommendation rationale is clamped to two lines | Medium |
| D-07 | Search keeps selected non-matches visible but does not explain them, and the result count includes them | Medium |
| D-08 | The mobile sticky toolbar is tall, translucent and overlaps content; the jump rail clips at rest | Medium |
| D-09 | “Clear primary/backup look” is destructive, prominent and has no confirmation or undo | Medium |
| D-10 | Route metadata and explanatory copy repeat across sections | Low |
| D-11 | Favourite and filter targets are below the app’s 44 px touch standard | Low |

---

## 5. Detailed observations

### D-01 — The current look is buried under context and recommendation

**Observation.** The page order is: day hero → weather/hints → map → stylist recommendation → current looks → picker. The current look is the thing most users came to see or adjust, but it is not reachable until after the map and a full recommendation card.

**Evidence.**

| Viewport | Current looks start | Page height | Stylist card | Picker starts |
| --- | ---: | ---: | ---: | ---: |
| 1440 px | 2,534 px | 16,010 px | 1,068 px | 4,269 px |
| 1000 px | 2,817 px | 23,800 px | 1,036 px | 7,484 px |
| 768 px | 3,273 px | 54,298 px | 1,472 px | 5,801 px |
| 390 px | 3,685 px | 22,280 px | 2,056 px | 5,685 px |

At 390 px, the current looks begin about 5.8 viewports down. The stylist card alone is 2,056 px tall. The “Choose your pieces” link in the hero does jump to the picker, but it skips the looks entirely, so the shortcut solves one distance and creates another.

The 1440 px capture shows how much context precedes the working area; the first screen is almost entirely day hero and map. See `review/day-planner/desktop-top.jpeg`, `review/day-planner/mobile-top.jpeg` and `review/day-planner/mobile-looks.jpeg`.

**Severity.** High.

**Recommendation.** Treat the current look as the anchor of the page. Put a compact current-look summary near the top — role, score, piece count and a jump to each look — and let the map and stylist recommendation sit below or collapse. On mobile, the map is context, not a decision surface; it should not push the look five screens down.

---

### D-02 — The hero privileges editing over styling

**Observation.** In the day hero, “Edit day details” is a bordered button; “Choose your pieces” is a text link. The secondary task is visually stronger than the primary one.

**Evidence.** At 390 px, “Edit day details” is a 149 × 44 px bordered button; “Choose your pieces” is a 145 × 44 px text link with no container. At 1440 px the contrast is larger: 149 × 38 px vs 145 × 27 px. The bordered control wins the first glance.

**Severity.** Medium.

**Recommendation.** Make the styling action the primary hero action — “Style this day” or “Choose pieces” — and demote editing day metadata to a quieter text action. Keep the weather and route detail available, but do not let them compete with the main task.

---

### D-03 — Recommendation and current look duplicate the outfit and compete on score

**Observation.** The stylist card renders a primary and backup outfit; the look board renders the applied primary and backup outfit again. Both show a score. After a slot swap, they can disagree.

**Evidence.** On the reviewed Day 1 state, the stylist card showed **8.6/10** for both recommendations; the applied primary look showed **9.0/10** and the applied backup **8.8/10** after a swap. The stylist card still offered “Wear this as primary.” See `review/day-planner/stylist-8.6.jpeg` and `review/day-planner/looks-9.0.jpeg`.

This is not only repetition. “Wear this as primary” is an explicit whole-look replacement, but the UI does not say that the current look scores higher, or what would change. A user who has just refined a slot could replace a 9.0 look with an 8.6 recommendation in one tap. The stylist card’s own undo is a safety net, but the consequence is not visible before the tap.

The two collages also make the page longer: the stylist card contributes six image tiles and 1,068 px at 1440; the look board contributes another six tiles and 1,605 px. At 390 the stylist card alone is 2,056 px.

**Severity.** High.

**Recommendation.** Make the relationship explicit: “Recommended 8.6” vs “Current 9.0”, with a short statement of what applying would replace. If the current look is higher, soften or relabel the apply action rather than presenting it as the obvious next step. Longer term, consider one look board with a Suggested/Current switch instead of two full collages.

---

### D-04 — Choosing and refining are separate workspaces, and the swap row is buried

**Observation.** Search, filters, favourites and manual Primary/Backup selection live in the picker. Swapping lives at the bottom of each look card. The page has no persistent compact look to orient the user while they are deep in the picker.

**Evidence.** At 1440 the picker starts at 4,269 px and is 11,552 px tall; at 390 it starts at 5,685 px and is 16,370 px tall. Search and filter sit at the top of that area and are not sticky. The sticky toolbar contains only “Jump to”, counts and “Add piece”.

The primary look card is 1,503 px tall at 1440 and 1,269 px at 390. Its swap row starts 1,048 px below the card top at 1440 and 748 px below at 390 — roughly one-and-a-half mobile viewports below the “Primary look” heading. The mobile capture `review/day-planner/mobile-swap-row.jpeg` shows the row only after the full collage.

Deep in the picker, the only feedback is “Primary 6 / Backup 0”. To see the composed look or use “Swap a piece”, the user must scroll back through the picker and then through the look card.

**Severity.** High.

**Recommendation.** Give the picker a compact, persistent look anchor — a small primary/backup summary with a “View looks” jump — and keep search/filter reachable from the sticky toolbar. Surface “Swap a piece” near the look heading, or as a per-piece affordance, rather than only at the end of the collage. This is about shortening the loop, not adding another panel.

---

### D-05 — Tablet collapses the picker to one card per row

**Observation.** The 768 px layout is the least efficient of the reviewed widths. The picker becomes one card per row, leaving half of each row empty, so 91 pieces produce a 48,264 px selection area.

**Evidence.** At 768 px the selection grid is 694 px wide; each card is 343 × 508 px and the gap is 12 px. Two cards need 343 + 343 + 12 = 698 px, so the second card wraps. The result is one 343 px card in a 694 px row. By comparison, 390 px uses two 159 px cards (selection area 16,370 px) and 1000 px uses three roughly 244 px cards (16,080 px). The 561–820 px range inherits the 50%-minus-4px card basis but keeps the 12 px gap, so it cannot fit two cards.

**Severity.** High.

**Recommendation.** Restore a two-up picker across the tablet range; the current card basis and gap are incompatible. Re-check the 600–820 px band after the fix, because that is where the layout currently loses the most density.

---

### D-06 — Primary and backup are not comparable at a glance below 1180 px

**Observation.** At 1440 px the look board is a two-column grid (529 px per card). At 1000, 768 and 390 px it becomes one column, so the backup sits below the primary. On mobile, the primary card alone is 1,269 px tall, and the backup follows it. Comparing the two requires a long scroll.

The stylist comparison is two-up at 390 px, but each option is only 159 px wide and the rationale is clamped to two lines. The primary rationale has a client height of 35 px against 86 px of content; the backup is 35 px against 69 px. Both lose most of their explanation.

**Evidence.** Grid columns: 1440 px → `529px 529px`; 1000/768/390 px → one column. At 390 px the stylist compare grid is `159px 159px`, and `.stylist-compare-summary` uses `-webkit-line-clamp: 2`. See `review/day-planner/mobile-looks.jpeg` and `review/day-planner/mobile-stylist.jpeg`.

**Severity.** Medium.

**Recommendation.** Add a compact two-up summary above the full cards — role, score, piece count, maybe one thumbnail each — so the comparison survives the stacked layout. On mobile, either let the recommendation rationale expand or make it tappable instead of clamping it to two lines.

---

### D-07 — Search keeps selected non-matches visible without explaining them

**Observation.** Selected pieces intentionally bypass search and filters so they remain removable. That is the right behaviour, but the UI does not explain it, and the result count includes those pieces.

**Evidence.** Searching “skirt” at 390 px returned 22 pieces. The visible cards included the selected Burgundy sweatshirt, navy teddy sweater, black leggings, puffer jacket, white sneakers and faux fur stole alongside the actual skirts and dresses. The summary still said “Showing 22 of 91 pieces”. See `review/day-planner/mobile-search-skirt.jpeg`.

The selected cards carry P/B flags, so the state is recoverable, but the first impression is that search is unreliable.

**Severity.** Medium.

**Recommendation.** Keep the bypass, but name it: “16 matches · 6 selected pieces kept visible”, or group selected pieces under a small “Selected” label. Exclude bypassed pieces from the match count so the summary means what it says.

---

### D-08 — The mobile sticky toolbar is heavy and overlaps the content it sits over

**Observation.** At 390 px the planner toolbar is 125 px tall and sticky below the 64 px header. That is 189 px of a 640 px viewport — about 30% — while scrolling a 16,370 px picker. Its translucent background lets the search summary and section headings show through, which reads as visual noise rather than calm.

The jump rail is 653 px wide inside a 360 px viewport; “Dresses” is clipped at rest, and there is no obvious scroll cue. Search and filter are below the rail and disappear once the user scrolls into the list.

**Evidence.** Toolbar height: 125 px at 390, 109 px at 768, 65 px at 1440. At 390 the jump rail has `clientWidth: 360` and `scrollWidth: 653` with `overflow-x: auto`. The filter-panel capture (`review/day-planner/mobile-filter.jpeg`) shows the toolbar sitting over the search area; the search capture shows the summary ghosting through it.

**Severity.** Medium.

**Recommendation.** Make the mobile toolbar opaque and more compact; consider replacing the full jump rail with a single “Jump to” disclosure, and keep a search/filter affordance in the bar. If the rail stays, add a clear fade or edge cue and ensure the active category is visible.

---

### D-09 — Clearing a look is destructive but styled like navigation

**Observation.** “Clear primary look” and “Clear backup look” appear as text links at the top of the looks section. Activating one immediately clears every slot in that role and shows a toast. There is no confirmation and no undo for this action; the Step 2b undo is specifically scoped to a single slot swap.

**Evidence.** `DayPlannerPage.clearRole` loops over every section and calls `clearSelection` for the role, then notifies. No confirmation state or undo record is created. The links are 27 px tall and sit beside the “Today’s looks” explainer.

**Severity.** Medium.

**Recommendation.** Treat clearing as a destructive action: confirm it, offer a one-step undo, or move it behind a quieter “More” control. At minimum, distinguish it visually from non-destructive text links.

---

### D-10 — Route metadata and explanatory copy repeat

**Observation.** The same context is stated more than once, adding length without adding decisions.

**Evidence.** “360 km” and “9–10 hours” appear as hero pills and again in the map aside (“360 km · 9–10 hours”). The independence rule appears in the look board (“Primary and backup are fully independent — choose the same piece in both if you love it”) and again in the picker intro (“The two choices are independent — selecting one never changes the other”).

**Severity.** Low.

**Recommendation.** Keep route metadata in one canonical place, preferably the map or the hero, not both. Let the look board own the independence explanation and let the picker intro point back to it rather than restating it.

---

### D-11 — Favourite and filter targets are below the app’s touch standard

**Observation.** The favourite star and the filter button are smaller than the 44 px targets used elsewhere in the app.

**Evidence.** At 390 px the favourite toggle is 32 × 32 px and the filter button is 79 × 40 px. Role buttons are 74 × 44 px, and Step 2b’s mobile actions meet 44 px. The star is repeated on every one of the 91 cards, so the small target is encountered constantly.

**Severity.** Low.

**Recommendation.** Enlarge the hit areas to 44 px without necessarily enlarging the glyph, and check spacing so adjacent stars and role buttons do not become easier to mistap.

---

## 6. What is working

- **Editorial identity.** The serif display type, warm paper palette and rose/sage role coding remain distinctive and calm. The page does not read like generic inventory software.
- **Role language.** Primary and backup are consistently labelled in the stylist, look cards, picker and toolbar. The colours carry through.
- **Search and filters.** The disclosure model and chip language match the wardrobe. Selected pieces staying visible is the right safety behaviour; it only needs explanation.
- **Swap mechanics.** The preview, explicit accept and one-level undo are sound, and the signed-off focus behaviour holds. The issue is placement, not the interaction model.
- **Empty states.** The empty primary/backup cards explain what to do and offer a direct “Browse your wardrobe” action.
- **Mobile stability.** There is no horizontal overflow at 390, 768, 1000 or 1440 px. The two-up mobile item grid and the bottom navigation preserve the lookbook feel.

---

## 7. What this means for Step 3

This review does **not** define Step 3 and does not propose an implementation sequence. It identifies four themes that should shape the scope:

1. **Shorten the distance between choosing and seeing.** The picker and the look board need a compact shared anchor; the user should not have to traverse a 16,000 px picker to check the outfit.
2. **Make “recommended” and “current” unambiguous.** One look, two states — not two collages and two unexplained scores.
3. **Fix the tablet density before adding more.** The 768 px picker is the clearest structural defect in the current experience.
4. **Protect manual work.** Clear-look and whole-look apply actions need to communicate what they will replace, or offer a reliable undo.

These are experience requirements, not a Step 3 feature list. The next gate is to review this document and agree which themes belong in Step 3.

---

## 8. Evidence notes

- Environment: in-app Chromium, seeded 91-piece wardrobe, Day 1 “Delhi to Almora”.
- Viewports measured: 390 × 640, 768 × 900, 1000 × 700 and 1440 × 900 CSS px. The 1440 capture was scaled to fit the review window; the measured layout viewport was 1440 px.
- The 768 and 1440 measurements use the same data and the same applied primary look. Search was cleared before the full-page height measurements.
- Screenshots are local, git-ignored review captures in `docs/review/day-planner/`; they are evidence, not part of the product. The measurements and findings stand without them.
- No source, schema, storage, seed or build changes were made for this review.
