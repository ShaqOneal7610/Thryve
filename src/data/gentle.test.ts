/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  cueDoingTheWork,
  habitWeekRow,
  isComebackDay,
  weekSummary,
  type Ledger,
} from '@/data/gentle';
import { firstDayOf, firstTicksOf, joinedOnOf } from '@/data/history';
import type { Habit, HabitLog } from '@/types/habits';
import { fromDayKey } from '@/utils/date';

const icon = { ios: 'star', android: 'star', web: 'star' } as Habit['icon'];
const habit: Habit = { id: 'h', title: 'H', detail: '', icon };
// 2026-12-14 is a Monday.
const monday = fromDayKey('2026-12-14');

/** A ledger the way the habits context builds it. */
function ledgerOf(
  log: HabitLog,
  today: string,
  startedOn: Record<string, string> = {},
  patch: Partial<Ledger> = {}
): Ledger {
  const snapshot = { manualLog: log, startedOn };
  return {
    habits: [habit],
    doneOn: (day) => log[day] ?? [],
    tinyOn: () => [],
    repaired: [],
    pauses: [],
    today,
    firstDay: firstDayOf(snapshot) ?? today,
    joinedOn: joinedOnOf(snapshot),
    firstTicks: firstTicksOf(log),
    ...patch,
  };
}
const states = (week: { days: { state: string }[] }) => week.days.map((day) => day.state).join(' ');
const cells = (row: { cells: { state: string }[] }) => row.cells.map((cell) => cell.state).join(' ');

describe('no history before the start', () => {
  test('fresh install midweek: no rest or open days', () => {
    const ledger = ledgerOf({}, '2026-12-18', { h: '2026-12-18' });
    const expected = 'upcoming upcoming upcoming upcoming today upcoming upcoming';
    assert.equal(states(weekSummary(ledger, monday)), expected);
    assert.equal(cells(habitWeekRow(ledger, habit, monday, '2026-12-18')), expected);
    assert.equal(
      states(weekSummary(ledger, fromDayKey('2026-12-07'))),
      Array(7).fill('upcoming').join(' ')
    );
  });

  test('days before the start use up no rest days', () => {
    const ledger = ledgerOf({}, '2026-12-20', { h: '2026-12-17' });
    const expected = 'upcoming upcoming upcoming rest rest open today';
    assert.equal(states(weekSummary(ledger, monday)), expected);
    assert.equal(
      cells(habitWeekRow(ledger, habit, monday, '2026-12-17')),
      expected.replace('open', 'empty')
    );
  });

  test('a tick added to an earlier day shows, and the start moves back to it', () => {
    const ledger = ledgerOf({ '2026-12-15': ['h'] }, '2026-12-18', { h: '2026-12-18' });
    const expected = 'upcoming done rest rest today upcoming upcoming';
    assert.equal(states(weekSummary(ledger, monday)), expected);
    assert.equal(cells(habitWeekRow(ledger, habit, monday, '2026-12-18')), expected);
    // Also when only the week itself shows the earlier tick.
    const stale = { ...ledger, firstDay: '2026-12-18', firstTicks: undefined };
    assert.equal(states(weekSummary(stale, monday)), expected);
    assert.equal(cells(habitWeekRow(stale, habit, monday, '2026-12-18')), expected);
  });

  test('a tick in an earlier week moves the start back for this week too', () => {
    const ledger = ledgerOf({ '2026-12-10': ['h'] }, '2026-12-18', { h: '2026-12-18' });
    assert.match(cells(habitWeekRow(ledger, habit, monday, '2026-12-18')), /^rest rest empty empty/);
  });

  test('a repaired day stays repaired, even before the start', () => {
    const ledger = ledgerOf({}, '2026-12-18', { h: '2026-12-18' }, { repaired: ['2026-12-14'] });
    assert.match(states(weekSummary(ledger, monday)), /^repaired upcoming/);
  });

  test('pauses still show after the start, not before it', () => {
    const pauses = [{ id: 'p', start: '2026-12-15', end: '2026-12-18' }];
    const ledger = ledgerOf({}, '2026-12-20', { h: '2026-12-17' }, { pauses });
    assert.equal(
      cells(habitWeekRow(ledger, habit, monday, '2026-12-17')),
      'upcoming upcoming upcoming paused paused rest today'
    );
  });

  test('a ledger without the new fields works as before', () => {
    const ledger: Ledger = {
      habits: [habit],
      doneOn: () => [],
      tinyOn: () => [],
      repaired: [],
      pauses: [],
      today: '2026-12-18',
    };
    const week = weekSummary(ledger, monday);
    assert.equal(states(week), 'rest rest open open today upcoming upcoming');
    assert.equal(week.target, 5);
    assert.match(cells(habitWeekRow(ledger, habit, monday)), /^rest rest empty empty today/);
  });
});

describe('the first partial week', () => {
  const week = (days: string[], started: string, patch: Partial<Ledger> = {}) =>
    weekSummary(
      ledgerOf(
        Object.fromEntries(days.map((day) => [day, ['h']])),
        '2026-12-20',
        { h: started },
        patch
      ),
      monday
    );

  test('has a target that fits the days left, at least 1', () => {
    assert.equal(week([], '2026-12-14').target, 5);
    assert.equal(week([], '2026-12-16').target, 3);
    assert.equal(week([], '2026-12-18').target, 1);
    assert.equal(week([], '2026-12-20').target, 1);
    assert.equal(week(['2026-12-20'], '2026-12-20').sealed, true);
  });

  test('ticking earlier days or pausing never undoes a seal', () => {
    assert.equal(week(['2026-12-18'], '2026-12-18').sealed, true);
    assert.equal(week(['2026-12-14', '2026-12-18'], '2026-12-18').sealed, true);
    const more = week(['2026-12-08', '2026-12-14', '2026-12-18'], '2026-12-18');
    assert.equal(more.sealed, true);
    const pauses = [{ id: 'p', start: '2026-12-19' }];
    assert.equal(week(['2026-12-18'], '2026-12-18', { pauses }).sealed, true);
  });

  test('one tick added to a week before the start does not seal it', () => {
    const ledger = ledgerOf({ '2026-12-08': ['h'] }, '2026-12-18', { h: '2026-12-18' });
    const before = weekSummary(ledger, fromDayKey('2026-12-07'));
    assert.equal(before.target, 5);
    assert.equal(before.sealed, false);
  });

  test('later weeks keep the full target, and 5 of 7 still seals', () => {
    const log = Object.fromEntries([14, 15, 17, 18, 20].map((d) => [`2026-12-${d}`, ['h']]));
    const full = weekSummary(ledgerOf(log, '2026-12-21', { h: '2026-12-01' }), monday);
    assert.equal(states(full), 'done done rest done done rest done');
    assert.equal(full.target, 5);
    assert.equal(full.sealed, true);
  });
});

describe('habit rows across changes', () => {
  test('an archived habit keeps its row, with nothing after it left the list', () => {
    const log = { '2026-12-14': ['h'], '2026-12-15': ['h'] };
    const ledger = ledgerOf(log, '2026-12-20', { h: '2026-12-01' }, {
      habits: [],
      activeSpans: { h: [{ from: '2026-12-01', to: '2026-12-16' }] },
    });
    const row = habitWeekRow(ledger, habit, monday, '2026-12-01');
    assert.equal(cells(row), 'done done rest upcoming upcoming upcoming upcoming');
    assert.equal(row.count, 2);
  });

  test('old weeks keep the target and rest days they had', () => {
    const now = { ...habit, weeklyTarget: 3, restDaysPerWeek: 4 };
    const targetHistory = {
      h: [
        { from: '2026-12-01', weeklyTarget: 5, restDaysPerWeek: 2 },
        { from: '2026-12-21', weeklyTarget: 3, restDaysPerWeek: 4 },
      ],
    };
    const ledger = ledgerOf({}, '2026-12-27', { h: '2026-12-01' }, { targetHistory });
    const old = habitWeekRow(ledger, now, monday, '2026-12-01');
    assert.equal(old.target, 5);
    assert.equal(old.cells.filter((cell) => cell.state === 'rest').length, 2);
    const current = habitWeekRow(ledger, now, fromDayKey('2026-12-21'), '2026-12-01');
    assert.equal(current.target, 3);
    assert.equal(current.cells.filter((cell) => cell.state === 'rest').length, 4);
  });

  test('cueDoingTheWork judges each week by its own full target', () => {
    const log: HabitLog = {};
    for (const start of [7, 14, 21]) {
      for (let i = 0; i < 3; i++) log[`2026-12-${String(start + i).padStart(2, '0')}`] = ['h'];
    }
    const ledger = ledgerOf(log, '2026-12-28', { h: '2026-12-01' });
    assert.equal(cueDoingTheWork(ledger, habit), false);
    const targetHistory = {
      h: [
        { from: '2026-12-01', weeklyTarget: 3, restDaysPerWeek: 4 },
        { from: '2026-12-28', weeklyTarget: 5, restDaysPerWeek: 2 },
      ],
    };
    assert.equal(cueDoingTheWork({ ...ledger, targetHistory }, habit), true);
  });
});

describe('a comeback', () => {
  /** One tick on the first day, then a tick on `day`. */
  const isBack = (day: string, patch: Partial<Ledger> = {}, first = '2026-12-14') =>
    isComebackDay(ledgerOf({ [first]: ['h'] }, day, { h: first }, patch), [first], day);

  test('is never the first day', () => {
    const fresh = ledgerOf({}, '2026-12-18', { h: '2026-12-18' });
    assert.equal(isComebackDay(fresh, [], '2026-12-18'), false);
  });
  test('needs two quiet days, and the first two days off are rest days', () => {
    assert.equal(isBack('2026-12-15'), false);
    assert.equal(isBack('2026-12-17'), false, 'two rest days');
    assert.equal(isBack('2026-12-18'), false, 'one quiet day');
    assert.equal(isBack('2026-12-19'), true, 'two quiet days');
  });
  test('steps over rest days, so a new week does not hide a long gap', () => {
    assert.equal(isBack('2026-12-21', {}, '2026-12-17'), false, 'one quiet day, a Sunday');
    assert.equal(isBack('2026-12-23', {}, '2026-12-17'), false, 'then only rest days');
    assert.equal(isBack('2026-12-24', {}, '2026-12-17'), true, 'and a second quiet day');
    assert.equal(isBack('2026-12-29'), true, 'two weeks away, back on a Tuesday');
  });
  test('does not count paused or repaired days', () => {
    const pauses = [{ id: 'p', start: '2026-12-15', end: '2026-12-27' }];
    assert.equal(isBack('2026-12-28', { pauses }), false);
    assert.equal(isBack('2026-12-19', { repaired: ['2026-12-17'] }), false);
  });
});

test('weeks across a month end and a clock change have seven distinct days', () => {
  const zone = process.env.TZ;
  process.env.TZ = 'America/New_York';
  try {
    // Clocks go back on Sunday 2026-11-01.
    const start = fromDayKey('2026-10-26');
    const ledger = ledgerOf({ '2026-11-01': ['h'] }, '2026-11-02', { h: '2026-10-30' });
    const week = weekSummary(ledger, start);
    assert.deepEqual(
      week.days.map((day) => day.key.slice(5)),
      ['10-26', '10-27', '10-28', '10-29', '10-30', '10-31', '11-01']
    );
    assert.equal(states(week), 'upcoming upcoming upcoming upcoming rest rest done');
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});
