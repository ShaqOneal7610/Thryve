import type { HabitLog, HabitsSnapshot } from '@/types/habits';

const union = <T,>(a: T[], b: T[]) => [...new Set([...a, ...b])];

function byId<T extends { id: string }>(a: T[], b: T[]): T[] {
  const map = new Map(a.map((item) => [item.id, item]));
  for (const item of b) if (!map.has(item.id)) map.set(item.id, item);
  return [...map.values()];
}

/**
 * Combines two snapshots without losing anything from either: every tick, habit and
 * check-in in `a` or `b` ends up in the result. Used when syncing, so sign-in never wipes data.
 */
export function mergeSnapshots(a: HabitsSnapshot, b: HabitsSnapshot): HabitsSnapshot {
  const manualLog: HabitLog = { ...a.manualLog };
  for (const [day, ids] of Object.entries(b.manualLog)) {
    manualLog[day] = union(manualLog[day] ?? [], ids);
  }
  return {
    activeIds: union(a.activeIds, b.activeIds),
    customHabits: byId(a.customHabits, b.customHabits),
    manualLog,
    repaired: union(a.repaired, b.repaired),
    checkIns: byId(a.checkIns, b.checkIns).sort((x, y) =>
      x.day === y.day ? x.minutes - y.minutes : x.day < y.day ? -1 : 1
    ),
  };
}
