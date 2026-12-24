/**
 * What the habit page draws: one habit's days by month (Ink) or by week (Sky). Every state
 * comes from `habitWeekRow`, so rest days always follow the real weekly rule.
 */

import { habitWeekRow, type HabitCellState, type Ledger } from '@/data/gentle';
import type { Habit } from '@/types/habits';
import {
  addDays,
  daysBetween,
  formatLongDate,
  fromDayKey,
  startOfWeek,
  toDayKey,
  type DayKey,
} from '@/utils/date';

export type HabitDay = { key: DayKey; state: HabitCellState };

/** The habit's first day: its start, or an earlier tick added later. */
export function habitStart(ledger: Ledger, habitId: string, startedOn?: DayKey): DayKey {
  const firstTick = ledger.firstTicks?.[habitId];
  if (startedOn && firstTick) return startedOn < firstTick ? startedOn : firstTick;
  return startedOn ?? firstTick ?? ledger.today;
}

const weekOf = (ledger: Ledger, habit: Habit, monday: Date, startedOn?: DayKey): HabitDay[] =>
  habitWeekRow(ledger, habit, monday, startedOn).cells;

// ─── Months ─────────────────────────────────────────────────────────────────

/** Months since year 0, so they can be counted and compared. */
export const monthIndex = (key: DayKey) => {
  const date = fromDayKey(key);
  return date.getFullYear() * 12 + date.getMonth();
};

const monthDate = (index: number) => new Date(Math.floor(index / 12), index % 12, 1);

/** "December", or "December 2025" once it's another year. */
export function monthName(index: number, today: DayKey): string {
  const date = monthDate(index);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: date.getFullYear() === fromDayKey(today).getFullYear() ? undefined : 'numeric',
  });
}

/** Weeks of one month, Monday first. Days of other months are null. */
export function monthWeeks(
  ledger: Ledger,
  habit: Habit,
  index: number,
  startedOn?: DayKey
): (HabitDay | null)[][] {
  const weeks: (HabitDay | null)[][] = [];
  const next = monthDate(index + 1);
  for (let monday = startOfWeek(monthDate(index)); monday < next; monday = addDays(monday, 7)) {
    weeks.push(
      weekOf(ledger, habit, monday, startedOn).map((day) =>
        monthIndex(day.key) === index ? day : null
      )
    );
  }
  return weeks;
}

// ─── Weeks ──────────────────────────────────────────────────────────────────

export const GRID_WEEKS = 15;

/** How many 15-week pages there are, from the habit's first week to this one. */
export function weekPages(today: DayKey, start: DayKey): number {
  const weeks = daysBetween(toDayKey(startOfWeek(fromDayKey(start))), today) / 7;
  return Math.ceil((Math.floor(weeks) + 1) / GRID_WEEKS);
}

/**
 * The Monday a page starts on. Page 0 ends with this week. A habit younger than 15 weeks
 * starts in the first column instead, with no blank weeks behind it.
 */
function pageMonday(today: DayKey, page: number, start: DayKey): Date {
  const firstWeek = startOfWeek(fromDayKey(start));
  const from = addDays(startOfWeek(fromDayKey(today)), -7 * (GRID_WEEKS * (page + 1) - 1));
  return from < firstWeek ? firstWeek : from;
}

/** "Since September", then "June to September" for the pages before it. */
export function pageTitle(today: DayKey, page: number, start: DayKey): string {
  const monday = pageMonday(today, page, start);
  const first = toDayKey(monday) < start ? start : toDayKey(monday);
  const from = monthIndex(first);
  if (page === 0) return `Since ${monthName(from, today)}`;
  const to = monthIndex(toDayKey(addDays(monday, GRID_WEEKS * 7 - 1)));
  // One year said once: "June to September 2025".
  const sameYear = Math.floor(from / 12) === Math.floor(to / 12);
  return `${monthName(from, sameYear ? first : today)} to ${monthName(to, today)}`;
}

/** Up to 15 weeks, oldest first. A younger habit has only the weeks since it started. */
export function pageWeeks(
  ledger: Ledger,
  habit: Habit,
  page: number,
  start: DayKey,
  startedOn?: DayKey
): HabitDay[][] {
  const monday = pageMonday(ledger.today, page, start);
  const sinceThen = Math.floor(daysBetween(toDayKey(monday), ledger.today) / 7) + 1;
  return Array.from({ length: Math.min(GRID_WEEKS, sinceThen) }, (_, week) =>
    weekOf(ledger, habit, addDays(monday, week * 7), startedOn)
  );
}

// ─── Words ──────────────────────────────────────────────────────────────────

export type DayCounts = { days: number; rests: number; paused: number; tiny: number };

/** With `today`, days of a pause that are still ahead aren't counted yet. */
export function countDays(days: (HabitDay | null)[], today?: DayKey): DayCounts {
  const counts = { days: 0, rests: 0, paused: 0, tiny: 0 };
  for (const day of days) {
    if (day?.state === 'done' || day?.state === 'tiny') counts.days += 1;
    if (day?.state === 'tiny') counts.tiny += 1;
    if (day?.state === 'rest') counts.rests += 1;
    if (day?.state === 'paused' && !(today && day.key > today)) counts.paused += 1;
  }
  return counts;
}

export const plural = (count: number, one: string) => `${count} ${count === 1 ? one : `${one}s`}`;

/** "17 days, 4 rests". Only says what there is; a quiet month says nothing. */
export function describeCounts({ days, rests, paused }: DayCounts): string {
  if (!days && !paused) return '';
  return [
    days ? plural(days, 'day') : null,
    rests ? plural(rests, 'rest') : null,
    paused ? `${paused} paused` : null,
  ]
    .filter(Boolean)
    .join(', ');
}

/** How a day's state is said by screen readers. */
export const STATE_WORDS: Record<HabitCellState, string | null> = {
  done: 'done',
  tiny: 'done, tiny version',
  rest: 'rest day',
  paused: 'paused',
  empty: 'open',
  today: 'open',
  upcoming: null,
};

/** For screen readers: "Today, Wednesday, December 23, open". */
export function describeDay({ key, state }: HabitDay, today: DayKey): string {
  return [key === today ? 'Today' : null, formatLongDate(fromDayKey(key)), STATE_WORDS[state]]
    .filter(Boolean)
    .join(', ');
}
