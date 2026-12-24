import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import {
  hasReminderPermission,
  loadSentRecords,
  onPermissionChange,
  planDueToday,
  planReminders,
  requestReminderPermission,
  wasSentToday,
  type ReminderPlan,
} from '@/lib/reminder-scheduler';
import { toDayKey, type DayKey } from '@/utils/date';

/**
 * A clock for time-based plans: refreshed when the app comes to the foreground and once a
 * minute while it's open, so a reminder time that has just passed is never planned again
 * and the next day's gets scheduled instead.
 */
function useForegroundNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  return now;
}

/**
 * The next few days of reminders, worked out from habits and settings. `due` is today's
 * reminder when its time has just passed, and `now` changes every minute and on foreground.
 */
export function useReminderPlans(): {
  plans: ReminderPlan[];
  due: ReminderPlan | null;
  now: Date;
} {
  const { habits, ledger, startedOn, pauses } = useHabits();
  const { reminderOn, reminder, bedtime, wakeTime, reminderOffIds } = usePreferences();
  const now = useForegroundNow();
  const today = toDayKey(now);
  /** The day whose reminder has gone out, so yesterday's never counts for today. */
  const [sentDay, setSentDay] = useState<DayKey | null>(null);
  const sentToday = sentDay === today;

  useEffect(() => {
    let live = true;
    loadSentRecords().then((records) => {
      if (live) setSentDay(wasSentToday(records, now) ? toDayKey(now) : null);
    });
    return () => {
      live = false;
    };
  }, [now]);

  return useMemo(() => {
    // A habit brought back after a while starts fresh: the days it was archived aren't quiet days.
    const since = { ...startedOn };
    for (const habit of habits) {
      const open = ledger.activeSpans?.[habit.id]?.find((span) => span.to === undefined);
      if (open) since[habit.id] = open.from;
    }
    const input = {
      now,
      reminderOn,
      reminder,
      bedtime,
      wakeTime,
      habits,
      ledger,
      startedOn: since,
      reminderOffIds,
      pauses,
      sentToday,
    };
    return { plans: planReminders(input), due: planDueToday(input), now };
  }, [now, reminderOn, reminder, bedtime, wakeTime, habits, ledger, startedOn, reminderOffIds, pauses, sentToday]);
}

/** The one next reminder, so what Settings shows is exactly what gets sent. */
export function useReminderPlan(): ReminderPlan | null {
  return useReminderPlans().plans[0] ?? null;
}

/** Whether notifications are allowed, with a way to ask. Never asks by itself. */
export function useReminderPermission(): { granted: boolean | null; request: () => Promise<void> } {
  const now = useForegroundNow();
  const [granted, setGranted] = useState<boolean | null>(null);

  useEffect(() => {
    let live = true;
    hasReminderPermission().then((value) => {
      if (live) setGranted(value);
    });
    const unsubscribe = onPermissionChange((value) => {
      if (live) setGranted(value);
    });
    return () => {
      live = false;
      unsubscribe();
    };
  }, [now]);

  return {
    granted,
    request: async () => {
      await requestReminderPermission();
    },
  };
}
