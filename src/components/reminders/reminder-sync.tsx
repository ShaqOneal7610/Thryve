import { useEffect } from 'react';

import { useReminderPermission, useReminderPlan } from '@/components/reminders/use-reminder-plan';
import { syncReminder } from '@/lib/reminder-scheduler';

/**
 * Keeps the one scheduled reminder in step with the user's habits and settings. Mounted
 * once at the root. Renders nothing.
 */
export function ReminderSync() {
  const plan = useReminderPlan();
  // Permission is part of the key, so a fresh "Allow" schedules straight away.
  const { granted } = useReminderPermission();
  const key = `${granted}|${plan ? `${plan.at.getTime()}|${plan.body}` : 'none'}`;

  useEffect(() => {
    syncReminder(plan);
    // The key captures everything about the plan that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}
