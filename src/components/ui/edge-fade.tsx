import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

/**
 * Softens the line where a scrolling list meets something that stays put: the background
 * colour, from solid to see-through. Taps go straight through it.
 */
export function EdgeFade({
  from,
  height,
  style,
}: {
  /** The side that stays put. */
  from: 'top' | 'bottom';
  height: number;
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
}) {
  const { background } = useTheme();
  // The same colour with no opacity. Plain `transparent` is see-through black, which greys.
  const direction = from === 'top' ? 'to bottom' : 'to top';
  const fade = { backgroundImage: `linear-gradient(${direction}, ${background}, ${background}00)` };
  return <Animated.View style={[styles.fade, { height }, fade as ViewStyle, style]} />;
}

const styles = StyleSheet.create({
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 1,
    pointerEvents: 'none',
  },
});
