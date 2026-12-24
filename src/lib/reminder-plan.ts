/**
 * The pure half of the reminder scheduler: which reminders come next, and how a list of
 * them replaces what's pending. No native imports, so Node can test it. The app uses it
 * through `reminder-scheduler.ts`.
 */

import { currentPause, habitGapDays, type Ledger } from '@/data/gentle';
import { hasOwnTiny, tinyFor } from '@/data/habits';
import type { Reminder } from '@/data/reminders';
import { lowerFirst, upperFirst } from '@/data/sentence';
import { dayPart } from '@/data/today';
import type { Habit, Pause } from '@/types/habits';
import { toDayKey, type DayKey } from '@/utils/date';

/** After this many quiet days in a row, a habit's reminder goes silent until it's ticked. */
export const QUIET_AFTER_GAP_DAYS = 3;

/** Used as the start of the night only when the user hasn't chosen a bedtime yet. */
// 23:00, not earlier, so the 22:00 "When I get into bed" reminder still has room to arrive.
export const FALLBACK_NIGHT_START = 23 * 60;

/**
 * How many days after today are planned. Habits go quiet long before this; the extra room
 * only matters when a pause has an end date.
 */
export const PLAN_DAYS_AHEAD = 14;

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
export function secondPerson(text: string): string {
  return text
    .trim()
    .replace(/^(after|when|before) i\b/i, (match) => `${match.slice(0, -1)}I`)
    .replace(/\bI(?:['’]m| am)\b/g, 'you’re')
    .replace(/\bI['’](ll|ve|d)\b/g, 'you’$1')
    .replace(/\bI\b/g, 'you')
    .replace(/\bmyself\b/gi, 'yourself')
    .replace(/\bmy\b/gi, 'your');
}

/**
 * The reminder text for one habit. Names the cue and the action; nothing else. The cue is
 * left out when it belongs to another time of day.
 */
export function reminderBody(habit: Habit, tiny: boolean, withCue = true): string {
  const own = tiny && hasOwnTiny(habit);
  const action = secondPerson(lowerFirst((own ? tinyFor(habit) : habit.title).trim())).replace(/[.!?]+$/, '');
  const cue = withCue ? secondPerson(habit.cue ?? '') : '';
  const said = cue ? `${cue}: ${action}.` : `${upperFirst(action)}.`;
  return tiny ? `${said} ${own ? 'The tiny' : 'A smaller'} version counts too.` : said;
}

/** "After you wake up" has no place in an evening reminder. */
function cueFits(habit: Habit, reminder: Reminder): boolean {
  const words = ANCHOR_WORDS[reminder.anchor];
  if (words) return words.test(habit.cue ?? '');
  return dayPart(habit.cue) === (reminder.minutes < 12 * 60 ? 'morning' : 'later');
}

const ANCHOR_WORDS: Record<Reminder['anchor'], RegExp | null> = {
  teeth: /teeth/i,
  bed: /\bbed\b/i,
  dinner: /dinner/i,
  time: null,
};

/** The reminder for the day `offset` days from now, as if nothing more gets ticked. */
function planDay(input: PlanInput, offset: number): ReminderPlan | null {
  const { now, reminder, ledger } = input;
  if (!input.reminderOn) return null;

  // Built from calendar parts, so the clock time stays the same when the clocks change.
  const [year, month, date] = [now.getFullYear(), now.getMonth(), now.getDate() + offset];
  const day = toDayKey(new Date(year, month, date));
  const at = new Date(year, month, date, 0, reminder.minutes);
  const quiet = (minutes: number) => isQuietTime(minutes, input.bedtime, input.wakeTime);
  // The real time is checked too: a time the clocks skip lands an hour later.
  if (quiet(reminder.minutes) || quiet(minutesOf(at))) return null;
  // Hibernation: no reminder on a paused day.
  if (currentPause(input.pauses, day)) return null;

  const anchorWords = ANCHOR_WORDS[reminder.anchor];
  const anchorRank = (habit: Habit) => (anchorWords?.test(habit.cue ?? '') ? 0 : 1);
  const habits = input.habits
    .filter((habit) => !input.reminderOffIds.includes(habit.id))
    .sort((a, b) => anchorRank(a) - anchorRank(b));

  // The log as it will look that morning if nothing is ticked before then.
  const then: Ledger = { ...ledger, pauses: input.pauses, today: day };
  for (const habit of habits) {
    if (ledger.doneOn(day).includes(habit.id) || ledger.tinyOn(day).includes(habit.id)) continue;
    const gap = habitGapDays(then, habit.id, input.startedOn[habit.id]);
    if (gap >= QUIET_AFTER_GAP_DAYS) continue;
    return { at, habitId: habit.id, body: reminderBody(habit, gap >= 1, cueFits(habit, reminder)) };
  }
  return null;
}

function minutesOf(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * The next reminders, soonest first and at most one per calendar day, for someone who
 * doesn't open the app again: each habit's gap grows by a day at a time, so its reminder
 * turns tiny, then goes silent. Pure: the same input always gives the same list, so the
 * Settings preview and the scheduler always agree.
 */
export function planReminders(input: PlanInput, daysAhead = PLAN_DAYS_AHEAD): ReminderPlan[] {
  const plans: ReminderPlan[] = [];
  for (let offset = 0; offset <= daysAhead; offset++) {
    if (offset === 0 && input.sentToday) continue;
    const plan = planDay(input, offset);
    if (plan && plan.at > input.now) plans.push(plan);
  }
  return plans;
}

/** The one next reminder, or null when there should be none. */
export function planReminder(input: PlanInput): ReminderPlan | null {
  return planReminders(input)[0] ?? null;
}

/**
 * Today's reminder once its time has passed, if it would still be right to show it now.
 * Android can deliver a few minutes late, so replanning must not cancel it on the way.
 * Null after a tick, a pause, a settings change or the start of the quiet night.
 */
export function planDueToday(input: PlanInput): ReminderPlan | null {
  if (isQuietTime(minutesOf(input.now), input.bedtime, input.wakeTime)) return null;
  const plan = planDay(input, 0);
  return plan && plan.at <= input.now ? plan : null;
}

// ─── Sent records ────────────────────────────────────────────────────────────────────

/** A reminder handed to the system. Once `at` has passed, it counts as sent. */
export type SentRecord = { day: DayKey; at: number };

/** Past records kept. Only today's matters; the rest is slack for clock changes. */
const KEEP_SENT = 6;

/** Reads saved records of any age, dropping anything unreadable. */
export function readSentRecords(saved: unknown): SentRecord[] {
  return (Array.isArray(saved) ? saved : [saved]).filter(
    (record): record is SentRecord =>
      typeof record?.day === 'string' && typeof record?.at === 'number'
  );
}

/**
 * True when a reminder for `day` was due at or before `now`: that day has had its one.
 * After a time zone change, the day it falls on here counts as well.
 */
function sentOn(records: SentRecord[], day: DayKey, now: number): boolean {
  return records.some(
    (record) => record.at <= now && (record.day === day || toDayKey(new Date(record.at)) === day)
  );
}

/** True when today's reminder has already gone out (it was due earlier today). */
export function wasSentToday(records: SentRecord[], now = new Date()): boolean {
  return sentOn(records, toDayKey(now), now.getTime());
}

// ─── Replacing what's pending ────────────────────────────────────────────────────────

/** The few system calls a sync needs, so tests can stand in for the phone. */
export type ReminderApi = {
  now: () => number;
  isAllowed: () => Promise<boolean>;
  /** Pending notifications. */
  pending: () => Promise<{ id: string; body: string | null }[]>;
  cancel: (id: string) => Promise<void>;
  cancelAll: () => Promise<void>;
  /** Schedules one; an existing one with the same id is replaced. */
  schedule: (id: string, plan: ReminderPlan) => Promise<void>;
  loadSent: () => Promise<SentRecord[]>;
  saveSent: (records: SentRecord[]) => Promise<void>;
};

/** One id per calendar day, so the phone itself can't hold two for the same day. */
export function reminderId(day: DayKey): string {
  return `reminder-${day}`;
}

/** Everything about a list of plans that matters to the phone. */
export function planKey(plans: ReminderPlan[], due: ReminderPlan | null = null): string {
  const one = (plan: ReminderPlan) => `${plan.at.getTime()}|${plan.body}`;
  return [...plans.map(one), due ? `due ${one(due)}` : ''].join('\n');
}

/**
 * Makes the function that replaces all pending reminders with a new list. Syncs run one
 * after another, so two can never mix. A sync that fails halfway is done again in full by
 * the next call, even with the same list. Never rejects.
 */
export function createReminderSync(api: ReminderApi) {
  let queue: Promise<void> = Promise.resolve();
  /** What the phone holds now, or null when that isn't certain. */
  let lastKey: string | null = null;

  async function run(plans: ReminderPlan[], due: ReminderPlan | null) {
    const allowed = await api.isAllowed();
    const key = allowed ? planKey(plans, due) : '';
    if (key === lastKey) return;
    lastKey = null;

    // Leave today's reminder alone while it's still on its way.
    const dueId = allowed && due ? reminderId(toDayKey(due.at)) : null;
    const before = dueId ? await api.pending() : [];
    const keepsDue = before.some((item) => item.id === dueId && item.body === due?.body);
    if (keepsDue) {
      for (const item of before) if (item.id !== dueId) await api.cancel(item.id);
    } else {
      await api.cancelAll();
    }

    // Read the clock after cancelling: anything due by now may have gone out. Later ones
    // were just cancelled, so they never did.
    const now = api.now();
    const sent = (await api.loadSent())
      .filter((record) => record.at <= now)
      .sort((a, b) => a.at - b.at)
      .slice(-KEEP_SENT);

    const next = new Map<DayKey, ReminderPlan>();
    for (const plan of allowed ? plans : []) {
      const day = toDayKey(plan.at);
      if (plan.at.getTime() <= now || next.has(day) || sentOn(sent, day, now)) continue;
      next.set(day, plan);
    }

    // Saved before scheduling: if the app is closed halfway, a day may be skipped but can
    // never get two.
    const records = [...next].map(([day, plan]) => ({ day, at: plan.at.getTime() }));
    await api.saveSent([...sent, ...records]);
    let scheduled = 0;
    try {
      for (const [day, plan] of next) {
        await api.schedule(reminderId(day), plan);
        scheduled += 1;
      }
    } catch (error) {
      await api.saveSent([...sent, ...records.slice(0, scheduled)]);
      throw error;
    }

    // Hard cap: nothing else may be pending, and nothing twice.
    const expected = new Set([...next.keys()].map(reminderId));
    if (keepsDue && dueId) expected.add(dueId);
    for (const item of await api.pending()) {
      if (!expected.delete(item.id)) await api.cancel(item.id);
    }
    lastKey = key;
  }

  return (plans: ReminderPlan[], due: ReminderPlan | null = null): Promise<void> => {
    queue = queue.then(() => run(plans, due)).catch(() => {});
    return queue;
  };
}
