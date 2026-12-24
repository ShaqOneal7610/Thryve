/**
 * The evening wind-down and sleep data. The bedtime itself is the user's own choice (kept in
 * preferences); there is no age-based or computed default.
 */

import type { WindDownStep } from '@/types/habits';

/** How long before bedtime the wind-down starts. */
export const windDownMinutes = 30;

/** Where the time picker starts before the user has chosen a bedtime. Not a recommendation. */
export const pickerStartMinutes = 22 * 60;

/** The evening wind-down, in order. "Phone down" comes last, and the face falls asleep. */
export const windDownSteps: WindDownStep[] = [
  {
    id: 'lights',
    title: 'Dim the lights',
    detail: 'Switch to a lamp or something soft and warm.',
    icon: { ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' },
  },
  {
    id: 'cool',
    title: 'Open a window a little',
    detail: 'Many people find a cooler room more comfortable.',
    icon: { ios: 'wind', android: 'air', web: 'air' },
  },
  {
    id: 'tea',
    title: 'Sip something warm',
    detail: 'A caffeine-free tea makes a gentle ritual.',
    icon: { ios: 'cup.and.saucer', android: 'emoji_food_beverage', web: 'emoji_food_beverage' },
  },
  {
    id: 'phone',
    title: 'Phone down',
    detail: 'Put your phone somewhere out of reach. See you tomorrow.',
    icon: { ios: 'iphone.slash', android: 'phonelink_erase', web: 'phonelink_erase' },
    sleepy: true,
  },
];

/** Hours slept last night. Null means unknown, which it is until there is real sleep data. */
export const lastNightHours: number | null = null;

/** Below this, the morning after counts as a short night for the gentle tip on Home. */
export const SHORT_NIGHT_HOURS = 6;

/** True in the morning (5 am to noon) after a short night. Never when the hours are unknown. */
export function isMorningAfterShortNight(
  now = new Date(),
  hours: number | null = lastNightHours
): boolean {
  if (hours === null) return false;
  const hour = now.getHours();
  return hour >= 5 && hour < 12 && hours < SHORT_NIGHT_HOURS;
}
