import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { SmallFace } from '@/components/face/face';
import { useTheme } from '@/hooks/use-theme';

const FACE = 44;
const POP = { duration: 350, dampingRatio: 0.62 };
const SHRINK = { duration: 220, dampingRatio: 1 };
const PRESS = { duration: 100, easing: Easing.out(Easing.cubic) };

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
  // The face shrinks away the way it popped in, so it stays drawn for a moment after an undo.
  const [tiny, setTiny] = useState(state === 'tiny');
  if (on && tiny !== (state === 'tiny')) setTiny(state === 'tiny');

  const shown = useSharedValue(on ? 1 : 0);
  const pressed = useSharedValue(0);

  // Springs start from wherever the face is now, so quick taps never make it jump.
  useEffect(() => {
    const to = on ? 1 : 0;
    if (reduceMotion) shown.set(withTiming(to, { duration: 120 }));
    else shown.set(withSpring(to, on ? POP : SHRINK));
  }, [on, reduceMotion, shown]);

  const squeeze = useAnimatedStyle(() => ({ transform: [{ scale: 1 - pressed.get() * 0.08 }] }));
  const face = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, shown.get() * 2)),
    transform: [{ scale: reduceMotion ? 1 : 0.6 + 0.4 * shown.get() }],
  }));
  const ring = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, 2 - shown.get() * 2)) }));
  const press = (to: number) => pressed.set(reduceMotion ? 0 : withTiming(to, PRESS));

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
      onPressIn={() => press(1)}
      onPressOut={() => press(0)}
      onPress={onPress}
      onLongPress={onTiny}
      delayLongPress={350}
      style={({ pressed }) => [styles.target, pressed && reduceMotion && styles.pressed]}>
      <Animated.View style={[styles.drawing, squeeze]}>
        <Animated.View style={[styles.empty, { borderColor: theme.controlBorder }, ring]} />
        <Animated.View style={[styles.face, face]}>
          <SmallFace size={FACE} tiny={tiny} />
        </Animated.View>
      </Animated.View>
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
    width: FACE,
    height: FACE,
    pointerEvents: 'none',
  },
  face: {
    position: 'absolute',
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
