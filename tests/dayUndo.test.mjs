import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { describe, it } from 'node:test'

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context)
    } catch (error) {
      if (
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        !/\.[a-z0-9]+$/i.test(specifier)
      ) {
        return nextResolve(`${specifier}.ts`, context)
      }
      throw error
    }
  },
})

const {
  applyCopiedDayPicks,
  canUndoCopiedDay,
  shouldInvalidateDayUndo,
} = await import('../src/lib/copyDay.ts')

describe('dayUndo — role-scoped invalidation and clear/restore round-trip', () => {
  it('does not invalidate an active undo when the expected post-action state matches', () => {
    const selections = {
      'day-1': {
        tops: { primary: 'T1', secondary: 'T2' },
        shoes: { primary: 'S1' },
      },
    }

    assert.equal(
      shouldInvalidateDayUndo(
        {
          dayId: 'day-1',
          role: 'primary',
          expectedPicks: { tops: 'T1', shoes: 'S1' },
        },
        'day-1',
        selections,
      ),
      false,
    )
  })

  it('does not invalidate a primary undo when only the secondary role changes', () => {
    const selections = {
      'day-1': {
        tops: { primary: 'T1', secondary: 'T9' },
        shoes: { primary: 'S1', secondary: 'S9' },
      },
    }

    assert.equal(
      shouldInvalidateDayUndo(
        {
          dayId: 'day-1',
          role: 'primary',
          expectedPicks: { tops: 'T1', shoes: 'S1' },
        },
        'day-1',
        selections,
      ),
      false,
    )
  })

  it('invalidates when the target role changes or the user navigates to another day', () => {
    const selections = {
      'day-1': {
        tops: { primary: 'T2' },
      },
    }

    assert.equal(
      shouldInvalidateDayUndo(
        {
          dayId: 'day-1',
          role: 'primary',
          expectedPicks: { tops: 'T1' },
        },
        'day-1',
        selections,
      ),
      true,
    )

    assert.equal(
      shouldInvalidateDayUndo(
        {
          dayId: 'day-1',
          role: 'primary',
          expectedPicks: { tops: 'T2' },
        },
        'day-2',
        selections,
      ),
      true,
    )
  })

  it('supports clear-role undo only while the target role remains empty and preserves the opposite role', () => {
    const initial = {
      'day-1': {
        tops: { primary: 'T1', secondary: 'T2' },
        shoes: { primary: 'S1' },
      },
    }

    const cleared = applyCopiedDayPicks(initial, 'day-1', 'primary', {})
    assert.deepEqual(cleared.previousPicks, { tops: 'T1', shoes: 'S1' })
    assert.deepEqual(cleared.nextSelections, {
      'day-1': {
        tops: { secondary: 'T2' },
      },
    })

    // Valid while target role is still empty, even though secondary has T2.
    assert.equal(canUndoCopiedDay(cleared.nextSelections, 'day-1', 'primary', {}), true)

    // Restores primary without disturbing secondary.
    const restored = applyCopiedDayPicks(
      cleared.nextSelections,
      'day-1',
      'primary',
      cleared.previousPicks,
    )
    assert.deepEqual(restored.nextSelections, initial)

    // Refuses undo if the user manually picked a new piece in primary after clearing.
    const modifiedAfterClear = {
      'day-1': {
        tops: { primary: 'T3', secondary: 'T2' },
      },
    }
    assert.equal(canUndoCopiedDay(modifiedAfterClear, 'day-1', 'primary', {}), false)
  })
})
