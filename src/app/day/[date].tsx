import { router, useLocalSearchParams } from 'expo-router';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { DayChoices } from '@/components/habit/day-choices';
import { habitStart, STATE_WORDS } from '@/components/habit/days';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { BackGlyph, ForwardGlyph } from '@/components/ui/glyphs';
import { IconButton } from '@/components/ui/icon-button';
import { PlainRow } from '@/components/ui/plain-row';
import { SheetContent } from '@/components/ui/sheet-content';
import { Tick } from '@/components/ui/tick';
import { Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { activitySource, describeActivity } from '@/data/activity';
import { habitWeekRow } from '@/data/gentle';
import { useTheme } from '@/hooks/use-theme';
import { formatLongDate, fromDayKey, shiftDay, startOfWeek, toDayKey, type DayKey } from '@/utils/date';
import { closeScreen as close } from '@/utils/close-screen';
import { softTap, tinyTap } from '@/utils/haptics';

/** A real calendar day, not just the right shape ("2026-02-31" isn't one). */
const isDay = (value: string | undefined): value is DayKey =>
  /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && toDayKey(fromDayKey(value as string)) === value;

/**
 * One day, for one habit (`?habit=`) or for all of them. Opened from the days on the habit
 * page. The arrows step a day at a time, from a month before the first day up to today.
 */
export default function DaySheet() {
  const theme = useTheme();
  const { date, habit: habitId } = useLocalSearchParams<{ date: string; habit?: string }>();
  const { library, ledger, startedOn } = useHabits();
  const { today } = ledger;
  // "Close", since "Done" is one of the choices above it.
  const done = <Button label="Close" onPress={close} />;

  if (!isDay(date) || date > today) {
    return (
      <SheetContent
        title={isDay(date) ? formatLongDate(fromDayKey(date)) : 'This day can’t be opened'}
        subtitle={isDay(date) ? 'This day is still ahead.' : 'Your days are all on the habit page.'}
        footer={done}
      />
    );
  }

  const habit = library.find((item) => item.id === habitId);
  const isToday = date === today;
  // Always two lines, so nothing moves while stepping through days.
  const [weekday, rest] = formatLongDate(fromDayKey(date)).split(', ');
  // Far enough back to fill in days from before the app, but not forever.
  const start = habit ? habitStart(ledger, habit.id, startedOn[habit.id]) : (ledger.firstDay ?? today);
  const oldest = shiftDay(start, -31);
  const go = (days: number) => {
    const next = shiftDay(date, days);
    router.setParams({ date: next });
    // The arrow keeps the focus, so the new day is said out loud.
    const state =
      habit &&
      habitWeekRow(ledger, habit, startOfWeek(fromDayKey(next)), startedOn[habit.id]).cells.find(
        (cell) => cell.key === next
      )?.state;
    const words = state ? (STATE_WORDS[state] ?? 'not logged') : null;
    AccessibilityInfo.announceForAccessibility(
      [formatLongDate(fromDayKey(next)), words].filter(Boolean).join(', ')
    );
  };

  return (
    <SheetContent
      title={`${isToday ? 'Today' : weekday},\n${rest}`}
      subtitle={habit?.title}
      footer={
        <View style={styles.footer}>
          <IconButton label="Previous day" soft disabled={date <= oldest} onPress={() => go(-1)}>
            <BackGlyph color={theme.text} size={20} />
          </IconButton>
          <View style={styles.done}>{done}</View>
          <IconButton label="Next day" soft disabled={isToday} onPress={() => go(1)}>
            <ForwardGlyph color={theme.text} size={20} />
          </IconButton>
        </View>
      }>
      {habit ? <DayChoices day={date} habit={habit} /> : <DayHabits day={date} />}
    </SheetContent>
  );
}

/** Every habit that day, each with its tick. Archived ones only show if they were ticked. */
function DayHabits({ day }: { day: DayKey }) {
  const { library, isActive, completedOn, tinyOn, autoDoneOn, toggleHabit, markTiny } = useHabits();
  const done = completedOn(day);
  const tiny = tinyOn(day);
  const auto = autoDoneOn(day);
  const habits = library.filter((habit) => isActive(habit.id) || done.includes(habit.id));

  if (habits.length === 0) {
    return <ThemedText themeColor="textSecondary">No habits yet. Add one from Home.</ThemedText>;
  }
  return (
    <View>
      {habits.map((habit) => {
        const state = tiny.includes(habit.id) ? 'tiny' : done.includes(habit.id) ? 'done' : 'open';
        const activity = state === 'tiny' ? undefined : auto[habit.id];
        return (
          <PlainRow
            key={habit.id}
            title={habit.title}
            detail={
              activity ? `${describeActivity(activity)}. ${activitySource(activity)}` : habit.cue
            }
            trailing={
              <Tick
                title={habit.title}
                state={state}
                auto={!!activity}
                onPress={() => {
                  const { kind } = toggleHabit(day, habit.id);
                  if (kind === 'tiny') tinyTap();
                  else if (kind) softTap();
                }}
                onTiny={() => {
                  if (markTiny(day, habit.id).logged) tinyTap();
                }}
              />
            }
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  done: {
    flex: 1,
  },
});
