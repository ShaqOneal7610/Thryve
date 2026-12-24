/**
 * The habit library and gentle defaults. Thryve only tracks good habits someone is
 * building: there is no "bad habit", slip or relapse tracking anywhere.
 */

import type { IconName } from '@/components/ui/icon';
import type { Habit } from '@/types/habits';

export const habitLibrary: Habit[] = [
  {
    id: 'walk',
    title: '10-minute walk',
    detail: 'A brisk walk or any workout',
    cue: 'After school',
    tinyAction: 'A 2-minute walk',
    icon: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
    auto: 'movement',
    win: ['walk', 'walks'],
  },
  {
    id: 'breathing',
    title: '1 minute of breathing',
    detail: 'Two breaths in, one long breath out',
    cue: 'After I brush my teeth',
    tinyAction: '3 slow breaths',
    icon: { ios: 'wind', android: 'air', web: 'air' },
    win: ['calm minute', 'calm minutes'],
  },
  {
    id: 'bedtime',
    title: 'Bedtime by my time',
    detail: 'In bed by the time you chose',
    cue: 'When my bedtime comes',
    tinyAction: 'Into bed, even a little late',
    icon: { ios: 'moon', android: 'bedtime', web: 'bedtime' },
    win: ['night on time', 'nights on time'],
  },
  {
    id: 'phone-down',
    title: 'Phone on the charger',
    detail: 'Out of reach for the night',
    cue: 'When I get into bed',
    tinyAction: 'Phone face down',
    icon: { ios: 'iphone.slash', android: 'phonelink_erase', web: 'phonelink_erase' },
    win: ['phone-down night', 'phone-down nights'],
  },
  {
    id: 'outside',
    title: 'Step outside',
    detail: 'A few minutes of fresh air',
    cue: 'After lunch',
    tinyAction: 'One minute at the door',
    icon: { ios: 'sun.max', android: 'park', web: 'park' },
    win: ['time outside', 'times outside'],
  },
  {
    id: 'water',
    title: 'A glass of water',
    detail: 'A glass when you wake up',
    cue: 'After I wake up',
    tinyAction: 'A few sips',
    icon: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
    win: ['glass of water', 'glasses of water'],
  },
  {
    id: 'friend',
    title: 'Text a friend',
    detail: 'A quick hello to someone you like',
    cue: 'After school',
    tinyAction: 'Send one emoji',
    icon: { ios: 'message', android: 'chat', web: 'chat' },
    win: ['catch-up', 'catch-ups'],
  },
  {
    id: 'caffeine',
    title: 'Last caffeine by 2 PM',
    detail: 'Coffee, tea or energy drinks before 2',
    cue: 'After lunch',
    tinyAction: 'Swap one afternoon drink for water',
    icon: { ios: 'cup.and.saucer', android: 'coffee', web: 'coffee' },
    win: ['early-caffeine day', 'early-caffeine days'],
  },
  {
    id: 'faith',
    title: 'Faith passage',
    detail: 'Optional: a short reading, if it’s part of your life',
    cue: 'After I wake up',
    tinyAction: 'One verse',
    icon: { ios: 'book', android: 'auto_stories', web: 'auto_stories' },
    win: ['passage', 'passages'],
  },
];

/** Habits someone starts with before choosing their own. */
export const defaultHabitIds = ['breathing', 'walk', 'phone-down'];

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

/** Days a week a habit aims for. Rest days fill the rest of the week. */
export const DEFAULT_WEEKLY_TARGET = 5;

/** Rest days a week that count as done (5 + 2 = a full week). */
export const DEFAULT_REST_DAYS = 2;

/** For "celebrate early, then go quiet": a habit's first two weeks get a bigger tick. */
export const EARLY_CELEBRATION_DAYS = 14;

/** How far back the year grid reaches (a little over a year). */
export const HISTORY_DAYS = 53 * 7;

/** The tiny version, with a fallback for habits made before tiny versions existed. */
/** True when someone gave it a tiny version that differs from the habit itself. */
export function hasOwnTiny(habit: Habit): boolean {
  const tiny = habit.tinyAction?.trim().toLowerCase();
  return !!tiny && tiny !== habit.title.trim().toLowerCase();
}

export function tinyFor(habit: Habit): string {
  return hasOwnTiny(habit) ? habit.tinyAction!.trim() : 'A smaller version counts';
}

export function targetFor(habit: Habit): number {
  return habit.weeklyTarget ?? DEFAULT_WEEKLY_TARGET;
}

export function restDaysFor(habit: Habit): number {
  return habit.restDaysPerWeek ?? DEFAULT_REST_DAYS;
}

/** How a number of wins reads, e.g. "4 walks" or "Journal ×2" for a custom habit. */
export function describeWins(habit: Habit, count: number): string {
  if (!habit.win) return `${habit.title} ×${count}`;
  return `${count} ${count === 1 ? habit.win[0] : habit.win[1]}`;
}
