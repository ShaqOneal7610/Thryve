import type { IconName } from '@/components/ui/icon';
import type { DayKey } from '@/utils/date';

export type Habit = {
  id: string;
  title: string;
  detail: string;
  icon: IconName;
  /** Filled in automatically from activity data instead of being ticked by hand. */
  auto?: 'movement';
};

/** One piece of placeholder activity data (later: from the phone's step and workout data). */
export type Activity =
  | { kind: 'walk'; minutes: number; brisk: boolean; outdoors: boolean }
  | { kind: 'workout'; minutes: number; name: string };

/** Activities, keyed by day. */
export type ActivityLog = Record<DayKey, Activity[]>;

/** 0 = nothing done that day, 4 = every habit done. */
export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

/** Completed habit ids, keyed by day. */
export type HabitLog = Record<DayKey, string[]>;

export type Mood = 'great' | 'good' | 'okay' | 'low' | 'mixed';

/** One check-in. There can be several per day. */
export type CheckIn = {
  id: string;
  day: DayKey;
  /** Minutes after midnight. */
  minutes: number;
  mood: Mood;
  /** Optional feeling words. */
  words: string[];
};

/** One step of the evening wind-down. */
export type WindDownStep = {
  id: string;
  title: string;
  detail: string;
  icon: IconName;
  /** The bear turns sleepy from this step on. */
  sleepy?: boolean;
};
