import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

/**
 * How a switch looks: solid when on, an outline when off, so it reads in every theme
 * without relying on colour. Only the drawing; the row around it handles the tap.
 */
export function Toggle({ on }: { on: boolean }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(on ? 1 : 0);

  useEffect(() => {
    x.set(reduceMotion ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: 180 }));
  }, [on, reduceMotion, x]);

  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * 20 }] }));

  return (
    <View
      style={[
        styles.track,
        { borderColor: on ? theme.accent : theme.controlBorder },
        on && { backgroundColor: theme.accent },
      ]}>
      <Animated.View
        style={[styles.knob, { backgroundColor: on ? theme.onAccent : theme.controlBorder }, knob]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 52,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    padding: 4,
  },
  knob: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
});
