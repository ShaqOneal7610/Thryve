import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { BREATH_PHASES } from '@/data/breathing';
import { useTheme } from '@/hooks/use-theme';

/** Circle scale at rest (empty lungs) and after each breath in. */
const REST = 0.55;
const AFTER_IN = 0.86;
const FULL = 1;

type BreathingCircleProps = {
  running: boolean;
  size?: number;
  children?: ReactNode;
};

/**
 * A circle that grows on each breath in and shrinks on the long breath out, with a soft
 * Skia glow that follows it. Timing matches `BREATH_PHASES`. With reduced motion on, the
 * circle stays still and the phase text does the guiding.
 */
export function BreathingCircle({ running, size = 260, children }: BreathingCircleProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(REST);
  // The glow canvas is larger than the circle so the glow is never clipped.
  const pad = size * 0.3;
  const canvasSize = size + pad * 2;
  // The glow fades from the circle's edge to nothing at 1.5× its radius.
  const glowRadius = useDerivedValue(() => (size / 2) * 0.72 * 1.5 * scale.get());

  useEffect(() => {
    if (!running || reduceMotion) {
      cancelAnimation(scale);
      scale.set(withTiming(reduceMotion ? AFTER_IN : REST, { duration: 600 }));
      return;
    }
    const [inhale, topUp, exhale] = BREATH_PHASES;
    scale.set(REST);
    scale.set(
      withRepeat(
        withSequence(
          withTiming(AFTER_IN, { duration: inhale.ms, easing: Easing.inOut(Easing.sin) }),
          withTiming(FULL, { duration: topUp.ms, easing: Easing.out(Easing.sin) }),
          withTiming(REST, { duration: exhale.ms, easing: Easing.inOut(Easing.sin) })
        ),
        -1
      )
    );
    return () => cancelAnimation(scale);
  }, [running, reduceMotion, scale]);

  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <View style={{ width: size, height: size }}>
      <Canvas
        style={{ position: 'absolute', left: -pad, top: -pad, width: canvasSize, height: canvasSize }}>
        <Circle cx={canvasSize / 2} cy={canvasSize / 2} r={glowRadius} opacity={theme.isDark ? 0.35 : 0.6}>
          <RadialGradient
            c={vec(canvasSize / 2, canvasSize / 2)}
            r={glowRadius}
            colors={[theme.glow, theme.glow, `${theme.glow}00`]}
            positions={[0, 0.6, 1]}
          />
        </Circle>
      </Canvas>
      <Animated.View
        style={[
          styles.circle,
          {
            width: size * 0.72,
            height: size * 0.72,
            borderRadius: size,
            left: size * 0.14,
            top: size * 0.14,
            backgroundColor: theme.accentSoft,
            borderColor: theme.accent,
          },
          circleStyle,
        ]}
      />
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
