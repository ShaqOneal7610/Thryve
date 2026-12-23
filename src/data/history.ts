/**
 * Keeps old days looking the way they did. Pure functions for when someone started, which
 * habits were on the list on which day, and the weekly target each week had. Adding,
 * archiving or changing a habit today never rewrites the past, and ticks are never dropped.
 *
 * Runs in the app and under `node --test`: import types only from anything that pulls in
 * React Native.
 */

import { movementActivity } from '@/data/activity';
import { restDaysFor, targetFor } from '@/data/habits';
import { stampKey } from '@/data/merge';
import type {
  ActiveSpan,
  ActivityLevel,
  ActivityLog,
  Habit,
  HabitLog,
  HabitsSnapshot,
  TargetChange,
} from '@/types/habits';
import { addDays, fromDayKey, shiftDay, startOfWeek, toDayKey, type DayKey } from '@/utils/date';

export type ActiveSpans = Record<string, ActiveSpan[]>;
export type TargetHistory = Record<string, TargetChange[]>;
export type WeekGoal = { weeklyTarget: number; restDaysPerWeek: number };

type Logs = Partial<Pick<HabitsSnapshot, 'manualLog' | 'tinyLog'>>;

const earlier = (a: DayKey | undefined, b: DayKey | undefined) =>
  a === undefined ? b : b === undefined || a < b ? a : b;
const later = (a: DayKey | undefined, b: DayKey | undefined) =>
  a === undefined ? b : b === undefined || a > b ? a : b;

// ─── Ticks ──────────────────────────────────────────────────────────────────

/** Habits filled in automatically, as a log, so they count as ticks here too. */
export function autoLogOf(activity: ActivityLog, library: Habit[]): HabitLog {
  const ids = library.filter((habit) => habit.auto === 'movement').map((habit) => habit.id);
  const log: HabitLog = {};
  for (const [day, items] of Object.entries(activity)) {
    if (ids.length > 0 && movementActivity(items)) log[day] = ids;
  }
  return log;
}

type TickRange = { first: DayKey; last: DayKey };

function tickRanges(...logs: (HabitLog | undefined)[]): Record<string, TickRange> {
  const ranges: Record<string, TickRange> = {};
  for (const log of logs) {
    for (const [day, ids] of Object.entries(log ?? {})) {
      for (const id of ids) {
        const range = ranges[id];
        if (!range) ranges[id] = { first: day, last: day };
        else if (day < range.first) range.first = day;
        else if (day > range.last) range.last = day;
      }
    }
  }
  return ranges;
}

/** Each habit's first tick. Pass every log: full, tiny and automatic. */
export function firstTicksOf(...logs: (HabitLog | undefined)[]): Record<string, DayKey> {
  return Object.fromEntries(
    Object.entries(tickRanges(...logs)).map(([id, range]) => [id, range.first])
  );
}

/** The distinct days one habit was done, tiny or filled in automatically, oldest first. */
export function daysForHabit(log: HabitLog, habitId: string): { count: number; days: DayKey[] } {
  const days = Object.keys(log)
    .filter((day) => log[day].includes(habitId))
    .sort();
  return { count: days.length, days };
}

// ─── The start ──────────────────────────────────────────────────────────────

/**
 * The day someone's history begins: their first habit's start, or an earlier tick they
 * added themselves. `showedUpDays` is only a fallback, because it keeps days whose tick was
 * undone and an undone tick shouldn't move the start. Undefined when nothing is known.
 */
export function firstDayOf(
  snapshot: Logs & Pick<HabitsSnapshot, 'startedOn' | 'showedUpDays'>,
  autoLog?: HabitLog
): DayKey | undefined {
  const known = [
    ...Object.values(snapshot.startedOn ?? {}),
    ...Object.values(firstTicksOf(snapshot.manualLog, snapshot.tinyLog, autoLog)),
  ];
  return (known.length > 0 ? known : (snapshot.showedUpDays ?? [])).reduce<DayKey | undefined>(
    earlier,
    undefined
  );
}

/**
 * The day someone set up the app, which later ticks on earlier days never move. A first
 * week that starts midweek gets a smaller target from it. Undefined for saves whose habits
 * go back further than their recorded starts, since the real first day isn't known.
 */
export function joinedOnOf(snapshot: Logs & Pick<HabitsSnapshot, 'startedOn'>): DayKey | undefined {
  const startedOn = snapshot.startedOn ?? {};
  const joined = Object.values(startedOn).reduce<DayKey | undefined>(earlier, undefined);
  if (joined === undefined) return undefined;
  const firstTicks = firstTicksOf(snapshot.manualLog, snapshot.tinyLog);
  const older = Object.entries(firstTicks).some(([id, day]) => !startedOn[id] && day < joined);
  return older ? undefined : joined;
}

// ─── Which habits were on the list ──────────────────────────────────────────

const byFrom = (a: { from: DayKey }, b: { from: DayKey }) =>
  a.from < b.from ? -1 : a.from > b.from ? 1 : 0;

const covers = (span: ActiveSpan, day: DayKey) =>
  span.from <= day && (span.to === undefined || day <= span.to);

/** The day a habit was last switched on or off, if the save knows. */
function switchedOn(snapshot: Pick<HabitsSnapshot, 'updatedAt'>, habitId: string) {
  const at = snapshot.updatedAt?.[stampKey.active(habitId)];
  return at === undefined ? undefined : toDayKey(new Date(at));
}

/**
 * When each habit was on the list. Recorded stretches are kept as they are; anything missing
 * is worked out from what the save knows:
 * - an active habit: from its start (or an earlier first tick), still open
 * - an archived habit with ticks: from its start or first tick to its last tick
 * Nothing else is made up. Also closes or opens a stretch that disagrees with `activeIds`
 * (e.g. after an older version of the app changed the list).
 */
export function spansFor(
  snapshot: Logs &
    Pick<HabitsSnapshot, 'activeIds' | 'startedOn' | 'activeSpans' | 'updatedAt'>,
  today: DayKey,
  autoLog?: HabitLog
): ActiveSpans {
  const startedOn = snapshot.startedOn ?? {};
  const own = tickRanges(snapshot.manualLog, snapshot.tinyLog);
  const all = tickRanges(snapshot.manualLog, snapshot.tinyLog, autoLog);
  const spans: ActiveSpans = {};
  for (const [id, list] of Object.entries(snapshot.activeSpans ?? {})) {
    spans[id] = [...list].sort(byFrom);
  }

  for (const id of snapshot.activeIds) {
    const recorded = spans[id];
    if (!recorded) {
      spans[id] = [{ from: earlier(startedOn[id], all[id]?.first) ?? today }];
    } else if (!recorded.some((span) => span.to === undefined)) {
      const lastTo = recorded.at(-1)?.to;
      const from = later(switchedOn(snapshot, id) ?? today, lastTo && shiftDay(lastTo, 1));
      spans[id] = [...recorded, { from: from ?? today }];
    }
  }

  for (const id of new Set([...Object.keys(spans), ...Object.keys(all)])) {
    if (snapshot.activeIds.includes(id)) continue;
    // Automatic ticks alone don't show that a habit was ever on the list.
    const range = own[id] || startedOn[id] ? all[id] : undefined;
    const recorded = spans[id];
    if (!recorded) {
      if (range) {
        spans[id] = [{ from: earlier(startedOn[id], range.first) ?? range.first, to: range.last }];
      }
    } else if (recorded.some((span) => span.to === undefined)) {
      const switched = switchedOn(snapshot, id);
      const end = later(switched && shiftDay(switched, -1), own[id]?.last);
      spans[id] = recorded.map((span) =>
        span.to === undefined ? { ...span, to: later(span.from, end) } : span
      );
    }
  }
  return spans;
}

/**
 * Records a habit going on or off the list today.
 * - Off: it was on the list through yesterday, or through today if it's ticked today. One
 *   added and archived on the same day without a tick leaves no stretch behind.
 * - On: a new stretch from today. Bringing it back the day it was archived just carries on.
 */
export function setSpanActive(
  spans: ActiveSpans,
  habitId: string,
  active: boolean,
  today: DayKey,
  tickedToday = false
): ActiveSpans {
  const list = [...(spans[habitId] ?? [])].sort(byFrom);
  const open = list.find((span) => span.to === undefined);
  if (active === (open !== undefined)) return spans;
  const yesterday = shiftDay(today, -1);

  if (active) {
    const last = list.at(-1);
    const next: ActiveSpan[] =
      last?.to !== undefined && last.to >= yesterday
        ? [...list.slice(0, -1), { from: last.from }]
        : [...list, { from: today }];
    return { ...spans, [habitId]: next };
  }
  const to = tickedToday ? today : yesterday;
  return {
    ...spans,
    [habitId]: list.flatMap((span) =>
      span !== open ? [span] : span.from <= to ? [{ ...span, to }] : []
    ),
  };
}

/** The habits that were on the list that day. */
export function activeOn(spans: ActiveSpans, day: DayKey): string[] {
  return Object.keys(spans).filter((id) => spans[id].some((span) => covers(span, day)));
}

/** True on days between or after a habit's stretches: it was archived then. */
export function wasArchivedOn(list: ActiveSpan[] | undefined, day: DayKey): boolean {
  if (!list?.some((span) => span.from <= day)) return false;
  return !list.some((span) => covers(span, day));
}

/**
 * The habits to show for a week, in library order: on the list at some point that week, or
 * ticked in it. Archived habits keep their place in the weeks they were part of.
 */
export function habitsInWeek(
  library: Habit[],
  spans: ActiveSpans,
  log: HabitLog,
  monday: Date
): Habit[] {
  const shown = new Set<string>();
  for (let index = 0; index < 7; index++) {
    const day = toDayKey(addDays(monday, index));
    for (const id of [...activeOn(spans, day), ...(log[day] ?? [])]) shown.add(id);
  }
  return library.filter((habit) => shown.has(habit.id));
}

/**
 * Grid level from the share of that day's habits that were done. Ticks for habits that
 * weren't on the list still count, and never make a day look lighter.
 */
export function levelOnDay(doneIds: string[], activeIds: string[]): ActivityLevel {
  const done = new Set(doneIds).size;
  if (done === 0) return 0;
  const total = new Set(activeIds).size || done;
  return Math.min(4, Math.ceil((done / total) * 4)) as ActivityLevel;
}

// ─── Weekly targets ─────────────────────────────────────────────────────────

const goalOf = (habit: Habit): WeekGoal => ({
  weeklyTarget: targetFor(habit),
  restDaysPerWeek: restDaysFor(habit),
});

/**
 * The target a habit had on a day. The newest stretch always reads the habit itself, so it
 * can't disagree with what the app shows today.
 */
export function targetOn(
  habit: Habit,
  targetHistory: TargetHistory | undefined,
  day: DayKey
): WeekGoal {
  const changes = targetHistory?.[habit.id] ?? [];
  const index = changes.findLastIndex((change) => change.from <= day);
  // Before the first entry, the oldest known target is the best answer there is.
  const change = changes[Math.max(0, index)];
  if (!change || index === changes.length - 1) return goalOf(habit);
  return { weeklyTarget: change.weeklyTarget, restDaysPerWeek: change.restDaysPerWeek };
}

/**
 * Records a new weekly target. It applies from this week's Monday; earlier weeks keep the
 * target they had. Pass the habit as it was before the change. The first change also records
 * that old target.
 */
export function withTargetChange(
  targetHistory: TargetHistory | undefined,
  habit: Habit,
  next: Partial<WeekGoal>,
  today: DayKey,
  startedOn?: DayKey
): TargetHistory {
  const old = goalOf(habit);
  const goal = { ...old, ...next };
  const history = targetHistory ?? {};
  if (goal.weeklyTarget === old.weeklyTarget && goal.restDaysPerWeek === old.restDaysPerWeek) {
    return history;
  }
  const monday = toDayKey(startOfWeek(fromDayKey(today)));
  const before = (history[habit.id] ?? []).filter((change) => change.from < monday);
  const last = before.at(-1);
  const sameWeek = before.length !== (history[habit.id] ?? []).length;
  const past: TargetChange[] = last
    ? // The newest stretch reads the habit itself, so freeze that value before moving on.
      sameWeek
      ? before
      : [...before.slice(0, -1), { ...last, ...old }]
    : [{ from: startedOn && startedOn < monday ? startedOn : shiftDay(monday, -7), ...old }];
  return { ...history, [habit.id]: [...past, { from: monday, ...goal }] };
}

// ─── Merging two phones ─────────────────────────────────────────────────────

/** Overlapping stretches become one, so no day is counted twice or lost. */
function joinOverlaps(list: ActiveSpan[]): ActiveSpan[] {
  const joined: ActiveSpan[] = [];
  for (const span of [...list].sort(byFrom)) {
    const last = joined.at(-1);
    if (last && (last.to === undefined || span.from <= last.to)) {
      const to = last.to === undefined || span.to === undefined ? undefined : later(last.to, span.to);
      joined[joined.length - 1] = to === undefined ? { from: last.from } : { from: last.from, to };
    } else joined.push(span);
  }
  return joined;
}

function mergeSpans(
  a: ActiveSpan[],
  b: ActiveSpan[],
  active: boolean,
  /** The last day an archived habit can have been on the list, when the save knows it. */
  archivedAfter: DayKey | undefined
): ActiveSpan[] {
  // The same stretch on both sides: archived beats still open, and the later end wins.
  const byStart = new Map<DayKey, DayKey | undefined>();
  for (const span of [...a, ...b]) {
    byStart.set(
      span.from,
      byStart.has(span.from) ? later(byStart.get(span.from), span.to) : span.to
    );
  }
  const list = [...byStart].map(
    ([from, to]): ActiveSpan => (to === undefined ? { from } : { from, to })
  );
  if (active) {
    if (!list.some((span) => span.to === undefined)) {
      // Still on the list, so the newest stretch that one side has open stays open.
      const open = [...a, ...b].filter((span) => span.to === undefined).sort(byFrom).at(-1);
      if (open) return joinOverlaps(list.map((span) => (span.from === open.from ? open : span)));
    }
    return joinOverlaps(list);
  }
  const lastEnd = list.reduce<DayKey | undefined>((end, span) => later(end, span.to), undefined);
  const end = later(archivedAfter, lastEnd);
  return joinOverlaps(
    list.map((span) => (span.to === undefined && end ? { ...span, to: later(span.from, end) } : span))
  );
}

function mergeTargets(a: TargetChange[], b: TargetChange[], habit?: Habit): TargetChange[] {
  const current = habit && goalOf(habit);
  const isCurrent = (change: TargetChange) =>
    change.weeklyTarget === current?.weeklyTarget &&
    change.restDaysPerWeek === current?.restDaysPerWeek;
  const byDay = new Map<DayKey, TargetChange>();
  for (const change of [...a, ...b]) {
    const other = byDay.get(change.from);
    // Two answers for one week: the one the habit has now, otherwise the gentler one.
    const wins =
      !other ||
      (isCurrent(change) !== isCurrent(other)
        ? isCurrent(change)
        : change.weeklyTarget !== other.weeklyTarget
          ? change.weeklyTarget < other.weeklyTarget
          : change.restDaysPerWeek > other.restDaysPerWeek);
    if (wins) byDay.set(change.from, change);
  }
  return [...byDay.values()].sort(byFrom);
}

/**
 * Adds both sides' history to a snapshot that `mergeSnapshots` just made (it leaves these
 * fields out). A side without a record, such as an older save or the account copy, never
 * overrules one that has it. The result always agrees with `merged.activeIds`.
 */
export function mergeHistory(
  a: HabitsSnapshot,
  b: HabitsSnapshot,
  merged: HabitsSnapshot,
  today: DayKey = toDayKey(new Date())
): HabitsSnapshot {
  const ticks = tickRanges(merged.manualLog, merged.tinyLog);
  const activeSpans: ActiveSpans = {};
  const spanIds = [a, b].flatMap((side) => Object.keys(side.activeSpans ?? {}));
  for (const id of new Set(spanIds)) {
    const switched = switchedOn(merged, id);
    activeSpans[id] = mergeSpans(
      a.activeSpans?.[id] ?? [],
      b.activeSpans?.[id] ?? [],
      merged.activeIds.includes(id),
      later(switched && shiftDay(switched, -1), ticks[id]?.last)
    );
  }

  const targetHistory: TargetHistory = {};
  const targetIds = [a, b].flatMap((side) => Object.keys(side.targetHistory ?? {}));
  for (const id of new Set(targetIds)) {
    targetHistory[id] = mergeTargets(
      a.targetHistory?.[id] ?? [],
      b.targetHistory?.[id] ?? [],
      merged.customHabits.find((habit) => habit.id === id)
    );
  }

  return {
    ...merged,
    activeSpans: spansFor({ ...merged, activeSpans }, today),
    targetHistory,
  };
}
