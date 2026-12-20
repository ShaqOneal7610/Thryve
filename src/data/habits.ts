/**
 * Placeholder habit data. Replace with real tracking once features are built.
 */

import type { ActivityLevel, Habit, HabitDay } from '@/types/habits';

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
    id: 'walk',
    title: 'Walk outside',
    detail: '15 minutes of fresh air',
    icon: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
  },
  {
    id: 'read',
    title: 'Read 10 pages',
    detail: 'Something just for you',
    icon: { ios: 'book', android: 'menu_book', web: 'menu_book' },
  },
];

/** Habits already ticked off in the placeholder state. */
export const initiallyCompleted = ['water', 'stretch'];

/** Deterministic pseudo-random number in [0, 1) for a given day, so the grid is stable. */
function noise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Builds `weeks` columns of 7 days (Sunday → Saturday) ending with the current week.
 * Days after `today` are `null` so the grid can leave them empty.
 */
export function buildHabitHistory(weeks: number, today = new Date()): (HabitDay | null)[][] {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = new Date(end);
  start.setDate(end.getDate() - end.getDay() - (weeks - 1) * 7);

  const columns: (HabitDay | null)[][] = [];
  for (let week = 0; week < weeks; week++) {
    const column: (HabitDay | null)[] = [];
    for (let day = 0; day < 7; day++) {
      const date = new Date(start);
      date.setDate(start.getDate() + week * 7 + day);
      if (date > end) {
        column.push(null);
        continue;
      }
      // Gently trending upward over time, like a habit taking root.
      const progress = week / Math.max(weeks - 1, 1);
      const value = noise(date.getTime() / 86_400_000) * 0.85 + progress * 0.4 - 0.25;
      const level = Math.min(4, Math.max(0, Math.floor(value * 4.5))) as ActivityLevel;
      column.push({ date, level });
    }
    columns.push(column);
  }
  return columns;
}
