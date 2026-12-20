/**
 * Weekly look-back: plain counts for the week so far. It only describes what happened;
 * it never links habits to mood or says one thing led to another.
 */

import type { Activity } from '@/types/habits';
import { addDays, toDayKey, type DayKey } from '@/utils/date';

/** Placeholder minutes spent in the Meditate timer or a breathing reset, by day. */
export function placeholderCalmMinutes(day: DayKey): number {
  const seed = Number(day.replaceAll('-', ''));
  const x = Math.sin(seed * 7.13) * 10000;
  const n = x - Math.floor(x);
  return n < 0.55 ? 0 : n < 0.8 ? 1 : 5;
}

export type WeekCounts = { walkDays: number; calmMinutes: number };

/** Counts from `from` up to and including `to`. */
export function countWeek(
  activityOn: (day: DayKey) => Activity[],
  from: Date,
  to: Date
): WeekCounts {
  let walkDays = 0;
  let calmMinutes = 0;
  const end = toDayKey(to);
  for (let date = from; toDayKey(date) <= end; date = addDays(date, 1)) {
    const day = toDayKey(date);
    if (activityOn(day).some((item) => item.kind === 'walk')) walkDays += 1;
    calmMinutes += placeholderCalmMinutes(day);
  }
  return { walkDays, calmMinutes };
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** e.g. "You walked 4 days and took 3 calm minutes this week." Counts only. */
export function describeWeek({ walkDays, calmMinutes }: WeekCounts): string {
  const walked = walkDays > 0 ? `walked ${plural(walkDays, 'day')}` : '';
  const calm = calmMinutes > 0 ? `took ${plural(calmMinutes, 'calm minute')}` : '';
  if (walked && calm) return `You ${walked} and ${calm} this week.`;
  if (walked || calm) return `You ${walked || calm} this week.`;
  return 'A fresh week. Nothing logged yet.';
}
