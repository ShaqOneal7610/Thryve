/**
 * Placeholder activity data standing in for step and workout data from the phone.
 * The Movement habit fills itself from this; nothing here asks for health permissions.
 */

import type { Activity, ActivityLog, HabitLog } from '@/types/habits';
import { startOfDay, toDayKey, type DayKey } from '@/utils/date';

/** A walk at least this long and brisk counts as Movement. */
export const BRISK_WALK_MINUTES = 10;

/** Movement counts on a day with a 10-minute brisk walk or any workout. */
export function movementActivity(activities: Activity[] = []): Activity | undefined {
  return activities.find(
    (item) => item.kind === 'workout' || (item.brisk && item.minutes >= BRISK_WALK_MINUTES)
  );
}

/** Minutes spent walking outdoors. A walk outside counts as time outside too. */
export function minutesOutside(activities: Activity[] = []): number {
  return activities.reduce(
    (total, item) => total + (item.kind === 'walk' && item.outdoors ? item.minutes : 0),
    0
  );
}

/** Short, quiet description for the habit row, e.g. "Brisk walk, 18 min outside". */
export function describeActivity(activity: Activity): string {
  if (activity.kind === 'workout') return `${activity.name}, ${activity.minutes} min`;
  return `Brisk walk, ${activity.minutes} min${activity.outdoors ? ' outside' : ''}`;
}

/** Where an automatic tick came from, shown as a small label. */
export function activitySource(activity: Activity): string {
  return activity.kind === 'workout' ? 'From your workout' : 'From steps';
}

function noise(seed: number): number {
  const x = Math.sin(seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Builds placeholder activity for every day the placeholder log marked as "movement",
 * plus some short strolls that don't count. Today has an 18-minute brisk walk outside.
 */
export function buildPlaceholderActivity(log: HabitLog, today = new Date()): ActivityLog {
  const activity: ActivityLog = {};
  for (const [day, ids] of Object.entries(log) as [DayKey, string[]][]) {
    const n = noise(Number(day.replaceAll('-', '')));
    if (ids.includes('movement')) {
      activity[day] =
        n < 0.25
          ? [{ kind: 'workout', minutes: 20 + Math.round(n * 80), name: 'Cycling' }]
          : [{ kind: 'walk', minutes: 10 + Math.round(n * 25), brisk: true, outdoors: n > 0.35 }];
    } else if (n > 0.5) {
      activity[day] = [{ kind: 'walk', minutes: 6, brisk: false, outdoors: true }];
    }
  }
  activity[toDayKey(startOfDay(today))] = [
    { kind: 'walk', minutes: 18, brisk: true, outdoors: true },
  ];
  return activity;
}
