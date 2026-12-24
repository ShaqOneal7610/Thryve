import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';

import type { IconName } from '@/components/ui/icon';
import { movementActivity } from '@/data/activity';
import { newCheckIn } from '@/data/check-ins';
import { currentPause, isComebackDay, type Ledger } from '@/data/gentle';
import {
  customHabitIcons,
  DEFAULT_REST_DAYS,
  DEFAULT_WEEKLY_TARGET,
  habitLibrary,
} from '@/data/habits';
import {
  activeOn,
  autoLogOf,
  daysForHabit,
  firstDayOf,
  firstTicksOf,
  habitsInWeek,
  joinedOnOf,
  levelOnDay,
  mergeHistory,
  setSpanActive,
  spansFor,
  withTargetChange,
} from '@/data/history';
import { mergeSnapshots, stampKey } from '@/data/merge';
import { fillHabits } from '@/data/saved-habits';
import { buildEmpty, type Seed } from '@/data/seed';
import { failedKeys, loadSaved, saveJson, startFresh, StorageKeys } from '@/lib/local-store';
import { fillDefaults } from '@/lib/safe-store';
import type {
  Activity,
  ActivityLevel,
  ActivityLog,
  CheckIn,
  Habit,
  HabitLog,
  HabitsSnapshot,
  Mood,
  Pause,
  Stats,
} from '@/types/habits';
import { shiftDay, toDayKey, type DayKey } from '@/utils/date';

/** What a tick did, so the screen can respond (a haptic, the Comeback Hug). */
export type TickResult = {
  /** The habit is now logged that day (false when the tick was undone). */
  logged: boolean;
  kind: 'done' | 'tiny' | null;
  /** This tick was the first one after a gap: a comeback. */
  comeback: boolean;
};

export type NewHabit = {
  title: string;
  cue: string;
  tinyAction: string;
  weeklyTarget?: number;
  restDaysPerWeek?: number;
  icon?: IconName;
};

export type HabitChanges = Partial<
  Pick<Habit, 'title' | 'cue' | 'tinyAction' | 'weeklyTarget' | 'restDaysPerWeek'>
>;

type HabitsState = {
  /** The good habits the user is building, in library order. */
  habits: Habit[];
  /** Every habit they could pick: the library plus any they made themselves. */
  library: Habit[];
  isActive: (habitId: string) => boolean;
  setHabitActive: (habitId: string, active: boolean) => void;
  /** Replaces the whole set, e.g. after the onboarding quiz. */
  setActiveHabits: (habitIds: string[]) => void;
  /** Makes a habit from the If-Then Builder and starts it. Returns its id. */
  addCustomHabit: (habit: NewHabit) => string;

  /**
   * Changes a habit's words or weekly target. History stays: past weeks keep the target
   * they had. A library habit gets its own copy under the same id, so its days stay with it.
   */
  updateHabit: (habitId: string, changes: HabitChanges) => void;

  /** Today's key. Moves on by itself at midnight. */
  today: DayKey;

  /** Habits taken off the list that still have days, or that the user made. */
  archived: Habit[];

  /** Every logged habit by day: done in full or done tiny. */
  log: HabitLog;
  /** Habits logged that day, in full or tiny. Everything that "counts". */
  completedOn: (day: DayKey) => string[];
  /** Habits done as their tiny version that day. */
  tinyOn: (day: DayKey) => string[];
  /** Habits filled in automatically that day, with the activity that filled them. */
  autoDoneOn: (day: DayKey) => Record<string, Activity>;
  /** Placeholder activity (walks, workouts) for a day. */
  activityOn: (day: DayKey) => Activity[];
  levelOn: (day: DayKey) => ActivityLevel;
  /** How many habits that day had: on the list then, or ticked. For "2 of 3 habits". */
  habitCountOn: (day: DayKey) => number;
  /** Habits to show for a week, including ones archived since. */
  habitsInWeek: (monday: Date) => Habit[];
  /** One habit's own days: done, tiny or filled in automatically. */
  daysFor: (habitId: string) => { count: number; days: DayKey[] };
  /**
   * Tap: ticks a habit done, or undoes it. On a Go easy day a tick counts as tiny.
   * Does nothing for a habit already filled in automatically.
   */
  toggleHabit: (day: DayKey, habitId: string) => TickResult;
  /** Long-press: logs the tiny version, which fills the square fully. */
  markTiny: (day: DayKey, habitId: string) => TickResult;
  /** Marks a habit done (never undoes it), e.g. when a breathing reset finishes. */
  markDone: (day: DayKey, habitId: string) => void;
  /** Wins per habit from `from` to `to` (day keys, inclusive), active habits only. */
  winsBetween: (from: DayKey, to: DayKey) => { habit: Habit; count: number }[];

  /** Days a week to show up across all habits (out of 7). */
  weeklyTarget: number;
  /** Rest days a week that count as done. */
  restDaysPerWeek: number;
  /** Open days the user chose to repair; they count toward the week. Always free. */
  repaired: DayKey[];
  repairDay: (day: DayKey) => void;

  /** Check-ins, oldest first. Any number per day. */
  checkIns: CheckIn[];
  checkInsOn: (day: DayKey) => CheckIn[];
  addCheckIn: (entry: { day: DayKey; mood: Mood; words: string[] }) => void;

  /** Rough Day Mode: every habit switches to its tiny version that day. */
  isGoEasy: (day: DayKey) => boolean;
  setGoEasy: (day: DayKey, on: boolean) => void;

  /** Hibernation. Free, no time limit. */
  pauses: Pause[];
  /** The pause covering today, while one is on. */
  activePause: Pause | undefined;
  /** Starts Hibernation today. Returns the pause id (for the private reason). */
  startPause: () => string;
  /** "Start again": ends the pause. Today is no longer paused. */
  endPause: () => void;

  /** Counts that only ever go up. */
  stats: Stats;
  showedUpDays: DayKey[];
  comebackDays: DayKey[];
  /** When each habit was started. */
  startedOn: Record<string, DayKey>;

  /** A read-only view of the log for the gentle-reward rules in `@/data/gentle`. */
  ledger: Ledger;

  /** Replaces everything on this phone, e.g. "Load sample history" or "Delete my data". */
  resetTo: (seed: Seed) => void;

  /** True once saved habits have been read from the phone. */
  hydrated: boolean;
  /** Saved habits or activity couldn't be opened. `hydrated` stays false, so nothing is saved. */
  loadFailed: boolean;
  retryLoad: () => Promise<void>;
  /** Keeps a copy of what couldn't be opened and starts that part empty. False if it can't. */
  startFreshHabits: () => Promise<boolean>;
  /** Everything saved about habits, for syncing to an account. */
  snapshot: HabitsSnapshot;
  /** Adds another snapshot's data to this phone's. Never removes anything. */
  mergeIn: (other: HabitsSnapshot) => HabitsSnapshot;
};

const HabitsContext = createContext<HabitsState | null>(null);

/**
 * Fills in fields older saves (and older synced rows) don't have. A save from before
 * "Days you showed up" existed gets the count rebuilt from its ticks, so it never starts at 0.
 */
function withDefaults(
  saved: HabitsSnapshot,
  activity: ActivityLog = {}
): Required<HabitsSnapshot> {
  const snapshot = fillHabits(saved);
  const ticked = (log: HabitLog | undefined) =>
    Object.entries(log ?? {})
      .filter(([, ids]) => ids.length > 0)
      .map(([day]) => day);
  const showedUpDays =
    snapshot.showedUpDays ??
    [...new Set([...ticked(snapshot.manualLog), ...ticked(snapshot.tinyLog)])].sort();
  return fillDefaults<HabitsSnapshot>(
    {
      ...snapshot,
      tinyLog: {},
      goEasyDays: [],
      pauses: [],
      comebackDays: [],
      startedOn: {},
      updatedAt: {},
      targetHistory: {},
      showedUpDays,
    },
    {
      ...snapshot,
      activeSpans: spansFor(
        snapshot,
        toDayKey(new Date()),
        autoLogOf(activity, [...habitLibrary, ...snapshot.customHabits])
      ),
    }
  ) as Required<HabitsSnapshot>;
}

/** Today's day key, kept current across midnight and when the app comes back to the front. */
function useToday(): DayKey {
  const [today, setToday] = useState(() => toDayKey(new Date()));
  useEffect(() => {
    const refresh = () => setToday(toDayKey(new Date()));
    let timer: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
      timer = setTimeout(() => {
        refresh();
        scheduleMidnight();
      }, midnight.getTime() - now.getTime());
    };
    scheduleMidnight();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);
  return today;
}

const addTo = (log: HabitLog, day: DayKey, id: string): HabitLog => {
  const ids = log[day] ?? [];
  return ids.includes(id) ? log : { ...log, [day]: [...ids, id] };
};
const removeFrom = (log: HabitLog, day: DayKey, id: string): HabitLog => {
  const ids = log[day] ?? [];
  return ids.includes(id) ? { ...log, [day]: ids.filter((item) => item !== id) } : log;
};

/**
 * Habit tracking state, shared by Home, the grid, the day sheet and Habit detail. Saved on
 * the phone. A first launch starts empty.
 */
export function HabitsProvider({ children }: PropsWithChildren) {
  const [initial] = useState<Seed>(buildEmpty);
  const [data, setData] = useState<Required<HabitsSnapshot>>(() =>
    withDefaults(initial.snapshot, initial.activity)
  );
  const [activity, setActivity] = useState<ActivityLog>(initial.activity);
  const [hydrated, setHydrated] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const today = useToday();
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const load = useCallback(
    () =>
      Promise.all([
        loadSaved<HabitsSnapshot>(StorageKeys.habits),
        loadSaved<ActivityLog>(StorageKeys.activity),
      ]).then(([saved, savedActivity]) => {
        // Never carry on without data that is there but didn't open: saving would replace it.
        if (saved.status === 'failed' || savedActivity.status === 'failed') {
          setLoadFailed(true);
          return;
        }
        if (saved.status === 'ok') {
          const savedDays = savedActivity.status === 'ok' ? savedActivity.value : {};
          setData(withDefaults(saved.value, savedDays));
        }
        if (savedActivity.status === 'ok') setActivity(savedActivity.value);
        setLoadFailed(false);
        setHydrated(true);
      }),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const startFreshHabits = useCallback(async () => {
    const failed = [StorageKeys.habits, StorageKeys.activity].filter((key) => failedKeys().has(key));
    // Empty, never the seed: this person had real data.
    const empty = buildEmpty();
    for (const key of failed) {
      if (!(await startFresh(key))) return false;
      if (key === StorageKeys.habits) setData(withDefaults(empty.snapshot));
      else setActivity(empty.activity);
    }
    await load();
    return true;
  }, [load]);

  useEffect(() => {
    if (!hydrated) return;
    saveJson(StorageKeys.habits, data);
  }, [hydrated, data]);

  useEffect(() => {
    if (!hydrated) return;
    saveJson(StorageKeys.activity, activity);
  }, [hydrated, activity]);

  const value = useMemo<HabitsState>(() => {
    // An edited library habit is saved under the same id and takes the original's place.
    const library = [
      ...habitLibrary.map((habit) => data.customHabits.find((own) => own.id === habit.id) ?? habit),
      ...data.customHabits.filter((own) => !habitLibrary.some((habit) => habit.id === own.id)),
    ];
    const habits = library.filter((habit) => data.activeIds.includes(habit.id));

    // Every automatic habit, active or not: switching one off later never takes back the
    // days (or the week seals) it already earned.
    const autoDoneOn = (day: DayKey) => {
      const done: Record<string, Activity> = {};
      for (const habit of library) {
        const source = habit.auto === 'movement' ? movementActivity(activity[day]) : undefined;
        if (source) done[habit.id] = source;
      }
      return done;
    };
    const tinyOn = (day: DayKey) => data.tinyLog[day] ?? [];
    /** Done in full: hand-ticked or automatic (a tiny tick takes precedence). */
    const doneOn = (day: DayKey) => {
      const tiny = tinyOn(day);
      const manual = (data.manualLog[day] ?? []).filter((id) => !tiny.includes(id));
      const auto = Object.keys(autoDoneOn(day)).filter(
        (id) => !manual.includes(id) && !tiny.includes(id)
      );
      return [...manual, ...auto];
    };
    const completedOn = (day: DayKey) => [...doneOn(day), ...tinyOn(day)];

    // Days filled in automatically (e.g. a walk from steps) count as days you showed up
    // too. Activity is saved and only grows, so this count still never goes down.
    const autoDays = Object.keys(activity).filter(
      (day) => day <= today && Object.keys(autoDoneOn(day)).length > 0
    );
    const showedUpDays = [...new Set([...data.showedUpDays, ...autoDays])].sort();

    const log: HabitLog = {};
    const days = new Set([
      ...Object.keys(data.manualLog),
      ...Object.keys(data.tinyLog),
      ...Object.keys(activity),
    ]);
    for (const day of days) {
      const done = completedOn(day);
      if (done.length) log[day] = done;
    }

    const ledger: Ledger = {
      habits,
      doneOn,
      tinyOn,
      repaired: data.repaired,
      pauses: data.pauses,
      today,
      firstDay: firstDayOf(data, log) ?? today,
      joinedOn: joinedOnOf(data),
      firstTicks: firstTicksOf(log),
      activeSpans: data.activeSpans,
      targetHistory: data.targetHistory,
    };

    /** Records a fresh tick: the days-showed-up count and, if it's one, a comeback. */
    const logTick = (day: DayKey, habitId: string, kind: 'done' | 'tiny'): TickResult => {
      const firstToday = completedOn(day).length === 0;
      const comeback =
        firstToday &&
        day === today &&
        !data.comebackDays.includes(day) &&
        isComebackDay(ledger, showedUpDays, day);
      setData((current) => ({
        ...current,
        manualLog:
          kind === 'done'
            ? addTo(current.manualLog, day, habitId)
            : removeFrom(current.manualLog, day, habitId),
        tinyLog:
          kind === 'tiny'
            ? addTo(current.tinyLog, day, habitId)
            : removeFrom(current.tinyLog, day, habitId),
        showedUpDays: current.showedUpDays.includes(day)
          ? current.showedUpDays
          : [...current.showedUpDays, day].sort(),
        comebackDays: comeback ? [...current.comebackDays, day].sort() : current.comebackDays,
      }));
      return { logged: true, kind, comeback };
    };

    const unlog = (day: DayKey, habitId: string): TickResult => {
      // The habit's own count drops with its tick. The two saved lists never shrink.
      setData((current) => ({
        ...current,
        manualLog: removeFrom(current.manualLog, day, habitId),
        tinyLog: removeFrom(current.tinyLog, day, habitId),
      }));
      return { logged: false, kind: null, comeback: false };
    };

    const nothing: TickResult = { logged: false, kind: null, comeback: false };
    const snapshot: HabitsSnapshot = data;
    const startOn = (current: Required<HabitsSnapshot>, ids: string[]) => {
      const startedOn = { ...current.startedOn };
      for (const id of ids) if (!startedOn[id]) startedOn[id] = today;
      return startedOn;
    };
    const pause = currentPause(data.pauses, today);
    /** Marks habits as switched on or off now, so a sync keeps the newest choice. */
    const stampActive = (current: Required<HabitsSnapshot>, ids: string[]) => {
      const at = Date.now();
      const updatedAt = { ...current.updatedAt };
      for (const id of ids) updatedAt[stampKey.active(id)] = at;
      return updatedAt;
    };

    /** The stretches on the list after switching habits on or off today. */
    const switchSpans = (current: Required<HabitsSnapshot>, ids: string[], active: boolean) =>
      ids.reduce((spans, id) => {
        const ticked =
          current.manualLog[today]?.includes(id) ||
          current.tinyLog[today]?.includes(id) ||
          autoDoneOn(today)[id] !== undefined;
        return setSpanActive(spans, id, active, today, ticked);
      }, current.activeSpans);

    return {
      hydrated,
      loadFailed,
      retryLoad: load,
      startFreshHabits,
      snapshot,
      mergeIn: (other) => {
        // Merge into the latest data, not this render's: a tick made while a sync was
        // waiting on the network must survive.
        const merge = (mine: HabitsSnapshot) =>
          mergeHistory(mine, other, mergeSnapshots(mine, other), today);
        setData((current) => withDefaults(merge(current), activity));
        return merge(dataRef.current);
      },
      habits,
      today,
      library,
      archived: library.filter(
        (habit) =>
          !data.activeIds.includes(habit.id) &&
          (daysForHabit(log, habit.id).count > 0 || !habitLibrary.includes(habit))
      ),
      isActive: (habitId) => data.activeIds.includes(habitId),
      setHabitActive: (habitId, active) =>
        setData((current) => {
          const has = current.activeIds.includes(habitId);
          if (active === has) return current;
          return {
            ...current,
            activeIds: active
              ? [...current.activeIds, habitId]
              : current.activeIds.filter((id) => id !== habitId),
            startedOn: active ? startOn(current, [habitId]) : current.startedOn,
            activeSpans: switchSpans(current, [habitId], active),
            updatedAt: stampActive(current, [habitId]),
          };
        }),
      setActiveHabits: (ids) =>
        setData((current) => {
          const added = ids.filter((id) => !current.activeIds.includes(id));
          const removed = current.activeIds.filter((id) => !ids.includes(id));
          const activeSpans = switchSpans(current, added, true);
          return {
            ...current,
            activeIds: ids,
            startedOn: startOn(current, ids),
            activeSpans: switchSpans({ ...current, activeSpans }, removed, false),
            updatedAt: stampActive(current, [...added, ...removed]),
          };
        }),
      addCustomHabit: (habit) => {
        const id = `custom-${Date.now()}`;
        const made: Habit = {
          id,
          title: habit.title,
          detail: habit.cue,
          cue: habit.cue,
          tinyAction: habit.tinyAction,
          weeklyTarget: habit.weeklyTarget ?? DEFAULT_WEEKLY_TARGET,
          restDaysPerWeek: habit.restDaysPerWeek ?? DEFAULT_REST_DAYS,
          icon: habit.icon ?? customHabitIcons[2],
          stage: 'planting',
          custom: true,
        };
        setData((current) => ({
          ...current,
          customHabits: [...current.customHabits, made],
          activeIds: [...current.activeIds, id],
          startedOn: { ...current.startedOn, [id]: today },
          activeSpans: switchSpans(current, [id], true),
          updatedAt: stampActive(current, [id]),
        }));
        return id;
      },
      updateHabit: (habitId, changes) =>
        setData((current) => {
          const own = current.customHabits.find((habit) => habit.id === habitId);
          const before = own ?? habitLibrary.find((habit) => habit.id === habitId);
          if (!before) return current;
          const fields = (Object.keys(changes) as (keyof HabitChanges)[]).filter(
            (field) => changes[field] !== undefined && changes[field] !== before[field]
          );
          if (fields.length === 0) return current;
          const after: Habit = { ...before, ...changes };
          const at = Date.now();
          const updatedAt = { ...current.updatedAt };
          for (const field of fields) updatedAt[stampKey.habitField(habitId, field)] = at;
          return {
            ...current,
            customHabits: own
              ? current.customHabits.map((habit) => (habit.id === habitId ? after : habit))
              : [...current.customHabits, after],
            targetHistory: withTargetChange(
              current.targetHistory,
              before,
              {
                weeklyTarget: after.weeklyTarget ?? DEFAULT_WEEKLY_TARGET,
                restDaysPerWeek: after.restDaysPerWeek ?? DEFAULT_REST_DAYS,
              },
              today,
              current.startedOn[habitId]
            ),
            updatedAt,
          };
        }),
      log,
      completedOn,
      tinyOn,
      autoDoneOn,
      activityOn: (day) => activity[day] ?? [],
      levelOn: (day) => levelOnDay(completedOn(day), activeOn(data.activeSpans, day)),
      habitCountOn: (day) => new Set([...completedOn(day), ...activeOn(data.activeSpans, day)]).size,
      habitsInWeek: (monday) => habitsInWeek(library, data.activeSpans, log, monday),
      daysFor: (habitId) => daysForHabit(log, habitId),
      toggleHabit: (day, habitId) => {
        if (autoDoneOn(day)[habitId] && !tinyOn(day).includes(habitId)) return nothing;
        if (completedOn(day).includes(habitId)) return unlog(day, habitId);
        return logTick(day, habitId, data.goEasyDays.includes(day) ? 'tiny' : 'done');
      },
      markTiny: (day, habitId) => {
        if (tinyOn(day).includes(habitId)) return nothing;
        if (autoDoneOn(day)[habitId]) return nothing;
        return logTick(day, habitId, 'tiny');
      },
      markDone: (day, habitId) => {
        // A tiny day becomes a full one in the same step.
        if (completedOn(day).includes(habitId) && !tinyOn(day).includes(habitId)) return;
        logTick(day, habitId, 'done');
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
      weeklyTarget: DEFAULT_WEEKLY_TARGET,
      restDaysPerWeek: DEFAULT_REST_DAYS,
      repaired: data.repaired,
      repairDay: (day) =>
        setData((current) =>
          current.repaired.includes(day)
            ? current
            : { ...current, repaired: [...current.repaired, day] }
        ),
      checkIns: data.checkIns,
      checkInsOn: (day) => data.checkIns.filter((entry) => entry.day === day),
      addCheckIn: ({ day, mood, words }) => {
        const entry = newCheckIn({ day, mood, words });
        setData((current) => ({ ...current, checkIns: [...current.checkIns, entry] }));
      },
      isGoEasy: (day) => data.goEasyDays.includes(day),
      setGoEasy: (day, on) =>
        setData((current) => ({
          ...current,
          goEasyDays: on
            ? current.goEasyDays.includes(day)
              ? current.goEasyDays
              : [...current.goEasyDays, day]
            : current.goEasyDays.filter((item) => item !== day),
        })),
      pauses: data.pauses,
      activePause: pause,
      startPause: () => {
        if (pause) return pause.id;
        const id = `pause-${Date.now()}`;
        setData((current) => ({
          ...current,
          pauses: [...current.pauses, { id, start: today }],
        }));
        return id;
      },
      endPause: () =>
        setData((current) => ({
          ...current,
          pauses: current.pauses.flatMap((item) => {
            if (item.end && item.end < today) return [item];
            if (item.start > today) return [item];
            // Started and woken today: nothing was paused after all. Kept, ending before it
            // starts, so a sync can't bring the open pause back from another phone.
            if (item.start >= today) return [{ ...item, end: shiftDay(item.start, -1) }];
            return [{ ...item, end: shiftDay(today, -1) }];
          }),
        })),
      stats: {
        daysShowedUp: showedUpDays.length,
        comebacks: data.comebackDays.length,
      },
      showedUpDays,
      comebackDays: data.comebackDays,
      startedOn: data.startedOn,
      ledger,
      resetTo: (seed) => {
        setData(withDefaults(seed.snapshot, seed.activity));
        setActivity(seed.activity);
      },
    };
  }, [data, activity, hydrated, loadFailed, load, startFreshHabits, today]);


  return <HabitsContext.Provider value={value}>{children}</HabitsContext.Provider>;
}

export function useHabits(): HabitsState {
  const state = useContext(HabitsContext);
  if (!state) {
    throw new Error('useHabits must be used inside <HabitsProvider>.');
  }
  return state;
}
