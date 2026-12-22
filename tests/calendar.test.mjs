import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  countStyledDaysInMonth,
  daysInMonth,
  formatMonthTitle,
  formatSelectedDayHeading,
  leadingEmptyDays,
  lookHeroItem,
  lookPieces,
  parseIsoDate,
  shiftMonth,
  toIsoDate,
  trailingEmptyDays,
} from '../src/lib/calendar.ts'

describe('calendar date helpers', () => {
  it('formats and parses ISO dates reliably', () => {
    assert.equal(toIsoDate(2026, 11, 22), '2026-12-22')
    assert.equal(toIsoDate(2027, 0, 5), '2027-01-05')

    const parsed = parseIsoDate('2026-12-22')
    assert.ok(parsed)
    assert.equal(parsed.getFullYear(), 2026)
    assert.equal(parsed.getMonth(), 11)
    assert.equal(parsed.getDate(), 22)

    assert.equal(parseIsoDate('2026-02-30'), null)
    assert.equal(parseIsoDate('not-a-date'), null)
  })

  it('computes Monday-first leading and trailing cells and daysInMonth', () => {
    // Dec 1, 2026 is Tuesday -> Mon=0, Tue=1 => 1 leading empty cell
    assert.equal(daysInMonth(2026, 11), 31)
    assert.equal(leadingEmptyDays(2026, 11), 1)
    // 1 + 31 = 32 cells -> 35 total -> 3 trailing
    assert.equal(trailingEmptyDays(2026, 11), 3)

    // Feb 2024 (leap year) has 29 days
    assert.equal(daysInMonth(2024, 1), 29)
  })

  it('shifts months across year boundaries', () => {
    assert.deepEqual(shiftMonth(2026, 11, 1), { year: 2027, monthIndex: 0 })
    assert.deepEqual(shiftMonth(2027, 0, -1), { year: 2026, monthIndex: 11 })
  })

  it('formats month title and selected day heading', () => {
    assert.equal(formatMonthTitle(2026, 11), 'December 2026')
    assert.equal(formatSelectedDayHeading('2026-12-22'), 'Tuesday, 22 Dec')
  })

  it('counts styled days in a month only for valid saved looks', () => {
    const valid = new Set(['look-1', 'look-2'])
    const assignments = {
      '2026-12-01': 'look-1',
      '2026-12-22': 'look-2',
      '2026-12-25': 'deleted-look',
      '2027-01-01': 'look-1',
    }
    assert.equal(countStyledDaysInMonth(2026, 11, assignments, valid), 2)
    assert.equal(countStyledDaysInMonth(2027, 0, assignments, valid), 1)
  })
})

describe('calendar look helpers', () => {
  it('resolves pieces and picks hero garment by category priority', () => {
    const items = new Map([
      ['T1', { id: 'T1', name: 'Silk blouse', image: '/t1.jpg' }],
      ['D1', { id: 'D1', name: 'Anarkali', image: '/d1.jpg' }],
      ['SH1', { id: 'SH1', name: 'Juttis', image: '/sh1.jpg' }],
    ])

    const lookWithDress = {
      id: 'l1',
      name: 'Festive',
      notes: '',
      picks: { shoes: 'SH1', indianDresses: 'D1' },
      createdAt: '',
      updatedAt: '',
    }
    assert.equal(lookHeroItem(lookWithDress, items)?.id, 'D1')
    assert.deepEqual(
      lookPieces(lookWithDress, items).map((p) => p.item.id),
      ['D1', 'SH1'],
    )

    const lookWithTop = {
      id: 'l2',
      name: 'Casual',
      notes: '',
      picks: { shoes: 'SH1', tops: 'T1' },
      createdAt: '',
      updatedAt: '',
    }
    assert.equal(lookHeroItem(lookWithTop, items)?.id, 'T1')
  })
})
