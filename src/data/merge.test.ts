/// <reference types="node" />
// Run with `npm run test:merge` (Node's built-in test runner; no extra packages).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { Habit, HabitsSnapshot } from '../types/habits.ts';
import { mergeSnapshots, stampKey, withoutMoods } from './merge.ts';

const empty = (): HabitsSnapshot => ({
  activeIds: [],
  customHabits: [],
  manualLog: {},
  tinyLog: {},
  repaired: [],
  checkIns: [],
  goEasyDays: [],
  pauses: [],
  showedUpDays: [],
  comebackDays: [],
  startedOn: {},
  updatedAt: {},
});

const phone = (patch: Partial<HabitsSnapshot>): HabitsSnapshot => ({ ...empty(), ...patch });

const walk: Habit = {
  id: 'custom-1',
  title: 'Walk after lunch',
  detail: 'After I eat lunch',
  icon: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
  weeklyTarget: 3,
};

describe('two phones push different ticks', () => {
  const a = phone({
    manualLog: { '2026-12-14': ['breathe'], '2026-12-15': ['walk'] },
    tinyLog: { '2026-12-16': ['breathe'] },
  });
  const b = phone({
    manualLog: { '2026-12-14': ['walk'], '2026-12-16': ['breathe'] },
    tinyLog: { '2026-12-15': ['walk'], '2026-12-17': ['read'] },
  });
  const merged = mergeSnapshots(a, b);

  test('every tick from either phone is kept', () => {
    assert.deepEqual(merged.manualLog['2026-12-14']?.sort(), ['breathe', 'walk']);
    assert.deepEqual(merged.tinyLog?.['2026-12-17'], ['read']);
  });

  test('a full tick beats a tiny one for the same habit and day', () => {
    assert.deepEqual(merged.manualLog['2026-12-15'], ['walk']);
    assert.deepEqual(merged.manualLog['2026-12-16'], ['breathe']);
    assert.equal(merged.tinyLog?.['2026-12-15'], undefined);
    assert.equal(merged.tinyLog?.['2026-12-16'], undefined);
  });

  test('the order of the phones does not change the ticks', () => {
    const other = mergeSnapshots(b, a);
    const sorted = (log: Record<string, string[]> = {}) =>
      Object.fromEntries(Object.entries(log).map(([day, ids]) => [day, [...ids].sort()]));
    assert.deepEqual(sorted(other.manualLog), sorted(merged.manualLog));
    assert.deepEqual(sorted(other.tinyLog), sorted(merged.tinyLog));
  });
});

describe('a phone with a lower count', () => {
  const account = phone({
    showedUpDays: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-08'],
    comebackDays: ['2026-12-08'],
  });
  const fresh = phone({ showedUpDays: ['2026-12-20'], comebackDays: [] });
  const merged = mergeSnapshots(fresh, account);

  test('"Days you showed up" keeps the higher value and adds new days', () => {
    assert.equal(merged.showedUpDays?.length, 5);
    assert.ok((merged.showedUpDays?.length ?? 0) >= (account.showedUpDays?.length ?? 0));
  });

  test('comebacks never go down', () => {
    assert.deepEqual(merged.comebackDays, ['2026-12-08']);
  });

  test('an empty phone (deleted on this phone) leaves the account copy whole', () => {
    const result = mergeSnapshots(empty(), account);
    assert.deepEqual(result.showedUpDays, account.showedUpDays);
  });
});

describe('an older edit', () => {
  const newer = phone({
    activeIds: ['breathe'],
    customHabits: [{ ...walk, title: 'Walk after dinner', weeklyTarget: 3 }],
    updatedAt: {
      [stampKey.active('read')]: 2_000,
      [stampKey.habitField(walk.id, 'title')]: 2_000,
    },
  });
  const older = phone({
    activeIds: ['breathe', 'read'],
    customHabits: [{ ...walk, title: 'Walk after lunch', weeklyTarget: 5 }],
    updatedAt: {
      [stampKey.active('read')]: 1_000,
      [stampKey.habitField(walk.id, 'title')]: 1_000,
      [stampKey.habitField(walk.id, 'weeklyTarget')]: 1_500,
    },
  });

  test('loses to the newer edit, whichever phone pushes last', () => {
    for (const merged of [mergeSnapshots(older, newer), mergeSnapshots(newer, older)]) {
      assert.equal(merged.customHabits[0]?.title, 'Walk after dinner');
      assert.deepEqual(merged.activeIds, ['breathe']);
    }
  });

  test('is still kept for fields the newer phone did not touch', () => {
    const merged = mergeSnapshots(newer, older);
    assert.equal(merged.customHabits[0]?.weeklyTarget, 5);
    assert.equal(merged.updatedAt?.[stampKey.habitField(walk.id, 'title')], 2_000);
  });

  test('habits with no stamps on either side are kept from both', () => {
    const merged = mergeSnapshots(phone({ activeIds: ['a'] }), phone({ activeIds: ['b'] }));
    assert.deepEqual(merged.activeIds.sort(), ['a', 'b']);
  });
});

describe('rest days and Hibernation', () => {
  test('rest days and pauses from both phones are kept', () => {
    const merged = mergeSnapshots(
      phone({ repaired: ['2026-12-02'], pauses: [{ id: 'p1', start: '2026-11-01', end: '2026-11-07' }] }),
      phone({ repaired: ['2026-12-09'], pauses: [{ id: 'p2', start: '2026-12-10' }] })
    );
    assert.deepEqual(merged.repaired, ['2026-12-02', '2026-12-09']);
    assert.deepEqual(merged.pauses?.map((pause) => pause.id), ['p1', 'p2']);
  });

  test('a pause woken on one phone stays woken', () => {
    const woken = phone({ pauses: [{ id: 'p1', start: '2026-12-10', end: '2026-12-09' }] });
    const stillOpen = phone({ pauses: [{ id: 'p1', start: '2026-12-10' }] });
    assert.equal(mergeSnapshots(stillOpen, woken).pauses?.[0]?.end, '2026-12-09');
    assert.equal(mergeSnapshots(woken, stillOpen).pauses?.[0]?.end, '2026-12-09');
  });
});

describe('moods', () => {
  test('withoutMoods drops check-ins and Go easy days, and nothing else', () => {
    const full = phone({
      manualLog: { '2026-12-14': ['breathe'] },
      checkIns: [{ id: 'c1', day: '2026-12-14', minutes: 600, mood: 'low', words: [] }],
      goEasyDays: ['2026-12-14'],
    });
    const stripped = withoutMoods(full);
    assert.deepEqual(stripped.checkIns, []);
    assert.deepEqual(stripped.goEasyDays, []);
    assert.deepEqual(stripped.manualLog, full.manualLog);
  });
});
