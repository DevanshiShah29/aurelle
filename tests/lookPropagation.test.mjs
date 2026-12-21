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
  applyLookPropagation,
  buildPropagationTargets,
  canUndoLookPropagation,
  undoLookPropagation,
} = await import('../src/lib/lookAssignments.ts')

function makeTrip() {
  return {
    id: 'trip-1',
    name: 'Test Trip',
    destination: 'Almora',
    startDate: '2026-12-05',
    endDate: '2026-12-07',
    description: '',
    days: [
      {
        id: 'day-1',
        dayNumber: 1,
        date: '2026-12-05',
        title: 'Day 1',
        destination: 'Almora',
        weather: { low: 5, high: 17, condition: 'Clear', note: '' },
        activities: [],
        places: [],
        note: '',
      },
      {
        id: 'day-2',
        dayNumber: 2,
        date: '2026-12-06',
        title: 'Day 2',
        destination: 'Binsar',
        weather: { low: 4, high: 15, condition: 'Crisp', note: '' },
        activities: [],
        places: [],
        note: '',
      },
      {
        id: 'day-3',
        dayNumber: 3,
        date: '2026-12-07',
        title: 'Day 3',
        destination: 'Nainital',
        weather: { low: 6, high: 18, condition: 'Sunny', note: '' },
        activities: [],
        places: [],
        note: '',
      },
    ],
  }
}

function makeState(overrides = {}) {
  return {
    version: 1,
    wardrobe: [],
    trips: [makeTrip()],
    activeTripId: 'trip-1',
    selections: {},
    looks: [],
    lookAssignments: [],
    preferences: [],
    ...overrides,
  }
}

describe('lookPropagation — target filtering, atomic apply, and strict undo', () => {
  it('lists only edited assigned days for a non-empty look and ignores wearing or orphaned days', () => {
    const look = {
      id: 'look-1',
      name: 'Mountain Layers',
      notes: '',
      picks: { tops: 'T2', shoes: 'SH1' },
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    }
    const records = [
      { id: 'a1', lookId: 'look-1', dayId: 'day-1', role: 'primary', assignedAt: '2026-12-01T10:00:00.000Z' },
      { id: 'a2', lookId: 'look-1', dayId: 'day-2', role: 'secondary', assignedAt: '2026-12-01T11:00:00.000Z' },
      { id: 'a3', lookId: 'look-1', dayId: 'day-missing', role: 'primary', assignedAt: '2026-12-01T12:00:00.000Z' },
    ]
    const selections = {
      // day-1 primary still wears old T1 (edited)
      'day-1': { tops: { primary: 'T1' }, shoes: { primary: 'SH1' } },
      // day-2 secondary already matches look-1
      'day-2': { tops: { secondary: 'T2' }, shoes: { secondary: 'SH1' } },
    }

    const targets = buildPropagationTargets(look, records, [makeTrip()], selections)
    assert.equal(targets.length, 1)
    assert.equal(targets[0].day.id, 'day-1')
    assert.equal(targets[0].record.role, 'primary')

    // Empty look returns no targets
    assert.deepEqual(
      buildPropagationTargets({ ...look, picks: {} }, records, [makeTrip()], selections),
      [],
    )
  })

  it('refuses invalid targets or empty picks without partial writes', () => {
    const state = makeState({
      selections: {
        'day-1': { tops: { primary: 'T1' } },
      },
    })

    let seq = 0
    const badDay = applyLookPropagation(
      state,
      'look-1',
      { tops: 'T2' },
      [
        { dayId: 'day-1', role: 'primary' },
        { dayId: 'nonexistent-day', role: 'primary' },
      ],
      '2026-12-21T08:00:00.000Z',
      () => `assign-${++seq}`,
    )
    assert.equal(badDay.undoRecord, null)
    assert.equal(badDay.nextState, state)

    const emptyPicks = applyLookPropagation(
      state,
      'look-1',
      {},
      [{ dayId: 'day-1', role: 'primary' }],
      '2026-12-21T08:00:00.000Z',
      () => `assign-${++seq}`,
    )
    assert.equal(emptyPicks.undoRecord, null)
    assert.equal(emptyPicks.nextState, state)
  })

  it('propagates atomically while preserving opposite roles and restores exact pre-edit state on undo', () => {
    const initialRecords = [
      { id: 'a1', lookId: 'look-1', dayId: 'day-1', role: 'primary', assignedAt: '2026-12-01T10:00:00.000Z' },
      { id: 'a2', lookId: 'look-1', dayId: 'day-2', role: 'secondary', assignedAt: '2026-12-01T11:00:00.000Z' },
    ]
    const state = makeState({
      selections: {
        'day-1': {
          tops: { primary: 'T1', secondary: 'T_KEEP' },
          shoes: { primary: 'SH1', secondary: 'SH_KEEP' },
        },
        'day-2': {
          tops: { primary: 'T_OTHER', secondary: 'T1' },
        },
        'day-3': {
          tops: { primary: 'T_UNRELATED' },
        },
      },
      lookAssignments: initialRecords,
    })

    let seq = 0
    const { nextState, undoRecord } = applyLookPropagation(
      state,
      'look-1',
      { tops: 'T2', outerwear: 'O1' },
      [
        { dayId: 'day-1', role: 'primary' },
        { dayId: 'day-2', role: 'secondary' },
      ],
      '2026-12-21T08:00:00.000Z',
      () => `assign-${++seq}`,
    )

    assert.ok(undoRecord)
    // Opposite roles untouched; old shoes cleared from day-1 primary; day-3 untouched
    assert.deepEqual(nextState.selections['day-1'], {
      tops: { primary: 'T2', secondary: 'T_KEEP' },
      outerwear: { primary: 'O1' },
      shoes: { secondary: 'SH_KEEP' },
    })
    assert.deepEqual(nextState.selections['day-2'], {
      tops: { primary: 'T_OTHER', secondary: 'T2' },
      outerwear: { secondary: 'O1' },
    })
    assert.deepEqual(nextState.selections['day-3'], {
      tops: { primary: 'T_UNRELATED' },
    })

    // Unrelated edit on day-3 still allows undo and preserves day-3
    const withUnrelatedEdit = {
      ...nextState,
      selections: {
        ...nextState.selections,
        'day-3': { tops: { primary: 'T_NEW_UNRELATED' } },
      },
    }
    const restored = undoLookPropagation(withUnrelatedEdit, undoRecord)
    assert.ok(restored)
    assert.deepEqual(restored.selections['day-1'], state.selections['day-1'])
    assert.deepEqual(restored.selections['day-2'], state.selections['day-2'])
    assert.deepEqual(restored.selections['day-3'], { tops: { primary: 'T_NEW_UNRELATED' } })
    assert.deepEqual(
      restored.lookAssignments.map((r) => r.id).sort(),
      ['a1', 'a2'],
    )
  })

  it('refuses the entire undo if any one propagated target was subsequently edited or reassigned', () => {
    const state = makeState({
      selections: {
        'day-1': { tops: { primary: 'T1' } },
        'day-2': { tops: { secondary: 'T1' } },
      },
      lookAssignments: [
        { id: 'a1', lookId: 'look-1', dayId: 'day-1', role: 'primary', assignedAt: '2026-12-01T10:00:00.000Z' },
        { id: 'a2', lookId: 'look-1', dayId: 'day-2', role: 'secondary', assignedAt: '2026-12-01T11:00:00.000Z' },
      ],
    })

    let seq = 0
    const { nextState, undoRecord } = applyLookPropagation(
      state,
      'look-1',
      { tops: 'T2' },
      [
        { dayId: 'day-1', role: 'primary' },
        { dayId: 'day-2', role: 'secondary' },
      ],
      '2026-12-21T08:00:00.000Z',
      () => `assign-${++seq}`,
    )
    assert.ok(undoRecord)

    // Edit just day-2 secondary -> entire undo must be refused
    const editedDay2 = {
      ...nextState,
      selections: {
        ...nextState.selections,
        'day-2': { tops: { secondary: 'T99' } },
      },
    }
    assert.equal(canUndoLookPropagation(editedDay2, undoRecord), false)
    assert.equal(undoLookPropagation(editedDay2, undoRecord), null)

    // Reassign just day-1 primary -> entire undo must be refused
    const reassignedDay1 = {
      ...nextState,
      lookAssignments: nextState.lookAssignments.map((r) =>
        r.dayId === 'day-1' && r.role === 'primary' ? { ...r, id: 'other-assign' } : r,
      ),
    }
    assert.equal(canUndoLookPropagation(reassignedDay1, undoRecord), false)
    assert.equal(undoLookPropagation(reassignedDay1, undoRecord), null)
  })
})
