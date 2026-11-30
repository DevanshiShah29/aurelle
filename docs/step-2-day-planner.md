# Step 2 — Day Planner: Picker Search, Filters & Favourites

> Status: **APPROVED & CLOSED 2026-11-30.** Search, filters and favourites are implemented and QA-passed. Per-slot reroll is scoped separately in `docs/step-2b-reroll.md`.
> Parent roadmap: `docs/ux-roadmap.md`. Baseline: Step 1 approved (`5c652b3`).

---

## 1. Objective

Make a large wardrobe quick to search inside the day picker **without turning the screen into a control panel**.

The picker currently renders every piece in every category. With 26 tops and 91 pieces in the seeded wardrobe, finding one item is a long scroll. This slice adds:

1. Local search across the picker.
2. A small set of filters behind one disclosure.
3. Favourites, so pieces a user reaches for often can be surfaced without reorganising the wardrobe.

Per-slot stylist reroll is deliberately deferred to a later slice (Step 2b).

**Principle:** the editorial calm wins. Search is one quiet input, filters are collapsed by default, and a favourite is a small star — not a badge system.

---

## 2. Current picker (as built)

- Sticky planner toolbar: jump chips, primary/backup counts, Add piece.
- Selection intro: “Choose from your wardrobe”.
- Accordion category sections (Tops with a knitwear block, Bottoms, Skirts, Dresses, Outerwear, Shoes, Accessories).
- Each section shows all matching items, newest first, with role buttons.
- No search, filter, sort or favourite control.
- `visibleSections` is computed in `DayPlannerPage` from `state.wardrobe` and the day's selections.

---

## 3. Scope for this slice

| Included | Deferred |
| --- | --- |
| Picker search across name, ID, colour, style, season and notes | Colour-family filters |
| Season and warmth filters | Sort control |
| Favourites-only filter | Multi-select filters |
| Favourite toggle in the picker and wardrobe | Saved filter presets |
| Result count and empty state | Per-slot stylist reroll (Step 2b) |
| Selected pieces always visible and removable | Global search outside the picker |

---

## 4. UX design

### 4.1 Search

A single quiet row below the selection intro, above the category sections:

```
[ Search your wardrobe…                    ]  [ Filter (2) ]
```

- Placeholder: “Search your wardrobe — try ‘black midi’ or ‘SK3’”.
- Matches the same haystack as the wardrobe page: name, ID, category, colour, style, season, notes.
- Case-insensitive, trimmed, no debounce (91 items is trivial).
- A clear (×) button appears when the field has text.
- When active, a quiet summary appears: “Showing 12 of 91 pieces · Clear”.
- Nothing is added to the sticky planner toolbar; the row scrolls with the selection area.

### 4.2 Filters

The **Filter** button opens a disclosure panel directly below the search row. It is not a modal, so it never interrupts styling.

- **Season:** Any · Winter · Spring · Summer · Monsoon · Autumn. Single-select. Pieces marked “All seasons” match every season.
- **Warmth:** Any · Light (1–2) · Medium (3) · Warm (4–5). Single-select.
- **Favourites only:** a toggle.
- **Clear all** appears only when something is active.
- Groups combine with AND. Within a group, one value at a time.
- The Filter button carries a small count of active groups, not a colour badge.
- An active summary sits under the row: “Winter · Warm · Favourites · Clear”.

Colour is intentionally left to search in this slice. A colour-family filter would need a curated mapping and 8–25 choices; the search field already matches colour words without adding chrome.

### 4.3 Favourites

- Add optional `favourite?: boolean` to `WardrobeItem`. Missing means not favourite.
- A small star toggle appears on:
  - **Picker cards:** in the title row, right-aligned, away from the P/B role buttons.
  - **Wardrobe cards:** in the card footer, beside the season; not a second floating circle next to the edit pencil.
- Active state is a filled star in the existing gold/rose accent; inactive is a quiet outline.
- `aria-pressed` and a label of “Add to favourites” / “Remove from favourites”.
- No counts, no separate “Favourites” section, no badge. The only surface change is the star and the filter toggle.
- The wardrobe filter toolbar gains one optional “Favourites” chip so the same set can be browsed there. This is a one-chip addition, not a new page.

### 4.4 Interaction rules

1. **Selected pieces always remain visible.** If a selected item does not match the query or filters, it is still shown in its section, marked selected. A user must always be able to remove a piece.
2. **Sections with no matches are hidden.** Sections with matches stay in their normal order.
3. **Auto-expand while searching or filtering.** A collapsed section that has matches opens visually; the user's manual collapse state is not overwritten, and returns when the search/filters clear.
4. **The jump rail follows the filtered sections.** If everything is filtered out, the rail hides and the empty state takes over.
5. **Empty state:** “No pieces match those filters” with a Clear all action. The look board above stays untouched.
6. **Clearing restores the previous state** — full list, previous collapse state, no jump-rail changes.
7. **No change to scoring, stylist output or selections.** This is a view filter only.

---

## 5. Data and state

- `WardrobeItem.favourite?: boolean` — optional, so no storage version bump or migration. Existing items read as not favourite.
- `updateItem` already spreads the previous item, so the flag survives edits. Verify it is not dropped by `ItemFormModal`'s draft merge.
- `addItem` creates new items without the flag (not favourite by default).
- Local picker state in `DayPlannerPage`: `search`, `season`, `warmth`, `favouritesOnly`, `filtersOpen`.
- Filtering logic moves into a small pure helper, `src/lib/wardrobeFilter.ts`, so the picker and wardrobe can share it and the rules are easy to reason about.

---

## 6. Files affected

| File | Change |
| --- | --- |
| `src/types.ts` | Optional `favourite` on `WardrobeItem` |
| `src/lib/wardrobeFilter.ts` | New pure matcher for query, season, warmth and favourites |
| `src/pages/DayPlannerPage.tsx` | Search row, filter disclosure, filtered sections, star toggle on cards |
| `src/pages/WardrobePage.tsx` | Star toggle on cards; optional Favourites chip |
| `src/components/ItemFormModal.tsx` | Verify favourite survives an edit (likely no change) |
| `src/styles.css` | Additive styles for the search row, disclosure, star and empty state |
| `src/context/WardrobeContext.tsx` | No change expected |

No route changes. No new dependencies.

---

## 7. Dependencies

1. `SEASON_OPTIONS` and `WARMTH_LABELS` already exist in `src/data/categories.ts`.
2. `updateItem` already persists item changes and handles category migration.
3. `DayPlannerPage` already computes `visibleSections`; the filter helper slots in before the existing sort.
4. The wardrobe search already establishes the haystack and clear-button pattern to reuse.
5. Mobile: the filter panel must sit in normal flow below the search row, never inside the sticky planner toolbar.

---

## 8. Regression risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| A selected piece is hidden by a filter and cannot be removed | High | Selected IDs always bypass the filter; show them in their section. |
| Auto-expand overwrites the user's manual collapse choices | Medium | Derive openness while a query/filter is active; never mutate `collapsedSections`. |
| The jump rail points at hidden sections | Medium | Build the rail from filtered sections; hide it when nothing matches. |
| Favourite flag is dropped when an item is edited | High | Verify `...item` survives the form submit; add a manual check. |
| Star button accidentally triggers a role selection | Medium | Keep it a separate button outside the role controls; verify with keyboard and touch. |
| Filter panel crowds the mobile picker | Medium | Collapsed by default; one row summary; no permanent chip bar. |
| Filtering is confused with selection | Medium | Copy says “Showing X of Y pieces”, not “selected”; selections remain counted in the look board. |
| Search state resets when leaving the day | Low | Accepted for this slice; documented behaviour. |
| Wardrobe star and edit pencil compete on touch | Medium | Put the star in the footer; keep the pencil where it is. |

---

## 9. Implementation phases

Each phase is independently testable and committed separately.

1. **Search.** Add the input, matcher, result summary, clear action, empty state, and the selected-items-bypass rule.
2. **Filters.** Add the disclosure, season and warmth groups, active summary, and jump-rail integration.
3. **Favourites.** Add the optional field, star toggles in picker and wardrobe, the favourites-only filter, and verify edit preservation.
4. **Polish and regression.** Mobile/desktop pass, keyboard and focus, reduced motion, build, screenshots.

---

## 10. Acceptance criteria

- Typing “black midi” or an item ID finds the piece across sections.
- Season and warmth filters narrow the grid, and “All seasons” pieces appear in every season filter.
- Favourites toggle on the picker and wardrobe, persist across reloads and pages, and survive an edit.
- A selected piece remains visible and removable under any search or filter.
- Clearing search and filters restores the full list and the previous collapse state.
- The picker gains no permanent toolbar and no new badge clutter at 390, 768 or 1440 px.
- Build passes, no console errors, and keyboard focus is visible on search, filter, star and role controls.

---

## 11. Out of scope

- Per-slot stylist reroll and accept/swap — now scoped separately in `docs/step-2b-reroll.md`.
- Colour-family filters.
- Sort controls in the picker.
- Multi-select or saved filter presets.
- Global search outside the day picker.
- Bulk wardrobe actions (Step 3).
- Any change to scoring, stylist logic or storage shape beyond the optional flag.

---

## 12. Decisions resolved at review

All six decisions were approved on 2026-11-30:

1. **Filter set** — season + warmth + favourites. Colour families deferred.
2. **Favourite placement** — picker title row and wardrobe footer.
3. **Wardrobe Favourites chip** — include it now, as one chip.
4. **Auto-expand** — derived only while a search or filter is active; the manual collapse state is never overwritten.
5. **Filter persistence** — reset per day.
6. **Selected items** — always visible, even when they do not match.

**Additional approved detail:** clearing the search restores the previous section expansion state rather than leaving every section expanded. The search row disables the manual collapse toggle while active so that state cannot be rewritten invisibly.

---

## 13. Approval checklist

- [x] Objective and scope in sections 1–3 agreed.
- [x] UX rules in section 4 agreed.
- [x] Data change in section 5 agreed.
- [x] Regression risks in section 8 accepted or mitigated.
- [x] Phase order in section 9 agreed.
- [x] Decisions in section 12 resolved.
- [x] Per-slot reroll confirmed as a separate later slice.

Approved 2026-11-30. Implementation proceeds phase by phase with a build and regression check after each.

---

## 14. Implementation log

### Commits

| Phase | Commit | Change |
| --- | --- | --- |
| 1 | `6e61b17` | Picker search, multi-word matcher, selected-item bypass, auto-expand with preserved collapse state, empty state, filtered jump rail |
| 2 | `cf72051` | Filter disclosure, season and warmth groups, active count and summary, clear-all, jump-rail integration |
| 3 | `e825b5a` | Optional favourite flag, picker and wardrobe stars, Favourites-only picker filter, wardrobe Favourites chip, shared search matcher |
| 3b | `798785b` | Active filter summary announced as a polite live region |
| 4 | `ca62313` | QA fixes: punctuation-safe search, debounced result announcements, two-line picker titles on phones |

### Phase 1 regression checks (2026-11-30)

- `npm run build` (`tsc --noEmit` + Vite) passed.
- No console errors on `/trip/day/:id`.
- “black midi” returns the two black midi skirts; “SK3” returns the white tiered maxi skirt by ID.
- A selected top (T22) remains visible and marked Primary while searching for “SK3”; the result count includes it and the jump rail lists both Tops and Skirts.
- A manually collapsed Skirts section auto-opens for “SK3”, then returns to collapsed when the search clears; the collapse toggle is disabled while searching.
- “zzzz” shows “No pieces match that search”, hides the jump rail, and the empty-state Clear action restores all 91 pieces.
- Clearing the field keeps focus in the search input; focus-visible styling shows a rose ring around the field.
- Moving to Day 2 and back resets the search for each day; the full list returns.
- Search row is absent on an empty wardrobe and adds nothing to the sticky planner toolbar.

### Phase 2 regression checks (2026-11-30)

- `npm run build` passed. Vite prints its advisory for the single JS chunk crossing 500 kB; there is no build error.
- No console errors.
- Winter leaves 66 pieces; Winter + Warm leaves 8; Spring + Warm, Summer + Warm, Monsoon + Warm and Autumn + Warm each produce the filtered empty state.
- A piece marked “All seasons” (T2) appears under both Winter and Autumn filters.
- The Filter button count reflects active groups (1 for Winter, 2 for Winter + Warm), and the summary reads “Winter · Warm”.
- A selected non-matching top (T22) remains visible under Winter + Warm and disappears once deselected.
- A manually collapsed Bottoms section auto-opens when Winter is applied and returns to collapsed when filters clear.
- The empty state reads “No pieces match those filters”, hides the jump rail, and Clear all restores 91 pieces while leaving the panel open.
- Moving to Day 2 resets season, warmth, the panel and the count; returning to Day 1 starts clean again.
- Layout verified at 390, 768 and 1440 px.

### Phase 3 regression checks (2026-11-30)

- `npm run build` passed; no console errors.
- The picker star toggles `aria-pressed` and its label between “Add to favourites” and “Remove from favourites”.
- Favourites-only shows only starred pieces; a selected non-favourite still bypasses the filter and disappears when deselected.
- The wardrobe Favourites chip counts the starred pieces and browses them; its empty state offers “Show all pieces”.
- A favourite survives an edit-save through `ItemFormModal`, a full page reload, and navigation between the picker and wardrobe.
- New pieces have no flag; existing stored pieces read as not favourite without a schema migration.

### Final QA pass (2026-11-30, `ca62313`)

**Search edge cases.** “BlAcK MiDi”, `"  black   midi  "`, “black, midi”, “black-midi”, “blac mid”, “v-neck” and “sweaters & knitwear” all match their pieces. Punctuation-only input (“!!!”) is treated as no search and leaves the full 91-piece list. “midi!” finds the four midi pieces. Match is case-insensitive, trimmed, punctuation-tolerant and partial-word friendly.

**Filter interactions.** With “black midi” active, adding Winter + Warm + Favourites leaves only the selected T22 (which does not match) and keeps it removable. Changing Season to Spring while searching updates the count and summary; selecting “Any” in Warmth clears only that group (count 3 → 2). The filter-summary Clear removes every group but keeps the search. The empty-state Clear all removes both. Deselecting T22 while it does not match removes it immediately; clearing the search then restores all 91 pieces.

**Expansion state.** Tops and Bottoms were collapsed manually. Searching “skirt” reopened Tops because it had a match and hid Bottoms. Clearing the search restored both to collapsed and left the other sections open. No manual state was overwritten.

**Favourites.** Four and five synchronous star clicks resolved to the expected even/odd state. Toggling in the picker, navigating to the wardrobe and toggling rapidly there, then returning to the picker stayed consistent. A favourite survived an edit-save, a full reload and cross-view navigation; the final cleanup left T22 unstarred.

**Accessibility.** Enter opens and closes the Filter disclosure while focus stays on the button. Space and Enter both toggle the star and update `aria-pressed` and its label. The visible count is no longer a live region; a hidden polite status announces the settled count after 600 ms, stays silent while typing, clears when filtering ends, and does not queue one message per keystroke. The filter summary announces discrete changes immediately.

**Responsive titles.** With one-line titles, 90 of 91 seeded picker names truncated at 390 px and several same-section pairs collided (“Red Gingham”, “Black Leather”, “Navy Varsity”). A two-line clamp reduces this to 19 clamped names with no same-section collision; “Red Gingham Tie-Shoulder” and “Red Gingham Puff-Sleeve” remain distinguishable. Cards stay a uniform 305 px high at 390 px.

**Bundle.** The main JS chunk measured 496.96 kB (gzip 148.41 kB) at `32afc99` before Step 2 and 504.92 kB (gzip 150.52 kB) at `ca62313`: about +8 kB minified (+1.6%). The advisory is tracked as B-03 and is not a blocker.

**Visual review pack:** `docs/review/step-2/index.html` (local, gitignored) contains 1440 px, 768 px and 390 px captures of search results, the filter disclosure, the wardrobe favourite treatment and the two-line title context.

---

## 15. Sign-off

**Approved 2026-11-30.** The approved picker, filters and favourites work is closed. B-01, B-02 and B-03 remain unscheduled in `docs/ux-backlog.md`. Per-slot reroll is a separate slice, scoped in `docs/step-2b-reroll.md`; it has not been implemented.
