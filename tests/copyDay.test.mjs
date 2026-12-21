import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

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

const { applyCopiedDayPicks, canUndoCopiedDay, listCopyableDayLooks } = await import(
  '../src/lib/copyDay.ts'
)
const { summariseAssignment } = await import('../src/lib/lookAssignments.ts')

function item(id, category = 'Tops') {
  return {
    id,
    name: `Piece ${id}`,
    category,
    color: 'Ivory',
    style: 'Classic',
    season: 'All',
    warmth: 2,
    comfort: 4,
    walking: 3,
    notes: '',
    image: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function makeTrip() {
  return {
    id: 'trip-1',
    name: 'Autumn Escape',
    startDate: '2026-10-01',
    endDate: '2026-10-03',
    destination: 'Mussoorie',
    description: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    days: [
      {
        id: 'day-1',
        dayNumber: 1,
        date: '2026-10-01',
        title: 'Arrival',
        destination: 'Dehradun',
        places: [],
        activities: [],
        weather: { low: 14, high: 22, condition: 'Clear', note: '' },
        note: '',
      },
      {
        id: 'day-2',
        dayNumber: 2,
        date: '2026-10-02',
        title: 'Ridge Walk',
        destination: 'Mussoorie',
        places: [],
        activities: [],
        weather: { low: 10, high: 18, condition: 'Breezy', note: '' },
        note: '',
      },
      {
        id: 'day-3',
        dayNumber: 3,
        date: '2026-10-03',
        title: 'Departure',
        destination: 'Delhi',
        places: [],
        activities: [],
        weather: { low: 18, high: 28, condition: 'Sunny', note: '' },
        note: '',
      },
    ],
  }
}

describe('copyDay — listing and cross-role support', () => {
  it('lists Primary -> Backup and Backup -> Primary across days while excluding the exact target slot', () => {
    const trip = makeTrip()
    const wardrobe = [item('T1', 'Tops'), item('B1', 'Bottoms'), item('SH1', 'Shoes')]
    const selections = {
      'day-1': {
        tops: { primary: 'T1', secondary: 'T1' },
        bottoms: { primary: 'B1' },
      },
      'day-2': {
        shoes: { secondary: 'SH1' },
      },
    }

    const forDay1Primary = listCopyableDayLooks(trip, selections, wardrobe, 'day-1', 'primary')
    assert.deepEqual(
      forDay1Primary.map((entry) => entry.key),
      ['day-1:secondary', 'day-2:secondary'],
    )
    assert.deepEqual(forDay1Primary[0].picks, { tops: 'T1' })
    assert.deepEqual(forDay1Primary[1].picks, { shoes: 'SH1' })
  })
})

describe('copyDay — preview, atomic apply, isolation, and undo', () => {
  it('summarises added, replaced, cleared, and kept slots accurately', () => {
    const summary = summariseAssignment(
      { tops: 'T1', bottoms: 'B2', shoes: 'SH1' },
      {
        tops: { primary: 'T1' },
        bottoms: { primary: 'B1' },
        outerwear: { primary: 'O1' },
      },
      'primary',
    )
    assert.equal(summary.added, 1)
    assert.equal(summary.replaced, 1)
    assert.equal(summary.cleared, 1)
    assert.equal(summary.kept, 1)
    assert.equal(summary.currentCount, 3)
    assert.equal(summary.incomingCount, 3)
    assert.deepEqual(summary.changes, [
      { category: 'bottoms', kind: 'replaced', current: 'B1', incoming: 'B2' },
      { category: 'outerwear', kind: 'cleared', current: 'O1' },
      { category: 'shoes', kind: 'added', incoming: 'SH1' },
    ])
  })

  it('copies atomically, preserves opposite role, and isolates from later source edits', () => {
    const initialSelections = {
      'day-1': {
        tops: { primary: 'T1' },
        bottoms: { primary: 'B1' },
      },
      'day-2': {
        tops: { primary: 'T2', secondary: 'T3' },
        outerwear: { secondary: 'O1' },
      },
    }

    const { nextSelections, appliedPicks, previousPicks } = applyCopiedDayPicks(
      initialSelections,
      'day-2',
      'secondary',
      initialSelections['day-1'].tops
        ? { tops: 'T1', bottoms: 'B1' }
        : {},
    )

    assert.deepEqual(appliedPicks, { tops: 'T1', bottoms: 'B1' })
    assert.deepEqual(previousPicks, { tops: 'T3', outerwear: 'O1' })
    // Opposite role (day-2 primary) is untouched.
    assert.equal(nextSelections['day-2'].tops?.primary, 'T2')
    // Target role (day-2 secondary) has exact copied picks and old outerwear cleared.
    assert.equal(nextSelections['day-2'].tops?.secondary, 'T1')
    assert.equal(nextSelections['day-2'].bottoms?.secondary, 'B1')
    assert.equal(nextSelections['day-2'].outerwear, undefined)

    // Mutating the source day afterward does not affect the copied result or undo validity.
    const afterSourceEdit = applyCopiedDayPicks(nextSelections, 'day-1', 'primary', { tops: 'T9' }).nextSelections
    assert.equal(afterSourceEdit['day-2'].tops?.secondary, 'T1')
    assert.equal(canUndoCopiedDay(afterSourceEdit, 'day-2', 'secondary', appliedPicks), true)
  })

  it('allows undo only while target role is unchanged and restores previous picks', () => {
    const initial = {
      'day-1': { tops: { primary: 'T1' } },
      'day-2': { tops: { secondary: 'T3' } },
    }
    const { nextSelections, appliedPicks, previousPicks } = applyCopiedDayPicks(
      initial,
      'day-2',
      'secondary',
      { tops: 'T1' },
    )

    assert.equal(canUndoCopiedDay(nextSelections, 'day-2', 'secondary', appliedPicks), true)

    // Undo restores exact previous picks.
    const undone = applyCopiedDayPicks(nextSelections, 'day-2', 'secondary', previousPicks).nextSelections
    assert.equal(undone['day-2'].tops?.secondary, 'T3')

    // If target role is modified after copy, undo is refused.
    const modifiedTarget = {
      ...nextSelections,
      'day-2': { ...nextSelections['day-2'], tops: { secondary: 'T99' } },
    }
    assert.equal(canUndoCopiedDay(modifiedTarget, 'day-2', 'secondary', appliedPicks), false)
  })
})
