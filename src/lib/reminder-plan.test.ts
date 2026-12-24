/// <reference types="node" />
// Run with `npm test`. The time zone is set before any date is made, so the clock-change
// tests mean the same thing on every computer.
import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import type { Ledger } from '@/data/gentle';
import {
  createReminderSync,
  planDueToday,
  planReminder,
  planReminders,
  reminderBody,
  readSentRecords,
  reminderId,
  wasSentToday,
  type PlanInput,
  type ReminderPlan,
  type SentRecord,
} from '@/lib/reminder-plan';
import type { Habit, HabitLog, Pause } from '@/types/habits';
import { toDayKey } from '@/utils/date';

const ZONE = 'America/New_York';
process.env.TZ = ZONE;
beforeEach(() => {
  process.env.TZ = ZONE;
});

const icon = { ios: 'star', android: 'star', web: 'star' } as const;
const habit = (id: string, cue: string): Habit => ({
  id,
  title: `Do ${id}`,
  detail: '',
  icon,
  cue,
  tinyAction: `Tiny ${id}`,
});
const teeth = habit('teeth', 'After I brush my teeth');
const lunch = habit('lunch', 'After lunch');

type Setup = Partial<Omit<PlanInput, 'ledger'>> & { done?: HabitLog; tiny?: HabitLog };

/** 21:30 reminder, wake 7:00, no bedtime, noon on Wednesday 2026-01-14. */
function input({ done = {}, tiny = {}, ...patch }: Setup = {}): PlanInput {
  const now = patch.now ?? new Date(2026, 0, 14, 12);
  const habits = patch.habits ?? [teeth];
  const pauses = patch.pauses ?? [];
  const ledger: Ledger = {
    habits,
    doneOn: (day) => done[day] ?? [],
    tinyOn: (day) => tiny[day] ?? [],
    repaired: [],
    pauses,
    today: toDayKey(now),
  };
  return {
    now,
    reminderOn: true,
    reminder: { anchor: 'teeth', minutes: 21 * 60 + 30 },
    bedtime: null,
    wakeTime: 7 * 60,
    habits,
    startedOn: {},
    reminderOffIds: [],
    pauses,
    ledger,
    ...patch,
  };
}

const days = (plans: ReminderPlan[]) => plans.map((plan) => toDayKey(plan.at).slice(5));
const isTiny = (plans: ReminderPlan[]) => plans.map((plan) => plan.body.includes('version counts too'));

describe('reminderBody', () => {
  const body = (title: string, cue: string, tinyAction?: string, tiny = false, withCue = true) =>
    reminderBody({ ...teeth, title, cue, tinyAction }, tiny, withCue);
  test('talks to the person, and keeps names as they are', () => {
    assert.equal(body('Make my bed', 'After I wake up'), 'After you wake up: make your bed.');
    assert.equal(body('Read', 'When I’m in the library'), 'When you’re in the library: read.');
    assert.equal(body('TikTok-free hour', 'after dinner'), 'after dinner: TikTok-free hour.');
    assert.equal(body('Make my bed', 'After I wake up', '', false, false), 'Make your bed.');
  });
  test('a habit without its own tiny version says a smaller one counts', () => {
    assert.equal(body('Journal', 'After dinner', '', true), 'After dinner: journal. A smaller version counts too.');
    assert.equal(body('Journal', 'After dinner', 'Journal', true), 'After dinner: journal. A smaller version counts too.');
  });
  test('a cue from another time of day is left out', () => {
    const wake = habit('wake', 'After I wake up');
    const now = new Date(2026, 0, 14, 7, 30);
    const at = (reminder: PlanInput['reminder']) =>
      planReminders(input({ habits: [wake], reminder, now, startedOn: { wake: '2026-01-14' } }))[0].body;
    assert.equal(at({ anchor: 'teeth', minutes: 21 * 60 + 30 }), 'Do wake.');
    assert.equal(at({ anchor: 'time', minutes: 20 * 60 }), 'Do wake.');
    assert.equal(at({ anchor: 'time', minutes: 8 * 60 }), 'After you wake up: do wake.');
  });
});

const yesterday: HabitLog = { '2026-01-13': ['teeth'] };

describe('planReminders', () => {
  test('an unopened app gets three more reminders, then silence', () => {
    const plans = planReminders(input({ done: yesterday }));
    assert.deepEqual(days(plans), ['01-14', '01-15', '01-16']);
    assert.deepEqual(isTiny(plans), [false, true, true]);
    assert.equal(plans[0].body, 'After you brush your teeth: do teeth.');
    assert.equal(plans[1].body, 'After you brush your teeth: tiny teeth. The tiny version counts too.');
  });

  test('a habit ticked today (full or tiny) starts from 0 tomorrow', () => {
    for (const log of ['done', 'tiny'] as const) {
      const plans = planReminders(input({ [log]: { '2026-01-14': ['teeth'] } }));
      assert.deepEqual(days(plans), ['01-15', '01-16', '01-17']);
      assert.deepEqual(isTiny(plans), [false, true, true]);
    }
  });

  test('silent after 3 quiet days until ticked again', () => {
    assert.deepEqual(planReminders(input({ done: { '2026-01-10': ['teeth'] } })), []);
    assert.deepEqual(days(planReminders(input({ done: { '2026-01-11': ['teeth'] } }))), ['01-14']);
  });

  test('another habit with a smaller gap takes over', () => {
    const plans = planReminders(
      input({
        habits: [lunch, teeth],
        done: { '2026-01-11': ['teeth'], '2026-01-13': ['lunch'] },
      })
    );
    assert.deepEqual(days(plans), ['01-14', '01-15', '01-16']);
    assert.deepEqual(plans.map((plan) => plan.habitId), ['teeth', 'lunch', 'lunch']);
  });

  test('a habit started today counts from its first day', () => {
    const plans = planReminders(input({ startedOn: { teeth: '2026-01-14' } }));
    assert.deepEqual(days(plans), ['01-14', '01-15', '01-16']);
  });

  test('never more than one per calendar day, always in the future', () => {
    const now = new Date(2026, 0, 14, 21, 30);
    const plans = planReminders(input({ now, habits: [teeth, lunch], done: yesterday }));
    assert.equal(new Set(days(plans)).size, plans.length);
    assert.ok(plans.every((plan) => plan.at > now));
    assert.equal(days(plans)[0], '01-15');
  });

  test('skips today when its reminder already went out', () => {
    assert.deepEqual(days(planReminders(input({ done: yesterday, sentToday: true }))), [
      '01-15',
      '01-16',
    ]);
  });

  test('nothing in the quiet night, including a bedtime after midnight', () => {
    const count = (minutes: number, bedtime: number | null) =>
      planReminders(
        input({ done: yesterday, bedtime, reminder: { anchor: 'time', minutes } })
      ).length;
    assert.equal(count(22 * 60 + 59, null), 3);
    assert.equal(count(23 * 60, null), 0);
    assert.equal(count(21 * 60 + 30, 21 * 60), 0);
    assert.equal(count(23 * 60 + 50, 30), 3);
    assert.equal(count(30, 30), 0);
    assert.equal(count(6 * 60 + 59, 30), 0);
    assert.equal(count(7 * 60, 30), 2); // 7:00 has passed today
  });

  test('an open pause means none; one with an end resumes the day after', () => {
    const pause = (end?: string): Pause[] => [{ id: 'p', start: '2026-01-14', end }];
    assert.deepEqual(planReminders(input({ done: yesterday, pauses: pause() })), []);
    const plans = planReminders(input({ done: yesterday, pauses: pause('2026-01-16') }));
    assert.deepEqual(days(plans), ['01-17', '01-18', '01-19']);
    // Woken on the day it started: pauses nothing.
    assert.equal(planReminders(input({ done: yesterday, pauses: pause('2026-01-13') })).length, 3);
  });

  test('off, no habits, or every habit switched off: none', () => {
    assert.deepEqual(planReminders(input({ done: yesterday, reminderOn: false })), []);
    assert.deepEqual(planReminders(input({ habits: [] })), []);
    assert.deepEqual(planReminders(input({ done: yesterday, reminderOffIds: ['teeth'] })), []);
  });

  test('planReminder is the first of the list, or null', () => {
    const some = input({ done: yesterday });
    assert.deepEqual(planReminder(some), planReminders(some)[0]);
    assert.equal(planReminder(input({ habits: [] })), null);
  });

  test('keeps the same clock time when the clocks change', () => {
    for (const now of [new Date(2026, 2, 7, 12), new Date(2026, 9, 31, 12)]) {
      const plans = planReminders(input({ now, startedOn: { teeth: toDayKey(now) } }));
      assert.equal(plans.length, 3);
      assert.equal(new Set(days(plans)).size, 3);
      for (const { at } of plans) assert.deepEqual([at.getHours(), at.getMinutes()], [21, 30]);
    }
  });

  test('a midnight that the clocks skip does not move the reminder', () => {
    process.env.TZ = 'Africa/Cairo'; // 2026-04-24 starts at 01:00
    const now = new Date(2026, 3, 23, 12);
    const plans = planReminders(input({ now, startedOn: { teeth: '2026-04-23' } }));
    assert.deepEqual(days(plans), ['04-23', '04-24', '04-25']);
    assert.ok(plans.every(({ at }) => at.getHours() === 21 && at.getMinutes() === 30));
  });

  test('a skipped clock time that lands in the night is left out', () => {
    // 2:30 on March 8 becomes 3:30, inside a 3:00 to 10:00 night.
    const plans = planReminders(
      input({
        now: new Date(2026, 2, 7, 12),
        startedOn: { teeth: '2026-03-07' },
        reminder: { anchor: 'time', minutes: 150 },
        bedtime: 180,
        wakeTime: 600,
      })
    );
    assert.deepEqual(days(plans), ['03-09']);
  });
});

describe('planDueToday', () => {
  const late = new Date(2026, 0, 14, 21, 40);
  test("is today's reminder once its time has passed", () => {
    assert.equal(planDueToday(input({ done: yesterday })), null);
    assert.equal(planDueToday(input({ now: late, done: yesterday, sentToday: true }))?.habitId, 'teeth');
  });
  test('is gone after a tick, a pause, switching off, or once the night starts', () => {
    const gone = (patch: Setup) => assert.equal(planDueToday(input({ now: late, ...patch })), null);
    gone({ done: { '2026-01-14': ['teeth'] } });
    gone({ done: yesterday, pauses: [{ id: 'p', start: '2026-01-14' }] });
    gone({ done: yesterday, reminderOn: false });
    gone({ done: yesterday, bedtime: 21 * 60 + 35 });
  });
});

describe('sent records', () => {
  test('old and broken saves still load', () => {
    const old = { day: '2026-01-13', at: 5 };
    assert.deepEqual(readSentRecords([old]), [old]);
    assert.deepEqual(readSentRecords(old), [old]);
    assert.deepEqual(readSentRecords(null), []);
    assert.deepEqual(readSentRecords([null, 'x', { day: 1 }, old]), [old]);
  });

  test('a planned day only counts as sent once its time has passed', () => {
    const at = new Date(2026, 0, 14, 21, 30);
    const records = [{ day: '2026-01-14', at: at.getTime() }];
    assert.equal(wasSentToday(records, new Date(2026, 0, 14, 21, 29)), false);
    assert.equal(wasSentToday(records, at), true);
    assert.equal(wasSentToday(records, new Date(2026, 0, 15, 12)), false);
  });

  test('counts after flying to another time zone', () => {
    const records = [{ day: '2026-01-14', at: new Date(2026, 0, 14, 21, 30).getTime() }];
    process.env.TZ = 'Europe/London'; // there it went out at 2:30 on the 15th
    assert.equal(wasSentToday(records, new Date(2026, 0, 15, 12)), true);
    process.env.TZ = 'Pacific/Honolulu'; // there it's still the 14th
    assert.equal(wasSentToday(records, new Date(2026, 0, 14, 22)), true);
  });
});

/** A phone that keeps pending notifications and delivers them as its clock moves. */
function fakePhone(start = new Date(2026, 0, 14, 12)) {
  const phone = {
    time: start.getTime(),
    allowed: true,
    pending: [] as { id: string; body: string | null; at: number }[],
    delivered: [] as string[],
    saved: [] as SentRecord[],
    calls: 0,
    /** Set to make the nth schedule call from now fail. */
    failIn: 0,
    failCancel: false,
    moveTo(date: Date, late = false) {
      phone.time = date.getTime();
      if (late) return;
      for (const item of phone.pending.filter((one) => one.at <= phone.time)) {
        phone.delivered.push(toDayKey(new Date(item.at)));
      }
      phone.pending = phone.pending.filter((one) => one.at > phone.time);
    },
    days: () => phone.pending.map((item) => toDayKey(new Date(item.at)).slice(5)),
  };
  const slow = () => new Promise<void>((resolve) => setImmediate(resolve));
  const sync = createReminderSync({
    now: () => phone.time,
    isAllowed: async () => phone.allowed,
    pending: async () => {
      await slow();
      return phone.pending.map(({ id, body }) => ({ id, body }));
    },
    cancel: async (id) => {
      await slow();
      phone.calls += 1;
      const index = phone.pending.findIndex((item) => item.id === id);
      if (index >= 0) phone.pending.splice(index, 1);
    },
    cancelAll: async () => {
      await slow();
      phone.calls += 1;
      if (phone.failCancel) throw new Error('cancel failed');
      phone.pending = [];
    },
    schedule: async (id, plan) => {
      await slow();
      phone.calls += 1;
      if (phone.failIn > 0 && --phone.failIn === 0) throw new Error('schedule failed');
      phone.pending = phone.pending.filter((item) => item.id !== id);
      phone.pending.push({ id, body: plan.body, at: plan.at.getTime() });
    },
    loadSent: async () => phone.saved,
    saveSent: async (records) => {
      phone.saved = records;
    },
  });
  return { phone, sync };
}

describe('createReminderSync', () => {
  const base = () => planReminders(input({ done: yesterday }));

  test('schedules the whole list; repeating it does nothing', async () => {
    const { phone, sync } = fakePhone();
    await sync(base());
    assert.deepEqual(phone.days(), ['01-14', '01-15', '01-16']);
    const calls = phone.calls;
    await sync(base());
    assert.equal(phone.calls, calls);
  });

  test('replaces every pending one after a tick, and clears them when off', async () => {
    const { phone, sync } = fakePhone();
    phone.pending.push({ id: 'from-an-old-version', body: 'x', at: phone.time + 1e6 });
    await sync(base());
    assert.equal(phone.pending.length, 3);
    await sync(planReminders(input({ done: { '2026-01-14': ['teeth'] } })));
    assert.deepEqual(phone.days(), ['01-15', '01-16', '01-17']);
    await sync([]);
    assert.deepEqual(phone.pending, []);
    assert.deepEqual(phone.saved, []);
  });

  test('losing permission clears them; getting it back brings them back', async () => {
    const { phone, sync } = fakePhone();
    await sync(base());
    phone.allowed = false;
    await sync(base());
    assert.deepEqual(phone.pending, []);
    assert.deepEqual(phone.saved, []);
    phone.allowed = true;
    await sync(base());
    assert.equal(phone.pending.length, 3);
  });

  test('syncs at the same time never mix: the last one wins', async () => {
    const { phone, sync } = fakePhone();
    const last = planReminders(input({ done: { '2026-01-14': ['teeth'] } }));
    await Promise.all([sync(base()), sync([]), sync(base()), sync(last)]);
    assert.deepEqual(phone.days(), ['01-15', '01-16', '01-17']);
  });

  test('a day that had its reminder never gets a second one', async () => {
    const { phone, sync } = fakePhone();
    await sync(base());
    phone.moveTo(new Date(2026, 0, 14, 21, 45));
    const later = { anchor: 'time', minutes: 22 * 60 } as const;
    // The planner hasn't heard yet that today's went out; the scheduler still refuses.
    const now = new Date(phone.time);
    await sync(planReminders(input({ now, done: yesterday, reminder: later })));
    assert.deepEqual(phone.days(), ['01-15', '01-16']);
    assert.deepEqual(phone.delivered, ['2026-01-14']);
  });

  test('a replaced plan never counts as sent', async () => {
    const { phone, sync } = fakePhone();
    await sync(base());
    await sync([]);
    phone.moveTo(new Date(2026, 0, 14, 21, 45));
    const now = new Date(phone.time);
    const later = { anchor: 'time', minutes: 22 * 60 } as const;
    await sync(planReminders(input({ now, done: yesterday, reminder: later })));
    assert.equal(phone.days()[0], '01-14');
  });

  test('two plans for one day become one', async () => {
    const { phone, sync } = fakePhone();
    const [first] = base();
    await sync([first, { ...first, at: new Date(first.at.getTime() + 60_000), body: 'Other.' }]);
    assert.equal(phone.pending.length, 1);
    assert.equal(phone.pending[0].body, first.body);
  });

  test('anything extra that turns up is cancelled', async () => {
    const { phone, sync } = fakePhone();
    const done = sync(base());
    const extra = { id: 'extra', body: 'x', at: phone.time + 1e6 };
    while (phone.pending.length < 2) await new Promise((resolve) => setImmediate(resolve));
    phone.pending.push(extra);
    await done;
    assert.deepEqual(phone.pending.map((item) => item.id).sort(), [
      reminderId('2026-01-14'),
      reminderId('2026-01-15'),
      reminderId('2026-01-16'),
    ]);
  });

  test('a failed schedule keeps true records and is retried with the same list', async () => {
    const { phone, sync } = fakePhone();
    phone.failIn = 2;
    await sync(base());
    assert.deepEqual(phone.days(), ['01-14']);
    assert.deepEqual(phone.saved.map((record) => record.day), ['2026-01-14']);
    await sync(base());
    assert.deepEqual(phone.days(), ['01-14', '01-15', '01-16']);
  });

  test('a failed cancel changes nothing and is retried', async () => {
    const { phone, sync } = fakePhone();
    await sync(base());
    phone.failCancel = true;
    await sync([]);
    assert.equal(phone.pending.length, 3);
    assert.equal(phone.saved.length, 3);
    phone.failCancel = false;
    await sync([]);
    assert.equal(phone.pending.length, 0);
  });

  test('old records are trimmed', async () => {
    const { phone, sync } = fakePhone();
    phone.saved = Array.from({ length: 30 }, (_, index) => {
      const at = new Date(2025, 11, index + 1, 21, 30);
      return { day: toDayKey(at), at: at.getTime() };
    });
    await sync(base());
    assert.equal(phone.saved.length, 6 + 3);
    assert.equal(phone.saved[5].day, '2025-12-30');
  });

  test("today's late reminder survives a replan, but not a tick", async () => {
    const { phone, sync } = fakePhone();
    await sync(base());
    phone.moveTo(new Date(2026, 0, 14, 21, 32), true);
    const now = new Date(phone.time);
    const waiting = input({ now, done: yesterday, sentToday: true });
    await sync(planReminders(waiting), planDueToday(waiting));
    assert.deepEqual(phone.days().sort(), ['01-14', '01-15', '01-16']);
    const ticked = input({ now, done: { '2026-01-14': ['teeth'] }, sentToday: true });
    await sync(planReminders(ticked), planDueToday(ticked));
    assert.deepEqual(phone.days(), ['01-15', '01-16', '01-17']);
  });

  test('left alone for a month: three reminders, one a day', async () => {
    const { phone, sync } = fakePhone();
    await sync(base());
    phone.moveTo(new Date(2026, 1, 14, 12));
    assert.deepEqual(phone.delivered, ['2026-01-14', '2026-01-15', '2026-01-16']);
  });
});
