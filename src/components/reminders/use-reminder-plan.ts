import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import {
  hasReminderPermission,
  loadSentRecords,
  onPermissionChange,
  planReminder,
  requestReminderPermission,
  wasSentToday,
  type ReminderPlan,
} from '@/lib/reminder-scheduler';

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
 * The one next reminder, worked out from habits and settings. Used by the scheduler and
 * by the Settings preview, so what Settings shows is exactly what gets sent.
 */
export function useReminderPlan(): ReminderPlan | null {
  const { habits, ledger, startedOn, pauses } = useHabits();
  const { reminderOn, reminder, bedtime, wakeTime, reminderOffIds } = usePreferences();
  const now = useForegroundNow();
  const [sentToday, setSentToday] = useState(false);

  useEffect(() => {
    let live = true;
    loadSentRecords().then((records) => {
      if (live) setSentToday(wasSentToday(records, now));
    });
    return () => {
      live = false;
    };
  }, [now]);

  return useMemo(
    () =>
      planReminder({
        now,
        reminderOn,
        reminder,
        bedtime,
        wakeTime,
        habits,
        ledger,
        startedOn,
        reminderOffIds,
        pauses,
        sentToday,
      }),
    [now, reminderOn, reminder, bedtime, wakeTime, habits, ledger, startedOn, reminderOffIds, pauses, sentToday]
  );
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
