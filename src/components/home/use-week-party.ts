import { useEffect, useState } from 'react';

import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { DEFAULT_WEEKLY_TARGET, targetFor } from '@/data/habits';
import { mondayWeeksAgo, showedUpOn, weekSummary } from '@/data/gentle';
import { targetOn } from '@/data/history';
import { toDayKey, type DayKey } from '@/utils/date';
import { softSuccess } from '@/utils/haptics';

/** Long enough to read the line. The small faces are done after about 2 seconds. */
const PARTY = 5000;

/** Five days, or fewer when every habit has a smaller goal than that. */
const goalFrom = (targets: number[]) =>
  Math.min(DEFAULT_WEEKLY_TARGET, targets.length ? Math.max(...targets) : DEFAULT_WEEKLY_TARGET);

export type WeekParty = { week: DayKey; count: number; last: boolean };

/**
 * The week-complete moment while it plays, otherwise null. The week is saved as celebrated
 * the moment it starts, so it plays once and never again, even if a tick is undone. A week
 * completed on another screen waits for Home, into the week after if need be.
 */
export function useWeekParty(focused: boolean): WeekParty | null {
  const { ledger, habits, habitsInWeek, restDaysPerWeek, activePause } = useHabits();
  const { celebratedSeals, setCelebratedSeals, showWeekSeals } = usePreferences();
  const [party, setParty] = useState<WeekParty | null>(null);

  const monday = mondayWeeksAgo(ledger.today, 0);
  const week = toDayKey(monday);
  const goal = goalFrom(habits.map(targetFor));
  const { sealed, count } = weekSummary(ledger, monday, goal, restDaysPerWeek);
  // Starting a pause can lower the target. That on its own is a rest, not a celebration.
  const earned = sealed && (!activePause || showedUpOn(ledger, ledger.today));
  const before = mondayWeeksAgo(ledger.today, 1);
  const weekBefore = toDayKey(before);
  // Judged by the habits and goals it had then, and not eased by a pause that is still on.
  const lastGoal = goalFrom(
    habitsInWeek(before).map((habit) => targetOn(habit, ledger.targetHistory, weekBefore).weeklyTarget)
  );
  const ended = ledger.pauses.filter((pause) => pause.id !== activePause?.id);
  const lastWeek = weekSummary({ ...ledger, pauses: ended }, before, lastGoal, restDaysPerWeek);

  const open = focused && showWeekSeals;
  const thisDue = open && earned && !celebratedSeals.includes(week);
  const lastDue = open && lastWeek.sealed && !celebratedSeals.includes(weekBefore);

  if (thisDue && party?.week !== week) setParty({ week, count, last: false });
  else if (!thisDue && lastDue && !party) setParty({ week: weekBefore, count: lastWeek.count, last: true });

  // One moment covers both, if both are waiting.
  useEffect(() => {
    if (!thisDue && !lastDue) return;
    setCelebratedSeals([
      ...celebratedSeals,
      ...(lastDue ? [weekBefore] : []),
      ...(thisDue ? [week] : []),
    ]);
  }, [thisDue, lastDue, celebratedSeals, setCelebratedSeals, week, weekBefore]);

  useEffect(() => {
    if (!party) return;
    // Just after the tick's own tap, as the faces slide out.
    const tap = setTimeout(softSuccess, 300);
    const end = setTimeout(() => setParty(null), PARTY);
    return () => {
      clearTimeout(tap);
      clearTimeout(end);
    };
  }, [party]);

  return party;
}
