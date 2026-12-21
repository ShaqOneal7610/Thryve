import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { buildPlaceholderActivity, movementActivity } from '@/data/activity';
import { buildPlaceholderCheckIns } from '@/data/check-ins';
import {
  buildPlaceholderLog,
  defaultHabitIds,
  habitLibrary,
  REST_WEEKDAY,
  WEEKLY_TARGET,
} from '@/data/habits';
import type { IconName } from '@/components/ui/icon';
import { mergeSnapshots } from '@/data/merge';
import { loadJson, saveJson, StorageKeys } from '@/lib/local-store';
import type {
  Activity,
  ActivityLevel,
  ActivityLog,
  CheckIn,
  Habit,
  HabitLog,
  HabitsSnapshot,
  Mood,
} from '@/types/habits';
import type { DayKey } from '@/utils/date';

type HabitsState = {
  /** The good habits the user is building, in library order. */
  habits: Habit[];
  /** Every habit they could pick: the library plus any they made themselves. */
  library: Habit[];
  isActive: (habitId: string) => boolean;
  setHabitActive: (habitId: string, active: boolean) => void;
  /** Replaces the whole set, e.g. after the onboarding quiz. */
  setActiveHabits: (habitIds: string[]) => void;
  addCustomHabit: (title: string, icon: IconName) => void;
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
  /** Marks a habit done (never undoes it), e.g. when a breathing reset finishes. */
  markDone: (day: DayKey, habitId: string) => void;
  /** Wins per habit from `from` to `to` (day keys, inclusive), active habits only. */
  winsBetween: (from: DayKey, to: DayKey) => { habit: Habit; count: number }[];

  /** Active days the user aims for each week (out of 7). */
  weeklyTarget: number;
  /** Planned rest day as a JS weekday (0 = Sunday). Never asks to be repaired. */
  restWeekday: number;
  /** Open days the user chose to repair; they count toward the week. */
  repaired: DayKey[];
  repairDay: (day: DayKey) => void;

  /** Check-ins, oldest first. Any number per day. */
  checkIns: CheckIn[];
  checkInsOn: (day: DayKey) => CheckIn[];
  addCheckIn: (entry: { day: DayKey; mood: Mood; words: string[] }) => void;

  /** True once saved habits have been read from the phone. */
  hydrated: boolean;
  /** Everything saved about habits, for syncing to an account. */
  snapshot: HabitsSnapshot;
  /** Adds another snapshot's data to this phone's. Never removes anything. */
  mergeIn: (other: HabitsSnapshot) => HabitsSnapshot;
};

const HabitsContext = createContext<HabitsState | null>(null);

/** Grid intensity from the share of habits done that day. */
export function levelFor(done: number, total: number): ActivityLevel {
  if (done <= 0 || total <= 0) return 0;
  return Math.min(4, Math.ceil((done / total) * 4)) as ActivityLevel;
}

/**
 * Habit tracking state, shared by Home, the grid and the day sheet. Saved on the phone;
 * the first launch starts from placeholder history.
 */
export function HabitsProvider({ children }: PropsWithChildren) {
  const [activeIds, setActiveIds] = useState<string[]>(defaultHabitIds);
  const [customHabits, setCustomHabits] = useState<Habit[]>([]);
  const [initial] = useState(() => {
    const placeholder = buildPlaceholderLog(defaultHabitIds);
    const activity = buildPlaceholderActivity(placeholder);
    // Automatic habits come from activity, so the hand-ticked log leaves them out.
    const autoIds = habitLibrary.filter((habit) => habit.auto).map((habit) => habit.id);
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
  const [hydrated, setHydrated] = useState(false);

  const apply = (next: HabitsSnapshot) => {
    setActiveIds(next.activeIds);
    setCustomHabits(next.customHabits);
    setManualLog(next.manualLog);
    setRepaired(next.repaired);
    setCheckIns(next.checkIns);
  };

  useEffect(() => {
    loadJson<HabitsSnapshot>(StorageKeys.habits).then((saved) => {
      if (saved) {
        setActiveIds(saved.activeIds);
        setCustomHabits(saved.customHabits);
        setManualLog(saved.manualLog);
        setRepaired(saved.repaired);
        setCheckIns(saved.checkIns);
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const snapshot: HabitsSnapshot = { activeIds, customHabits, manualLog, repaired, checkIns };
    saveJson(StorageKeys.habits, snapshot);
  }, [hydrated, activeIds, customHabits, manualLog, repaired, checkIns]);

  const value = useMemo<HabitsState>(() => {
    const library = [...habitLibrary, ...customHabits];
    const habits = library.filter((habit) => activeIds.includes(habit.id));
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
    const snapshot: HabitsSnapshot = { activeIds, customHabits, manualLog, repaired, checkIns };
    return {
      hydrated,
      snapshot,
      mergeIn: (other) => {
        const merged = mergeSnapshots(snapshot, other);
        apply(merged);
        return merged;
      },
      habits,
      library,
      isActive: (habitId) => activeIds.includes(habitId),
      setHabitActive: (habitId, active) =>
        setActiveIds((current) =>
          active
            ? current.includes(habitId)
              ? current
              : [...current, habitId]
            : current.filter((id) => id !== habitId)
        ),
      setActiveHabits: setActiveIds,
      addCustomHabit: (title, icon) => {
        const id = `custom-${Date.now()}`;
        setCustomHabits((current) => [
          ...current,
          { id, title, detail: 'Your own habit', icon, custom: true },
        ]);
        setActiveIds((current) => [...current, id]);
      },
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
      markDone: (day, habitId) => {
        if (autoDoneOn(day)[habitId]) return;
        setManualLog((current) => {
          const done = current[day] ?? [];
          return done.includes(habitId) ? current : { ...current, [day]: [...done, habitId] };
        });
      },
      winsBetween: (from, to) =>
        habits
          .map((habit) => ({
            habit,
            count: Object.entries(log).filter(
              ([day, done]) => day >= from && day <= to && done.includes(habit.id)
            ).length,
          }))
          .filter((entry) => entry.count > 0),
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
  }, [activeIds, customHabits, manualLog, activity, repaired, checkIns, hydrated]);

  return <HabitsContext.Provider value={value}>{children}</HabitsContext.Provider>;
}

export function useHabits(): HabitsState {
  const state = useContext(HabitsContext);
  if (!state) {
    throw new Error('useHabits must be used inside <HabitsProvider>.');
  }
  return state;
}
