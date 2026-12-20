# Phase 2 — Wishlist: Organise, Mark Owned & Style With What I Own

> Status: **REVISED SCOPE — awaiting final review and explicit approval for implementation.**
> Direction approved with refinements on 2026-12-18; these refinements are incorporated below. **No implementation, code or storage changes are authorised until this revised document is reviewed and explicitly approved.**
> Baseline: `826155f` (`feat(lookbook): add organised lookbook and navigation`).
> Parent roadmap: `docs/ux-roadmap.md`. No Phase 3 Insights or Phase 4 Occasion Styling work is in scope.

---

## 1. Objective

Turn the read-only Wishlist placeholder into a small, useful shelf for pieces the user is considering, while keeping one source of truth: existing `WardrobeItem` records.

The phase should answer three questions in one place:

1. **What am I considering, and how much do I want it?** Lightweight priority, optional user-entered product link, and a clear path to edit or remove.
2. **Do I already own it?** One-tap **Mark as owned**, with a safe one-level undo.
3. **What could I wear it with?** Read-only **Style with what I own** suggestions using existing owned wardrobe pieces.

It also finishes the navigation cleanup started in Phase 1: Wardrobe defaults to **Owned** and drops its duplicate **Wishlist** segment, while Wishlist pieces stay available in the Lookbook and Day Planner pickers as they are today.

**Principle:** the Wishlist is still part of the same wardrobe, not a shopping cart. No second store, no price tracking, no retailer integration, and no automatic outfit writes.

---

## 2. Decisions already agreed

| Topic | Decision |
| --- | --- |
| Shopping metadata | Include optional **priority** and optional user-entered **product link**. **No price** or currency field in Phase 2. |
| Product link behaviour | User-entered `http(s)` URL only. No fetching, scraping, metadata extraction, image download, link preview or retailer integration. Never conflated with `imageUrl`. |
| Styling depth | Read-only **Style with what I own** suggestions and preview. No **Save as look**, no composer hand-off, no Lookbook or Day Planner write in this phase. |
| Mark as owned | One-tap action with a **one-level Undo** that reverses only the ownership change and preserves every other field and relationship. |
| Undo safety | Undo survives route changes, uses the current item rather than a stored snapshot, and never reverts unrelated edits. |
| Wishlist editing | Reuse the existing `ItemFormModal` and existing delete confirmation. |
| Wardrobe cleanup | Default to **Owned**, keep **All / Owned**, remove the duplicate **Wishlist** segment. Lookbook and Day Planner picker behaviour is unchanged. |
| Existing work | Preserve all pre-existing unstaged changes, including the unrelated `WardrobePage.tsx` edits and the isolated `styles.css` hunk. Never reset, overwrite or fold them into Phase 2. |

---

## 3. Current baseline

- Wishlist pieces are regular `WardrobeItem` records with optional `ownership?: 'owned' | 'wishlist'`. Missing ownership reads as owned.
- `isWishlist` / `isOwned` / `ownershipOf` already centralise ownership reads in `src/lib/ownership.ts`.
- `/wishlist` renders a read-only grid of wishlist pieces with a count and empty state.
- `ItemFormModal` already switches ownership between **I own this** and **Wishlist**, defaulting new pieces to owned.
- Wishlist counts already appear in navigation.
- Wardrobe currently defaults to **All** and has **All / Owned / Wishlist** segments.
- Wishlist pieces already remain selectable in the Lookbook and Day Planner pickers and carry their existing Wishlist markers there.
- Existing styling helpers are deterministic and local. There is no wishlist-specific styling surface.
- Wishlist fields are optional item fields inside the existing state payload. No storage migration, schema bump or backend change should be needed.

---

## 4. Scope

| Included | Excluded |
| --- | --- |
| Optional `wishlistPriority` and `productUrl` on `WardrobeItem` | Price, currency, purchase date, order history |
| Priority marker/toggle, sorting and filtering on Wishlist | Retailer API/scraping, link previews, automatic product data |
| Product-link entry in the edit modal and external link on cards | Product link used as a photo or sent to background removal |
| Mark as owned and one-level undo | Bulk mark-owned, multi-select, drag ordering |
| Read-only Style with what I own preview | Saving suggestions as looks, applying to days, composer hand-off |
| Wishlist card edit/delete using existing modals | New deletion flow or duplicate item creation |
| Wardrobe default Owned and removal of Wishlist segment | Changes to Lookbook or Day Planner picker availability |
| Focused helper tests plus fixture-based visual/interaction QA | Live API/Neon writes or data migration |
| No new dependencies | Phase 3 Insights, Phase 4 Occasion Styling, wear tracking |

---

## 5. UX design

### 5.1 Wishlist page and cards

The page keeps the editorial calm of the Phase 1 placeholder: eyebrow, **Wishlist** heading, short truthful subtitle, and live item count. Remove the “arrives in the next update” copy.

Each wishlist piece becomes a card containing:

- Photo, name, ID, category and colour, as today.
- Optional priority marker, when useful: **Must-have** or **Considering** (default).
- Optional **View product** external link when a valid product URL exists.
- Primary action: **Mark as owned**.
- Secondary actions: **Style with what I own**, **Edit**, **Delete**.

Cards are no longer one large nested link. They are structured cards whose photo/name are not wrapped around action buttons, so edit, delete, product link and style actions remain separate keyboard and touch targets. On narrow widths the action row wraps cleanly with no horizontal overflow; touch targets stay at least 44 px.

**Empty state**

- No wishlist pieces: keep the existing empty state, updated to point to adding/editing a piece as Wishlist.
- Items exist but a priority filter matches none: show “No pieces match this priority” with a Clear filter action.

**Toolbar**

- One compact priority filter: **All / Must-have / Considering**.
- One compact sort: **Must-have first** (default), **Recently added**, **Name A–Z**.
- **Must-have first** orders Must-have before Considering, then most recently added (`createdAt` descending), then ID for stable ties. Priority changes do not reshuffle items within the same priority group.
- **Recently added** is strictly creation order: `createdAt` descending, then stable IDs / existing creation order for ties. It never uses `updatedAt`. Editing or prioritising an item must not move it within this sort.
- Priority toggles are metadata-only: they never change `createdAt`, never change array/creation order, and must not change `updatedAt` (see §5.2).
- The existing item count remains the only count. Do not add shopping totals, badges or a stats row.

### 5.2 Priority and product link

**Priority**

- Optional `wishlistPriority?: 'must-have' | 'considering'` on `WardrobeItem`.
- Missing priority reads as **Considering** at render/helper time only. Loading or viewing a legacy item must not add the field, write it to state/storage, or rewrite the record.
- Two levels only; no numeric rank, drag ordering, reminders or deadlines.
- Each wishlist card has a quiet priority toggle/selector that switches between **Considering** and **Must-have** with an accessible label and `aria-pressed` state. The same field is available in the edit modal when ownership is Wishlist.
- Writes are immediate and persisted through the normal item update path.
- **Targeted priority write:** changing priority on a card updates only `wishlistPriority` (or clears it when returning to the default Considering). It must not modify `createdAt`, `updatedAt`, photo, notes or any other field, and must not rely on a whole-item rewrite that bumps `updatedAt`. If the field is changed as part of an edit-modal save that also changes other content, the normal edit semantics apply, but "Recently added" still sorts only by `createdAt`.
- Changing ownership never discards priority or product link. Owned pieces hide wishlist-only fields in the form but retain stored values if the piece is returned to Wishlist.

**Product link**

- Optional `productUrl?: string` on `WardrobeItem`, explicitly separate from `imageUrl`.
- Field in the edit modal when ownership is Wishlist: **Product link (optional)** with helper copy that it opens in a new tab and is never fetched or used as the photo.
- On submit, trim whitespace and accept only `http:` or `https:` URLs. Invalid entries show an inline field error and block that save; do not silently drop them. Empty/whitespace-only input clears the field. The stored value is the trimmed URL.
- On a card, only display the link after re-checking that the stored value is a valid trimmed `http(s)` URL. Render a quiet **View product** link with an external-link icon using `target="_blank"` and `rel="noopener noreferrer"` so it cannot access the opener or leak referrer data. Its accessible copy notes that it opens in a new tab.
- Never fetch the URL, resolve it server-side, preview it, read page metadata, or copy it into `imageUrl`. This applies both on save and on display/click.
- Never display the raw URL as a large card title; the item name remains primary.

### 5.3 Mark as owned and one-level Undo

**Mark as owned**

- Available directly on each Wishlist card. No confirmation dialog; Undo is the safety net.
- Updates only `ownership` to `'owned'` on the existing record. The piece keeps its ID, photo, colours, notes, priority, product link, favourite state, materials, and every selection/look/assignment reference.
- On success the piece leaves the Wishlist grid, and the Wishlist nav count updates immediately.
- No duplicate record is created and no ID changes. Day Planner selections, saved look picks, look assignments and trip links remain valid because they reference the same ID.

**Undo**

- One level only. The latest Mark as owned **supersedes** any previous undo entry; the older entry can no longer be applied.
- The undo offer lives at app level (not page-local state), so it remains available when navigating between Wishlist, Wardrobe, Lookbook, Trips and Day Planner routes. It is cleared on a full page reload and is never persisted.
- The offer remains available until dismissed, superseded by another Mark as owned, invalidated, or reloaded. Do not auto-hide it on the short ordinary-toast timer, and do not let an unrelated toast silently replace it.
- Undo is a **targeted ownership-only write**, never a snapshot restore:
  1. Look up the current item by ID in current state.
  2. Apply only if the item still exists and its current ownership is still `'owned'`.
  3. Set ownership back to `'wishlist'` while preserving every other current field, including unrelated edits made after Mark as owned.
- **Invalidation:** Undo is invalidated with no state change if the item was deleted, its ownership was explicitly changed again, or the current item can no longer be found. Selecting Undo on an invalid entry dismisses the offer and reports that no change was made.
- **Unrelated edits:** Editing a field other than ownership on the item after Mark as owned (for example notes, photo or product link) must **neither invalidate Undo nor be reverted by Undo**. The undo action re-applies only `ownership: 'wishlist'` to the latest version of the item, preserving those edits.
- Deleting an unrelated item or navigating does not invalidate a still-valid undo.
- Undo works through the same state update/sync path as normal edits; it must not replay an old whole-item copy.

### 5.4 Style with what I own

**Entry and preview**

- Each wishlist card has **Style with what I own**, enabled even when owned pieces are sparse.
- Opens a read-only modal/sheet showing up to three deterministic suggestions pairing the anchor wishlist piece with **owned** pieces only (`isOwned`).
- Each suggestion shows the anchor plus the owned pieces as a compact collage/row with name, ID and category. A short reason line explains why the pairing was suggested where practical, using existing metadata (for example colour harmony, season/warmth match, or a complementary category). If there is no meaningful metadata reason, omit the reason rather than inventing one or showing a misleading score.
- Include an explicit read-only label. The only action is Close/Done. There is no Save as look, Apply, Assign or other state-writing control in this preview.
- If the anchor is a top, combine with owned bottoms/skirts; if it is a bottom or skirt, combine with owned tops/knitwear; if it is a dress, treat it as the base and add owned supporting pieces where available; outerwear/shoes/accessories fill supporting slots from owned pieces.
- Prefer complete, wearable combinations. If no complete look can be formed, show at most one best partial pairing with a quiet “Missing: shoes” style note. If no suitable owned pieces exist, show an honest empty state explaining what owned pieces are needed rather than inventing an outfit or padding the list with weak pairings just to reach three.
- Never include another wishlist piece in the suggested owned pieces. The anchor is the only wishlist item shown.
- Suggestions are derived from existing local metadata and helpers (`category`, `color`, colour helpers, `style`, `season`, `warmth`, `comfort`, `walking`, `materials`). No AI service, network request, random shuffle, new scoring model for Day Planner, or change to existing stylist scoring.
- Sort ties deterministically (stable metadata order, then item ID) so the same wardrobe produces the same suggestions.

**No side effects**

- Opening, cycling or closing the preview must make zero writes to wardrobe state, looks, selections, assignments, storage or server. The preview reads a current-state snapshot and closes if the anchor disappears.

### 5.5 Editing, deletion and ownership changes

- **Edit** opens the existing `ItemFormModal` for that item. Wishlist-only fields appear only while ownership is Wishlist.
- **Delete** uses the existing confirmation and existing cleanup path. If the deleted item has an active Mark-as-owned undo entry, that entry is invalidated.
- Changing an item from Wishlist to Owned via the modal follows the same preservation rules as Mark as owned: same ID, all fields and references kept, card leaves Wishlist.
- Changing an item from Owned to Wishlist makes it appear on the Wishlist page with default Considering priority if none was stored, and retains an existing product link/priority if it was previously stored. It remains available in Lookbook/Day Planner pickers as today.

### 5.6 Wardrobe cleanup

- Wardrobe’s initial ownership segment becomes **Owned**.
- Keep **All / Owned**; remove the **Wishlist** segment and its unreachable segment-specific copy.
- **All** still shows all pieces, including wishlist pieces with their existing Wishlist marker. **Owned** shows only owned pieces.
- Clearing wardrobe filters returns to the Owned default rather than All/Wishlist.
- Remove the duplicate navigation path to a wishlist-filtered Wardrobe view; the dedicated Wishlist tab is the home for wishlist management.
- Do not change how Lookbook or Day Planner pickers make wishlist pieces available or how their Wishlist markers/counts behave.
- In `WardrobePage.tsx`, preserve the pre-existing unstaged colour-sort/default and label edits exactly. Phase 2 edits must be limited to the ownership-default/segment cleanup and must not reset or rewrite those hunks.

---

## 6. Data and persistence

### `WardrobeItem` additions (optional, backward-compatible)

| Field | Type | Default when absent | Notes |
| --- | --- | --- | --- |
| `wishlistPriority` | `'must-have' \| 'considering'` | `'considering'` | Meaningful only for wishlist pieces; retained if ownership changes. |
| `productUrl` | `string` | none | User-entered `http(s)` URL; independent of `imageUrl`. |

- No new store, table, API endpoint, version bump or migration. Wishlist remains a filtered view of `state.wardrobe`.
- Loading legacy state must not add fields. Legacy items missing `wishlistPriority` display as **Considering** in helpers/UI, but their stored record and keys remain unchanged until the user explicitly edits that field. Existing owned and wishlist records remain unchanged until a user action modifies them.
- Editing a legacy record writes a wishlist field only when the user sets or clears it. Returning priority to Considering clears the optional field; clearing the product link removes/empties it. Untouched fields stay absent, including when editing unrelated fields.
- `imageUrl` continues to mean only the source photo link. Product URL validation never touches photo handling or background removal.
- Sort semantics: **Recently added** uses `createdAt` only (creation order); it never reads `updatedAt`. Card priority toggles change only `wishlistPriority`, leaving `createdAt`, `updatedAt` and array position untouched.
- Mark-as-owned and undo are ownership-only item updates; they must not rewrite selections, looks, assignments, trips or change IDs.
- Undo state is in-memory only and is cleared on reload or restart. It never reaches storage/server.

---

## 7. Accessibility and interaction rules

- All card actions are real buttons or links; no clickable card wrapper containing nested controls.
- Priority control exposes its current state and action to assistive tech. Product link includes “opens in a new tab”.
- Style preview and edit modal use existing dialog focus handling: focus moves inside, Escape closes, focus returns to the trigger, background scroll is locked while open.
- The undo offer is announced politely, is reachable by keyboard, has a visible focus style, and its Undo and Dismiss controls meet touch target size.
- The Wishlist count and filter/sort results update with a polite live announcement where appropriate, without noisy repeated announcements on every render.
- At 390, 768 and 1440 px there is no horizontal overflow, no clipped action rows, and the preview remains usable at mobile height.
- Respect reduced motion for any toast/panel transitions. No new animation is required.

---

## 8. Files expected to change

| File | Change |
| --- | --- |
| `src/types.ts` | Optional `wishlistPriority` and `productUrl` on `WardrobeItem`; priority union type. |
| `src/lib/wishlist.ts` *(new)* | Pure helpers: priority default/label, URL validation, wishlist sorting/filtering, deterministic owned-only suggestion builder, undo guard helpers. |
| `src/context/WardrobeContext.tsx` | Ownership-only mark-owned helper, in-memory one-level undo state/action and invalidation rules. |
| `src/components/ui.tsx` | Global action-capable undo notice/toast treatment, without interfering with ordinary notices. |
| `src/components/ItemFormModal.tsx` | Wishlist-only priority and product-link fields; safe validation/persistence and preservation on ownership switch. |
| `src/pages/WishlistPage.tsx` | Full wishlist cards, actions, filter/sort, mark-owned undo trigger, edit/delete reuse, style preview trigger. |
| `src/pages/WardrobePage.tsx` | Default Owned and remove Wishlist segment only; preserve all pre-existing unstaged changes. |
| `src/styles.css` | Additive Wishlist/action/preview styles only; leave the pre-existing `.slot-outer.is-long` hunk untouched. |
| `tests/wishlist.test.mjs` *(new)* | Unit tests for helpers and invariant guards. |

No expected changes to `server/`, `src/lib/storage.ts`, routing, navigation items, `package.json`, dependencies, or existing Lookbook/Day Planner picker behaviour. Do not edit the already-modified `README.md`, `docs/look-mannequin-audit.md`, or `src/data/colourGroups.ts`.

---

## 9. Implementation phases (only after scope approval)

Each phase should be independently testable; commit boundaries to be confirmed at implementation time.

1. **Data + form + Wardrobe cleanup.** Optional fields, validation, edit modal preservation, Owned default and segment removal. Check legacy load/edit and preserve pre-existing hunks.
2. **Wishlist actions + Mark as owned + undo.** Cards, priority/filter/sort, edit/delete links, mark-owned path, app-level undo with guards.
3. **Style with what I own.** Deterministic pure suggestion builder and read-only preview with empty/partial states.
4. **QA and polish.** Fixture round-trip, keyboard/focus, responsive visual pass at 390/768/1440, regression checks and build.

---

## 10. Acceptance criteria

### Data and compatibility

- Existing stored state with no wishlist metadata loads with no added keys and no data rewrite.
- A legacy wishlist piece reads/displays as **Considering** with no product link without being rewritten; a legacy owned piece still reads as owned.
- Editing an unrelated field on a legacy item does not introduce new keys; setting priority or product link persists across reload; clearing removes it.
- A card priority toggle does not change `updatedAt`, `createdAt` or creation order; "Recently added" never reorders because of a priority toggle.
- Product links are trimmed and validated on save; invalid URLs (`javascript:`, `data:`, malformed, non-http(s)) show an inline error and are not saved.
- Product links open in a new tab with `noopener noreferrer`; no request is made to the product URL on save, render or click.
- Product link and `imageUrl` remain independent; changing one does not alter the other.
- Changing ownership never discards priority/product link or any other field.

### Wishlist organisation

- Wishlist shows only `isWishlist` pieces; count and empty state remain accurate.
- Priority toggle updates the marker and persisted value; filter and sort behave deterministically and ties stay stable.
- Edit opens the existing modal prefilled; delete uses the existing confirmation and cleanup.
- At 390 px card actions wrap without horizontal overflow or overlapping controls.

### Mark as owned and Undo

- Mark as owned leaves the same item ID in `state.wardrobe` with `ownership: 'owned'`; no duplicate is created.
- Photo, notes, priority, product link, favourite, materials, day selections, look picks, look assignments and trip references remain unchanged.
- The piece disappears from Wishlist and counts update immediately; it appears under Wardrobe Owned/All.
- Undo restores `ownership: 'wishlist'` only, keeps unrelated edits made afterwards, and returns the piece to Wishlist.
- Editing unrelated fields after Mark as owned neither invalidates Undo nor is reverted when Undo is used.
- The undo offer survives client-side route navigation and can still undo from another route.
- Another Mark as owned supersedes the previous one-level undo entry.
- Undo is invalidated after item deletion or a later ownership change; Undo does not survive reload and makes no snapshot-based overwrite.

### Style with what I own

- Preview contains only the anchor wishlist piece plus `isOwned` pieces; no other wishlist piece appears.
- Suggestions are deterministic for the same wardrobe, stable across repeated opens, and use local metadata only; no network request is made.
- Complete pairings are preferred; partial or empty states are honest and name missing owned pieces where useful.
- Each suggestion gives a short metadata-grounded reason where practical; no reason is fabricated when none applies.
- When no suitable owned pieces exist, the preview shows an honest empty state instead of padding suggestions.
- Preview has no writing action; opening/closing changes no state and causes no storage/API write.
- Modal is keyboard usable, Escape closes, focus returns to trigger.

### Wardrobe and regressions

- Wardrobe opens on **Owned**; **All / Owned** works; no Wishlist segment remains.
- Wishlist pieces remain available in Lookbook and Day Planner pickers with existing markers/counts.
- Trips, Day Planner, Lookbook and collection flows show no regressions.
- `npm test`, `npx tsc --noEmit`, and `npm run build` pass; browser QA shows no console errors.
- Pre-existing unstaged changes remain untouched and unstaged after each implementation commit.

---

## 11. Regression risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Undo restores a whole-item snapshot and wipes later edits | High | Undo applies ownership only to the current item; tests cover edit-after-mark-owned. |
| Undo survives visually but targets a deleted or re-owned item | High | Guard current state by ID and ownership; no-op and dismiss when invalid. |
| Wishlist metadata is lost on Mark as owned or ownership switch | Medium | Preserve all fields; hide fields when owned rather than deleting them. |
| `productUrl` confused with `imageUrl` or fetched unexpectedly | High | Separate field/labels/validation; no fetch anywhere; explicit tests. |
| Suggestion preview includes other wishlist pieces or writes state | High | Filter `isOwned`; pure read-only builder/UI; no write entry points. |
| Legacy records are rewritten on load or unrelated edit | Medium | Optional fields, no migration; diff fixture before/after; only set/clear on explicit input. |
| Shared toast overwrites or expires the undo offer | Medium | Dedicated actionable undo state/notice independent of ordinary short toasts. |
| Wardrobe cleanup overwrites pre-existing colour-sort changes | High | Inspect existing diff; make surgical edits; stage only Phase 2 hunks; re-check before commits. |
| CSS changes mix with isolated `.slot-outer.is-long` hunk | Medium | Append Phase 2 styles only; leave existing hunk untouched and unstaged. |
| Long URL or action row overflows mobile card | Medium | Truncate/wrap labels, allow action wrapping, verify at 390/768/1440. |

---

## 12. Explicit non-goals

- Price, currency, discounts, sale alerts, purchase dates, order tracking or shopping totals.
- Retailer integration, scraping, URL metadata fetching, auto-filled names/photos from product links.
- Wear tracking, last-worn, outfit history or calendar tracking.
- Saving a styling preview as a look, opening the composer, assigning to a day, or any automatic Lookbook/Day Planner write.
- A second wishlist store or duplicated item records.
- Bulk/multi-select actions, drag ordering, reminders or shared lists.
- Changing Lookbook or Day Planner picker availability/filtering for wishlist pieces.
- Phase 3 colour/category Insights or Phase 4 Occasion Styling.
- Changes to the signed-off Phase 1 commit or any pre-existing unstaged work.

---

## 13. Approval status

Scope direction approved with refinements on 2026-12-18. This revision incorporates the requested explicit behaviours:

- [x] Legacy missing priority displays as Considering without load-time rewrites.
- [x] Undo supersession, deletion invalidation, reload clearing, and unrelated-edit preservation are explicit.
- [x] Product links are trimmed, validated on save, opened safely, and never fetched.
- [x] Suggestions explain pairings where practical and show an honest empty state when no suitable owned pieces exist.
- [x] Priority changes preserve creation/update semantics and "Recently added" uses creation order only.
- [ ] Revised document reviewed for final sign-off.
- [ ] Explicit approval to begin Phase 2 implementation given.

**Current gate:** scope only. Do not begin implementation, code changes or storage changes until this revised document receives final review and explicit approval.
