import { useEffect } from 'react';

import { useReminderPermission, useReminderPlans } from '@/components/reminders/use-reminder-plan';
import { planKey, syncReminder } from '@/lib/reminder-scheduler';

/**
 * Keeps the scheduled reminders in step with the user's habits and settings. Mounted once
 * at the root. Renders nothing.
 */
export function ReminderSync() {
  const { plans, due, now } = useReminderPlans();
  // Permission is part of the key, so a fresh "Allow" schedules straight away.
  const { granted } = useReminderPermission();
  const key = `${granted}|${planKey(plans, due)}`;

  useEffect(() => {
    syncReminder(plans, due);
    // The key captures everything about the plans that matters. `now` moves every minute and
    // on foreground, which retries a sync that failed; an unchanged one does nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, now]);

  return null;
}
