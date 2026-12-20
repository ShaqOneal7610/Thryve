/**
 * Placeholder sleep settings and tips. Replace with the user's real schedule later.
 */

import type { SleepTip } from '@/types/habits';

/** Wake-up time in minutes after midnight (7:00 am). */
export const wakeTimeMinutes = 7 * 60;
export const sleepGoalHours = 8;
/** Typical time it takes to fall asleep. */
export const fallAsleepMinutes = 15;
/** How long before bedtime the wind-down starts. */
export const windDownMinutes = 30;

/** Suggested time to be in bed, in minutes after midnight. */
export function suggestedBedtimeMinutes(): number {
  return wakeTimeMinutes - sleepGoalHours * 60 - fallAsleepMinutes;
}

export const sleepTips: SleepTip[] = [
  {
    id: 'lights',
    title: 'Dim the lights',
    detail: 'Soft, warm light tells your body it’s evening.',
    icon: { ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' },
  },
  {
    id: 'screens',
    title: 'Put your phone down',
    detail: 'Leave screens behind for the last half hour.',
    icon: { ios: 'iphone.slash', android: 'phonelink_erase', web: 'phonelink_erase' },
  },
  {
    id: 'cool',
    title: 'Keep the room cool',
    detail: 'Around 18 °C is comfortable for most people.',
    icon: { ios: 'thermometer.medium', android: 'thermostat', web: 'thermostat' },
  },
  {
    id: 'tea',
    title: 'Sip something warm',
    detail: 'A caffeine-free tea makes a gentle ritual.',
    icon: { ios: 'cup.and.saucer', android: 'emoji_food_beverage', web: 'emoji_food_beverage' },
  },
];
