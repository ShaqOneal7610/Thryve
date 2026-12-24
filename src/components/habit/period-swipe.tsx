import { useEffect, useRef, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const FAR = 44;
const FAST = 450;
/** The page follows the finger a little, enough to feel held. */
const FOLLOW = 0.3;
const SETTLE = { duration: 300, dampingRatio: 1 };

type PeriodSwipeProps = PropsWithChildren<{
  /** Which month (or stretch of weeks) is showing. Higher is later. */
  period: number;
  first: number;
  last: number;
  onChange: (period: number) => void;
}>;

/**
 * Swipe right for an earlier month, left for a later one. The new month drifts in from the
 * side it comes from. Stops at both ends.
 */
export function PeriodSwipe({ period, first, last, onChange, children }: PeriodSwipeProps) {
  const reduceMotion = useReducedMotion();
  const shift = useSharedValue(0);
  const opacity = useSharedValue(1);
  const shown = useRef(period);

  useEffect(() => {
    if (shown.current === period) return;
    const from = period < shown.current ? -20 : 20;
    shown.current = period;
    if (reduceMotion) return;
    shift.set(from);
    // Not from nothing: tapping quickly through the months would flash.
    opacity.set(0.3);
    shift.set(withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) }));
    opacity.set(withTiming(1, { duration: 220 }));
  }, [period, reduceMotion, shift, opacity]);

  const step = (by: number) => {
    const next = Math.min(last, Math.max(first, period + by));
    if (next !== period) onChange(next);
  };

  const pan = usePanGesture({
    activeOffsetX: [-14, 14],
    failOffsetY: [-14, 14],
    onUpdate: (event) => {
      'worklet';
      if (!reduceMotion) shift.set(event.translationX * FOLLOW);
    },
    onDeactivate: (event) => {
      'worklet';
      const far = Math.abs(event.translationX) > FAR || Math.abs(event.velocityX) > FAST;
      if (far && !event.canceled) scheduleOnRN(step, event.translationX > 0 ? -1 : 1);
      if (!reduceMotion) shift.set(withSpring(0, { ...SETTLE, velocity: event.velocityX * FOLLOW }));
    },
  });

  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateX: shift.get() }],
  }));

  return (
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={pan}>
        <View collapsable={false}>
          <Animated.View style={style}>{children}</Animated.View>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  // Any style replaces the root view's own flex: 1, so it is only as tall as the days.
  root: {
    width: '100%',
  },
});
