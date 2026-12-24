/**
 * Gentle-reward rules, as pure functions shared by Home, the grid, Habit detail, the
 * reminder planner and the seed. See "Gentle rewards" in CLAUDE.md.
 *
 * - A rest day counts as done; up to N open past days a week quietly become rest days.
 * - A tiny day counts exactly like a done day.
 * - Paused (Hibernation) days are left out of the weekly target.
 * - No count ever drops because of a missed day. Only undoing a tick lowers a habit's count.
 * - Nothing here ever describes what someone didn't do.
 */

import { DEFAULT_REST_DAYS, DEFAULT_WEEKLY_TARGET, EARLY_CELEBRATION_DAYS } from '@/data/habits';
import { targetOn, wasArchivedOn, type ActiveSpans, type TargetHistory } from '@/data/history';
import type { CheckIn, Habit, Mood, MoodScore, Pause } from '@/types/habits';
import { addDays, daysBetween, fromDayKey, shiftDay, startOfWeek, toDayKey, type DayKey } from '@/utils/date';

/** A read-only view of someone's log, built by the habits context. */
export type Ledger = {
  /**
   * The habits being built right now. Archived ones aren't here, but every function below
   * still works for them: `doneOn` and `tinyOn` include their ticks.
   */
  habits: Habit[];
  /** Habits done in full that day (hand-ticked or filled in from activity). */
  doneOn: (day: DayKey) => string[];
  /** Habits done as their tiny version that day. */
  tinyOn: (day: DayKey) => string[];
  repaired: DayKey[];
  pauses: Pause[];
  today: DayKey;
  /** Where someone's history begins (`firstDayOf`). Days before it are never rest or open. */
  firstDay?: DayKey;
  /** The day they set up the app (`joinedOnOf`). Eases the target of a first partial week. */
  joinedOn?: DayKey;
  /** Each habit's first tick (`firstTicksOf`): a tick before its start moves the start back. */
  firstTicks?: Record<string, DayKey>;
  /** When each habit was on the list, so archived days get no rest days or gaps. */
  activeSpans?: ActiveSpans;
  /** Past weekly targets, so old weeks keep the target they had. */
  targetHistory?: TargetHistory;
};

// ─── Pauses ─────────────────────────────────────────────────────────────────

export function isPausedDay(pauses: Pause[], day: DayKey): boolean {
  return pauses.some((pause) => day >= pause.start && (!pause.end || day <= pause.end));
}

/** The pause that covers today, if there is one. */
export function currentPause(pauses: Pause[], today: DayKey): Pause | undefined {
  return pauses.find((pause) => today >= pause.start && (!pause.end || today <= pause.end));
}

// ─── Days ───────────────────────────────────────────────────────────────────

/** True when at least one habit was done or done tiny that day. */
export function showedUpOn(ledger: Ledger, day: DayKey): boolean {
  return ledger.doneOn(day).length > 0 || ledger.tinyOn(day).length > 0;
}

/** One habit on one day, before weekly rest days are worked out. */
export function habitStateOn(ledger: Ledger, habitId: string, day: DayKey) {
  if (ledger.tinyOn(day).includes(habitId)) return 'tiny' as const;
  if (ledger.doneOn(day).includes(habitId)) return 'done' as const;
  if (isPausedDay(ledger.pauses, day)) return 'paused' as const;
  return 'empty' as const;
}

// ─── Weeks ──────────────────────────────────────────────────────────────────

/** How a day looks in a week strip. "open" is a past day that can still be repaired. */
export type WeekDayState = 'done' | 'repaired' | 'rest' | 'paused' | 'open' | 'today' | 'upcoming';

export type WeekDay = { key: DayKey; date: Date; state: WeekDayState };

export type WeekSummary = {
  monday: Date;
  days: WeekDay[];
  /** Days that count toward the target: showed up or repaired. */
  count: number;
  /** The target after paused days are taken out. */
  target: number;
  /** Target met. 5 of 7 gets exactly the same seal as 7 of 7. */
  sealed: boolean;
  /** Every day of the week was paused. */
  hibernated: boolean;
  pausedDays: number;
};

/**
 * The week's target once days that can't count are taken out. Days before the start (or
 * while archived) ease it the way paused days do. An eased week with a day that counts
 * keeps a target of at least 1: a Sunday start can be sealed, and a pause never undoes it.
 */
function easedTarget(target: number, daysOff: number, pausedDays: number, count: number): number {
  const eased = daysOff > 0 && daysOff < 7;
  const floor = eased && (count > 0 || pausedDays === 0) ? 1 : 0;
  return Math.max(floor, target - (eased ? daysOff : 0) - pausedDays);
}

/**
 * One week across all habits (the Home strip and the grid's week blocks). A day counts
 * when any habit was done, done tiny or the day was repaired. Up to `restDays` past days
 * that stayed open become rest days, which fill in and count as done. Days before
 * `ledger.firstDay` with nothing logged are "not yet" and use up no rest days.
 */
export function weekSummary(
  ledger: Ledger,
  monday: Date,
  weeklyTarget = DEFAULT_WEEKLY_TARGET,
  restDays = DEFAULT_REST_DAYS
): WeekSummary {
  let restLeft = restDays;
  let pausedDays = 0;
  let daysOff = 0;
  // Only days after the first tick can be gaps, even if `firstDay` is later than it.
  let started = false;
  const days = Array.from({ length: 7 }, (_, index): WeekDay => {
    const date = addDays(monday, index);
    const key = toDayKey(date);
    if (showedUpOn(ledger, key)) started = true;
    const beforeStart = !started && ledger.firstDay !== undefined && key < ledger.firstDay;
    let state: WeekDayState;
    if (showedUpOn(ledger, key)) state = 'done';
    else if (isPausedDay(ledger.pauses, key)) state = 'paused';
    else if (ledger.repaired.includes(key)) state = 'repaired';
    else if (key === ledger.today) state = 'today';
    else if (key > ledger.today || beforeStart) state = 'upcoming';
    else if (restLeft > 0) {
      restLeft -= 1;
      state = 'rest';
    } else state = 'open';
    if (state === 'paused') pausedDays += 1;
    else if (ledger.joinedOn !== undefined && key < ledger.joinedOn) daysOff += 1;
    return { key, date, state };
  });
  const count = days.filter((day) => day.state === 'done' || day.state === 'repaired').length;
  const target = easedTarget(weeklyTarget, daysOff, pausedDays, count);
  return {
    monday,
    days,
    count,
    target,
    sealed: target > 0 && count >= target,
    hibernated: pausedDays === 7,
    pausedDays,
  };
}

/** How one habit's square looks in a week row. */
export type HabitCellState = 'done' | 'tiny' | 'rest' | 'paused' | 'empty' | 'today' | 'upcoming';

export type HabitWeekRow = {
  habit: Habit;
  cells: { key: DayKey; state: HabitCellState }[];
  /** Days done or done tiny this week. */
  count: number;
  target: number;
  met: boolean;
};

/**
 * One habit across one week, with its own rest days filled in and the target it had that
 * week. Days before it was started (`startedOn`, or an earlier first tick) and days it was
 * archived show as not yet, so it never gets a history of gaps. Works for archived habits.
 */
export function habitWeekRow(
  ledger: Ledger,
  habit: Habit,
  monday: Date,
  startedOn?: DayKey
): HabitWeekRow {
  const goal = targetOn(habit, ledger.targetHistory, toDayKey(monday));
  const firstTick = ledger.firstTicks?.[habit.id];
  // Active with no known start and no ticks: its history starts today.
  const start =
    startedOn && firstTick
      ? startedOn < firstTick
        ? startedOn
        : firstTick
      : (startedOn ?? firstTick ?? (ledger.firstTicks ? ledger.today : undefined));
  const spans = ledger.activeSpans?.[habit.id];
  let restLeft = goal.restDaysPerWeek;
  let pausedDays = 0;
  let daysOff = 0;
  let started = false;
  const cells = Array.from({ length: 7 }, (_, index) => {
    const key = toDayKey(addDays(monday, index));
    const base = habitStateOn(ledger, habit.id, key);
    const ticked = base === 'done' || base === 'tiny';
    if (ticked) started = true;
    const archived = wasArchivedOn(spans, key);
    const notOnList = archived || (!started && start !== undefined && key < start);
    let state: HabitCellState;
    if (ticked) state = base;
    else if (notOnList) state = 'upcoming';
    else if (base === 'paused') state = 'paused';
    else if (key === ledger.today) state = 'today';
    else if (key > ledger.today) state = 'upcoming';
    else if (restLeft > 0) {
      restLeft -= 1;
      state = 'rest';
    } else state = 'empty';
    if (state === 'paused') pausedDays += 1;
    // From the recorded start, which a tick added later never moves: adding a tick can
    // only ever help a week, never raise its target.
    else if (archived || (startedOn !== undefined && key < startedOn)) daysOff += 1;
    return { key, state };
  });
  const count = cells.filter((cell) => cell.state === 'done' || cell.state === 'tiny').length;
  const target = easedTarget(goal.weeklyTarget, daysOff, pausedDays, count);
  return { habit, cells, count, target, met: target > 0 && count >= target };
}

/** Monday of the week `weeksAgo` weeks before this one. */
export function mondayWeeksAgo(today: DayKey, weeksAgo: number): Date {
  return addDays(startOfWeek(fromDayKey(today)), -7 * weeksAgo);
}

// ─── Comebacks and gaps ─────────────────────────────────────────────────────

/** Quiet days in a row before a tick counts as a comeback. */
const COMEBACK_QUIET_DAYS = 2;

/**
 * True when `day` would be a comeback: someone has shown up before, and at least two quiet
 * days came since. Rest, repaired and paused days aren't quiet: they are stepped over, so
 * they neither count nor hide the quiet days around them. Never says how long the gap was.
 */
export function isComebackDay(ledger: Ledger, showedUpDays: DayKey[], day: DayKey): boolean {
  const lastShown = showedUpDays.reduce<DayKey | undefined>(
    (last, shown) =>
      shown < day && showedUpOn(ledger, shown) && (!last || shown > last) ? shown : last,
    undefined
  );
  if (!lastShown) return false;
  let quiet = 0;
  let monday = startOfWeek(fromDayKey(day));
  while (toDayKey(addDays(monday, 6)) > lastShown) {
    quiet += weekSummary(ledger, monday).days.filter(
      ({ key, state }) => state === 'open' && key > lastShown && key < day
    ).length;
    monday = addDays(monday, -7);
    if (quiet >= COMEBACK_QUIET_DAYS) return true;
  }
  return false;
}

/** Days in a row (before today) a habit hasn't been ticked. Paused days end the count. */
export function habitGapDays(ledger: Ledger, habitId: string, startedOn?: DayKey): number {
  let gap = 0;
  for (let back = 1; back <= 60; back++) {
    const day = shiftDay(ledger.today, -back);
    if (startedOn && day < startedOn) break;
    const state = habitStateOn(ledger, habitId, day);
    if (state !== 'empty') break;
    gap += 1;
  }
  return gap;
}

/**
 * Ready to offer switching the reminder off: the habit met its weekly target in each of
 * the three full weeks before this one (21 days), with no paused days in them.
 */
export function cueDoingTheWork(ledger: Ledger, habit: Habit): boolean {
  for (let weeksAgo = 1; weeksAgo <= 3; weeksAgo++) {
    const monday = mondayWeeksAgo(ledger.today, weeksAgo);
    const row = habitWeekRow(ledger, habit, monday);
    if (row.cells.some((cell) => cell.state === 'paused')) return false;
    // The full target of that week, even if its row was eased for a late start.
    if (row.count < targetOn(habit, ledger.targetHistory, toDayKey(monday)).weeklyTarget) {
      return false;
    }
  }
  return true;
}

/** Inside a habit's first two weeks, when its tick gets a slightly bigger celebration. */
export function isEarlyDays(startedOn: DayKey | undefined, today: DayKey): boolean {
  if (!startedOn) return false;
  return daysBetween(startedOn, today) < EARLY_CELEBRATION_DAYS;
}

// ─── Mood ───────────────────────────────────────────────────────────────────

const MOOD_SCORES: Record<Mood, MoodScore> = { low: 0, mixed: 1, okay: 2, good: 3, great: 4 };

export function moodScore(mood: Mood): MoodScore {
  return MOOD_SCORES[mood];
}

/** Mood 0 or 1 offers "Go easy today?". */
export function isRoughMood(mood: Mood): boolean {
  return moodScore(mood) <= 1;
}

/** The latest check-in of each day, newest day first. */
function latestPerDay(checkIns: CheckIn[]): CheckIn[] {
  const byDay = new Map<DayKey, CheckIn>();
  for (const entry of checkIns) {
    const current = byDay.get(entry.day);
    if (!current || entry.minutes >= current.minutes) byDay.set(entry.day, entry);
  }
  return [...byDay.values()].sort((a, b) => (a.day < b.day ? 1 : -1));
}

export const SUPPORT_WINDOW = 14;
export const SUPPORT_LOW_COUNT = 10;
/** After "Not now", the support card stays away this many days. */
export const SUPPORT_SNOOZE_DAYS = 14;

/**
 * The one escalation path: 10 or more of the last 14 check-ins at mood 0 or 1. Counted
 * one per day (the latest), so it can never be triggered by a single day.
 */
export function needsSupportCard(
  checkIns: CheckIn[],
  today: DayKey,
  dismissedOn: DayKey | null
): boolean {
  if (dismissedOn && daysBetween(dismissedOn, today) < SUPPORT_SNOOZE_DAYS) return false;
  const recent = latestPerDay(checkIns).slice(0, SUPPORT_WINDOW);
  return recent.filter((entry) => isRoughMood(entry.mood)).length >= SUPPORT_LOW_COUNT;
}

/** Today's most recent check-in, if any. */
export function latestCheckInOn(checkIns: CheckIn[], day: DayKey): CheckIn | undefined {
  return latestPerDay(checkIns.filter((entry) => entry.day === day))[0];
}
