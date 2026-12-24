/** Checks and fills in habit data read from the phone, so an odd save can't crash the app. */

import { fillDefaults, isPlainObject } from '@/lib/safe-store';
import type { HabitsSnapshot } from '@/types/habits';

type Check = (value: unknown) => boolean;

const listOf =
  (check: Check): Check =>
  (value) =>
    Array.isArray(value) && value.every(check);
const recordOf =
  (check: Check): Check =>
  (value) =>
    isPlainObject(value) && Object.values(value).every(check);
const isText: Check = (value) => typeof value === 'string';
const optional =
  (check: Check): Check =>
  (value) =>
    value === undefined || value === null || check(value);

const FIELDS: Record<keyof HabitsSnapshot, Check> = {
  activeIds: listOf(isText),
  customHabits: listOf((habit) => isPlainObject(habit) && isText(habit.id)),
  manualLog: recordOf(listOf(isText)),
  repaired: listOf(isText),
  checkIns: listOf(
    (entry) => isPlainObject(entry) && isText(entry.day) && optional(listOf(isText))(entry.words)
  ),
  tinyLog: recordOf(listOf(isText)),
  goEasyDays: listOf(isText),
  pauses: listOf((pause) => isPlainObject(pause) && isText(pause.start)),
  showedUpDays: listOf(isText),
  comebackDays: listOf(isText),
  startedOn: recordOf(isText),
  activeSpans: recordOf(listOf(isPlainObject)),
  targetHistory: recordOf(listOf(isPlainObject)),
  updatedAt: recordOf((at) => typeof at === 'number'),
};

/**
 * True when every field that is there has the right shape. Missing fields are fine (older
 * saves). A field of the wrong shape means the save is damaged: it is kept, not guessed at.
 */
export const isHabitsShape: Check = (value) =>
  isPlainObject(value) &&
  Object.entries(FIELDS).every(([field, check]) => optional(check)(value[field]));

export const isActivityShape: Check = recordOf(listOf(isPlainObject));

/** Fills in the fields every save has had from the start, in case one is missing. */
export function fillHabits(saved: Partial<HabitsSnapshot>): HabitsSnapshot {
  const filled = fillDefaults<HabitsSnapshot>(
    { activeIds: [], customHabits: [], manualLog: {}, repaired: [], checkIns: [] },
    saved
  );
  return {
    ...filled,
    checkIns: filled.checkIns.map((entry) => (entry.words ? entry : { ...entry, words: [] })),
  };
}
