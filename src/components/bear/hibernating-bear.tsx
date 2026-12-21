import { StyleSheet, View } from 'react-native';

import { Bear } from '@/components/bear/bear';
import { useTheme } from '@/hooks/use-theme';

/** Fixed snowflake positions, as fractions of the scene. Still, never falling or flashing. */
const FLAKES: [number, number][] = [
  [0.1, 0.12],
  [0.26, 0.04],
  [0.78, 0.08],
  [0.9, 0.26],
  [0.06, 0.4],
  [0.86, 0.5],
  [0.18, 0.66],
  [0.72, 0.74],
];

/**
 * The bear asleep in a snowy cave, for Hibernation. Calm and cosy: nothing here suggests
 * anything was lost while the bear sleeps.
 */
export function HibernatingBear({ size = 140 }: { size?: number }) {
  const theme = useTheme();
  const bear = size * 0.6;

  return (
    <View
      style={{ width: size, height: size * 0.82 }}
      accessible
      accessibilityRole="image"
      accessibilityLabel="The bear asleep in a snowy cave">
      <View
        style={[
          styles.cave,
          {
            width: size * 0.9,
            height: size * 0.7,
            left: size * 0.05,
            borderTopLeftRadius: size * 0.45,
            borderTopRightRadius: size * 0.45,
            backgroundColor: theme.restFill,
          },
        ]}
      />
      <View
        style={[
          styles.cave,
          {
            width: size * 0.62,
            height: size * 0.5,
            left: size * 0.19,
            borderTopLeftRadius: size * 0.31,
            borderTopRightRadius: size * 0.31,
            backgroundColor: theme.surfaceMuted,
          },
        ]}
      />
      <View style={[styles.bear, { left: (size - bear) / 2, bottom: size * 0.04 }]}>
        <Bear size={bear} mood="sleepy" />
      </View>
      <View
        style={[
          styles.ground,
          { height: size * 0.08, borderRadius: size * 0.04, backgroundColor: theme.snowFill },
        ]}
      />
      {FLAKES.map(([left, top], index) => (
        <View
          key={index}
          style={[
            styles.flake,
            {
              left: size * left,
              top: size * top,
              width: size * 0.035,
              height: size * 0.035,
              borderRadius: size * 0.02,
              backgroundColor: theme.snowDot,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cave: {
    position: 'absolute',
    bottom: 0,
  },
  bear: {
    position: 'absolute',
  },
  ground: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  flake: {
    position: 'absolute',
  },
});
