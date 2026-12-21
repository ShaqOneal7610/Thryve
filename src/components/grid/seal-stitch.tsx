import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

/** Space between two stitch marks. */
const STEP = 9;

type SealStitchProps = {
  /** Draw the stitches in, left to right, once (the week's first seal). Otherwise static. */
  animate: boolean;
};

/**
 * The amber stitch line that closes a sealed week. Plays once, gently, the first time a
 * week is sealed; it never loops. Reduced motion shows it finished straight away.
 */
export function SealStitch({ animate }: SealStitchProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(animate ? 0 : 1);
  const played = useRef(false);

  useEffect(() => {
    // The seal is only stitched once, the first time it shows.
    if (!animate || played.current) return;
    played.current = true;
    progress.set(
      reduceMotion ? 1 : withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) })
    );
  }, [animate, reduceMotion, progress]);

  const reveal = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));
  const count = Math.max(0, Math.floor(width / STEP));

  return (
    <View
      style={styles.track}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.reveal, reveal]}>
        <View style={[styles.line, { width, backgroundColor: theme.seal }]} />
        <View style={[styles.marks, { width }]}>
          {Array.from({ length: count }, (_, index) => (
            <View key={index} style={[styles.mark, { backgroundColor: theme.seal }]} />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 14,
    width: '100%',
  },
  reveal: {
    height: 14,
    overflow: 'hidden',
  },
  line: {
    position: 'absolute',
    top: 6,
    height: 1.5,
    left: 0,
  },
  marks: {
    flexDirection: 'row',
    height: 14,
    alignItems: 'center',
  },
  mark: {
    width: 1.5,
    height: 10,
    marginRight: STEP - 1.5,
    borderRadius: 1,
    transform: [{ rotate: '35deg' }],
  },
});
