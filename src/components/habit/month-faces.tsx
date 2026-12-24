import { Pressable, StyleSheet, View, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { type CSSAnimationProperties } from 'react-native-reanimated';

import { describeDay, type HabitDay } from '@/components/habit/days';
import { SmallFace } from '@/components/face/face';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { DayKey } from '@/utils/date';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const FACE = 40;
const GAP = 10;

type Grow = Pick<ViewStyle, 'opacity' | 'transform'>;

/** A cell growing in. Runs natively, so a whole month costs next to nothing. */
export const growIn = (
  delay: number,
  from: Grow = { opacity: 0, transform: [{ scale: 0.6 }] }
): CSSAnimationProperties => ({
  animationName: { from },
  animationDuration: 260,
  animationDelay: delay,
  animationTimingFunction: 'ease-out',
  animationFillMode: 'backwards',
});

type MonthFacesProps = {
  weeks: (HabitDay | null)[][];
  today: DayKey;
  width: number;
  /** Fills in as a wave, for the first look at the page. */
  wave: boolean;
  onDay: (key: DayKey) => void;
};

/** Ink: a month of faces. Rest days are quiet circles, today is outlined. */
export function MonthFaces({ weeks, today, width, wave, onDay }: MonthFacesProps) {
  const size = Math.min(FACE, Math.floor(width / 7) - 4);
  return (
    <View>
      <View
        style={styles.week}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        aria-hidden>
        {WEEKDAYS.map((letter, index) => (
          <ThemedText
            key={index}
            type="subhead"
            themeColor="textSecondary"
            maxFontSizeMultiplier={1.6}
            style={styles.letter}>
            {letter}
          </ThemedText>
        ))}
      </View>
      {weeks.map((week, row) => (
        <View key={row} style={styles.week}>
          {week.map((day, column) => (
            <View key={column} style={[styles.column, { height: size + GAP }]}>
              {day ? (
                <DayCell
                  day={day}
                  today={today}
                  size={size}
                  // Diagonal, top left to bottom right: under 700 ms from first to last.
                  delay={wave ? 120 + row * 38 + column * 20 : null}
                  onPress={onDay}
                />
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

type DayCellProps = {
  day: HabitDay;
  today: DayKey;
  size: number;
  delay: number | null;
  onPress: (key: DayKey) => void;
};

function DayCell({ day, today, size, delay, onPress }: DayCellProps) {
  const mark = (
    <Animated.View style={delay !== null && growIn(delay)}>
      <DayMark day={day} today={today} size={size} />
    </Animated.View>
  );
  const label = describeDay(day, today);
  // Days ahead are there to read, not to press.
  if (day.key > today) {
    return (
      <View accessible accessibilityLabel={label} style={styles.target}>
        {mark}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens this day"
      onPress={() => onPress(day.key)}
      style={({ pressed }) => [styles.target, pressed && styles.pressed]}>
      {mark}
    </Pressable>
  );
}

function DayMark({ day, today, size }: Pick<DayCellProps, 'day' | 'today' | 'size'>) {
  const theme = useTheme();
  const { state, key } = day;
  if (state === 'done' || state === 'tiny') return <SmallFace size={size} tiny={state === 'tiny'} />;

  const circle: ViewStyle = { width: size, height: size, borderRadius: size / 2 };
  const isToday = key === today;
  const fill =
    state === 'rest' ? theme.restFill : state === 'paused' ? theme.snowFill : undefined;
  const text: TextStyle = {
    color:
      isToday
        ? theme.text
        : state === 'rest'
          ? theme.onRest
          : state === 'paused'
            ? theme.textSecondary
            : theme.textQuiet,
    fontWeight: isToday ? '700' : undefined,
  };
  return (
    <View
      style={[
        styles.circle,
        circle,
        fill ? { backgroundColor: fill } : null,
        isToday && { borderWidth: 2, borderColor: theme.text },
      ]}>
      <ThemedText type="subhead" maxFontSizeMultiplier={1.6} style={text}>
        {Number(key.slice(-2))}
      </ThemedText>
      {state === 'paused' ? <View style={[styles.snow, { backgroundColor: theme.snowDot }]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  week: {
    flexDirection: 'row',
  },
  letter: {
    flex: 1,
    textAlign: 'center',
    marginBottom: GAP / 2,
  },
  column: {
    flex: 1,
  },
  // The whole 50 px cell can be pressed, not just the circle in it.
  target: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  snow: {
    position: 'absolute',
    bottom: 5,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
