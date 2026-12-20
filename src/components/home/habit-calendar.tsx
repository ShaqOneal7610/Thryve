import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { HISTORY_DAYS } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';
import { readableOn } from '@/utils/color';
import { WeekLookBack } from '@/components/home/week-look-back';
import { addDays, formatLongDate, startOfDay, startOfWeek, toDayKey } from '@/utils/date';

type Range = 'week' | 'month' | 'year';

const RANGES: { value: Range; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function openDay(date: Date) {
  router.push({ pathname: '/day/[date]', params: { date: toDayKey(date) } });
}

/**
 * Habit history with a Week / Month / Year switch, opening on Week.
 * Every past day is tappable and opens that day in a sheet.
 */
export function HabitCalendar() {
  const [range, setRange] = useState<Range>('week');
  const [width, setWidth] = useState(0);
  const today = startOfDay(new Date());

  return (
    <View style={styles.container}>
      <SegmentedControl options={RANGES} value={range} onChange={setRange} />
      <Card>
        <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 ? (
            range === 'week' ? (
              <WeekView today={today} width={width} />
            ) : range === 'month' ? (
              <MonthView today={today} width={width} />
            ) : (
              <YearView today={today} />
            )
          ) : null}
        </View>
        <Footer range={range} today={today} />
      </Card>
      {range === 'week' ? <WeekLookBack today={today} /> : null}
    </View>
  );
}

function WeekView({ today, width }: { today: Date; width: number }) {
  const gap = Spacing.sm;
  const size = Math.floor((width - gap * 6) / 7);
  const monday = startOfWeek(today);

  return (
    <View style={[styles.row, { gap }]}>
      {WEEKDAYS.map((letter, index) => {
        const date = addDays(monday, index);
        return (
          <View key={index} style={[styles.weekColumn, { width: size }]}>
            <ThemedText type="caption" themeColor="textTertiary">
              {letter}
            </ThemedText>
            <DayTile date={date} today={today} size={size} />
          </View>
        );
      })}
    </View>
  );
}

function MonthView({ today, width }: { today: Date; width: number }) {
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
      {Array.from({ length: weeks }, (_, week) => (
        <View key={week} style={[styles.row, { gap }]}>
          {Array.from({ length: 7 }, (_, day) => {
            const date = addDays(gridStart, week * 7 + day);
            if (date.getMonth() !== today.getMonth()) {
              return <View key={day} style={{ width: size, height: size }} />;
            }
            return <DayTile key={day} date={date} today={today} size={size} />;
          })}
        </View>
      ))}
    </View>
  );
}

/** A labelled, tappable day tile for the week and month views. */
function DayTile({ date, today, size }: { date: Date; today: Date; size: number }) {
  const theme = useTheme();
  const { levelOn, completedOn, habits } = useHabits();
  const key = toDayKey(date);
  const isFuture = date > today;
  const isToday = key === toDayKey(today);
  const level = isFuture ? 0 : levelOn(key);
  const fill = theme.habitLevels[level];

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
        style={{ color: isFuture ? theme.textTertiary : readableOn(fill, theme.text, theme.onAccent) }}>
        {date.getDate()}
      </ThemedText>
    </View>
  );

  if (isFuture) return tile;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatLongDate(date)}: ${completedOn(key).length} of ${habits.length} habits`}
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
  const { levelOn } = useHabits();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const gridStart = addDays(startOfWeek(today), -(YEAR_WEEKS - 1) * 7);
  const todayKey = toDayKey(today);

  const columns = Array.from({ length: YEAR_WEEKS }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = addDays(gridStart, week * 7 + day);
      const key = toDayKey(date);
      return { key, date, future: date > today, level: levelOn(key) };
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
                        : { backgroundColor: theme.habitLevels[day.level] },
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
  weekColumn: {
    alignItems: 'center',
    gap: Spacing.sm,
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
    justifyContent: 'space-between',
    alignItems: 'center',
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
