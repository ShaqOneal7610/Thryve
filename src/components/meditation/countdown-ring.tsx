import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

const DOTS = 60;

type CountdownRingProps = {
  /** Fraction of time remaining, from 1 (full) to 0 (finished). */
  progress: number;
  size?: number;
  children?: ReactNode;
};

/**
 * A calm countdown ring made of 60 dots that softly dim, one after another, clockwise
 * from the top. Built from plain views, so it needs no SVG dependency.
 */
export function CountdownRing({ progress, size = 280, children }: CountdownRingProps) {
  const dotSize = Math.max(6, size * 0.028);
  const radius = size / 2 - dotSize;
  // Elapsed time dims dots clockwise from 12 o'clock, like a clock hand sweeping round.
  const dimmed = DOTS - Math.ceil(Math.min(Math.max(progress, 0), 1) * DOTS);

  return (
    <View style={{ width: size, height: size }}>
      {Array.from({ length: DOTS }, (_, index) => {
        const angle = (index / DOTS) * Math.PI * 2 - Math.PI / 2;
        return (
          <Dot
            key={index}
            on={index >= dimmed}
            size={dotSize}
            left={size / 2 + radius * Math.cos(angle) - dotSize / 2}
            top={size / 2 + radius * Math.sin(angle) - dotSize / 2}
          />
        );
      })}
      <View style={styles.center}>{children}</View>
    </View>
  );
}

function Dot({ on, size, left, top }: { on: boolean; size: number; left: number; top: number }) {
  const theme = useTheme();
  const glow = useSharedValue(on ? 1 : 0);

  useEffect(() => {
    glow.set(withTiming(on ? 1 : 0, { duration: 900 }));
  }, [on, glow]);

  const litStyle = useAnimatedStyle(() => ({ opacity: glow.get() }));

  return (
    <View
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2, left, top, backgroundColor: theme.surfaceMuted },
      ]}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, backgroundColor: theme.accent }, litStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
