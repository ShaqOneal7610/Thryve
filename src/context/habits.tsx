import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import { buildPlaceholderActivity, movementActivity } from '@/data/activity';
import { buildPlaceholderCheckIns } from '@/data/check-ins';
import { buildPlaceholderLog, REST_WEEKDAY, todaysHabits, WEEKLY_TARGET } from '@/data/habits';
import type {
  Activity,
  ActivityLevel,
  ActivityLog,
  CheckIn,
  Habit,
  HabitLog,
  Mood,
} from '@/types/habits';
import type { DayKey } from '@/utils/date';

type HabitsState = {
  /** The habits the user tracks every day. */
  habits: Habit[];
  /** Every completed habit by day: ticked by hand or filled in from activity. */
  log: HabitLog;
  completedOn: (day: DayKey) => string[];
  /** Habits filled in automatically that day, with the activity that filled them. */
  autoDoneOn: (day: DayKey) => Record<string, Activity>;
  /** Placeholder activity (walks, workouts) for a day. */
  activityOn: (day: DayKey) => Activity[];
  levelOn: (day: DayKey) => ActivityLevel;
  /** Ticks a habit by hand. Does nothing for a habit already filled in automatically. */
  toggleHabit: (day: DayKey, habitId: string) => void;

  /** Active days the user aims for each week (out of 7). */
  weeklyTarget: number;
  /** Planned rest day as a JS weekday (0 = Sunday). Never counts as missed. */
  restWeekday: number;
  /** Missed days the user chose to repair; they count toward the week. */
  repaired: DayKey[];
  repairDay: (day: DayKey) => void;

  /** Check-ins, oldest first. Any number per day. */
  checkIns: CheckIn[];
  checkInsOn: (day: DayKey) => CheckIn[];
  addCheckIn: (entry: { day: DayKey; mood: Mood; words: string[] }) => void;
};

const HabitsContext = createContext<HabitsState | null>(null);

/** Grid intensity from the share of habits done that day. */
export function levelFor(done: number, total: number): ActivityLevel {
  if (done <= 0 || total <= 0) return 0;
  return Math.min(4, Math.ceil((done / total) * 4)) as ActivityLevel;
}

/**
 * Habit tracking state, shared by Home, the grid and the day sheet.
 * Placeholder data held in memory only; nothing is saved yet.
 */
export function HabitsProvider({ children }: PropsWithChildren) {
  const [habits] = useState<Habit[]>(todaysHabits);
  const [initial] = useState(() => {
    const placeholder = buildPlaceholderLog(todaysHabits.map((habit) => habit.id));
    const activity = buildPlaceholderActivity(placeholder);
    // Automatic habits come from activity, so the hand-ticked log leaves them out.
    const autoIds = todaysHabits.filter((habit) => habit.auto).map((habit) => habit.id);
    const manual: HabitLog = {};
    for (const [day, ids] of Object.entries(placeholder)) {
      manual[day] = ids.filter((id) => !autoIds.includes(id));
    }
    return { manual, activity };
  });
  const [manualLog, setManualLog] = useState<HabitLog>(initial.manual);
  const [activity] = useState<ActivityLog>(initial.activity);
  const [repaired, setRepaired] = useState<DayKey[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>(() => buildPlaceholderCheckIns());

  const value = useMemo<HabitsState>(() => {
    const autoDoneOn = (day: DayKey) => {
      const done: Record<string, Activity> = {};
      for (const habit of habits) {
        const source = habit.auto === 'movement' ? movementActivity(activity[day]) : undefined;
        if (source) done[habit.id] = source;
      }
      return done;
    };
    const completedOn = (day: DayKey) => {
      const manual = manualLog[day] ?? [];
      const auto = Object.keys(autoDoneOn(day)).filter((id) => !manual.includes(id));
      return [...manual, ...auto];
    };
    const log: HabitLog = {};
    for (const day of new Set([...Object.keys(manualLog), ...Object.keys(activity)])) {
      const done = completedOn(day);
      if (done.length) log[day] = done;
    }
    return {
      habits,
      log,
      completedOn,
      autoDoneOn,
      activityOn: (day) => activity[day] ?? [],
      levelOn: (day) => levelFor(completedOn(day).length, habits.length),
      toggleHabit: (day, habitId) => {
        if (autoDoneOn(day)[habitId]) return;
        setManualLog((current) => {
          const done = current[day] ?? [];
          const next = done.includes(habitId)
            ? done.filter((id) => id !== habitId)
            : [...done, habitId];
          return { ...current, [day]: next };
        });
      },
      weeklyTarget: WEEKLY_TARGET,
      restWeekday: REST_WEEKDAY,
      repaired,
      repairDay: (day) =>
        setRepaired((current) => (current.includes(day) ? current : [...current, day])),
      checkIns,
      checkInsOn: (day) => checkIns.filter((entry) => entry.day === day),
      addCheckIn: ({ day, mood, words }) => {
        const now = new Date();
        setCheckIns((current) => [
          ...current,
          {
            id: `c${now.getTime()}`,
            day,
            minutes: now.getHours() * 60 + now.getMinutes(),
            mood,
            words,
          },
        ]);
      },
    };
  }, [habits, manualLog, activity, repaired, checkIns]);

  return <HabitsContext.Provider value={value}>{children}</HabitsContext.Provider>;
}

export function useHabits(): HabitsState {
  const state = useContext(HabitsContext);
  if (!state) {
    throw new Error('useHabits must be used inside <HabitsProvider>.');
  }
  return state;
}
