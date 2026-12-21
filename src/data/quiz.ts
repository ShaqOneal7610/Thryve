/**
 * "Let's get to know you": seven quick questions on first launch (and again from
 * Settings). They shape the app: one starter habit, the reminder time, bedtime and quiet
 * hours, the look, and whether faith study shows up. No score, no grade, and nothing about
 * health conditions. Answers stay on this phone.
 */

import type { ThemeName } from '@/constants/theme';
import type { Reminder } from '@/data/reminders';
import { FALLBACK_NIGHT_START, isQuietTime } from '@/lib/reminder-scheduler';

export type Goal = 'calm' | 'sleep' | 'move' | 'lessPhone' | 'routine';
export type HardestTime = 'morning' | 'afternoon' | 'evening' | 'bedtime';
export type DailyMinutes = 1 | 5 | 10;
export type FaithChoice = 'yes' | 'no' | 'later';

export type QuizAnswers = {
  /** Up to two. */
  goals: Goal[];
  hardest: HardestTime | null;
  minutes: DailyMinutes | null;
  /** Minutes after midnight, or null for "Not sure". */
  bedtime: number | null;
  reminders: boolean | null;
  faith: FaithChoice | null;
  theme: ThemeName | null;
};

export const emptyAnswers: QuizAnswers = {
  goals: [],
  hardest: null,
  minutes: null,
  bedtime: null,
  reminders: null,
  faith: null,
  theme: null,
};

export const MAX_GOALS = 2;

export const goalOptions: { id: Goal; label: string }[] = [
  { id: 'calm', label: 'Feeling calmer' },
  { id: 'sleep', label: 'Better sleep' },
  { id: 'move', label: 'Moving more' },
  { id: 'lessPhone', label: 'Less phone time' },
  { id: 'routine', label: 'A steady routine' },
];

export const hardestOptions: { id: HardestTime; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
  { id: 'bedtime', label: 'Bedtime' },
];

export const minutesOptions: { id: DailyMinutes; label: string }[] = [
  { id: 1, label: '1 minute' },
  { id: 5, label: '5 minutes' },
  { id: 10, label: '10 minutes or more' },
];

export const faithOptions: { id: FaithChoice; label: string }[] = [
  { id: 'yes', label: 'Yes' },
  { id: 'no', label: 'No' },
  { id: 'later', label: 'Maybe later' },
];

/** Which habit to start with, by goal and by how much time there is. */
const STARTERS: Record<Goal, Record<DailyMinutes, string>> = {
  calm: { 1: 'breathing', 5: 'breathing', 10: 'walk' },
  sleep: { 1: 'phone-down', 5: 'phone-down', 10: 'bedtime' },
  move: { 1: 'outside', 5: 'walk', 10: 'walk' },
  lessPhone: { 1: 'phone-down', 5: 'phone-down', 10: 'phone-down' },
  routine: { 1: 'water', 5: 'water', 10: 'outside' },
};

/**
 * The one habit to start with, from the first goal and the time answer. Never faith study
 * (that's only ever the person's own pick). Day one always starts with exactly one habit.
 */
export function starterHabitId(answers: Pick<QuizAnswers, 'goals' | 'minutes'>): string {
  const goal = answers.goals[0] ?? 'calm';
  return STARTERS[goal][answers.minutes ?? 1];
}

/** Usual reminder times near the hardest part of the day. */
const REMINDERS: Record<HardestTime, Reminder> = {
  morning: { anchor: 'time', minutes: 7 * 60 + 30 },
  afternoon: { anchor: 'time', minutes: 15 * 60 + 30 },
  evening: { anchor: 'dinner', minutes: 19 * 60 + 30 },
  bedtime: { anchor: 'teeth', minutes: 21 * 60 + 30 },
};

const DAY = 24 * 60;

/**
 * The single reminder, near the hardest time of day. It always lands in waking hours, at
 * least half an hour before bedtime, so the scheduler never has to drop it.
 */
export function reminderFor(
  hardest: HardestTime | null,
  bedtime: number | null,
  wakeTime: number
): Reminder {
  const fits = (minutes: number) =>
    !isQuietTime(minutes, bedtime, wakeTime) &&
    !isQuietTime((minutes + 30) % DAY, bedtime, wakeTime);
  const base = REMINDERS[hardest ?? 'evening'];
  if (fits(base.minutes)) return base;
  // Half an hour after waking, or an hour before bedtime: whichever is nearer the hard part.
  const morning = (wakeTime + 30) % DAY;
  const night = ((bedtime ?? FALLBACK_NIGHT_START) - 60 + DAY) % DAY;
  const order = hardest === 'morning' ? [morning, night] : [night, morning];
  return { anchor: 'time', minutes: order.find(fits) ?? morning };
}

/** Meditate opens on the breathing reset for calm, and the timer matches the time answer. */
export function meditateDefaults(answers: Pick<QuizAnswers, 'goals' | 'minutes'> | null): {
  mode: 'timer' | 'breathing';
  minutes: 1 | 3 | 5 | 10;
} {
  return {
    mode: answers?.goals[0] === 'calm' ? 'breathing' : 'timer',
    minutes: answers?.minutes ?? 3,
  };
}
