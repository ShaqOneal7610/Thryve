import type { HabitLog, HabitsSnapshot, Pause } from '@/types/habits';
import type { DayKey } from '@/utils/date';

const union = <T,>(a: T[] = [], b: T[] = []) => [...new Set([...a, ...b])];

function byId<T extends { id: string }>(a: T[], b: T[]): T[] {
  const map = new Map(a.map((item) => [item.id, item]));
  for (const item of b) if (!map.has(item.id)) map.set(item.id, item);
  return [...map.values()];
}

function mergeLogs(a: HabitLog = {}, b: HabitLog = {}): HabitLog {
  const merged: HabitLog = { ...a };
  for (const [day, ids] of Object.entries(b)) merged[day] = union(merged[day], ids);
  return merged;
}

/** Same pause on both sides: an ended pause wins over an open one (the bear woke up). */
function mergePauses(a: Pause[] = [], b: Pause[] = []): Pause[] {
  const map = new Map(a.map((pause) => [pause.id, pause]));
  for (const pause of b) {
    const current = map.get(pause.id);
    if (!current || (!current.end && pause.end)) map.set(pause.id, pause);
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

/**
 * Combines two snapshots without losing anything from either: every tick, habit and
 * check-in in `a` or `b` ends up in the result. Used when syncing, so sign-in never wipes
 * data, and the counts that only go up (days showed up, comebacks) can only grow.
 */
export function mergeSnapshots(a: HabitsSnapshot, b: HabitsSnapshot): HabitsSnapshot {
  return {
    activeIds: union(a.activeIds, b.activeIds),
    customHabits: byId(a.customHabits, b.customHabits),
    manualLog: mergeLogs(a.manualLog, b.manualLog),
    tinyLog: mergeLogs(a.tinyLog, b.tinyLog),
    repaired: union(a.repaired, b.repaired),
    checkIns: byId(a.checkIns, b.checkIns).sort((x, y) =>
      x.day === y.day ? x.minutes - y.minutes : x.day < y.day ? -1 : 1
    ),
    goEasyDays: union(a.goEasyDays, b.goEasyDays),
    pauses: mergePauses(a.pauses, b.pauses),
    showedUpDays: union(a.showedUpDays, b.showedUpDays).sort(),
    comebackDays: union(a.comebackDays, b.comebackDays).sort(),
    startedOn: earliest(a.startedOn, b.startedOn),
  };
}
