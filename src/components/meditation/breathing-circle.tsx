import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Face } from '@/components/face/face';
import { BREATH_PHASES } from '@/data/breathing';
import { useTheme } from '@/hooks/use-theme';

/** Size at rest (empty lungs) and after each breath in. */
const REST = 0.6;
const AFTER_IN = 0.88;
const FULL = 1;

type BreathingCircleProps = {
  running: boolean;
  /** The session just finished: the face smiles. */
  done?: boolean;
  size?: number;
};

/**
 * The face breathes: it grows on each breath in and shrinks on the long breath out, eyes
 * closed. Timing matches `BREATH_PHASES`. With reduced motion on it stays still and the
 * words do the guiding.
 */
export function BreathingCircle({ running, done, size = 260 }: BreathingCircleProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(AFTER_IN);

  useEffect(() => {
    if (!running || reduceMotion) {
      cancelAnimation(scale);
      scale.set(reduceMotion ? AFTER_IN : withTiming(AFTER_IN, { duration: 600 }));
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

  const breath = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <View
      style={[
        styles.room,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: theme.surfaceMuted },
      ]}>
      <Animated.View style={breath}>
        <Face
          size={size}
          mood={running ? 'asleep' : 'awake'}
          smile={done ? 1 : 0.4}
          craters={theme.scene === 'night'}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  room: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
