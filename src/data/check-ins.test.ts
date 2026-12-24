/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { CheckIn, HabitsSnapshot } from '@/types/habits';

import { hasKnownTime, newCheckIn } from './check-ins.ts';
import { mergeSnapshots } from './merge.ts';

const now = new Date(2026, 11, 22, 9, 15);
const entry = (day: string) => newCheckIn({ day, mood: 'good', words: ['Calm'] }, now);

test('today gets the current time', () => {
  const made = entry('2026-12-22');
  assert.deepEqual(made, {
    id: `c${now.getTime()}`,
    day: '2026-12-22',
    minutes: 555,
    mood: 'good',
    words: ['Calm'],
  });
  assert.equal(hasKnownTime(made), true);
});

test('a past day gets no time', () => {
  const made = entry('2026-12-20');
  assert.equal(made.timeUnknown, true);
  assert.equal(made.minutes, 1439);
  assert.equal(hasKnownTime(made), false);
});

test('old check-ins: a real time shows, a time from another day does not', () => {
  const { timeUnknown: _, ...stamped } = { ...entry('2026-12-20'), minutes: 555 };
  assert.equal(hasKnownTime(stamped), false);
  assert.equal(hasKnownTime({ ...stamped, day: '2026-12-22' }), true);
  assert.equal(hasKnownTime({ ...stamped, id: 'seed-1' }), true);
});

test('a sync keeps the flag and sorts the entry last that day', () => {
  const side = (checkIns: CheckIn[]): HabitsSnapshot => ({
    activeIds: [],
    customHabits: [],
    manualLog: {},
    repaired: [],
    checkIns,
  });
  const evening: CheckIn = { id: 'a', day: '2026-12-20', minutes: 1300, mood: 'low', words: [] };
  const merged = mergeSnapshots(side([entry('2026-12-20')]), side([evening])).checkIns;
  assert.deepEqual(merged.map((item) => item.timeUnknown ?? false), [false, true]);
});
