/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { GRID_WEEKS, pageWeeks } from '@/components/habit/days';
import type { Ledger } from '@/data/gentle';
import type { Habit } from '@/types/habits';

const icon = { ios: 'star', android: 'star', web: 'star' } as Habit['icon'];
const habit: Habit = { id: 'h', title: 'H', detail: '', icon };
// A Wednesday.
const today = '2026-12-23';
const ledger: Ledger = {
  habits: [habit],
  doneOn: () => [],
  tinyOn: () => [],
  repaired: [],
  pauses: [],
  today,
};

describe('the weeks in the Sky grid', () => {
  const firstDays = (start: string, page = 0) =>
    pageWeeks(ledger, habit, page, start, start).map((week) => week[0].key);

  test('a new habit has only the weeks since it started', () => {
    assert.deepEqual(firstDays('2026-12-23'), ['2026-12-21']);
    assert.deepEqual(firstDays('2026-12-20'), ['2026-12-14', '2026-12-21']);
  });
  test('an older one has 15, ending with this week', () => {
    const weeks = firstDays('2026-01-05');
    assert.equal(weeks.length, GRID_WEEKS);
    assert.equal(weeks.at(-1), '2026-12-21');
    assert.equal(firstDays('2026-01-05', 1).length, GRID_WEEKS);
  });
});
