import { useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

const DISSOLVE = {
  animationName: { from: { opacity: 0.9 }, to: { opacity: 0 } },
  animationDuration: 280,
  animationTimingFunction: 'ease-out',
  animationFillMode: 'both',
} as const;

/**
 * Softens a change of theme: the old background dissolves over the new colours, instead of
 * the whole screen flashing from light to dark. Also when Sky turns to night by itself.
 */
export function ThemeFade() {
  const { background } = useTheme();
  const reduceMotion = useReducedMotion();
  const [now, setNow] = useState({ background, old: null as string | null, count: 0 });
  if (now.background !== background) {
    setNow({ background, old: now.background, count: now.count + 1 });
  }
  if (!now.old || reduceMotion) return null;
  return (
    <Animated.View
      key={now.count}
      style={[styles.veil, { backgroundColor: now.old }, DISSOLVE]}
    />
  );
}

const styles = StyleSheet.create({
  veil: {
    ...StyleSheet.absoluteFill,
    zIndex: 900,
    pointerEvents: 'none',
  },
});
