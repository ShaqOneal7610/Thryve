import type { IconName } from '@/components/ui/icon';
import type { DayKey } from '@/utils/date';

/** How a habit grows. Stored now; Phase 2 uses it to let celebrations fade. */
export type HabitStage = 'planting' | 'growing' | 'rooted';

export type Habit = {
  id: string;
  /** The action, shown large: "1-minute breathing reset". */
  title: string;
  detail: string;
  icon: IconName;
  /** The everyday moment it follows, shown small: "After I brush my teeth". */
  cue?: string;
  /** The tiny version that still fills the square fully: "3 slow breaths". */
  tinyAction?: string;
  /** Days a week to aim for. Defaults to `DEFAULT_WEEKLY_TARGET`. */
  weeklyTarget?: number;
  /** Rest days a week that count as done. Defaults to `DEFAULT_REST_DAYS`. */
  restDaysPerWeek?: number;
  stage?: HabitStage;
  /** Filled in automatically from activity data instead of being ticked by hand. */
  auto?: 'movement';
  /** How one win reads in the weekly count, e.g. ['walk', 'walks']. Custom habits leave it out. */
  win?: readonly [one: string, many: string];
  /** Made by the user rather than picked from the library. */
  custom?: boolean;
};

/**
 * How one habit looks on one day.
 * - done / tiny: shown up (tiny fills the square fully, with a small cream dot)
 * - rest: a rest day; counts as done and looks filled, with a moon
 * - paused: Hibernation; left out of the weekly target, shown as snow
 * - auto_unconfirmed: filled in from phone data, waiting for a one-tap confirm (Phase 2)
 * - empty: nothing logged (never called "missed")
 */
export type DayState = 'done' | 'tiny' | 'rest' | 'paused' | 'auto_unconfirmed' | 'empty';

/** One piece of placeholder activity data (later: from the phone's step and workout data). */
export type Activity =
  | { kind: 'walk'; minutes: number; brisk: boolean; outdoors: boolean }
  | { kind: 'workout'; minutes: number; name: string };

/** Activities, keyed by day. */
export type ActivityLog = Record<DayKey, Activity[]>;

/** 0 = nothing done that day, 4 = every habit done. */
export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

/** Habit ids, keyed by day. */
export type HabitLog = Record<DayKey, string[]>;

export type Mood = 'great' | 'good' | 'okay' | 'low' | 'mixed';

/** Mood on a 0 (lowest) to 4 (highest) scale, used for Rough Day Mode and the support card. */
export type MoodScore = 0 | 1 | 2 | 3 | 4;

/** One check-in. There can be several per day. Never leaves the phone in a notification. */
export type CheckIn = {
  id: string;
  day: DayKey;
  /** Minutes after midnight. Only a placeholder when `timeUnknown` is set. */
  minutes: number;
  /** Added later for a past day, so no real time is known. Never show `minutes` then. */
  timeUnknown?: boolean;
  mood: Mood;
  /** Optional feeling words. */
  words: string[];
};

/** A Hibernation pause. The reason is kept separately, on this phone only. */
export type Pause = {
  id: string;
  start: DayKey;
  /** Last paused day. Open while the pause is still on. */
  end?: DayKey;
};

export type PauseReason = 'exams' | 'sick' | 'travel' | 'other';

/** Counts that only ever go up. */
export type Stats = { daysShowedUp: number; comebacks: number };

/** One step of the evening wind-down. */
export type WindDownStep = {
  id: string;
  title: string;
  detail: string;
  icon: IconName;
  /** The face falls asleep from this step on. */
  sleepy?: boolean;
};

/** A stretch of days a habit was on the list. No `to` means it still is. */
export type ActiveSpan = { from: DayKey; to?: DayKey };

/** The weekly target a habit had from a day on, so old weeks keep the target they had. */
export type TargetChange = { from: DayKey; weeklyTarget: number; restDaysPerWeek: number };

/** Everything about someone's habits that is saved on the phone and, if they choose, synced. */
export type HabitsSnapshot = {
  activeIds: string[];
  customHabits: Habit[];
  /** Habits done in full, by day (hand-ticked; automatic ones come from activity). */
  manualLog: HabitLog;
  repaired: DayKey[];
  checkIns: CheckIn[];
  /** Habits done as their tiny version, by day. Counts exactly like done. */
  tinyLog?: HabitLog;
  /** Days the user chose "Go easy today": every tick counts as tiny. */
  goEasyDays?: DayKey[];
  /** Hibernation pauses (no reasons: those stay on the phone). */
  pauses?: Pause[];
  /** Every day with at least one tick. Only ever grows. */
  showedUpDays?: DayKey[];
  /** Days the user came back after a gap. Only ever grows. */
  comebackDays?: DayKey[];
  /** The day each habit was first started, for "celebrate early, then go quiet". */
  startedOn?: Record<string, DayKey>;
  /**
   * When each habit was on the list. Old grid days count only the habits of that day, so
   * adding or archiving one never changes the past. Missing for saves from before this.
   */
  activeSpans?: Record<string, ActiveSpan[]>;
  /** Weekly target changes per habit, oldest first. Missing until a target is changed. */
  targetHistory?: Record<string, TargetChange[]>;
  /**
   * When each habit was switched on or off, or a custom habit field was edited (ms), so a
   * sync keeps the newest change per field. Keys come from `stampKey` in data/merge.ts.
   */
  updatedAt?: Record<string, number>;
};
