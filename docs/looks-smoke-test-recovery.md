# Looks smoke-test data recovery — analysis and plan

> Status: **EXECUTED 2026-12-03 through the app UI (Option A). Verified with two residuals, both recorded below. No full-state restore was used.**
> Read-only comparison of the live Neon state against snapshot 32 was performed first; the cleanup then ran through the normal save pipeline.

---

## 1. Method

- Read-only SQL against the `aurelle` Neon project (`silent-surf-56475275`), state id `main`.
- Compared the current `aurelle_state` row (revision 156, `2026-12-03T06:04:04Z`) with `aurelle_state_history` id 32 (`2026-12-02T18:01:50Z`), the newest snapshot that predates the test session (which began ~05:50 UTC on 2026-12-03).
- Snapshots 33 (05:56Z) and 34 (06:04Z) were taken **during** the session; 34 is byte-identical to the current state, so neither is a usable pre-test baseline.
- No writes, no schema changes, no application code changes.

## 2. Result: exactly two kinds of change

Every other top-level key is **byte-identical** between snapshot 32 and current: `wardrobe`, `trips`, `preferences`, `stays`, `sightImages`, `materialImages`, `removedItemIds`, `version`, `seedVersion`, `tripSeedVersion`, `mediaSeedVersion`, `activeTripId`. The trip itself, including day titles, dates and notes, is unchanged.

### 2.1 Five looks were added (all test artifacts)

| Name | Look id | Created (UTC) | Picks |
| --- | --- | --- | --- |
| Draft two | `look-03640e2b-…` | 05:55:16 | `tops: T22` |
| Second look | `look-821be6a3-…` | 05:55:34 | `tops: T22` |
| Assign test | `look-3d70fccd-…` | 05:56:33 | `tops: T22` |
| Keep me | `look-271001b0-…` | 05:56:42 | `tops: T22` |
| Note lifecycle | `look-26557ad5-…` | 06:02:26 | `tops: T22` |

No looks were removed or modified. The five pre-existing looks (“Look 1”–“Look 5”, including “Look 3” assigned to Day 3) are untouched.

### 2.2 Four day selections were added

| Day | Title | Snapshot 32 | Current |
| --- | --- | --- | --- |
| 1 | Delhi to Almora | *no entry* | `tops.primary = T22` |
| 5 | Corbett to Rishikesh | *no entry* | `tops.primary = T22` |
| 7 | Rishikesh to Mussoorie | *no entry* | `tops.primary = T22` |
| 9 | Mussoorie to Delhi | *no entry* | `tops.primary = T22` |

Days 2, 3, 4, 6 and 8 have selections in snapshot 32 and are **identical** in the current state. No day was removed or changed.

`T22` is **“Navy White-Trim V-Neck Top”** (Tops, wishlist).

### 2.3 What this means

- The four affected days were **empty before the session** — the “N piece currently planned — will be replaced” warnings during testing referred to earlier test writes in the same session, not to pre-existing looks.
- The change is fully attributable to the smoke tests; no legitimate work from today appears in the diff.
- Because snapshot 32 differs from current *only* in these two ways, a full restore of 32 would also be lossless — but a selective undo is smaller and easier to audit.

## 3. Minimal recovery plan (not executed)

Target state = current state **minus** the five look ids above **minus** the four selection keys `uttarakhand-day-1`, `-5`, `-7`, `-9`.

**Option A — through the app UI (recommended).** Delete the five looks from the lookbook (trash → “Delete look”), then clear the primary look on Days 1, 5, 7 and 9 in the day planner. Nine supported actions; every save goes through the normal validator and revision pipeline. Best if a human is present.

**Option B — one API write.** Build the target state from the current revision and `PUT /api/state` with `expectedRevision: 156`. Atomic and exact, but it bypasses no validation (the server validates) while skipping the UI; requires explicit approval and a fresh revision check at execution time.

**Option C — direct SQL update.** Not recommended: it bypasses the API’s validation and revision broadcast, and would need a manual SSE/revision bump.

**Verification after recovery:** the `looks` array returns to five entries, `selections` returns to the five pre-existing day keys, and every other key still matches snapshot 32.

## 4. Execution & verification (2026-12-03)

Executed **Option A** only, through the app UI, via the normal save pipeline:

- Deleted the five test looks by name (trash → “Delete look”), one at a time.
- Cleared the primary look on Days 1, 5, 7 and 9 (each day contained only `tops.primary = T22`).
- No snapshot restore, no full-state replacement, no SQL writes.

### 4.1 Result

| Check | Result |
| --- | --- |
| Looks | **Exact match with snapshot 32** (`md5 b2ce5ab0…`), five entries: “Look 1”–“Look 5”, order preserved |
| Wardrobe, trips, preferences, stays, sight/material images, `removedItemIds` | Byte-identical |
| Days 2, 3, 6, 8 | Byte-identical |
| Revision / timestamp | `156 → 162`, `updated_at` 06:16:29Z — metadata only |

### 4.2 Residual 1 — empty shells on the four cleared days

The UI clear writes `{ tops: {} }` and keeps the day key, because `clearSelection` removes the role but does not prune empty category or day objects. The four days therefore read:

```
uttarakhand-day-1: { tops: {} }
uttarakhand-day-5: { tops: {} }
uttarakhand-day-7: { tops: {} }
uttarakhand-day-9: { tops: {} }
```

They contain **no item ids** and render as empty looks, but they are not byte-identical to “no entry”. Two ways to close this:

- **Accept** them as the app’s normal cleared representation (user-visible state is correct), or
- **Targeted prune** of those four keys via one API write with `expectedRevision` — not a full-state replacement. Requires separate approval.

Logged as B-10 so a future change can prune at the source.

### 4.3 Residual 2 — Day 4 changed concurrently

Snapshot 35 (06:13:56Z, still holding all ten looks) shows Day 4 changing from:

```
skirts.primary SK12, bottoms.secondary P21
```

to:

```
bottoms.primary P21, bottoms.secondary P21, shoes.primary SH3
```

This is a standalone edit from another client, written **before** the cleanup landed, and no clear operation can add shoes. It is not a test artifact and was preserved. It is the only remaining non-metadata difference from snapshot 32 and should be confirmed as legitimate work.

## 5. Guardrails

- Cleanup is complete; do not re-run it.
- Do not delete or modify “Look 1”–“Look 5”.
- Do not touch Day 4 or Days 2, 3, 6, 8.
- Do not restore snapshot 32.
- No application code change is part of this recovery.
- Future smoke tests that persist, assign or delete must run against a throwaway database/branch, never this state.
