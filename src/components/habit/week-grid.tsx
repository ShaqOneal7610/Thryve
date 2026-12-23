import { useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { countDays, GRID_WEEKS, plural, type HabitDay } from '@/components/habit/days';
import { growIn } from '@/components/habit/month-faces';
import { ThemedText } from '@/components/themed-text';
import type { Palette } from '@/constants/theme';
import type { HabitCellState } from '@/data/gentle';
import { useTheme } from '@/hooks/use-theme';
import type { DayKey } from '@/utils/date';

const CELL = 19;
const GAP = 4;
/** A whole column fades and settles, rather than shrinking towards its middle. */
const SETTLE = { opacity: 0, transform: [{ translateY: 8 }] };

const fillOf = (theme: Palette, state: HabitCellState) =>
  state === 'done' || state === 'tiny'
    ? theme.doneFill
    : state === 'rest'
      ? theme.restFill
      : state === 'paused'
        ? theme.snowFill
        : theme.openFill;

type WeekGridProps = {
  weeks: HabitDay[][];
  today: DayKey;
  width: number;
  wave: boolean;
  onDay: (key: DayKey) => void;
};

/**
 * Sky: 15 weeks of small squares, one column per week. The squares are too small to press
 * one by one, so the whole grid is one target that opens the day nearest the finger.
 */
export function WeekGrid({ weeks, today, width, wave, onDay }: WeekGridProps) {
  const size = Math.floor((width - GAP * (GRID_WEEKS - 1)) / GRID_WEEKS);
  const pitch = size + GAP;
  const counts = countDays(weeks.flat());

  // Where the finger went down. With a screen reader or a keyboard there is none.
  const touch = useRef<{ x: number; y: number } | null>(null);
  // Without a finger, start from the last day here. The sheet steps through the rest.
  const openLast = () =>
    onDay(weeks.flat().findLast((day) => day.key <= today)?.key ?? today);
  const open = () => {
    const point = touch.current;
    touch.current = null;
    if (!point) return openLast();
    const at = (position: number, count: number) =>
      Math.min(count - 1, Math.max(0, Math.floor((position + GAP / 2) / pitch)));
    const { key } = weeks[at(point.x, GRID_WEEKS)][at(point.y, 7)];
    onDay(key > today ? today : key);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit a day.${counts.days ? ` ${plural(counts.days, 'day')} done${counts.rests ? ` and ${plural(counts.rests, 'rest day')}` : ''} in these 15 weeks` : ''}`}
      accessibilityHint="Opens the latest day. You can step through the days from there"
      // VoiceOver would otherwise press the middle of the grid.
      onAccessibilityTap={openLast}
      onPressIn={({ nativeEvent: { locationX: x, locationY: y } }) => {
        touch.current = Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
      }}
      onPress={open}
      style={({ pressed }) => [styles.grid, pressed && styles.pressed]}>
      <View style={styles.columns} pointerEvents="none">
        {weeks.map((week, index) => (
          <Animated.View
            key={week[0].key}
            style={[styles.column, wave && growIn(120 + index * 22, SETTLE)]}>
            {week.map((day) => (
              <Square key={day.key} state={day.state} size={size} isToday={day.key === today} />
            ))}
          </Animated.View>
        ))}
      </View>
    </Pressable>
  );
}

function Square({ state, size, isToday }: { state: HabitCellState; size: number; isToday?: boolean }) {
  const theme = useTheme();
  const dot = Math.max(4, Math.round(size * 0.26));
  const outlined = isToday && state === 'today';
  return (
    <View
      style={[
        styles.square,
        { width: size, height: size, borderRadius: (size / CELL) * 6 },
        outlined
          ? { borderWidth: 2, borderColor: theme.text, backgroundColor: theme.background }
          : { backgroundColor: fillOf(theme, state) },
      ]}>
      {state === 'tiny' || state === 'paused' ? (
        <View
          style={{
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            backgroundColor: state === 'tiny' ? theme.tinyDot : theme.snowDot,
          }}
        />
      ) : null}
    </View>
  );
}

/** What the colours mean. Tiny and Paused only appear when there is one to explain. */
export function GridKey({ weeks, doneWord }: { weeks: HabitDay[][]; doneWord: string }) {
  const theme = useTheme();
  const entries = useMemo(() => {
    const { tiny, paused } = countDays(weeks.flat());
    const list: { state: HabitCellState; label: string }[] = [{ state: 'done', label: doneWord }];
    if (tiny) list.push({ state: 'tiny', label: 'Tiny' });
    list.push({ state: 'rest', label: 'Rest' });
    if (paused) list.push({ state: 'paused', label: 'Paused' });
    list.push({ state: 'empty', label: 'Open' });
    return list;
  }, [weeks, doneWord]);

  return (
    <View style={styles.key} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      {entries.map(({ state, label }) => (
        <View key={state} style={styles.entry}>
          <View style={[styles.swatch, { backgroundColor: fillOf(theme, state) }]}>
            {state === 'tiny' || state === 'paused' ? (
              <View
                style={[
                  styles.swatchDot,
                  { backgroundColor: state === 'tiny' ? theme.tinyDot : theme.snowDot },
                ]}
              />
            ) : null}
          </View>
          <ThemedText type="subhead" themeColor="textSecondary">
            {label}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    alignSelf: 'flex-start',
    // The title's line is a pixel taller than in the picture.
    marginTop: -1,
    marginBottom: 1,
  },
  pressed: {
    opacity: 0.75,
  },
  columns: {
    flexDirection: 'row',
    gap: GAP,
  },
  column: {
    gap: GAP,
  },
  square: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  key: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 20,
    rowGap: 8,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
