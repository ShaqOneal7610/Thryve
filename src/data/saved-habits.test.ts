/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fillHabits, isHabitsShape } from './saved-habits.ts';

const old = {
  activeIds: ['walk'],
  customHabits: [],
  manualLog: { '2026-12-01': ['walk'] },
  repaired: [],
  checkIns: [{ id: 'c1', day: '2026-12-01', minutes: 500, mood: 'good', words: [] }],
};

test('older saves and partial ones are readable', () => {
  assert.ok(isHabitsShape(old));
  assert.ok(isHabitsShape({ manualLog: old.manualLog }));
  assert.ok(isHabitsShape({ ...old, tinyLog: null, unknownField: 3 }));
});

test('a field of the wrong shape is a damaged save', () => {
  assert.equal(isHabitsShape([]), false);
  assert.equal(isHabitsShape({ ...old, activeIds: 'walk' }), false);
  assert.equal(isHabitsShape({ ...old, manualLog: { '2026-12-01': null } }), false);
  assert.equal(isHabitsShape({ ...old, checkIns: [null] }), false);
});

test('fillHabits fills what is missing and keeps everything else', () => {
  const partial = { manualLog: old.manualLog, showedUpDays: ['2026-12-01'] };
  assert.deepEqual(fillHabits(partial), {
    activeIds: [],
    customHabits: [],
    repaired: [],
    checkIns: [],
    ...partial,
  });
  const noWords = [{ id: 'c1', day: '2026-12-01', minutes: 500, mood: 'good' }] as never;
  assert.deepEqual(fillHabits({ checkIns: noWords }).checkIns[0].words, []);
});
