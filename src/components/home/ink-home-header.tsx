import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { FaceFeatures } from '@/components/face/face';
import { GIANT } from '@/components/face/geometry';
import { useTheme } from '@/hooks/use-theme';

import type { HomeHeaderProps } from './header-parts';
import { WeekFaces } from './week-faces';

const RADIUS = 250;
const CENTRE_Y = 6;
/** The middle of the eyes and mouth. */
const FEATURES_Y = 142;
const SMALL_FEATURES = 0.52;
/** For the week-complete moment the big face lifts, which makes room for the small ones. */
const LIFT = 22;
const LIFTING = { duration: 500, dampingRatio: 1 };

/**
 * Ink: the huge face hanging from the top edge. As the list scrolls it slides up behind the
 * edge while its eyes and mouth get smaller, so what stays is still the same face.
 */
export function InkHomeHeader({ scrollY, size, smile, mood, label, party }: HomeHeaderProps) {
  const theme = useTheme();
  const { width, k, inset, full, small } = size;
  const range = full - small;
  const radius = RADIUS * k;
  const box = GIANT.box * k;
  const rim = small - CENTRE_Y * k;

  const reduceMotion = useReducedMotion();
  const lifted = useSharedValue(0);
  const lifting = !!party && !reduceMotion;
  useEffect(() => {
    lifted.set(withSpring(lifting ? 1 : 0, LIFTING));
  }, [lifted, lifting]);
  // Less of it as the list scrolls: the small face is already near the edge.
  const lift = useAnimatedStyle(() => {
    const p = range > 0 ? Math.min(1, Math.max(0, scrollY.get() / range)) : 0;
    return { transform: [{ translateY: -LIFT * k * lifted.get() * (1 - p) }] };
  });

  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.min(scrollY.get(), range) }],
  }));

  const features = useAnimatedStyle(() => {
    const p = range > 0 ? Math.min(1, Math.max(0, scrollY.get() / range)) : 0;
    const scale = 1 - (1 - SMALL_FEATURES) * p;
    const start = FEATURES_Y * k;
    // Halfway between the status bar and the rim, once the face is small.
    const end = range + inset + (rim - inset) / 2;
    const middle = start + (end - start) * p;
    return {
      transform: [{ translateY: middle - full / 2 - scale * (start - full / 2) }, { scale }],
    };
  });

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.header, { height: full }, slide]}>
      <View style={[styles.backdrop, { backgroundColor: theme.background }]} />
      <Animated.View style={[StyleSheet.absoluteFill, lift]}>
        {party ? (
          <WeekFaces
            count={party}
            x={width / 2}
            y={CENTRE_Y * k}
            from={225 * k}
            to={265 * k}
            size={26 * k}
            middle={90}
            step={-7.6}
            scrollY={scrollY}
            range={range}
          />
        ) : null}
        <View
          style={{
            position: 'absolute',
            left: width / 2 - radius,
            top: CENTRE_Y * k - radius,
            width: radius * 2,
            height: radius * 2,
            borderRadius: radius,
            backgroundColor: theme.bigFace,
          }}
        />
        <Animated.View
          style={[styles.features, { left: (width - box) / 2, width: box, height: full }, features]}>
          <FaceFeatures geometry={GIANT} scale={k} color={theme.faceFeature} smile={smile} mood={mood} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Scrolling and taps go straight through to the list.
  header: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    zIndex: 1,
    pointerEvents: 'none',
  },
  // Reaches above the top edge, for when an iPhone list is pulled down.
  backdrop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -400,
    bottom: 0,
  },
  features: {
    position: 'absolute',
    top: 0,
  },
});
