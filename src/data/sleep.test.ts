/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isMorningAfterShortNight } from './sleep.ts';

const at = (hour: number) => new Date(2026, 11, 22, hour);

test('unknown sleep never counts as a short night', () => {
  for (let hour = 0; hour < 24; hour += 1) assert.equal(isMorningAfterShortNight(at(hour)), false);
});

test('real hours still work, in the morning only', () => {
  assert.equal(isMorningAfterShortNight(at(8), 5), true);
  assert.equal(isMorningAfterShortNight(at(8), 6), false);
  assert.equal(isMorningAfterShortNight(at(14), 5), false);
});
