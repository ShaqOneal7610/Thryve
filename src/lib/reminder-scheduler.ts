/**
 * The single reminder scheduler. Every notification Thryve sends goes through here.
 *
 * The Notification Promise, enforced in code:
 * - One reminder a day at most. The next few days are planned ahead, so reminders still
 *   arrive when the app stays closed, but never two for one calendar day, and a day that
 *   already had its reminder never gets a second one.
 * - Never at night: nothing between bedtime and wake time.
 * - Never about what you missed, and never about your mood. The text only names the cue
 *   and the action (or, on the second day of a gap, the tiny version).
 * - It fades: after 3 quiet days in a row a habit gets no reminders until it's ticked
 *   again, and the user can switch a habit's reminder off once the cue does the work.
 *
 * What gets planned lives in `reminder-plan.ts`; this file talks to the phone.
 */

import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { loadJson, saveJson } from '@/lib/local-store';
import {
  createReminderSync,
  readSentRecords,
  type ReminderPlan,
  type SentRecord,
} from '@/lib/reminder-plan';

export {
  FALLBACK_NIGHT_START,
  isQuietTime,
  planDueToday,
  planKey,
  planReminder,
  planReminders,
  QUIET_AFTER_GAP_DAYS,
  reminderBody,
  secondPerson,
  wasSentToday,
} from '@/lib/reminder-plan';
export type { PlanInput, ReminderPlan } from '@/lib/reminder-plan';

export const REMINDER_TITLE = 'Thryve';

const CHANNEL_ID = 'daily-reminder';
const SENT_KEY = 'thryve:reminder-sent:v1';

const native = process.env.EXPO_OS === 'ios' || process.env.EXPO_OS === 'android';

let handlerSet = false;

/** The last few reminders handed to the system, so a day never gets two. */
export async function loadSentRecords(): Promise<SentRecord[]> {
  return readSentRecords(await loadJson<unknown>(SENT_KEY));
}

async function ensureChannel() {
  if (process.env.EXPO_OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Daily reminder',
    description: 'One reminder a day at most. Never at night.',
    importance: AndroidImportance.DEFAULT,
  });
}

function ensureHandler() {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

const permissionListeners = new Set<(granted: boolean) => void>();

/** Hears about permission answers given anywhere (onboarding, Settings). */
export function onPermissionChange(listener: (granted: boolean) => void): () => void {
  permissionListeners.add(listener);
  return () => permissionListeners.delete(listener);
}

export async function hasReminderPermission(): Promise<boolean> {
  if (!native) return false;
  try {
    const settings = await Notifications.getPermissionsAsync();
    return settings.granted;
  } catch {
    return false;
  }
}

/** Asks for notification permission (Android needs a channel first). Resolves to granted. */
export async function requestReminderPermission(): Promise<boolean> {
  if (!native) return false;
  try {
    await ensureChannel();
    const existing = await Notifications.getPermissionsAsync();
    const granted = existing.granted || (await Notifications.requestPermissionsAsync()).granted;
    permissionListeners.forEach((listener) => listener(granted));
    return granted;
  } catch {
    return false;
  }
}

const sync = createReminderSync({
  now: Date.now,
  isAllowed: async () => (await Notifications.getPermissionsAsync()).granted,
  pending: async () =>
    (await Notifications.getAllScheduledNotificationsAsync()).map((item) => ({
      id: item.identifier,
      body: item.content.body,
    })),
  cancel: Notifications.cancelScheduledNotificationAsync,
  cancelAll: Notifications.cancelAllScheduledNotificationsAsync,
  schedule: async (identifier, plan) => {
    await ensureChannel();
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title: REMINDER_TITLE, body: plan.body, sound: false },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: plan.at,
        channelId: CHANNEL_ID,
      },
    });
  },
  loadSent: loadSentRecords,
  saveSent: (records) => saveJson(SENT_KEY, records),
});

/**
 * Replaces everything pending with these plans, at most one per calendar day. `due` is
 * today's reminder when its time has just passed (see `planDueToday`). Never asks for
 * permission; without it, whatever is pending is cancelled. Errors are ignored, and the
 * next call tries again. Cheap to call when nothing changed.
 */
export async function syncReminder(
  plans: ReminderPlan[],
  due: ReminderPlan | null = null
): Promise<void> {
  if (!native) return;
  ensureHandler();
  await sync(plans, due);
}
