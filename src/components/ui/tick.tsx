import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { SmallFace } from '@/components/face/face';
import { useTheme } from '@/hooks/use-theme';

const POP = { duration: 350, dampingRatio: 0.62 };

type TickProps = {
  /** The habit's name, read by screen readers. */
  title: string;
  state: 'open' | 'done' | 'tiny';
  /** Filled in from the phone's activity, so it can't be undone here. */
  auto?: boolean;
  onPress: () => void;
  /** Long-press, also offered as a screen-reader action. */
  onTiny: () => void;
};

/**
 * The one big circle at the end of a habit row. Tap: done, and a small face pops in. Hold:
 * the tiny version, the same face with a small dot. Tap again to undo.
 */
export function Tick({ title, state, auto, onPress, onTiny }: TickProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const on = state !== 'open';
  const scale = useSharedValue(1);
  const was = useRef(on);

  useEffect(() => {
    if (was.current === on) return;
    was.current = on;
    if (!on || reduceMotion) return;
    scale.set(0.5);
    scale.set(withSpring(1, POP));
  }, [on, reduceMotion, scale]);

  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={title}
      aria-checked={on}
      accessibilityValue={
        state === 'tiny' ? { text: 'Tiny version done' } : auto ? { text: 'Filled in from your activity' } : undefined
      }
      accessibilityHint={auto ? 'It can’t be changed here' : on ? undefined : 'Hold for the tiny version'}
      accessibilityActions={auto || state === 'tiny' ? undefined : [{ name: 'tiny', label: 'Log the tiny version' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'tiny') onTiny();
      }}
      onPress={onPress}
      onLongPress={onTiny}
      delayLongPress={350}
      style={({ pressed }) => [styles.target, pressed && styles.pressed]}>
      {on ? (
        <Animated.View style={[styles.drawing, pop]}>
          <SmallFace size={44} tiny={state === 'tiny'} />
        </Animated.View>
      ) : (
        <View style={[styles.drawing, styles.empty, { borderColor: theme.controlBorder }]} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: {
    width: 48,
    height: 48,
    padding: 2,
  },
  pressed: {
    opacity: 0.7,
  },
  // A hold swaps the drawing under the finger. The press belongs to the target around it,
  // so letting go always reaches it.
  drawing: {
    pointerEvents: 'none',
  },
  // The picture draws radius 20.8 with a 2 px line, so the outline is 43.6 across.
  empty: {
    width: 43.6,
    height: 43.6,
    margin: 0.2,
    borderRadius: 21.8,
    borderWidth: 2,
  },
});
