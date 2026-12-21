// Runs in the app and under `node --test`, so keep runtime imports out: types only.
import type { CheckIn, Habit, HabitLog, HabitsSnapshot, Pause } from '@/types/habits';
import type { DayKey } from '@/utils/date';

/** When each synced setting last changed, in ms. Keys come from these helpers. */
export type Stamps = Record<string, number>;

export const stampKey = {
  /** Whether a habit is on the Home list. */
  active: (habitId: string) => `active:${habitId}`,
  /** One field of a custom habit, e.g. its title or weekly target. */
  habitField: (habitId: string, field: string) => `habit:${habitId}:${field}`,
};

const union = <T,>(a: T[] = [], b: T[] = []) => [...new Set([...a, ...b])];

/**
 * Ticks from both sides, by habit and day. Done beats empty (a tick on either phone
 * stays), and a full tick beats a tiny one for the same habit on the same day.
 */
function mergeTicks(
  aDone: HabitLog = {},
  bDone: HabitLog = {},
  aTiny: HabitLog = {},
  bTiny: HabitLog = {}
): { manualLog: HabitLog; tinyLog: HabitLog } {
  const manualLog: HabitLog = {};
  const tinyLog: HabitLog = {};
  const days = union(
    [...Object.keys(aDone), ...Object.keys(bDone)],
    [...Object.keys(aTiny), ...Object.keys(bTiny)]
  );
  for (const day of days) {
    const done = union(aDone[day], bDone[day]);
    const tiny = union(aTiny[day], bTiny[day]).filter((id) => !done.includes(id));
    if (done.length > 0) manualLog[day] = done;
    if (tiny.length > 0) tinyLog[day] = tiny;
  }
  return { manualLog, tinyLog };
}

/**
 * Same pause on both sides: an ended pause wins over an open one (the bear woke up), and
 * of two ended ones the later end wins. A pause woken on the day it started is kept with
 * an end before its start, so it pauses nothing and can't come back from another phone.
 */
function mergePauses(a: Pause[] = [], b: Pause[] = []): Pause[] {
  const map = new Map(a.map((pause) => [pause.id, pause]));
  for (const pause of b) {
    const current = map.get(pause.id);
    if (!current || (!current.end && pause.end) || (current.end && pause.end && pause.end > current.end)) {
      map.set(pause.id, pause);
    }
  }
  return [...map.values()].sort((x, y) => (x.start < y.start ? -1 : 1));
}

function earliest(a: Record<string, DayKey> = {}, b: Record<string, DayKey> = {}) {
  const merged = { ...a };
  for (const [id, day] of Object.entries(b)) {
    if (!merged[id] || day < merged[id]) merged[id] = day;
  }
  return merged;
}

/** Newest stamp per key. */
function newestStamps(a: Stamps = {}, b: Stamps = {}): Stamps {
  const merged = { ...a };
  for (const [key, at] of Object.entries(b)) merged[key] = Math.max(merged[key] ?? 0, at);
  return merged;
}

/** Whether `b` changed `key` more recently than `a`. A tie keeps `a`. */
const bIsNewer = (aStamps: Stamps, bStamps: Stamps, key: string) =>
  (bStamps[key] ?? 0) > (aStamps[key] ?? 0);

/**
 * Habits on the Home list. Per habit, the side that switched it on or off most recently
 * wins. Habits neither side has a stamp for (older saves) are kept if either side has them.
 */
function mergeActive(a: HabitsSnapshot, b: HabitsSnapshot): string[] {
  const aStamps = a.updatedAt ?? {};
  const bStamps = b.updatedAt ?? {};
  return union(a.activeIds, b.activeIds).filter((id) => {
    const key = stampKey.active(id);
    if (aStamps[key] === undefined && bStamps[key] === undefined) return true;
    return bIsNewer(aStamps, bStamps, key) ? b.activeIds.includes(id) : a.activeIds.includes(id);
  });
}

/** Custom habits from both sides. A habit on both: each field from the side that edited it last. */
function mergeHabits(a: HabitsSnapshot, b: HabitsSnapshot): Habit[] {
  const aStamps = a.updatedAt ?? {};
  const bStamps = b.updatedAt ?? {};
  const map = new Map(a.customHabits.map((habit) => [habit.id, habit]));
  for (const theirs of b.customHabits) {
    const ours = map.get(theirs.id);
    if (!ours) {
      map.set(theirs.id, theirs);
      continue;
    }
    const merged: Record<string, unknown> = { ...ours };
    for (const field of union(Object.keys(ours), Object.keys(theirs))) {
      if (bIsNewer(aStamps, bStamps, stampKey.habitField(theirs.id, field))) {
        merged[field] = (theirs as Record<string, unknown>)[field];
      }
    }
    map.set(theirs.id, merged as Habit);
  }
  return [...map.values()];
}

function mergeCheckIns(a: CheckIn[] = [], b: CheckIn[] = []): CheckIn[] {
  const map = new Map(a.map((entry) => [entry.id, entry]));
  for (const entry of b) if (!map.has(entry.id)) map.set(entry.id, entry);
  return [...map.values()].sort((x, y) =>
    x.day === y.day ? x.minutes - y.minutes : x.day < y.day ? -1 : 1
  );
}

/**
 * Combines two snapshots, e.g. this phone's and the account copy, without losing anything
 * either side earned:
 * - ticks and tiny ticks: union by habit and day; done beats empty, a full tick beats tiny
 * - "Days you showed up" and comebacks only grow: the result is never lower than either side
 * - which habits are on, and custom habit edits: newest stamp wins, per field
 * - rest days (repaired), Go easy days, check-ins and Hibernation ranges: union
 * On a tie `a` wins, so pass the phone in hand first.
 */
export function mergeSnapshots(a: HabitsSnapshot, b: HabitsSnapshot): HabitsSnapshot {
  return {
    activeIds: mergeActive(a, b),
    customHabits: mergeHabits(a, b),
    ...mergeTicks(a.manualLog, b.manualLog, a.tinyLog, b.tinyLog),
    repaired: union(a.repaired, b.repaired).sort(),
    checkIns: mergeCheckIns(a.checkIns, b.checkIns),
    goEasyDays: union(a.goEasyDays, b.goEasyDays).sort(),
    pauses: mergePauses(a.pauses, b.pauses),
    showedUpDays: union(a.showedUpDays, b.showedUpDays).sort(),
    comebackDays: union(a.comebackDays, b.comebackDays).sort(),
    startedOn: earliest(a.startedOn, b.startedOn),
    updatedAt: newestStamps(a.updatedAt, b.updatedAt),
  };
}

/** A copy without anything that shows mood: check-ins and Go easy days (picked after a rough check-in). */
export function withoutMoods(snapshot: HabitsSnapshot): HabitsSnapshot {
  return { ...snapshot, checkIns: [], goEasyDays: [] };
}
