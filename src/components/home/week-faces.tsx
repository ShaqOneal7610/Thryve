import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { SmallFace } from '@/components/face/face';

type WeekFacesProps = {
  /** One small face for each day shown up. */
  count: number;
  /** Centre of the big face, inside the parent. */
  x: number;
  y: number;
  /** Where the faces start (hidden behind the big one) and where they settle. */
  from: number;
  to: number;
  size: number;
  /** Middle of the fan and the gap between faces, in degrees. 0 is right, 90 is down. */
  middle: number;
  step: number;
  /** Gone once the header has shrunk, where they would lie over the list. */
  scrollY: SharedValue<number>;
  range: number;
};

/**
 * The week-complete moment: small faces slide out from behind the big one, stay for a
 * breath and slip back. Drawn behind the big face, once.
 */
export function WeekFaces({ count, middle, step, scrollY, range, ...rest }: WeekFacesProps) {
  const reduceMotion = useReducedMotion();
  const fade = useAnimatedStyle(() => ({
    opacity: range > 0 ? 1 - Math.min(1, Math.max(0, (scrollY.get() / range) * 2)) : 1,
  }));
  if (reduceMotion) return null;
  return (
    <Animated.View
      style={[styles.layer, fade]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden>
      {Array.from({ length: count }, (_, index) => (
        <OneFace
          key={index}
          angle={((middle + (index - (count - 1) / 2) * step) * Math.PI) / 180}
          delay={Math.abs(index - (count - 1) / 2) * 90}
          {...rest}
        />
      ))}
    </Animated.View>
  );
}

type OneFaceProps = Pick<WeekFacesProps, 'x' | 'y' | 'from' | 'to' | 'size'> & {
  angle: number;
  delay: number;
};

function OneFace({ x, y, from, to, size, angle, delay }: OneFaceProps) {
  const out = useSharedValue(0);

  useEffect(() => {
    out.set(
      withDelay(
        250 + delay,
        withSequence(
          withSpring(1, { duration: 700, dampingRatio: 0.75 }),
          withDelay(900, withTiming(0, { duration: 500, easing: Easing.inOut(Easing.cubic) }))
        )
      )
    );
  }, [out, delay]);

  const style = useAnimatedStyle(() => {
    const reach = from + (to - from) * out.get();
    return {
      transform: [
        { translateX: x + Math.cos(angle) * reach - size / 2 },
        { translateY: y + Math.sin(angle) * reach - size / 2 },
      ],
    };
  });

  return (
    <Animated.View style={[styles.face, style]}>
      <SmallFace size={size} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  face: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
