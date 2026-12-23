import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { DaysShowedUpCard } from '@/components/grid/days-showed-up-card';
import { WeekBlock } from '@/components/grid/week-block';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences, type GridExtra } from '@/context/preferences';
import { habitWeekRow, isPausedDay, weekSummary, type WeekSummary } from '@/data/gentle';
import { HISTORY_DAYS } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';
import { readableOn } from '@/utils/color';
import {
  addDays,
  formatLongDate,
  fromDayKey,
  startOfDay,
  startOfWeek,
  toDayKey,
} from '@/utils/date';
import { softSuccess } from '@/utils/haptics';

type Range = 'week' | 'month' | 'year';

const RANGES: { value: Range; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** How many weeks the Week view shows: this week and the three before it. Finite on purpose. */
const WEEK_BLOCKS = 4;

/** New users get a simple grid (Week view only) for this many days after setup. */
const SIMPLE_DAYS = 14;

/** Each grid extra gets one short line, shown once, the first time it happens. */
const EXTRA_INTROS: Record<GridExtra, { icon: IconName; text: string }> = {
  rest: {
    icon: { ios: 'moon', android: 'bedtime', web: 'bedtime' },
    text: 'Rest days count. Nothing is lost.',
  },
  seal: {
    icon: { ios: 'checkmark.seal', android: 'verified', web: 'verified' },
    text: 'A week that meets its target gets a seal.',
  },
  snow: {
    icon: { ios: 'snowflake', android: 'ac_unit', web: 'ac_unit' },
    text: 'Snow marks paused days. They’re left out of your target.',
  },
};

/** The first day of the simple grid, while it lasts; null once it's over (or for older installs). */
function useSimpleSince(today: Date): Date | null {
  const { firstUsedOn } = usePreferences();
  if (!firstUsedOn) return null;
  const start = fromDayKey(firstUsedOn);
  return today < addDays(start, SIMPLE_DAYS) ? start : null;
}

function openDay(date: Date) {
  router.push({ pathname: '/day/[date]', params: { date: toDayKey(date) } });
}

/**
 * Habit history with a Week / Month / Year switch, opening on Week. Week shows the last
 * four weeks as blocks, one row per habit, with sealed weeks stitched closed. Month and
 * Year show every day and the "Days you showed up" count, which never goes down.
 *
 * For the first two weeks after setup it stays simple: Week view only, just the weeks
 * since the start, and no switch. Rest days, seals and snow appear only once they happen.
 */
export function HabitCalendar() {
  const [range, setRange] = useState<Range>('week');
  const [width, setWidth] = useState(0);
  const today = startOfDay(new Date());
  const simpleSince = useSimpleSince(today);

  if (simpleSince || range === 'week') {
    return (
      <View style={styles.container}>
        {simpleSince ? null : (
          <SegmentedControl options={RANGES} value={range} onChange={setRange} />
        )}
        <WeekList today={today} since={simpleSince} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SegmentedControl options={RANGES} value={range} onChange={setRange} />
      <Card>
        <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 ? (
            range === 'month' ? (
              <MonthView today={today} width={width} />
            ) : (
              <YearView today={today} />
            )
          ) : null}
        </View>
        <Footer range={range} today={today} />
      </Card>
      <DaysShowedUpCard />
    </View>
  );
}

/**
 * The four week blocks, newest first. The first time a week shows up sealed, its stitches
 * draw in once with one soft haptic; after that it stays still.
 */
function WeekList({ today, since }: { today: Date; since: Date | null }) {
  const { ledger, weeklyTarget, restDaysPerWeek } = useHabits();
  const { showWeekSeals, celebratedSeals, setCelebratedSeals } = usePreferences();
  const thisMonday = startOfWeek(today);
  const firstMonday = since ? startOfWeek(since) : null;
  const weeks = Array.from({ length: WEEK_BLOCKS }, (_, index) =>
    weekSummary(ledger, addDays(thisMonday, -7 * index), weeklyTarget, restDaysPerWeek)
  ).filter((week) => !firstMonday || week.monday >= firstMonday);

  const fresh = showWeekSeals
    ? weeks
        .filter((week) => week.sealed)
        .map((week) => toDayKey(week.monday))
        .filter((key) => !celebratedSeals.includes(key))
    : [];
  const freshKey = fresh.join(',');
  // Weeks stitched in during this visit keep animating after they're saved as celebrated.
  const [stitching, setStitching] = useState<string[]>([]);
  const unseen = fresh.filter((key) => !stitching.includes(key));
  if (unseen.length) setStitching([...stitching, ...unseen]);

  useEffect(() => {
    if (!freshKey) return;
    setCelebratedSeals([...celebratedSeals, ...freshKey.split(',')]);
    softSuccess();
  }, [freshKey, celebratedSeals, setCelebratedSeals]);

  return (
    <View style={styles.weeks}>
      <ExtraIntros weeks={weeks} />
      {weeks.map((week) => {
        const key = toDayKey(week.monday);
        return (
          <WeekBlock
            key={key}
            week={week}
            stitchIn={fresh.includes(key) || stitching.includes(key)}
          />
        );
      })}
    </View>
  );
}

/**
 * One short line for each grid extra the first time it appears (rest day, sealed week,
 * snow), for people who started with the quiz. Each line shows during that one visit only.
 */
function ExtraIntros({ weeks }: { weeks: WeekSummary[] }) {
  const { habitsInWeek, ledger, startedOn } = useHabits();
  const { firstUsedOn, seenExtras, setSeenExtras, showWeekSeals } = usePreferences();
  // What had been introduced when this visit started: lines shown now stay for the visit.
  const [seenBefore] = useState(seenExtras);

  const present = new Set<GridExtra>();
  for (const week of weeks) {
    if (showWeekSeals && week.sealed) present.add('seal');
    for (const habit of habitsInWeek(week.monday)) {
      const row = habitWeekRow(ledger, habit, week.monday, startedOn[habit.id]);
      if (row.cells.some((cell) => cell.state === 'rest')) present.add('rest');
      if (row.cells.some((cell) => cell.state === 'paused')) present.add('snow');
    }
  }
  const order: GridExtra[] = ['rest', 'seal', 'snow'];
  const appeared = firstUsedOn ? order.filter((extra) => present.has(extra)) : [];
  const fresh = appeared.filter((extra) => !seenExtras.includes(extra));
  const freshKey = fresh.join(',');

  useEffect(() => {
    if (!freshKey) return;
    setSeenExtras([...seenExtras, ...(freshKey.split(',') as GridExtra[])]);
  }, [freshKey, seenExtras, setSeenExtras]);

  const lines = appeared.filter((extra) => !seenBefore.includes(extra));
  if (lines.length === 0) return null;

  return (
    <View style={styles.intros}>
      {lines.map((extra) => (
        <View key={extra} style={styles.intro}>
          <Icon name={EXTRA_INTROS[extra].icon} size={18} color="textSecondary" />
          <ThemedText type="footnote" themeColor="textSecondary" style={styles.introText}>
            {EXTRA_INTROS[extra].text}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

function MonthView({ today, width }: { today: Date; width: number }) {
  const { ledger, weeklyTarget, restDaysPerWeek } = useHabits();
  const gap = Spacing.xs + 2;
  const size = Math.floor((width - gap * 6) / 7);
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const gridStart = startOfWeek(first);
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((((first.getDay() + 6) % 7) + daysInMonth) / 7);

  return (
    <View style={{ gap }}>
      <ThemedText type="subhead" themeColor="textSecondary">
        {today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
      </ThemedText>
      <View style={[styles.row, { gap }]}>
        {WEEKDAYS.map((letter, index) => (
          <ThemedText
            key={index}
            type="caption"
            themeColor="textTertiary"
            style={[styles.centerText, { width: size }]}>
            {letter}
          </ThemedText>
        ))}
      </View>
      {Array.from({ length: weeks }, (_, week) => {
        // The same rest days as the Week view: up to two open past days a week.
        const summary = weekSummary(
          ledger,
          addDays(gridStart, week * 7),
          weeklyTarget,
          restDaysPerWeek
        );
        return (
          <View key={week} style={[styles.row, { gap }]}>
            {Array.from({ length: 7 }, (_, day) => {
              const date = addDays(gridStart, week * 7 + day);
              if (date.getMonth() !== today.getMonth()) {
                return <View key={day} style={{ width: size, height: size }} />;
              }
              return (
                <DayTile
                  key={day}
                  date={date}
                  today={today}
                  size={size}
                  mark={markFor(summary.days[day]?.state)}
                />
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

/** Days that count without a tick get the same mark as in the Week view. */
type DayMark = 'rest' | 'repaired' | null;

const markFor = (state: string | undefined): DayMark =>
  state === 'rest' || state === 'repaired' ? state : null;

const MARKS = {
  rest: {
    icon: { ios: 'moon', android: 'bedtime', web: 'bedtime' },
    color: 'textSecondary',
    label: 'rest day, counts as done',
  },
  repaired: {
    icon: { ios: 'checkmark', android: 'check', web: 'check' },
    color: 'accentText',
    label: 'repaired, counts',
  },
} as const;

/** A labelled, tappable day tile for the week and month views. */
function DayTile({
  date,
  today,
  size,
  mark,
}: {
  date: Date;
  today: Date;
  size: number;
  /** A rest day (moon) or repaired day (check): filled calmly, like the Week view. Counts as done. */
  mark: DayMark;
}) {
  const theme = useTheme();
  const { levelOn, completedOn, habitCountOn, pauses } = useHabits();
  const key = toDayKey(date);
  const isFuture = date > today;
  const isToday = key === toDayKey(today);
  const level = isFuture ? 0 : levelOn(key);
  // A paused (Hibernation) day with nothing logged shows as soft snow.
  const paused = !isFuture && level === 0 && isPausedDay(pauses, key);
  const shown = !isFuture && !paused && level === 0 ? mark : null;
  const fill = paused
    ? theme.snowFill
    : shown === 'rest'
      ? theme.restFill
      : shown === 'repaired'
        ? theme.accentSoft
        : theme.habitLevels[level];

  const tile = (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          backgroundColor: isFuture ? 'transparent' : fill,
          borderColor: theme.accentText,
          borderWidth: isToday ? 2 : 0,
        },
      ]}>
      <ThemedText
        type="footnote"
        style={{
          color: isFuture ? theme.textTertiary : readableOn(fill, theme.text, theme.onAccent, theme.surface),
        }}>
        {date.getDate()}
      </ThemedText>
      {shown ? (
        // In the corner, so it never crowds the date at large text sizes.
        <Icon
          name={MARKS[shown].icon}
          size={Math.max(10, Math.round(size * 0.26))}
          color={MARKS[shown].color}
          style={styles.tileMark}
        />
      ) : null}
    </View>
  );

  if (isFuture) return tile;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        paused
          ? `${formatLongDate(date)}: paused`
          : shown
            ? `${formatLongDate(date)}: ${MARKS[shown].label}`
            : `${formatLongDate(date)}: ${completedOn(key).length} of ${habitCountOn(key)} habits`
      }
      accessibilityHint="Opens this day"
      onPress={() => openDay(date)}
      style={({ pressed }) => pressed && styles.pressed}>
      {tile}
    </Pressable>
  );
}

const YEAR_CELL = 12;
const YEAR_GAP = 3;
const YEAR_STEP = YEAR_CELL + YEAR_GAP;
const YEAR_WEEKS = Math.ceil(HISTORY_DAYS / 7);

/**
 * GitHub-style year grid, scrolled to the current week. Cells are plain views and a
 * single press handler works out which day was tapped, which keeps it fast.
 */
function YearView({ today }: { today: Date }) {
  const theme = useTheme();
  const { levelOn, pauses } = useHabits();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const gridStart = addDays(startOfWeek(today), -(YEAR_WEEKS - 1) * 7);
  const todayKey = toDayKey(today);

  const columns = Array.from({ length: YEAR_WEEKS }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = addDays(gridStart, week * 7 + day);
      const key = toDayKey(date);
      const level = levelOn(key);
      const paused = date <= today && level === 0 && isPausedDay(pauses, key);
      return { key, date, future: date > today, level, paused };
    })
  );

  const monthLabels = columns.map((column, index) => {
    const first = column[0].date;
    const previous = columns[index - 1]?.[0].date;
    if (previous && previous.getMonth() === first.getMonth()) return null;
    if (index === 0 && first.getDate() > 21) return null;
    return MONTHS[first.getMonth()];
  });

  const onPress = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    const day = columns[Math.floor(locationX / YEAR_STEP)]?.[Math.floor(locationY / YEAR_STEP)];
    if (day && !day.future) openDay(day.date);
  };

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}>
      <View>
        <View style={[styles.months, { width: YEAR_WEEKS * YEAR_STEP }]}>
          {monthLabels.map((label, index) =>
            label ? (
              <ThemedText
                key={index}
                type="caption"
                themeColor="textTertiary"
                style={[styles.month, { left: index * YEAR_STEP }]}>
                {label}
              </ThemedText>
            ) : null
          )}
        </View>
        <Pressable
          onPress={onPress}
          accessibilityRole="image"
          accessibilityLabel="Habit history for the past year. Use the week or month view to open a day.">
          <View style={[styles.row, { gap: YEAR_GAP }]} pointerEvents="none">
            {columns.map((column, index) => (
              <View key={index} style={{ gap: YEAR_GAP }}>
                {column.map((day) => (
                  <View
                    key={day.key}
                    style={[
                      styles.yearCell,
                      day.future
                        ? null
                        : {
                            backgroundColor: day.paused
                              ? theme.snowFill
                              : theme.habitLevels[day.level],
                          },
                      day.key === todayKey && {
                        borderWidth: 1.5,
                        borderColor: theme.accentText,
                      },
                    ]}
                  />
                ))}
              </View>
            ))}
          </View>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function Footer({ range, today }: { range: Range; today: Date }) {
  const theme = useTheme();
  const { log } = useHabits();

  const from =
    range === 'week'
      ? startOfWeek(today)
      : range === 'month'
        ? new Date(today.getFullYear(), today.getMonth(), 1)
        : addDays(today, -HISTORY_DAYS);
  const fromKey = toDayKey(from);
  const todayKey = toDayKey(today);
  const active = Object.entries(log).filter(
    ([key, done]) => done.length > 0 && key >= fromKey && key <= todayKey
  ).length;
  const period = range === 'week' ? 'this week' : range === 'month' ? 'this month' : 'this year';

  return (
    <View style={styles.footer}>
      <ThemedText type="footnote" themeColor="textSecondary">
        {active} active {active === 1 ? 'day' : 'days'} {period}
      </ThemedText>
      <View style={styles.legend}>
        <ThemedText type="caption" themeColor="textTertiary">
          Less
        </ThemedText>
        {theme.habitLevels.map((color) => (
          <View key={color} style={[styles.legendCell, { backgroundColor: color }]} />
        ))}
        <ThemedText type="caption" themeColor="textTertiary">
          More
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
  },
  weeks: {
    gap: Spacing.lg,
  },
  centerText: {
    textAlign: 'center',
  },
  tile: {
    borderRadius: Radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  intros: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  introText: {
    flex: 1,
  },
  tileMark: {
    position: 'absolute',
    right: 4,
    bottom: 4,
  },
  months: {
    height: 18,
  },
  month: {
    position: 'absolute',
    top: 0,
  },
  yearCell: {
    width: YEAR_CELL,
    height: YEAR_CELL,
    borderRadius: 3,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  legendCell: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
});
