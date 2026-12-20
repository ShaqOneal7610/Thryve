import type { IconName } from '@/components/ui/icon';

export type Habit = {
  id: string;
  title: string;
  detail: string;
  icon: IconName;
};

/** 0 = nothing done that day, 4 = every habit done. */
export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

export type HabitDay = {
  date: Date;
  level: ActivityLevel;
};

export type SleepTip = {
  id: string;
  title: string;
  detail: string;
  icon: IconName;
};
