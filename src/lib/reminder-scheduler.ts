/**
 * The single reminder scheduler. Every notification Thryve sends goes through here.
 *
 * The Notification Promise, enforced in code:
 * - One reminder a day at most. The phone never holds more than one pending notification,
 *   and a day that already had its reminder never gets a second one.
 * - Never at night: nothing between bedtime and wake time.
 * - Never about what you missed, and never about your mood. The text only names the cue
 *   and the action (or, on the second day of a gap, the tiny version).
 * - It fades: after 3 quiet days in a row a habit gets no reminders until it's ticked
 *   again, and the user can switch a habit's reminder off once the cue does the work.
 */

import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { currentPause, habitGapDays, type Ledger } from '@/data/gentle';
import { tinyFor } from '@/data/habits';
import type { Reminder } from '@/data/reminders';
import { loadJson, saveJson } from '@/lib/local-store';
import type { Habit, Pause } from '@/types/habits';
import { addDays, startOfDay, toDayKey, type DayKey } from '@/utils/date';

export const REMINDER_TITLE = 'Thryve';

/** After this many quiet days in a row, a habit's reminder goes silent until it's ticked. */
export const QUIET_AFTER_GAP_DAYS = 3;

/** Used as the start of the night only when the user hasn't chosen a bedtime yet. */
// 23:00, not earlier, so the 22:00 "When I get into bed" reminder still has room to arrive.
export const FALLBACK_NIGHT_START = 23 * 60;

const CHANNEL_ID = 'daily-reminder';
const SENT_KEY = 'thryve:reminder-sent:v1';

export type ReminderPlan = { at: Date; habitId: string; body: string };

export type PlanInput = {
  now: Date;
  reminderOn: boolean;
  reminder: Reminder;
  /** Minutes after midnight, or null until chosen. */
  bedtime: number | null;
  /** Minutes after midnight. */
  wakeTime: number;
  habits: Habit[];
  ledger: Ledger;
  startedOn: Record<string, DayKey>;
  reminderOffIds: string[];
  pauses: Pause[];
  /** A reminder already went out today (or is due today and has passed): skip today. */
  sentToday?: boolean;
};

/** True when `minutes` falls in the quiet night, from bedtime until wake time. */
export function isQuietTime(minutes: number, bedtime: number | null, wakeTime: number): boolean {
  const start = bedtime ?? FALLBACK_NIGHT_START;
  const end = wakeTime;
  if (start === end) return false;
  return start > end ? minutes >= start || minutes < end : minutes >= start && minutes < end;
}

/** "After I brush my teeth" → "After you brush your teeth". */
export function secondPerson(cue: string): string {
  return cue
    .trim()
    .replace(/^after i\b/i, 'After you')
    .replace(/^when i\b/i, 'When you')
    .replace(/^before i\b/i, 'Before you')
    .replace(/\bmy\b/gi, 'your')
    .replace(/\bI\b/g, 'you');
}

function lowerFirst(text: string): string {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

/** The reminder text for one habit. Names the cue and the action; nothing else. */
export function reminderBody(habit: Habit, tiny: boolean): string {
  const action = habit.title.trim().replace(/\.$/, '');
  if (tiny) {
    const small = tinyFor(habit).replace(/\.$/, '');
    return habit.cue?.trim()
      ? `${secondPerson(habit.cue)}: ${lowerFirst(small)}. Tiny counts today.`
      : `${small}. Tiny counts today.`;
  }
  if (!habit.cue?.trim()) return `${action}.`;
  return `${secondPerson(habit.cue)}: ${lowerFirst(action)}.`;
}

const ANCHOR_WORDS: Record<Reminder['anchor'], RegExp | null> = {
  teeth: /teeth/i,
  bed: /\bbed\b/i,
  dinner: /dinner/i,
  time: null,
};

/**
 * Works out the one next reminder, or null when there should be none. Pure: the same input
 * always gives the same plan, so the Settings preview and the scheduler always agree.
 */
export function planReminder(input: PlanInput): ReminderPlan | null {
  const { now, reminder, ledger } = input;
  if (!input.reminderOn) return null;
  if (isQuietTime(reminder.minutes, input.bedtime, input.wakeTime)) return null;

  const today = toDayKey(now);
  // Hibernation: the reminder goes quiet until the bear wakes up.
  if (currentPause(input.pauses, today)) return null;

  const loggedToday = (id: string) =>
    ledger.doneOn(today).includes(id) || ledger.tinyOn(today).includes(id);
  const anchorWords = ANCHOR_WORDS[reminder.anchor];
  const byAnchor = (a: Habit, b: Habit) => {
    if (!anchorWords) return 0;
    const matchA = anchorWords.test(a.cue ?? '') ? 0 : 1;
    const matchB = anchorWords.test(b.cue ?? '') ? 0 : 1;
    return matchA - matchB;
  };

  const timeOn = (day: Date) => {
    const at = startOfDay(day);
    at.setMinutes(reminder.minutes);
    return at;
  };

  const todayAt = timeOn(now);
  const days: { at: Date; isToday: boolean }[] = [];
  if (!input.sentToday && todayAt > now) days.push({ at: todayAt, isToday: true });
  days.push({ at: timeOn(addDays(startOfDay(now), 1)), isToday: false });

  const habits = input.habits
    .filter((habit) => !input.reminderOffIds.includes(habit.id))
    .sort(byAnchor);

  for (const { at, isToday } of days) {
    for (const habit of habits) {
      const gapToday = habitGapDays(ledger, habit.id, input.startedOn[habit.id]);
      // Quiet days in a row before the reminder's day.
      const gap = isToday ? gapToday : loggedToday(habit.id) ? 0 : gapToday + 1;
      if (gap >= QUIET_AFTER_GAP_DAYS) continue;
      if (isToday && loggedToday(habit.id)) continue;
      return { at, habitId: habit.id, body: reminderBody(habit, gap >= 1) };
    }
  }
  return null;
}

// ─── Native scheduling ──────────────────────────────────────────────────────

const native = process.env.EXPO_OS === 'ios' || process.env.EXPO_OS === 'android';

let handlerSet = false;
let lastKey: string | null = null;
/** Syncs run one after another, so two can never both schedule. */
let queue: Promise<void> = Promise.resolve();

type SentRecord = { day: DayKey; at: number };

/** The last few reminders handed to the system, so a day never gets two. */
export async function loadSentRecords(): Promise<SentRecord[]> {
  const saved = await loadJson<SentRecord[]>(SENT_KEY);
  return Array.isArray(saved) ? saved : [];
}

/** True when a reminder for `day` was due at or before `now`: that day has had its one. */
function sentOn(records: SentRecord[], day: DayKey, now: number): boolean {
  return records.some((record) => record.day === day && record.at <= now);
}

/** True when today's reminder has already gone out (it was due earlier today). */
export function wasSentToday(records: SentRecord[], now = new Date()): boolean {
  return sentOn(records, toDayKey(now), now.getTime());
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

/**
 * Replaces whatever is pending with this plan: at most one notification, ever. Never asks
 * for permission; without it, nothing is scheduled. Errors are ignored.
 */
export function syncReminder(plan: ReminderPlan | null): Promise<void> {
  queue = queue.then(() => run(plan)).catch(() => {});
  return queue;
}

async function run(plan: ReminderPlan | null) {
  if (!native) return;
  const key = plan ? `${plan.at.getTime()}|${plan.body}` : 'none';
  if (key === lastKey) return;

  ensureHandler();
  if (!(await hasReminderPermission())) {
    lastKey = null;
    return;
  }
  await ensureChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();
  lastKey = key;
  if (!plan || plan.at.getTime() <= Date.now()) return;

  // A day that already had its reminder never gets another one.
  const sent = await loadSentRecords();
  const day = toDayKey(plan.at);
  if (sentOn(sent, day, Date.now())) return;

  const id = await Notifications.scheduleNotificationAsync({
    content: { title: REMINDER_TITLE, body: plan.body, sound: false },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: plan.at,
      channelId: CHANNEL_ID,
    },
  });
  // Keep only past sends plus this one (a replaced future plan never went out).
  const past = sent.filter((record) => record.at <= Date.now()).slice(-6);
  await saveJson(SENT_KEY, [...past, { day, at: plan.at.getTime() }] satisfies SentRecord[]);

  // Hard cap: if anything else is pending, keep only this one.
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of pending) {
    if (item.identifier !== id) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
}
