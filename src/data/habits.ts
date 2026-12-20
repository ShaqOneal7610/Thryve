/**
 * Placeholder habit data. Replace with real tracking once features are built.
 */

import type { Habit, HabitLog } from '@/types/habits';
import { addDays, startOfDay, startOfWeek, toDayKey } from '@/utils/date';

export const todaysHabits: Habit[] = [
  {
    id: 'water',
    title: 'Drink a glass of water',
    detail: 'First thing after waking',
    icon: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
  },
  {
    id: 'stretch',
    title: 'Stretch for 5 minutes',
    detail: 'Neck, shoulders, back',
    icon: { ios: 'figure.cooldown', android: 'self_improvement', web: 'self_improvement' },
  },
  {
    id: 'movement',
    title: 'Movement',
    detail: 'A brisk 10-minute walk or any workout',
    icon: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
    auto: 'movement',
  },
  {
    id: 'read',
    title: 'Read 10 pages',
    detail: 'Something just for you',
    icon: { ios: 'book', android: 'menu_book', web: 'menu_book' },
  },
];

/** Habits already ticked off today in the placeholder state. */
export const initiallyCompleted = ['water', 'stretch'];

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

  // Leave one missed day earlier this week so the gentle repair option has something to show.
  const monday = startOfWeek(end);
  if (monday < end) delete log[toDayKey(monday)];

  log[toDayKey(end)] = initiallyCompleted.filter((id) => habitIds.includes(id));
  return log;
}
