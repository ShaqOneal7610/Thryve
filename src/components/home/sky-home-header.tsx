import { memo, useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Hill } from '@/components/face/curve';
import { Face } from '@/components/face/face';
import { dotsAlong, type Cubic } from '@/components/face/geometry';
import { SkyFill } from '@/components/face/scenes';
import { useTheme } from '@/hooks/use-theme';

import { SMALL_SUN, type HomeHeaderProps } from './header-parts';
import { WeekFaces } from './week-faces';

// The same shapes as `SkyHeader` in `components/face/scenes.tsx`, which can't shrink.
const HILL: Cubic[] = [
  [[0, 34], [80, 0], [150, 12], [220, 30]],
  [[220, 30], [290, 48], [340, 44], [390, 24]],
];
const ARC = dotsAlong([[-40, 420], [40, 170], [350, 170], [430, 420]], 10).filter(
  ([x, y]) => x > -3 && x < 393 && y < 384
);
const STARS = [
  [146, 235, 1], [356, 168, 1.3], [204, 251, 2], [90, 251, 1], [36, 221, 1], [62, 314, 1],
  [355, 279, 2], [146, 272, 1.3], [220, 193, 1.3], [261, 236, 1], [179, 169, 1], [266, 208, 2],
  [225, 200, 1.3], [31, 192, 1.3], [304, 182, 1], [215, 266, 2],
] as const;

/**
 * Where the sun sits for each quarter of the day's habits. The picture starts at 262, but
 * there the hill hides the smile, or cuts it so that it looks like a frown.
 */
/** A spring, so ticking again part way up carries on without a stop. */
const CLIMBING = { duration: 800, dampingRatio: 0.85 };
const CLIMB = [0, 0.25, 0.5, 0.75, 1];
const CLIMB_X = [14, 42, 76, 102, 120];
const CLIMB_Y = [226, 216, 178, 160, 146];
const SUN = 150;

const Dots = memo(function Dots({
  dots,
  scale,
  color,
}: {
  dots: readonly (readonly [number, number, number])[];
  scale: number;
  color: string;
}) {
  return dots.map(([x, y, r]) => (
    <View
      key={`${x}-${y}`}
      style={{
        position: 'absolute',
        left: (x - r) * scale,
        top: (y - r) * scale,
        width: r * 2 * scale,
        height: r * 2 * scale,
        borderRadius: r * scale,
        backgroundColor: color,
      }}
    />
  ));
});
const ARC_DOTS = ARC.map(([x, y]) => [x, y, 1.2] as const);

/**
 * Sky: the sun (the moon at night) climbs its dotted path as habits are finished. As the
 * list scrolls the sky slides up and the sun waits, smaller, just above the hill.
 */
export function SkyHomeHeader({
  scrollY,
  size,
  smile,
  mood,
  label,
  party,
  climb: height,
  children,
}: HomeHeaderProps & {
  /** 0 to 1: how far along its path the sun is. */
  climb: number;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { k, full, small, shift, wordsTop } = size;
  const range = full - small;
  const night = theme.scene === 'night';
  const climb = useSharedValue(height);

  useEffect(() => {
    climb.set(
      reduceMotion
        ? height
        : withSpring(height, CLIMBING)
    );
  }, [climb, height, reduceMotion]);

  const slide = useAnimatedStyle(() => ({
    // Never pulled down past the top edge, so no gap can open above the sky.
    transform: [{ translateY: -Math.min(Math.max(0, scrollY.get()), range) }],
  }));

  const sun = useAnimatedStyle(() => {
    const p = range > 0 ? Math.min(1, Math.max(0, scrollY.get() / range)) : 0;
    const top = interpolate(climb.get(), CLIMB, CLIMB_Y) * k + shift;
    // Scaled about its centre, so the drawn sun is half the difference lower than its box.
    const smallTop = full - (SMALL_SUN.bottom + (SMALL_SUN.size + SUN) / 2) * k;
    return {
      transform: [
        { translateX: interpolate(climb.get(), CLIMB, CLIMB_X) * k },
        { translateY: top + (smallTop - top) * p },
        { scale: 1 - (1 - SMALL_SUN.size / SUN) * p },
      ],
    };
  });

  const words = useAnimatedStyle(() => {
    const p = range > 0 ? Math.min(1, Math.max(0, scrollY.get() / range)) : 0;
    return { opacity: 1 - Math.min(1, p * 2) };
  });

  return (
    <Animated.View style={[styles.header, { height: full }, slide]}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        style={StyleSheet.absoluteFill}>
        <SkyFill />
        <View style={{ position: 'absolute', left: 0, top: shift }}>
          {night ? <Dots dots={STARS} scale={k} color={theme.star} /> : null}
          <Dots dots={ARC_DOTS} scale={k} color={theme.skyPath} />
        </View>
        <Animated.View style={[styles.sun, { width: SUN * k, height: SUN * k }, sun]}>
          {party ? (
            <WeekFaces
              count={party}
              x={(SUN / 2) * k}
              y={(SUN / 2) * k}
              from={50 * k}
              to={92 * k}
              size={30 * k}
              middle={-90}
              step={24}
              scrollY={scrollY}
              range={range}
            />
          ) : null}
          <Face size={SUN * k} smile={smile} mood={mood} craters={night} />
        </Animated.View>
        <View style={styles.hill}>
          <Hill edge={HILL} height={70} scale={k} color={theme.background} />
        </View>
      </View>
      <Animated.View style={[{ paddingTop: wordsTop }, words]}>{children}</Animated.View>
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
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  sun: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  hill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
  },
});
