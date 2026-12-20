/**
 * The habit library and placeholder history. Thryve only tracks good habits someone is
 * building: there is no "bad habit", slip or relapse tracking anywhere.
 */

import type { IconName } from '@/components/ui/icon';
import type { Habit, HabitLog } from '@/types/habits';
import { addDays, startOfDay, startOfWeek, toDayKey } from '@/utils/date';

export const habitLibrary: Habit[] = [
  {
    id: 'walk',
    title: 'Walk 10 minutes',
    detail: 'A brisk walk or any workout',
    icon: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
    auto: 'movement',
    win: ['walk', 'walks'],
  },
  {
    id: 'breathing',
    title: '1-minute breathing reset',
    detail: 'Two breaths in, one long breath out',
    icon: { ios: 'wind', android: 'air', web: 'air' },
    win: ['calm minute', 'calm minutes'],
  },
  {
    id: 'bedtime',
    title: 'Bedtime by my time',
    detail: 'In bed by the time you chose',
    icon: { ios: 'moon', android: 'bedtime', web: 'bedtime' },
    win: ['night on time', 'nights on time'],
  },
  {
    id: 'phone-down',
    title: 'Phone down before bed',
    detail: 'Out of reach for the night',
    icon: { ios: 'iphone.slash', android: 'phonelink_erase', web: 'phonelink_erase' },
    win: ['phone-down night', 'phone-down nights'],
  },
  {
    id: 'outside',
    title: 'Step outside',
    detail: 'A few minutes of fresh air',
    icon: { ios: 'sun.max', android: 'park', web: 'park' },
    win: ['time outside', 'times outside'],
  },
  {
    id: 'water',
    title: 'Water',
    detail: 'A glass when you wake up',
    icon: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
    win: ['glass of water', 'glasses of water'],
  },
  {
    id: 'friend',
    title: 'Text a friend',
    detail: 'A quick hello to someone you like',
    icon: { ios: 'message', android: 'chat', web: 'chat' },
    win: ['catch-up', 'catch-ups'],
  },
  {
    id: 'caffeine',
    title: 'Last caffeine by 2 PM',
    detail: 'Coffee, tea or energy drinks before 2',
    icon: { ios: 'cup.and.saucer', android: 'coffee', web: 'coffee' },
    win: ['early-caffeine day', 'early-caffeine days'],
  },
  {
    id: 'faith',
    title: 'Faith passage',
    detail: 'Optional: a short reading, if it’s part of your life',
    icon: { ios: 'book', android: 'auto_stories', web: 'auto_stories' },
    win: ['passage', 'passages'],
  },
];

/** Habits someone starts with before choosing their own. */
export const defaultHabitIds = ['walk', 'breathing', 'water', 'outside'];

/** Simple outline icons offered when someone makes their own habit. */
export const customHabitIcons: IconName[] = [
  { ios: 'star', android: 'star', web: 'star' },
  { ios: 'heart', android: 'favorite', web: 'favorite' },
  { ios: 'leaf', android: 'eco', web: 'eco' },
  { ios: 'book', android: 'menu_book', web: 'menu_book' },
  { ios: 'pencil', android: 'edit', web: 'edit' },
  { ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' },
  { ios: 'camera.macro', android: 'spa', web: 'spa' },
  { ios: 'figure.cooldown', android: 'self_improvement', web: 'self_improvement' },
];

/** Habits already ticked off today in the placeholder state. */
export const initiallyCompleted = ['water', 'breathing'];

/** Weekly consistency target: active days out of 7. */
export const WEEKLY_TARGET = 5;

/** Planned rest day (JS weekday, 0 = Sunday). Saturday by default. */
export const REST_WEEKDAY = 6;

/** How many days of placeholder history to generate (a little over a year). */
export const HISTORY_DAYS = 53 * 7;

/** Deterministic pseudo-random number in [0, 1) for a given day, so the history is stable. */
function noise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Builds a placeholder log of completed habits for the past year, gently trending upward
 * like a habit taking root. Today starts with `initiallyCompleted`.
 */
export function buildPlaceholderLog(habitIds: string[], today = new Date()): HabitLog {
  const end = startOfDay(today);
  const log: HabitLog = {};

  for (let daysAgo = HISTORY_DAYS; daysAgo >= 1; daysAgo--) {
    const date = addDays(end, -daysAgo);
    // Rest days stay quiet in the placeholder history.
    if (date.getDay() === REST_WEEKDAY) continue;
    const progress = 1 - daysAgo / HISTORY_DAYS;
    const value = noise(date.getTime() / 86_400_000) * 0.85 + progress * 0.4 - 0.25;
    const count = Math.min(habitIds.length, Math.max(0, Math.floor(value * (habitIds.length + 0.5))));
    if (count > 0) {
      const offset = daysAgo % habitIds.length;
      log[toDayKey(date)] = Array.from(
        { length: count },
        (_, index) => habitIds[(offset + index) % habitIds.length]
      );
    }
  }

  // Leave the first two days of this week open so the gentle "Repair it" option shows.
  const monday = startOfWeek(end);
  for (const date of [monday, addDays(monday, 1)]) {
    if (date < end) delete log[toDayKey(date)];
  }

  log[toDayKey(end)] = initiallyCompleted.filter((id) => habitIds.includes(id));
  return log;
}

/** How a number of wins reads, e.g. "4 walks" or "Journal ×2" for a custom habit. */
export function describeWins(habit: Habit, count: number): string {
  if (!habit.win) return `${habit.title} ×${count}`;
  return `${count} ${count === 1 ? habit.win[0] : habit.win[1]}`;
}
