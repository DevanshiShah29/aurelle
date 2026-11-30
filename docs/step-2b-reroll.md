# Step 2b — Per-Slot Reroll

> Status: **APPROVED 2026-11-30. Phases 1–4 implemented and signed off 2026-11-30. Step 2b closed.** Helper, read-only tray, accept + one-level undo, and the regression/polish pass are complete.
> Parent roadmap: `docs/ux-roadmap.md`. Baseline: Step 2 approved (`ea21f1f`).

---

## 1. Objective

Let a person change **one piece** of an already-built look without losing the rest of it.

Today the only stylist action is whole-look: “Wear this as primary” replaces every slot in that role. If a user likes a look except the top, they must either rebuild the whole outfit by hand or accept a different look wholesale. Step 2b adds a per-slot reroll that:

1. Targets exactly one role + category (for example, the primary top).
2. Keeps every other selected piece untouched.
3. Shows the alternative before committing, so a manual choice is never silently discarded.
4. Offers a one-level undo after a swap.

**Principle:** the editorial calm still wins. A reroll is a quiet, local refinement, not a “shuffle the outfit” control.

---

## 2. Current behaviour

- `src/components/DailyStylist.tsx` computes a full primary recommendation and a different backup recommendation. “Wear this as primary” / “Save as backup idea” calls `applyLook`.
- `applyLook` in `WardrobeContext` clears the chosen role across **every** category, then writes the recommendation’s picks. It is intentionally whole-look and must not be reused for a slot swap.
- `setSelection(dayId, category, role, itemId)` already changes exactly one category + role, and `clearSelection` clears one. These are sufficient for a per-slot swap and its undo.
- `OutfitLookCard` renders the applied look as a collage of pieces. It has no per-piece action.
- `evaluateOutfit` / `buildLook` score a complete look from the current selections, so a candidate can be judged against the pieces that will remain.
- The stylist card keeps its own whole-look undo. There is no per-slot undo.
- The backup recommendation deliberately avoids the primary’s pieces, but the applied backup is independent and may repeat a piece if the user chose it.

---

## 3. Scope for this slice

| Included | Deferred / excluded |
| --- | --- |
| Per-slot reroll for primary and backup looks | Whole-look “shuffle” or regenerate |
| Filled slots only | Filling an empty slot from the reroll tray |
| Preview-before-accept with a reason and score delta | Multi-slot or batch reroll |
| “Try another” within the preview | Saved swap history beyond one undo |
| One-level inline undo | Manual-vs-stylist provenance badges |
| Keyboard, focus and live-region behaviour | Changes to the whole-look stylist apply |
| Desktop/tablet/mobile layout | New scoring model or AI service |
| No persistence schema change | Search, filters, favourites changes |

---

## 4. UX design

### 4.1 Entry point

Each applied look card gains a quiet **“Swap a piece”** row directly below the collage and above the summary. It lists one small button per **filled** slot:

```
Swap a piece   Top · Knit · Bottom · Shoes · Accessory
```

- Each button is a native button labelled with the slot (`Top`, `Bottom`, `Shoes`, …); its accessible name also includes the current piece, e.g. “Swap the top, Navy White-Trim V-Neck Top (T22)”.
- Reuse the existing slot labels (`Top`, `Knit layer`, `Bottom`, `Skirt`, `Dress`, `Outer layer`, `Shoes`, `Accessory`) so the row and the stylist card use the same language.
- Only slots that have a selected piece appear. An empty look keeps its current “Browse your wardrobe” state.
- The row is not added to the sticky planner toolbar. It belongs to the look card.
- On mobile the row wraps; it never forces a horizontal scroll for a typical 4–6-piece look.
- The row exists independently in the primary and backup cards. Only **one tray** may be open across the page at a time.

**Why a row, not an overlay icon:** the collage tiles can be small and are already carrying an ID, name and category. A row gives every slot a stable 44 px target and reads clearly on touch and with a keyboard. It also makes “one slot” explicit before anything changes.

### 4.2 Preview tray

Choosing a slot opens an inline tray below the row, inside the same look card:

```
Swap the top
[Current]  Navy White-Trim V-Neck Top · T22
[Suggested] Black V-Neck Tee · T14
           “A softer base that still layers under the knit.”
           Look fit  8.4 → 8.7

[ Use this piece ]  [ Try another ]  [ Keep current ]
```

- The tray is a normal-flow disclosure, **not a modal**. No scroll lock, no backdrop.
- It shows the current piece and the suggested piece side by side (or stacked on mobile), with a short reason and the whole-look score before/after.
- Nothing changes until **Use this piece** is pressed.
- **Try another** advances through the ranked alternatives for that slot, excluding the current piece and anything already shown in this preview. At the end it shows “That’s every option for this slot”, disables further tries, and leaves the last suggestion visible.
- **Keep current**, Escape, or choosing another slot closes the tray without changing the look.
- If the category has only one piece, the tray says “No other top to try — this is the only one in your wardrobe” and offers only Keep current. If a backup has candidates in the wardrobe but they are all excluded because the primary already uses them, the copy instead says “No other top that stays different from your primary.”
- If the suggested score is lower, still allow the swap. The delta is information, not a gate; the copy can add “a different direction” when it is lower.
- The whole-look score is shown because it reflects the effect on the rest of the outfit. The reason stays slot-scoped.

### 4.3 Accept, announce, undo

On **Use this piece**:

1. Call `setSelection(day.id, category, role, suggestedId)` — never `applyLook`.
2. Close the tray and return focus to the slot button.
3. Show a toast: “Primary top swapped to Black V-Neck Tee (T14)”.
4. Show a small **“Undo top swap”** link in the look card’s swap row.

Undo rules:

- One level only, for the most recent accepted swap.
- It restores the previous piece with `setSelection`; if the previous piece no longer exists in the wardrobe, hide the undo.
- It remains visible only while the swapped slot still holds the suggested piece. If the user changes that slot manually, applies a whole stylist look, or changes day, the undo disappears rather than restoring an old piece over a newer choice.
- The same undo pattern is not extended to whole-look changes; the stylist card keeps its existing Undo.

### 4.4 What must never happen

- Rerolling the primary top must not touch the primary bottom, shoes, accessories or **any** backup slot.
- Rerolling the backup top must not touch the primary look.
- A preview must not write to the selections. Closing a preview must be a no-op.
- A manual choice in another slot must survive a swap.
- A manual choice in the target slot is only replaced after the explicit **Use this piece** action; the tray must say what is being replaced.
- A structural conflict already present (for example a dress plus separates) is not auto-corrected by a swap. Reroll only the chosen slot; the existing evaluation can still warn.

### 4.5 Interaction with the stylist card

The stylist card’s recommendation is derived from the wardrobe, not from the applied look. After a slot swap:

- The whole-look recommendation stays as-is.
- `isApplied` correctly becomes false because the applied look no longer exactly matches the recommendation.
- Clicking “Wear this as primary” remains an explicit whole-look replacement, as today. It is not silent and its own Undo still applies. The slot undo disappears once the slot changes.
- The stylist card’s whole-look Undo is only visible while the recommendation is exactly applied; a slot swap makes it unavailable, just as any manual edit does today. The slot undo covers the local change. Extending whole-look undo history is out of scope.
- No new provenance model is introduced. The explicit preview + Use + Undo is the safety net for manual choices.

### 4.6 Pressure test: is the extra tap justified?

The guardrail is that a reroll must never silently discard a manual choice. Three models were considered:

| Model | Taps to change one slot | Safety | Verdict |
| --- | --- | --- | --- |
| Immediate swap with undo | 1 | The old piece is gone before the user sees the alternative; undo is the only recovery | Rejected — too easy to overwrite a deliberate choice |
| Preview, then Use | 2 | The current and proposed pieces are visible together; nothing is written until Use | **Recommended** |
| Top-three picker | 2+ | More choice, but more chrome and a heavier decision on every slot | Deferred |

The preview also makes “Try another” free: the user can explore without committing. The cost is one extra tap on a deliberate, infrequent action. That is the right trade for protecting manual styling decisions.

### 4.7 Accessibility

- The slot buttons are native buttons with a visible label and an accessible name that includes the current piece.
- On opening, focus moves to the tray heading or panel (`tabIndex={-1}`) so the context is announced; the user tabs to the actions.
- Escape closes the tray and restores focus to the slot button.
- The tray is labelled by its heading (`aria-labelledby`), not by colour or icon.
- The score delta is written as text (“8.4 to 8.7”), not only as an arrow colour.
- The accepted swap is announced through the existing toast live region.
- Targets meet the app’s 44 px touch target at mobile widths.
- The preview is not a live region that updates on every “Try another”; focus and the visible heading carry the change. If an announcement is needed, announce only “Alternative 2 of 5” after the user requests another.

### 4.8 Constraints from approval

1. **Candidate integrity.** The helper only ever returns pieces currently in the wardrobe and never the piece already in the target slot. There is no archive state in the data model today; a deleted piece is absent from the wardrobe and therefore unavailable. A backup candidate also excludes the primary’s same-category piece.
2. **No silent mutation.** `recommendSlotAlternative` is pure and only reads the wardrobe, day and selections. Opening the tray and cycling suggestions write nothing. Only **Use this piece** may call `setSelection`.
3. **Undo safety.** Phase 3 re-checks that the slot still contains the swapped piece before offering or applying undo. If it has changed, the undo is hidden rather than restoring an old piece over a newer choice.
4. **Score transparency.** Candidates are ranked by the whole-look score, but every candidate is returned, including lower-scoring ones. The delta informs the choice; it never vetoes a swap.
5. **Failure handling.** `validateSlotAlternative` re-checks the candidate and the slot immediately before acceptance. It returns `candidate-unavailable`, `slot-changed`, `no-change` or `duplicates-primary`; the UI keeps the current selection and explains why the swap did not apply.

---

## 5. Data and state

No persisted schema change is expected.

- Selections remain `Record<dayId, Partial<Record<SelectionCategory, { primary?, secondary? }>>>`.
- Accept and undo use the existing `setSelection` / `clearSelection` actions.
- `applyLook` is explicitly out of bounds for this feature.
- Local page/component state only:
  ```ts
  interface RerollTarget {
    role: SelectionRole
    category: SelectionCategory
  }

  interface RerollPreview {
    role: SelectionRole
    category: SelectionCategory
    currentItemId: string
    alternatives: string[] // ranked item IDs, current excluded
    index: number
    currentScore: number
    candidateScore: number
    reason: string
  }

  interface RerollUndo {
    role: SelectionRole
    category: SelectionCategory
    swappedItemId: string
    previousItemId: string
  }
  ```
- `RerollPreview` is cleared on day change, on any selection change outside the preview, on applying a stylist look, and on closing the tray.
- `RerollUndo` is validated against the current slot before rendering; a mismatch hides it.
- No change to `WardrobeItem`, `AppState`, storage or seeding.

### 5.1 Candidate ranking

Add a pure helper, likely in `src/lib/stylist.ts`:

```ts
recommendSlotAlternative({
  day,
  wardrobe,
  preferences,
  role,
  category,
  selections,
  scenes,
}): {
  currentItem: WardrobeItem | null
  alternatives: Array<{
    item: WardrobeItem
    score: number
    reason: string
  }>
  currentScore: number
} | null
```

- Candidate pool: every wardrobe item in the target category, excluding the current item.
- For a **backup** reroll, also exclude the primary’s piece in the same category, so the backup remains a genuinely different option. If that leaves no candidate, return an empty list rather than duplicating the primary.
- For each candidate, build the full selections for the target role with **the rest of the current look unchanged**, then call `evaluateOutfit`. This is what makes the suggestion respect the pieces the user is keeping.
- Rank by whole-look score, descending; break ties deterministically by name.
- Reuse the stylist’s existing per-category reason copy (export/refactor `reasonFor`) so the tray explains the slot, not the whole outfit.
- Return the current score so the UI can show a delta.
- No mutation. The helper is pure and cheap at this wardrobe size (at most 26 candidates in a category).
- Add a second pure helper, `validateSlotAlternative`, for the moment of acceptance. It verifies the slot still holds the previewed current piece, the candidate is still in the wardrobe in the right category, the candidate is not the current piece, and a backup candidate is not the primary’s same-category piece. It returns a reason code so the UI can keep the current selection and explain the failure.
- Both helpers are read-only and add no state, schema or storage.

---

## 6. Files affected

| File | Change |
| --- | --- |
| `src/lib/stylist.ts` | Export slot-level recommendation and acceptance-validation helpers plus reusable slot labels and reason copy; no change to `recommendLook` output |
| `src/components/OutfitBits.tsx` | “Swap a piece” row, preview tray, undo link in `OutfitLookCard` |
| `src/pages/DayPlannerPage.tsx` | Own the one open tray and last-swap undo state; clear on day change; pass callbacks |
| `src/styles.css` | Additive styles for the slot row, tray, candidate comparison and mobile stacking |
| `src/context/WardrobeContext.tsx` | No change expected — `setSelection` / `clearSelection` are sufficient |
| `src/types.ts` | No persisted type change; local UI types live with the component |
| `src/components/DailyStylist.tsx` | No behaviour change expected; verify the applied badge and whole-look undo after a swap |

No new dependencies. No route or storage change.

---

## 7. Regression risks

| # | Risk | Impact | Mitigation |
| --- | --- | --- | --- |
| 1 | Reroll uses `applyLook` and wipes every slot in the role | High | Use `setSelection` only; add a regression check for both roles |
| 2 | The other role’s look changes | High | Target is `{ role, category }`; never pass the other role |
| 3 | A manual pick in another slot disappears | High | Build the candidate against the current selections; only the target slot is written |
| 4 | Preview writes before confirmation | High | Preview is read-only; Use is the only write |
| 5 | Preview goes stale after a manual selection or apply | Medium | Close/recompute on any selection change; clear undo when the slot no longer holds the swapped piece |
| 6 | Backup reroll duplicates the primary’s same slot | Medium | Exclude the primary category ID for backup candidates |
| 7 | No alternative exists | Medium | Explicit “No other top to try” state, Keep current only |
| 8 | Dress + separates conflict is “cleaned up” silently | Medium | Change only the target category; let the existing evaluation warn |
| 9 | Undo restores an old piece over a newer choice | Medium | One-level undo, validated against the current slot; hide on mismatch |
| 10 | Mobile tray crowds the look card or the bottom nav | Medium | In-flow disclosure, stacked layout, 390/768/1440 check |
| 11 | Keyboard focus is lost when the tray closes | Medium | Focus the tray on open; restore the trigger on close and Escape |
| 12 | Score delta encourages endless optimisation | Low | Show it as secondary information; allow lower scores; copy stays calm |
| 13 | Candidate scoring is slow on a large wardrobe | Low | Evaluate on demand and memoise by target + selection signature |

---

## 8. Implementation phases

Each phase is independently testable and committed separately.

1. **Helper only.** Add `recommendSlotAlternative` and reusable slot reasons, plus `validateSlotAlternative`. Verify with seeded data; no UI change. **Implemented (`0c7c86e`).**
2. **Read-only tray.** Add the “Swap a piece” row and preview tray, including current/suggested comparison, reasons, score delta, Try another and Keep current. No selection writes. **Implemented (`946d446`).**
3. **Accept and undo.** Wire Use to `setSelection`, add the toast and the one-level undo with its validity rules. Add keyboard and focus handling. **Implemented (`8ea23c1`).**
4. **Regression and polish.** Primary/backup isolation, manual-choice preservation, day reset, mobile layout, screenshots, build and bundle check. **Implemented and signed off (`b8e1e43`).**

No implementation begins until this scope is approved.

---

## 9. Acceptance criteria

**Phase 2 review criteria (approved 2026-11-30):**

- **Preview isolation** — opening the tray and clicking Try another must never change the selected outfit or its score.
- **Clear context** — the current piece, proposed replacement, slot-specific reason and whole-look score delta must be visible together.
- **Safe dismissal** — Escape, Keep current and switching days close the tray without writing anything.
- **No alternatives** — show a quiet empty state with only Keep current, never an enabled swap/accept action.

**Full-slice criteria (Phase 3 completes the write path):**

- Rerolling the primary top changes only the primary top; every other primary slot and the entire backup look keep their exact IDs.
- Rerolling the backup top changes only the backup top; the primary look is unchanged.
- The preview changes nothing until Use this piece.
- Keep current, Escape or choosing another slot closes the tray with no selection change.
- The suggested piece is never the current piece. A backup suggestion is not the primary’s piece in that category unless no alternative exists (in which case no suggestion is offered).
- Try another advances through distinct alternatives, disables at the end and reports that all options have been seen.
- A manual choice in another slot survives the swap.
- A manual choice in the target slot is replaced only after Use this piece.
- Undo restores the previous piece once; it disappears if the slot changes, the day changes or a whole-look stylist apply occurs.
- The score delta reflects the whole look with the rest of the pieces unchanged.
- No other stored selection, trip, wardrobe item or preference changes.
- Keyboard-only operation works for opening, Try another, Use, Keep and Escape; focus returns to the trigger.
- The layout is clean at 390, 768 and 1440 px; the tray never sits under the bottom navigation.
- Build passes and there are no console errors.

---

## 10. Out of scope

- Whole-look shuffle, “surprise me”, or regenerating both roles.
- Filling an empty slot from the reroll tray.
- Multi-slot selection or batch swaps.
- A “manual vs stylist” provenance field or badges.
- Persisted reroll history beyond the single inline undo.
- Changing the whole-look stylist apply, its undo, or its recommendation output.
- Changes to search, filters, favourites or the picker.
- New scoring dimensions, live data, or an AI service.
- Packing lists and other Step 4 utilities.

---

## 11. Decisions resolved at review

All seven recommendations were approved on 2026-11-30:

1. **Trigger placement** — compact “Swap a piece” slot row below the collage.
2. **Preview model** — one suggestion with Try another.
3. **Commit model** — preview + Use this piece.
4. **Backup candidates** — exclude the primary’s same-category piece.
5. **Undo** — one-level inline undo, valid only while the slot is unchanged.
6. **Score delta** — show the whole-look before/after and allow a lower-scoring choice.
7. **Manual provenance** — no new field; explicit accept + undo is the safeguard.

Approval also made five constraints explicit: candidate integrity, no silent mutation, undo safety, score transparency and failure handling. They are recorded in §4.8.

---

## 12. Approval checklist

- [x] Objective and scope in sections 1–3 agreed.
- [x] Entry point and preview interaction in section 4 agreed.
- [x] “Never discard other choices” rules in section 4.4 agreed.
- [x] Candidate ranking and backup exclusion in section 5.1 agreed.
- [x] File-level changes in section 6 agreed.
- [x] Regression risks in section 7 accepted or mitigated.
- [x] Phase order in section 8 agreed.
- [x] Decisions in section 11 resolved.
- [x] Constraints in section 4.8 agreed.
- [x] Confirmed that phases are implemented and reviewed separately, with no schema or persistence change.

Approved 2026-11-30. Phases 1–4 are implemented and signed off. Step 2b is closed.

---

## 13. Implementation log

### Commits

| Phase | Commit | Change |
| --- | --- | --- |
| 1 | `0c7c86e` | `recommendSlotAlternative`, `validateSlotAlternative`, exported slot labels and slot reasons |
| 2 | `946d446` | “Swap a piece” row, read-only preview tray, Try another, Keep current, focus/Escape, quiet empty state |
| 2b | `9fbabf2` | Close the tray if its slot disappears or any selection changes |
| 3 | `8ea23c1` | Accept via validated `setSelection`, acceptance toast, one-level undo, undo invalidation on slot/day/whole-look changes |
| 4 | `b8e1e43` | Focus returns to the slot after undo; mobile action row stacks Use full-width above Try another / Keep current; final regression pass |

### Phase 1 verification (2026-11-30)

- `npm run build` (`tsc --noEmit` + Vite) passed. No schema, storage, context or UI change.
- Primary tops with 26 pieces and T22 in the slot returns 25 alternatives, none T22; every result is a Top still in the wardrobe.
- Results are sorted by whole-look score and include lower-scoring candidates (the sample range was 8.3 down to 7.4 against a current score of 8.0), so the score informs rather than vetoes.
- Backup tops with T22 primary and T23 backup returns 24 alternatives; none is T22 or T23.
- A one-piece wardrobe returns zero alternatives; a two-top wardrobe with T22 primary and T23 backup returns zero backup alternatives because the only other top is the primary.
- `validateSlotAlternative` accepts a valid T24 candidate, then returns `candidate-unavailable` when T24 is removed or the wrong category is supplied, `slot-changed` when the current slot changes, `no-change` when the candidate is already selected, and `duplicates-primary` when a backup candidate matches the primary.
- The selections object was JSON-identical before and after every recommendation call.
- No console errors.

### Phase 2 verification (2026-11-30)

- `npm run build` (`tsc --noEmit` + Vite) passed; no console errors. No `setSelection`, accept or undo code is present.
- **Preview isolation.** With a six-piece primary look (T7/K1/P8/O6/SH4/A1, score 8.6) and six-piece backup look (T1/K2/P11/O4/SH1/A12), opening the primary top tray and clicking Try another four times left the look pieces, both role selections and the 8.6 score unchanged.
- **Clear context.** The tray showed the current piece (name, ID, slot), the proposed piece, the slot reason and “Look fit 8.6 → 9.1 +0.5 higher” together. No Use button was rendered.
- **Safe dismissal.** Escape and Keep current closed the tray and returned focus to the Top slot button. Switching to Day 2 and back closed the tray and left all selections unchanged.
- **One tray.** Opening a different slot replaced the tray and reset the count to Option 1; opening a backup slot closed the primary tray. Only one tray existed across both cards.
- **No alternatives.** A temporary one-top wardrobe showed “No other top”, “This is the only top in your wardrobe”, and only Keep current. With two tops split across primary and backup, the backup tray showed “Every other top is already in your primary look” and only Keep current.
- **Stale close.** Clearing the primary look or selecting a different top while the tray was open closed it immediately; the target did not linger and reopen.
- **Responsive.** 1440 px shows the comparison side by side; 390 px stacks it. The row and tray stay above the bottom navigation.
- Main JS moved from 504.92 kB (gzip 150.52 kB) to 511.81 kB (gzip 152.41 kB), about +6.9 kB for this phase. B-03 remains unscheduled.
- The actual swap-isolation acceptance test remains a Phase 3 gate because Phase 2 has no write path.

### Phase 3 verification (2026-11-30)

Approved gates: target-only mutation, acceptance-time validation, one-level undo, undo invalidation, score refresh, no persistence change, and an explicit lower-scoring acceptance.

- `npm run build` (`tsc --noEmit` + Vite) passed. Main JS moved from 511.81 kB (gzip 152.41 kB) to 515.70 kB (gzip 153.67 kB), about +3.9 kB raw / +1.3 kB gzip. No console errors during the browser pass.
- **Target-only mutation.** Applied the Day 1 primary stylist look (T7/K1/P8/O6/SH4/A1, score 8.6), then accepted the top swap T7 → T2. IndexedDB before/after differed only at `tops.primary`; the other five primary slots were ID-identical and no backup slot existed or was created. A second accept on the primary bottom changed only `bottoms.primary`.
- **Backup isolation.** Saved the backup look (T1/K2/P11/O4/SH1/A12), then accepted a backup top swap T1 → T2. Only `tops.secondary` changed: all six primary IDs and the other five backup IDs stayed identical. The suggested top was not T7, the primary’s top; the primary card showed no undo.
- **Acceptance-time validation.** `validateSlotAlternative` is called against the live selections immediately before `setSelection`. The helper-level pass asserted `ok`, `slot-changed`, `no-change`, `duplicates-primary` and `candidate-unavailable`. A failed check performs no write and returns copy that the tray renders in a `role="alert"` message.
- **Undo.** Undoing the primary top restored T7 only; the other slots stayed put, the score returned from 9.1 to 8.6, the summary refreshed, and the undo row disappeared. The backup undo likewise restored only the backup top.
- **Undo invalidation.** A manual pick in another slot cleared the undo immediately; the accepted piece in the target slot stayed in place. Manually changing the accepted target slot cleared it; a day change (Day 1 → Day 2 → Day 1) cleared it; a whole-look stylist apply cleared it. Undo is also hidden if the previous piece is deleted or moves to another category.
- **Lower score is allowed.** The primary bottom tray showed Black Cargo Pants at 8.6 → 8.5 (0.1 lower). Accepting it changed only `bottoms.primary` (P8 → P3), set the card score to 8.5, and offered undo. The score informed the choice; it did not block it.
- **Score refresh.** After each accept and undo the score ring, summary and metric grid came from the rebuilt look; no preview score or tray content was left on screen. The accepted browser score matched `evaluateOutfit` for the same selections in the helper pass.
- **Persistence.** The swap paths call `setSelection` only; `applyLook` is untouched for slot swaps. No schema, storage, seed, wardrobe or preference change was made.
- The one-level rule is exercised by replacing the single undo record on a later accept. Phase 4 still owns the cross-page regression sweep, keyboard-only run, mobile/tablet screenshots and final bundle check.

### Phase 4 verification (2026-11-30)

- `npm run build` passed. Final bundle is 515.78 kB (gzip 153.69 kB), unchanged by the focus/mobile polish within rounding. B-03 remains tracked and unscheduled.
- **Cross-page regression.** Trip (9 days), Wardrobe (91 pieces, search and favourites), Outfits (style summary) and Day 1 all loaded cleanly. The style-profile dialog opened from the mobile More sheet and closed with Escape. No console errors.
- **Keyboard-only.** From the Top trigger: Enter opened the tray; Tab reached Use this piece and Try another; Enter advanced to Option 2; Tab reached Keep current; Enter closed it. Escape also closed and returned focus to the trigger. Shift+Tab from the open tray focused the Accessory slot; Enter switched trays. After changing focus to the undo link and pressing Enter, focus returned to the swapped slot with its updated piece name.
- **State consistency.** Accepting a primary top, leaving Day 1 for Trip and returning kept T2. A later swap to T13 followed by undo restored T2; leaving for Outfits and returning still showed T2, with no stale undo.
- **Empty states.** A one-top wardrobe showed “This is the only top in your wardrobe” with only Keep current. A two-top wardrobe split across primary and backup showed “Every other top is already in your primary look” and no Use button.
- **Stale and rapid interactions.** Selecting a different piece in the target slot while its tray was open closed the tray immediately and kept the newer piece. Eight rapid Try another presses changed no selection. Four rapid accept/undo cycles ended on the original selection with no tray, no undo and no console errors.
- **Responsive.** Measured in the running app at 390 × 844, 768 × 730 and 1440 × 900. No horizontal overflow at any width; the tray stayed clear of the bottom navigation when in view; long names wrapped in the collage and ellipsised in the tray without widening cards. At 390 px, Use this piece now takes a full-width row and Try another / Keep current share the next row.
- **Scope.** Phase 4 changed only `src/components/OutfitBits.tsx` and `src/styles.css`. No schema, storage, seed, wardrobe, preference or scoring changes. Review captures are local under `docs/review/step-2b/` (`reroll-final-390/768/1440.png`, `reroll-undo-390.png`).

### Final sign-off (2026-11-30)

Step 2b is closed. The final review confirmed the checks that matter most:

- Slot-level isolation and one-level undo survive navigation between days and pages.
- Keyboard focus returns to the slot after both dismissal and undo.
- Rapid Try another and accept/undo interactions produce no unintended writes.
- Empty states explain why no alternative is available: the only piece in the wardrobe, or every other piece already used by the primary look.
- Mobile actions stay usable at 390 px without compromising the editorial layout.

No code, schema or persistence changed at sign-off. The 515.78 kB (gzip 153.69 kB) bundle advisory remains B-03 and stays unscheduled; closing Step 2b did not trigger optimisation work.
