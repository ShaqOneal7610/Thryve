/**
 * Placeholder history for screenshots and development: 3 habits and about 10 weeks.
 *
 * Includes sealed weeks (rest days filling the gaps), tiny days, a full Hibernation week
 * (exams), a few quiet stretches followed by comebacks, and some low check-ins (but not
 * enough to bring up the support card). Yesterday stays quiet and today has one tick, so
 * Home opens on a Comeback Hug.
 *
 * Load it from Settings > Your rules > Developer, or it loads by itself on a first launch
 * in development (see `SEED_ON_FIRST_LAUNCH`).
 */

import { buildPlaceholderActivity, movementActivity } from '@/data/activity';
import { defaultHabitIds } from '@/data/habits';
import { isComebackDay, showedUpOn, type Ledger } from '@/data/gentle';
import type { ActivityLog, CheckIn, HabitLog, HabitsSnapshot, Mood, Pause } from '@/types/habits';
import { addDays, startOfDay, startOfWeek, toDayKey, type DayKey } from '@/utils/date';

/** Dev builds start from the seed so every screen has something to show. */
export const SEED_ON_FIRST_LAUNCH = __DEV__;

const [BREATHING, WALK, PHONE] = defaultHabitIds;

/**
 * One string per habit per week, Monday first: d = done, t = tiny, . = nothing.
 * Oldest week first; the last entry is last week.
 */
const WEEKS: { breathing: string; walk: string; phone: string; note?: string }[] = [
  { breathing: 'd.d.d..', walk: '..d.d..', phone: 'd...d..' },
  { breathing: 'dd.d.d.', walk: 'd..d...', phone: '.d.d.d.' },
  { breathing: 'dddd.d.', walk: 'd.dd.d.', phone: 'ddd.dd.', note: 'sealed' },
  { breathing: 'dd.dd.d', walk: 'd..d..d', phone: '.d.d..d', note: 'sealed with two rest days' },
  { breathing: 'd....dd', walk: 'd.....d', phone: '.....d.', note: 'quiet, then a comeback' },
  { breathing: 'd...dd.', walk: '....d..', phone: 'd....t.', note: 'comeback on Friday' },
  { breathing: 'dtd.dd.', walk: 't.dd.d.', phone: 'dd.td..', note: 'sealed, with tiny days' },
  { breathing: '.......', walk: '.......', phone: '.......', note: 'hibernation: exams' },
  { breathing: 'dddtdd.', walk: 'd.ddd..', phone: 'dd.dd..', note: 'sealed' },
];

/** Two weeks ago, so the grid's Week view shows a sealed week, Hibernation and rest days together. */
const HIBERNATION_WEEK = 7;

/** Placeholder check-ins: a mix, with a few low days but never 10 of the last 14. */
const MOODS: Mood[] = ['good', 'okay', 'low', 'good', 'great', 'mixed', 'okay', 'good', 'low', 'okay'];

export type Seed = { snapshot: HabitsSnapshot; activity: ActivityLog };

export function buildSeed(now = new Date()): Seed {
  const today = startOfDay(now);
  const todayKey = toDayKey(today);
  const firstMonday = addDays(startOfWeek(today), -7 * WEEKS.length);
  const yesterday = toDayKey(addDays(today, -1));

  const full: HabitLog = {};
  const tinyLog: HabitLog = {};
  const add = (log: HabitLog, day: DayKey, id: string) => {
    log[day] = [...(log[day] ?? []), id];
  };

  WEEKS.forEach((week, weekIndex) => {
    for (let index = 0; index < 7; index++) {
      const day = toDayKey(addDays(firstMonday, weekIndex * 7 + index));
      if (day >= todayKey || day === yesterday) continue;
      for (const [id, pattern] of [
        [BREATHING, week.breathing],
        [WALK, week.walk],
        [PHONE, week.phone],
      ] as const) {
        if (pattern[index] === 'd') add(full, day, id);
        if (pattern[index] === 't') add(tinyLog, day, id);
      }
    }
  });

  // This week, before yesterday: a steady start.
  for (let date = startOfWeek(today); toDayKey(date) < yesterday; date = addDays(date, 1)) {
    add(full, toDayKey(date), BREATHING);
    add(full, toDayKey(date), PHONE);
  }
  // Today: one tick so far (the walk fills itself in from today's placeholder steps).
  add(full, todayKey, BREATHING);

  const hibernationStart = addDays(firstMonday, HIBERNATION_WEEK * 7);
  const pauses: Pause[] = [
    {
      id: 'seed-exams',
      start: toDayKey(hibernationStart),
      end: toDayKey(addDays(hibernationStart, 6)),
    },
  ];

  // The walk fills itself in from activity, so the hand-ticked log leaves it out.
  const activity = buildPlaceholderActivity(full, today);
  const manualLog: HabitLog = {};
  for (const [day, ids] of Object.entries(full)) {
    const manual = ids.filter((id) => id !== WALK);
    if (manual.length) manualLog[day] = manual;
  }

  const checkIns: CheckIn[] = [];
  for (let back = 30; back >= 1; back -= 2) {
    const day = toDayKey(addDays(today, -back));
    checkIns.push({
      id: `seed-c${back}`,
      day,
      minutes: (back % 3 === 0 ? 20 : 8) * 60 + 30,
      mood: MOODS[back % MOODS.length],
      words: [],
    });
  }
  checkIns.push({ id: 'seed-today', day: todayKey, minutes: 8 * 60 + 40, mood: 'good', words: ['Calm'] });

  // Work out the counts that only ever grow, oldest day first.
  const ledger: Ledger = {
    habits: [],
    doneOn: (day) => [...(manualLog[day] ?? []), ...(movementActivity(activity[day]) ? [WALK] : [])],
    tinyOn: (day) => tinyLog[day] ?? [],
    repaired: [],
    pauses,
    today: todayKey,
  };
  const showedUpDays: DayKey[] = [];
  const comebackDays: DayKey[] = [];
  for (let date = firstMonday; date <= today; date = addDays(date, 1)) {
    const day = toDayKey(date);
    if (!showedUpOn(ledger, day)) continue;
    if (isComebackDay(ledger, showedUpDays, day)) comebackDays.push(day);
    showedUpDays.push(day);
  }

  const started = toDayKey(firstMonday);
  return {
    activity,
    snapshot: {
      activeIds: [...defaultHabitIds],
      customHabits: [],
      manualLog,
      tinyLog,
      repaired: [],
      checkIns,
      goEasyDays: [],
      pauses,
      showedUpDays,
      comebackDays,
      startedOn: Object.fromEntries(defaultHabitIds.map((id) => [id, started])),
    },
  };
}

/** A clean start: no history, the default habits, today's placeholder steps only. */
export function buildEmpty(now = new Date()): Seed {
  const todayKey = toDayKey(startOfDay(now));
  return {
    activity: {},
    snapshot: {
      activeIds: [...defaultHabitIds],
      customHabits: [],
      manualLog: {},
      tinyLog: {},
      repaired: [],
      checkIns: [],
      goEasyDays: [],
      pauses: [],
      showedUpDays: [],
      comebackDays: [],
      startedOn: Object.fromEntries(defaultHabitIds.map((id) => [id, todayKey])),
    },
  };
}
