/**
 * Check-in options. Mood stays on the phone: never in a notification, widget or share image.
 */

import type { CheckIn, Mood } from '@/types/habits';
import { toDayKey, type DayKey } from '@/utils/date';

export const moods: { id: Mood; label: string }[] = [
  { id: 'great', label: 'Great' },
  { id: 'good', label: 'Good' },
  { id: 'okay', label: 'Okay' },
  { id: 'low', label: 'Low' },
  { id: 'mixed', label: 'Mixed' },
];

export const moodLabel = (mood: Mood) => moods.find((item) => item.id === mood)?.label ?? mood;

export const feelingWords = [
  'Calm',
  'Rested',
  'Grateful',
  'Focused',
  'Hopeful',
  'Tired',
  'Anxious',
  'Stressed',
  'Lonely',
  'Overwhelmed',
];

/** The last minute of a day, so an entry added later sorts after that day's others. */
const END_OF_DAY = 24 * 60 - 1;

/** A new check-in. One added for another day gets no time: nobody knows when it was. */
export function newCheckIn(
  { day, mood, words }: { day: DayKey; mood: Mood; words: string[] },
  now = new Date()
): CheckIn {
  const base = { id: `c${now.getTime()}`, day, mood, words };
  return day === toDayKey(now)
    ? { ...base, minutes: now.getHours() * 60 + now.getMinutes() }
    : { ...base, minutes: END_OF_DAY, timeUnknown: true };
}

/**
 * Whether `minutes` is a real time. Older versions gave past days the time of typing; their
 * id holds the moment they were made, so one made on another day is known to be wrong.
 */
export function hasKnownTime(entry: CheckIn): boolean {
  if (entry.timeUnknown) return false;
  const madeAt = /^c(\d{13})$/.exec(entry.id)?.[1];
  return !madeAt || toDayKey(new Date(Number(madeAt))) === entry.day;
}
