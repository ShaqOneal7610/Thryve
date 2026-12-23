/**
 * The words on Home: the greeting, the one short line under it and the groups in the list.
 * Pure, so every combination is tested. The line says what is done, never what is missing,
 * and never "one to go" (see "Gentle rewards" in CLAUDE.md).
 */

import type { Habit } from '@/types/habits';

const NUMBERS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
];

/** 3 → "three", 14 → "14". */
export function numberWord(count: number): string {
  return NUMBERS[count] ?? String(count);
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export type HomeMoment = {
  hour: number;
  done: number;
  total: number;
  paused?: boolean;
  /** The first tick today came after two or more quiet days. */
  cameBack?: boolean;
  goEasy?: boolean;
};

const isLate = (hour: number) => hour >= 20 || hour < 5;

/** Everything is done and it's night: the face sleeps. */
export function isAsleep({ hour, done, total, paused }: HomeMoment): boolean {
  return isLate(hour) && (!!paused || (total > 0 && done >= total));
}

export function homeGreeting(moment: HomeMoment): string {
  const { hour } = moment;
  if (isAsleep(moment)) return 'Goodnight';
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function homeLine(moment: HomeMoment): string {
  const { hour, done, total, paused, cameBack, goEasy } = moment;
  const left = total - done;
  if (paused) return 'Everything is paused. Take your time';
  if (total === 0) return 'Pick one small thing to start';
  if (left <= 0) {
    const all = total === 2 ? 'Both' : `All ${numberWord(total)}`;
    if (total === 1 && cameBack) return isLate(hour) ? 'You came back. See you tomorrow.' : 'You came back. Done for today';
    if (isLate(hour)) return total === 1 ? 'All done. See you tomorrow.' : `${all} done. See you tomorrow.`;
    return total === 1 ? 'Done for today' : `${all} done today`;
  }
  if (done === 0) {
    if (goEasy) return 'Going easy. Tiny versions count.';
    return total === 1 ? 'One small thing today' : `${capital(numberWord(total))} small things today`;
  }
  if (goEasy && !cameBack) return `${capital(numberWord(done))} done today. Tiny versions count.`;
  const said = left === 1 ? `${capital(numberWord(done))} done today` : `${capital(numberWord(done))} down, ${numberWord(left)} to go`;
  return cameBack && done === 1 ? 'You came back. One done today' : said;
}

// ─── Groups ─────────────────────────────────────────────────────────────────

const MORNING_FIRST = /make my bed|morning/i;
const LATER = /last class|school|lunch|dinner|\bbed\b|bedtime|night|evening|afternoon|phone|homework|get home|work/i;
const MORNING = /wake|woke|get up|breakfast|teeth|alarm|coffee|class|shower|dressed/i;

/** Which part of the day a cue belongs to. Unknown cues go in the later group. */
export function dayPart(cue: string | undefined): 'morning' | 'later' {
  const text = cue ?? '';
  if (MORNING_FIRST.test(text)) return 'morning';
  if (LATER.test(text)) return 'later';
  return MORNING.test(text) ? 'morning' : 'later';
}

export type HabitGroup = { title: string; habits: Habit[] };

/** Morning first, then Later. With only one of them there is nothing to tell apart: "Today". */
export function groupHabits(habits: Habit[]): HabitGroup[] {
  const morning = habits.filter((habit) => dayPart(habit.cue) === 'morning');
  const later = habits.filter((habit) => dayPart(habit.cue) === 'later');
  if (!morning.length || !later.length) {
    return habits.length ? [{ title: 'Today', habits }] : [];
  }
  return [
    { title: 'Morning', habits: morning },
    { title: 'Later', habits: later },
  ];
}
