# Step 2 — Day Planner: Picker Search, Filters & Favourites

> Status: **DRAFT — awaiting review. No code has been changed.**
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

- Per-slot stylist reroll and accept/swap (Step 2b).
- Colour-family filters.
- Sort controls in the picker.
- Multi-select or saved filter presets.
- Global search outside the day picker.
- Bulk wardrobe actions (Step 3).
- Any change to scoring, stylist logic or storage shape beyond the optional flag.

---

## 12. Decisions needed at review

1. **Filter set** — season + warmth + favourites (recommended) vs adding colour families now.
2. **Favourite placement** — picker title row and wardrobe footer (recommended) vs a second circular button beside the edit pencil.
3. **Wardrobe Favourites chip** — include now (recommended, one chip) vs picker-only for this slice.
4. **Auto-expand** — derived while searching (recommended) vs permanently opening matched sections.
5. **Filter persistence** — reset per day (recommended) vs URL parameter.
6. **Selected items** — always visible (recommended) vs hidden when they do not match.

---

## 13. Approval checklist

- [ ] Objective and scope in sections 1–3 agreed.
- [ ] UX rules in section 4 agreed.
- [ ] Data change in section 5 agreed.
- [ ] Regression risks in section 8 accepted or mitigated.
- [ ] Phase order in section 9 agreed.
- [ ] Decisions in section 12 resolved.
- [ ] Per-slot reroll confirmed as a separate later slice.

Once signed off, implementation proceeds phase by phase with a build and regression check after each.
