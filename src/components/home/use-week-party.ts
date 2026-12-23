import { useEffect, useState } from 'react';

import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { mondayWeeksAgo, showedUpOn, weekSummary } from '@/data/gentle';
import { toDayKey, type DayKey } from '@/utils/date';
import { softSuccess } from '@/utils/haptics';

/** Long enough to read the line. The small faces are done after about 2 seconds. */
const PARTY = 5000;

/**
 * The week-complete moment: the number of days shown up while it plays, otherwise null.
 * The week is saved as celebrated the moment it starts, so it plays once and never again,
 * even if a tick is undone. A week completed on another screen waits for Home.
 */
export function useWeekParty(focused: boolean): number | null {
  const { ledger, weeklyTarget, restDaysPerWeek, activePause } = useHabits();
  const { celebratedSeals, setCelebratedSeals, showWeekSeals } = usePreferences();
  const [party, setParty] = useState<{ week: DayKey; count: number } | null>(null);

  const monday = mondayWeeksAgo(ledger.today, 0);
  const week = toDayKey(monday);
  const { sealed, count } = weekSummary(ledger, monday, weeklyTarget, restDaysPerWeek);
  // Starting a pause can lower the target. That on its own is a rest, not a celebration.
  const earned = sealed && (!activePause || showedUpOn(ledger, ledger.today));
  const due = focused && showWeekSeals && earned && !celebratedSeals.includes(week);

  if (due && party?.week !== week) setParty({ week, count });

  useEffect(() => {
    if (due) setCelebratedSeals([...celebratedSeals, week]);
  }, [due, celebratedSeals, setCelebratedSeals, week]);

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

  return party?.count ?? null;
}
