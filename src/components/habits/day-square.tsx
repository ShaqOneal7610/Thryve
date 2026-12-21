import { StyleSheet, View, type ViewStyle } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Every state a day square can be in, across the Home strip, the grid and Habit detail.
 * - done / tiny / repaired: filled (tiny adds a small cream dot, repaired a soft check)
 * - rest: filled calmly with a moon. Rest counts as done.
 * - paused: soft snow (Hibernation)
 * - empty / open: a quiet unfilled square. Never red, never crossed out.
 * - today: an outlined square; upcoming: a faint outline
 */
export type SquareState =
  | 'done'
  | 'tiny'
  | 'repaired'
  | 'rest'
  | 'paused'
  | 'empty'
  | 'open'
  | 'today'
  | 'upcoming';

/** Short words for screen readers, so meaning never rests on colour alone. */
export const SQUARE_LABELS: Record<SquareState, string> = {
  done: 'done',
  tiny: 'done, tiny version',
  repaired: 'repaired, counts',
  rest: 'rest day, counts as done',
  paused: 'hibernating',
  empty: 'nothing logged',
  open: 'open, can still count',
  today: 'today',
  upcoming: 'upcoming',
};

type DaySquareProps = {
  state: SquareState;
  size: number;
  /** Optional fill for done squares (e.g. a grid intensity level). Defaults to `doneFill`. */
  fill?: string;
  /** Round instead of rounded-square (the Home week strip uses dots). */
  round?: boolean;
  style?: ViewStyle;
};

/** One day as a square. Decorative: the caller sets the accessibility label. */
export function DaySquare({ state, size, fill, round, style }: DaySquareProps) {
  const theme = useTheme();
  const radius = round ? Radius.full : Math.max(4, size * 0.26);
  const base: ViewStyle = { width: size, height: size, borderRadius: radius };
  const iconSize = Math.max(10, Math.round(size * 0.46));

  switch (state) {
    case 'done':
      return <View style={[styles.box, base, { backgroundColor: fill ?? theme.doneFill }, style]} />;
    case 'tiny':
      return (
        <View style={[styles.box, base, { backgroundColor: fill ?? theme.doneFill }, style]}>
          <View
            style={[
              styles.dot,
              {
                width: size * 0.2,
                height: size * 0.2,
                borderRadius: size * 0.1,
                top: size * 0.14,
                right: size * 0.14,
                backgroundColor: theme.tinyDot,
                // A thin ring so the cream dot reads on every theme's fill.
                borderWidth: 1.5,
                borderColor: theme.surface,
              },
            ]}
          />
        </View>
      );
    case 'repaired':
      return (
        <View style={[styles.box, base, { backgroundColor: theme.accentSoft }, style]}>
          <Icon name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={iconSize} color="accentText" />
        </View>
      );
    case 'rest':
      return (
        <View style={[styles.box, base, { backgroundColor: theme.restFill }, style]}>
          <Icon name={{ ios: 'moon', android: 'bedtime', web: 'bedtime' }} size={iconSize} color="textSecondary" />
        </View>
      );
    case 'paused':
      return (
        <View style={[styles.box, base, { backgroundColor: theme.snowFill }, style]}>
          {SNOW.map(([left, top], index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  width: size * 0.12,
                  height: size * 0.12,
                  borderRadius: size * 0.06,
                  left: size * left,
                  top: size * top,
                  backgroundColor: theme.snowDot,
                },
              ]}
            />
          ))}
        </View>
      );
    case 'today':
      return (
        <View
          style={[styles.box, base, styles.ring, { borderColor: theme.accentText, backgroundColor: theme.surfaceMuted }, style]}
        />
      );
    case 'upcoming':
      return <View style={[styles.box, base, styles.ring, { borderColor: theme.controlBorder }, style]} />;
    case 'empty':
    case 'open':
      return <View style={[styles.box, base, { backgroundColor: theme.surfaceMuted }, style]} />;
  }
}

/** Snowflake positions as fractions of the square. */
const SNOW: [number, number][] = [
  [0.22, 0.24],
  [0.6, 0.3],
  [0.36, 0.56],
  [0.66, 0.64],
];

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  ring: {
    borderWidth: 1.5,
  },
  dot: {
    position: 'absolute',
  },
});
