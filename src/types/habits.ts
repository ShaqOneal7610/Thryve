import type { IconName } from '@/components/ui/icon';
import type { DayKey } from '@/utils/date';

export type Habit = {
  id: string;
  title: string;
  detail: string;
  icon: IconName;
};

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

export type SleepTip = {
  id: string;
  title: string;
  detail: string;
  icon: IconName;
};
