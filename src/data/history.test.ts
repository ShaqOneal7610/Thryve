/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  activeOn,
  autoLogOf,
  daysForHabit,
  firstDayOf,
  habitsInWeek,
  joinedOnOf,
  levelOnDay,
  mergeHistory,
  setSpanActive,
  spansFor,
  targetOn,
  withTargetChange,
  type ActiveSpans,
} from '@/data/history';
import { mergeSnapshots, stampKey } from '@/data/merge';
import type { Habit, HabitsSnapshot } from '@/types/habits';
import { fromDayKey } from '@/utils/date';

const icon = { ios: 'star', android: 'star', web: 'star' } as Habit['icon'];
const habit = (id: string, patch: Partial<Habit> = {}): Habit => ({
  id,
  title: id,
  detail: '',
  icon,
  ...patch,
});
const save = (patch: Partial<HabitsSnapshot> = {}): HabitsSnapshot => ({
  activeIds: [],
  customHabits: [],
  manualLog: {},
  repaired: [],
  checkIns: [],
  ...patch,
});
const TODAY = '2026-12-18';
const at = (day: string) => fromDayKey(day).getTime() + 12 * 3_600_000;
const restart = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

describe('the start', () => {
  test('fresh install: nothing yet, then the day of the first habit', async () => {
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    const { buildEmpty } = await import('@/data/seed');
    const { snapshot: empty } = buildEmpty();
    assert.equal(firstDayOf(empty), undefined);
    assert.deepEqual(spansFor(empty, TODAY), {});
    const snapshot = { ...empty, activeIds: ['breathing'], startedOn: { breathing: TODAY } };
    assert.equal(firstDayOf(snapshot), TODAY);
    assert.equal(joinedOnOf(snapshot), TODAY);
    const spans = spansFor(snapshot, TODAY);
    assert.deepEqual(activeOn(spans, TODAY).sort(), [...snapshot.activeIds].sort());
    assert.deepEqual(activeOn(spans, '2026-12-17'), []);
  });

  test('an earlier tick (full, tiny or automatic) moves it back, but not the joined day', () => {
    const base = { startedOn: { a: TODAY } };
    assert.equal(firstDayOf({ ...base, manualLog: { '2026-12-15': ['a'] } }), '2026-12-15');
    assert.equal(firstDayOf({ ...base, tinyLog: { '2026-12-14': ['a'] } }), '2026-12-14');
    assert.equal(firstDayOf(base, { '2026-12-13': ['walk'] }), '2026-12-13');
    assert.equal(joinedOnOf({ ...base, manualLog: { '2026-12-15': ['a'] } }), TODAY);
  });

  test('an undone tick does not move it; an old save without starts still has one', () => {
    const undone = { startedOn: { a: TODAY }, manualLog: { '2026-12-15': [] } };
    assert.equal(firstDayOf({ ...undone, showedUpDays: ['2026-12-15'] }), TODAY);
    assert.equal(firstDayOf({ showedUpDays: ['2026-12-09', '2026-12-02'] }), '2026-12-02');
    assert.equal(firstDayOf({}), undefined);
  });

  test('no joined day when older habits have no recorded start', () => {
    const old = { startedOn: { b: TODAY }, manualLog: { '2026-11-02': ['a'] } };
    assert.equal(joinedOnOf(old), undefined);
  });
});

test('daysForHabit counts one habit, once a day, automatic days included', () => {
  const auto = autoLogOf(
    {
      '2026-12-01': [{ kind: 'walk', minutes: 18, brisk: true, outdoors: true }],
      '2026-12-02': [{ kind: 'walk', minutes: 5, brisk: false, outdoors: true }],
    },
    [habit('walk', { auto: 'movement' }), habit('a')]
  );
  assert.deepEqual(auto, { '2026-12-01': ['walk'] });
  const log = { '2026-12-03': ['walk', 'a', 'walk'], '2026-11-30': ['walk'], ...auto };
  assert.deepEqual(daysForHabit(log, 'walk'), {
    count: 3,
    days: ['2026-11-30', '2026-12-01', '2026-12-03'],
  });
  assert.deepEqual(daysForHabit(log, 'nobody'), { count: 0, days: [] });
});

describe('spansFor', () => {
  const old = save({
    activeIds: ['a', 'b', 'c'],
    startedOn: { a: '2026-11-10', b: '2026-12-01', gone: '2026-10-05', never: '2026-10-01' },
    manualLog: { '2026-11-03': ['a'], '2026-10-08': ['gone'], '2026-10-20': ['gone'] },
    tinyLog: { '2026-10-25': ['gone'] },
  });

  test('an existing save gets its stretches worked out, and nothing made up', () => {
    assert.deepEqual(spansFor(old, TODAY), {
      a: [{ from: '2026-11-03' }],
      b: [{ from: '2026-12-01' }],
      c: [{ from: TODAY }],
      gone: [{ from: '2026-10-05', to: '2026-10-25' }],
    });
  });

  test('automatic ticks count, but alone never put a habit on the list', () => {
    const auto = { '2026-10-02': ['walk'], '2026-10-30': ['walk'] };
    assert.equal(spansFor(save(), TODAY, auto).walk, undefined);
    assert.deepEqual(spansFor(save({ startedOn: { walk: '2026-10-02' } }), TODAY, auto).walk, [
      { from: '2026-10-02', to: '2026-10-30' },
    ]);
  });

  test('stays the same after a restart, also on a later day', () => {
    const first = spansFor(old, TODAY);
    const saved = restart({ ...old, activeSpans: first });
    assert.deepEqual(spansFor(saved, TODAY), first);
    assert.deepEqual(spansFor(saved, '2027-01-04'), first);
  });

  test('a list changed without a record is brought back in line', () => {
    const saved = save({
      activeIds: ['back'],
      activeSpans: {
        back: [{ from: '2026-11-01', to: '2026-11-20' }],
        off: [{ from: '2026-11-01' }],
      },
      updatedAt: { [stampKey.active('off')]: at('2026-12-10') },
    });
    assert.deepEqual(spansFor(saved, TODAY), {
      back: [{ from: '2026-11-01', to: '2026-11-20' }, { from: TODAY }],
      off: [{ from: '2026-11-01', to: '2026-12-09' }],
    });
  });
});

describe('setSpanActive', () => {
  const open: ActiveSpans = { a: [{ from: '2026-11-01' }] };

  test('archiving ends yesterday, or today when ticked today', () => {
    assert.deepEqual(setSpanActive(open, 'a', false, TODAY).a, [
      { from: '2026-11-01', to: '2026-12-17' },
    ]);
    assert.deepEqual(setSpanActive(open, 'a', false, TODAY, true).a, [
      { from: '2026-11-01', to: TODAY },
    ]);
    assert.deepEqual(open.a, [{ from: '2026-11-01' }]);
  });

  test('bringing back opens a new stretch; the same day just carries on', () => {
    const off = setSpanActive(open, 'a', false, TODAY);
    assert.deepEqual(setSpanActive(off, 'a', true, TODAY), open);
    assert.deepEqual(setSpanActive(off, 'a', true, '2026-12-25').a, [
      { from: '2026-11-01', to: '2026-12-17' },
      { from: '2026-12-25' },
    ]);
  });

  test('added and archived the same day', () => {
    const added = setSpanActive({}, 'n', true, TODAY);
    assert.deepEqual(setSpanActive(added, 'n', false, TODAY).n, []);
    assert.deepEqual(setSpanActive(added, 'n', false, TODAY, true).n, [{ from: TODAY, to: TODAY }]);
  });

  test('no change is no change; month and year ends work', () => {
    assert.equal(setSpanActive(open, 'a', true, TODAY), open);
    assert.equal(setSpanActive(open, 'x', false, TODAY), open);
    assert.equal(setSpanActive(open, 'a', false, '2027-01-01').a[0].to, '2026-12-31');
  });
});

describe('old grid days', () => {
  const level = (spans: ActiveSpans, day: string, done: string[]) =>
    levelOnDay(done, activeOn(spans, day));

  test('look the same after adding, archiving and bringing back habits', () => {
    let spans: ActiveSpans = { a: [{ from: '2026-12-01' }], b: [{ from: '2026-12-01' }] };
    const days = ['2026-12-05', '2026-12-17'];
    const before = days.map((day) => level(spans, day, ['a']));
    assert.deepEqual(before, [2, 2]);
    spans = setSpanActive(spans, 'c', true, TODAY);
    spans = setSpanActive(spans, 'd', true, TODAY);
    spans = setSpanActive(spans, 'a', false, TODAY);
    assert.deepEqual(days.map((day) => level(spans, day, ['a'])), before);
    spans = setSpanActive(spans, 'a', true, '2026-12-28');
    assert.deepEqual(days.map((day) => level(spans, day, ['a'])), before);
    assert.deepEqual(activeOn(spans, '2026-12-20').sort(), ['b', 'c', 'd']);
  });

  test('ticks for habits off the list still count and never lower a level', () => {
    assert.equal(levelOnDay([], ['a']), 0);
    assert.equal(levelOnDay(['x'], []), 4);
    assert.equal(levelOnDay(['x'], ['a', 'b', 'c', 'd']), 1);
    assert.equal(levelOnDay(['a', 'b', 'x'], ['a', 'b']), 4);
    assert.equal(levelOnDay(['a', 'a'], ['a', 'b']), 2);
  });

  test('weeks list the habits that were part of them, archived ones too', () => {
    const library = ['a', 'b', 'c'].map((id) => habit(id));
    const spans = { a: [{ from: '2026-11-01', to: '2026-12-08' }], b: [{ from: '2026-12-14' }] };
    const ids = (day: string, log = {}) =>
      habitsInWeek(library, spans, log, fromDayKey(day)).map((item) => item.id);
    assert.deepEqual(ids('2026-12-07'), ['a']);
    assert.deepEqual(ids('2026-12-14'), ['b']);
    assert.deepEqual(ids('2026-12-14', { '2026-12-20': ['c'] }), ['b', 'c']);
  });
});

describe('weekly targets', () => {
  const five = habit('custom-1', { weeklyTarget: 5, restDaysPerWeek: 2 });
  const three = { ...five, weeklyTarget: 3 };

  test('a change counts from this Monday, and old weeks keep the old target', () => {
    const history = withTargetChange(undefined, five, { weeklyTarget: 3 }, TODAY, '2026-11-02');
    assert.deepEqual(history['custom-1'], [
      { from: '2026-11-02', weeklyTarget: 5, restDaysPerWeek: 2 },
      { from: '2026-12-14', weeklyTarget: 3, restDaysPerWeek: 2 },
    ]);
    for (const [day, target] of [
      ['2026-10-01', 5],
      ['2026-12-13', 5],
      ['2026-12-14', 3],
      ['2027-02-01', 3],
    ] as const) {
      assert.equal(targetOn(three, restart(history), day).weeklyTarget, target, day);
    }
  });

  test('a second change the same week replaces the first; later ones add up', () => {
    const one = withTargetChange({}, five, { weeklyTarget: 3 }, TODAY);
    const two = withTargetChange(one, three, { weeklyTarget: 4 }, '2026-12-19');
    assert.deepEqual(two['custom-1'].map((item) => item.weeklyTarget), [5, 4]);
    const later = withTargetChange(two, { ...five, weeklyTarget: 4 }, { weeklyTarget: 6 }, '2027-01-01');
    assert.deepEqual(later['custom-1'].map((item) => [item.from, item.weeklyTarget]).slice(1), [
      ['2026-12-14', 4],
      ['2026-12-28', 6],
    ]);
  });

  test('no history, or no real change, uses the habit itself', () => {
    assert.deepEqual(targetOn(three, undefined, TODAY), { weeklyTarget: 3, restDaysPerWeek: 2 });
    assert.deepEqual(targetOn(habit('a'), {}, TODAY), { weeklyTarget: 5, restDaysPerWeek: 2 });
    assert.deepEqual(withTargetChange({}, five, { weeklyTarget: 5 }, TODAY), {});
  });
});

describe('mergeHistory', () => {
  const merge = (a: HabitsSnapshot, b: HabitsSnapshot) =>
    mergeHistory(a, b, mergeSnapshots(a, b), TODAY);
  const stamp = (id: string, day: string) => ({ [stampKey.active(id)]: at(day) });

  const phone = save({
    activeIds: ['a', 'c'],
    startedOn: { a: '2026-11-01', b: '2026-11-01', c: '2026-12-10' },
    manualLog: { '2026-11-05': ['a', 'b'] },
    activeSpans: {
      a: [{ from: '2026-11-01', to: '2026-11-20' }, { from: '2026-12-01' }],
      b: [{ from: '2026-11-01', to: '2026-12-09' }],
      c: [{ from: '2026-12-10' }],
    },
    updatedAt: { ...stamp('a', '2026-12-01'), ...stamp('b', '2026-12-10'), ...stamp('c', '2026-12-10') },
  });
  const other = save({
    activeIds: ['a', 'b', 'd'],
    startedOn: { a: '2026-11-01', b: '2026-11-01', d: '2026-12-12' },
    manualLog: { '2026-11-06': ['b'] },
    activeSpans: {
      a: [{ from: '2026-11-01' }],
      b: [{ from: '2026-11-01' }],
      d: [{ from: '2026-12-12' }],
    },
    updatedAt: stamp('d', '2026-12-12'),
  });
  const expected = {
    a: [{ from: '2026-11-01', to: '2026-11-20' }, { from: '2026-12-01' }],
    b: [{ from: '2026-11-01', to: '2026-12-09' }],
    c: [{ from: '2026-12-10' }],
    d: [{ from: '2026-12-12' }],
  };

  test('both sides count, in either order, and it agrees with the active list', () => {
    const ab = merge(phone, other);
    assert.deepEqual(ab.activeSpans, expected);
    assert.deepEqual(merge(other, phone).activeSpans, expected);
    assert.deepEqual(activeOn(ab.activeSpans ?? {}, TODAY).sort(), [...ab.activeIds].sort());
  });

  test('merging again changes nothing', () => {
    const once = merge(phone, other);
    assert.deepEqual(merge(once, other), once);
    assert.deepEqual(merge(once, phone), once);
    assert.deepEqual(merge(once, restart(once)), once);
  });

  test('a side without the fields never erases the side that has them', () => {
    const { activeSpans, ...stripped } = phone;
    assert.ok(activeSpans);
    assert.deepEqual(merge(phone, stripped).activeSpans, activeSpans);
    assert.deepEqual(merge(stripped, phone).activeSpans, activeSpans);
  });

  test('two old saves are worked out from the merged data', () => {
    const a = save({ activeIds: ['a'], startedOn: { a: '2026-12-05' } });
    const b = save({ activeIds: ['a'], manualLog: { '2026-12-02': ['a'], '2026-11-02': ['z'] } });
    assert.deepEqual(merge(a, b).activeSpans, {
      a: [{ from: '2026-12-02' }],
      z: [{ from: '2026-11-02', to: '2026-11-02' }],
    });
  });

  test('overlapping stretches join, without losing a day', () => {
    const a = save({ activeSpans: { x: [{ from: '2026-11-01', to: '2026-11-10' }] } });
    const b = save({ activeSpans: { x: [{ from: '2026-11-05', to: '2026-11-15' }] } });
    assert.deepEqual(merge(a, b).activeSpans?.x, [{ from: '2026-11-01', to: '2026-11-15' }]);
  });

  test('brought back the same day on one phone, archived on the other earlier', () => {
    const a = save({ ...phone, activeIds: ['b'], activeSpans: { b: [{ from: '2026-11-01' }] }, updatedAt: stamp('b', '2026-12-11') });
    const merged = merge(a, phone);
    assert.ok(merged.activeIds.includes('b'));
    assert.deepEqual(merged.activeSpans?.b, [{ from: '2026-11-01' }]);
  });

  test('target changes from both sides are kept; one week has one answer', () => {
    const custom = habit('custom-1', { weeklyTarget: 4, restDaysPerWeek: 2 });
    const goal = (from: string, weeklyTarget: number) => ({ from, weeklyTarget, restDaysPerWeek: 2 });
    const a = save({
      customHabits: [custom],
      targetHistory: { 'custom-1': [goal('2026-11-02', 5), goal('2026-12-14', 4)] },
    });
    const b = save({
      customHabits: [custom],
      targetHistory: { 'custom-1': [goal('2026-11-02', 5), goal('2026-11-30', 6), goal('2026-12-14', 3)] },
    });
    const wanted = [goal('2026-11-02', 5), goal('2026-11-30', 6), goal('2026-12-14', 4)];
    assert.deepEqual(merge(a, b).targetHistory?.['custom-1'], wanted);
    assert.deepEqual(merge(b, a).targetHistory?.['custom-1'], wanted);
    assert.deepEqual(merge(a, save()).targetHistory, a.targetHistory);
  });
});

test('clock changes: archiving the day after one ends on the right day', () => {
  const zone = process.env.TZ;
  process.env.TZ = 'America/New_York';
  try {
    const open = { a: [{ from: '2026-02-01' }] };
    // Clocks go forward on 2026-03-08 and back on 2026-11-01.
    assert.equal(setSpanActive(open, 'a', false, '2026-03-09').a[0].to, '2026-03-08');
    assert.equal(setSpanActive(open, 'a', false, '2026-11-02').a[0].to, '2026-11-01');
    const history = withTargetChange({}, habit('a'), { weeklyTarget: 3 }, '2026-11-01');
    assert.equal(history.a.at(-1)?.from, '2026-10-26');
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});
