import { memo, useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

import { Hill } from './curve';
import { Face, FaceFeatures, type FaceMood } from './face';
import { dotsAlong, GIANT, PEEK, type Cubic } from './geometry';

/** Design sizes, in the units of the pictures (390 wide). */
export const INK_HEADER = 262;
export const SKY_HEADER = 382;
export const SKY_HABIT_HEADER = 356;

/** Says what the header face shows, for screen readers. */
export function faceLabel(done: number, total: number, asleep: boolean): string {
  if (asleep) return 'The face is asleep. Everything is done for today';
  if (total > 0 && done >= total) return 'The face has its widest smile';
  return 'A calm, smiling face. Its smile grows with each habit';
}

type SceneProps = {
  /** Width of the screen. Everything scales from it. */
  width: number;
  /** 0 to 1: how much of today is done. */
  smile: number;
  mood?: FaceMood;
  label?: string;
};

/** Ink: a huge face hanging from the top edge, cropped by the screen. */
export function InkHeader({ width, smile, mood, label }: SceneProps) {
  const theme = useTheme();
  const k = width / GIANT.box;
  const radius = 250 * k;
  return (
    <View
      accessible={!!label}
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.clip, { width, height: INK_HEADER * k }]}>
      <View
        style={{
          position: 'absolute',
          left: 195 * k - radius,
          top: 6 * k - radius,
          width: radius * 2,
          height: radius * 2,
          borderRadius: radius,
          backgroundColor: theme.bigFace,
        }}
      />
      <FaceFeatures geometry={GIANT} scale={k} color={theme.faceFeature} smile={smile} mood={mood} />
    </View>
  );
}

const gradient = (top: string, bottom: string): ViewStyle => ({
  backgroundImage: `linear-gradient(${top}, ${bottom})`,
}) as ViewStyle;

/** The sky, top to bottom. The one place a gradient is used. */
export function SkyFill() {
  const theme = useTheme();
  return <View style={[StyleSheet.absoluteFill, gradient(theme.skyTop, theme.skyBottom)]} />;
}

const HOME_HILL: Cubic[] = [
  [[0, 34], [80, 0], [150, 12], [220, 30]],
  [[220, 30], [290, 48], [340, 44], [390, 24]],
];
const HABIT_HILL: Cubic[] = [
  [[0, 20], [70, -6], [140, 10], [210, 28]],
  [[210, 28], [280, 46], [330, 44], [390, 24]],
];
const NIGHT_HILL: Cubic[] = [
  [[0, 34], [80, 0], [150, 12], [220, 30]],
  [[220, 30], [290, 48], [340, 44], [390, 24]],
];

const ARC_DOTS = dotsAlong([[-40, 420], [40, 170], [350, 170], [430, 420]], 10).filter(
  ([x, y]) => x > -3 && x < 393 && y < 384
);

const DottedArc = memo(function DottedArc({ scale, color }: { scale: number; color: string }) {
  return ARC_DOTS.map(([x, y]) => (
    <View
      key={x}
      style={{
        position: 'absolute',
        left: (x - 1.2) * scale,
        top: (y - 1.2) * scale,
        width: 2.4 * scale,
        height: 2.4 * scale,
        borderRadius: 1.2 * scale,
        backgroundColor: color,
      }}
    />
  ));
});

/** Where the sun sits for each quarter of the day's habits. */
/** A spring, so ticking again part way up carries on without a stop. */
const CLIMBING = { duration: 800, dampingRatio: 0.85 };
const CLIMB = [0, 0.25, 0.5, 0.75, 1];
const CLIMB_X = [14, 42, 76, 102, 120];
const CLIMB_Y = [262, 216, 178, 160, 146];

/** Sky: the face is the sun (or the moon) and climbs a dotted arc as habits are finished. */
export function SkyHeader({ width, smile, mood, label }: SceneProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const k = width / 390;
  const climb = useSharedValue(smile);
  const night = theme.scene === 'night';

  useEffect(() => {
    climb.set(
      reduceMotion ? smile : withSpring(smile, CLIMBING)
    );
  }, [climb, smile, reduceMotion]);

  const sunStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(climb.get(), CLIMB, CLIMB_X) * k },
      { translateY: interpolate(climb.get(), CLIMB, CLIMB_Y) * k },
    ],
  }));

  return (
    <View
      accessible={!!label}
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.clip, { width, height: SKY_HEADER * k }]}>
      <SkyFill />
      {night ? <Stars scale={k} below={SKY_HEADER - 60} /> : null}
      <DottedArc scale={k} color={theme.skyPath} />
      <Animated.View style={[styles.origin, sunStyle]}>
        <Face size={150 * k} smile={smile} mood={mood} craters={night} />
      </Animated.View>
      <View style={styles.bottom}>
        <Hill edge={HOME_HILL} height={70} scale={k} color={theme.background} />
      </View>
    </View>
  );
}

/** Sky habit page: the sun peeks in from the right behind a hill. */
export function SkyHabitHeader({ width }: { width: number }) {
  const theme = useTheme();
  const k = width / 390;
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.clip, { width, height: SKY_HABIT_HEADER * k }]}>
      <SkyFill />
      {theme.scene === 'night' ? <Stars scale={k} below={SKY_HABIT_HEADER - 60} /> : null}
      <Face
        size={230 * k}
        geometry={PEEK}
        craters={theme.scene === 'night'}
        smile={1}
        style={{ position: 'absolute', right: -46 * k, bottom: -34 * k }}
      />
      <View style={styles.bottom}>
        <Hill edge={HABIT_HILL} height={60} scale={k} color={theme.background} />
      </View>
    </View>
  );
}

// x, y, radius: the stars from the night picture.
const STARS = [
  [247, 478, 1.3], [146, 235, 1], [356, 168, 1.3], [267, 402, 2], [51, 336, 2], [325, 523, 1],
  [204, 251, 2], [241, 536, 1.3], [90, 251, 1], [36, 221, 1], [269, 611, 2], [42, 561, 2],
  [206, 569, 2], [62, 314, 1], [355, 279, 2], [225, 620, 1], [146, 272, 1.3], [153, 339, 1],
  [112, 527, 1], [220, 193, 1.3], [261, 236, 1], [131, 382, 2], [67, 470, 1], [72, 556, 2],
  [111, 601, 1], [179, 169, 1], [78, 441, 1], [266, 208, 2], [264, 440, 1], [225, 200, 1.3],
  [108, 492, 1], [368, 461, 1], [98, 476, 2], [31, 192, 1.3], [294, 514, 2], [86, 546, 1.3],
  [304, 182, 1], [371, 371, 1], [92, 477, 2], [32, 541, 1.3], [355, 432, 2], [299, 561, 2],
  [54, 609, 1.3], [66, 607, 2], [197, 396, 1], [215, 266, 2],
] as const;

const Stars = memo(function Stars({ scale, below = Infinity }: { scale: number; below?: number }) {
  const theme = useTheme();
  return STARS.filter(([, y]) => y < below).map(([x, y, r]) => (
    <View
      key={`${x}-${y}`}
      style={{
        position: 'absolute',
        left: (x - r) * scale,
        top: (y - r) * scale,
        width: r * 2 * scale,
        height: r * 2 * scale,
        borderRadius: r * scale,
        backgroundColor: theme.star,
      }}
    />
  ));
});

/** The whole screen at night once everything is done: the moon asleep over dark hills. */
export function NightScene({ width, height, label }: { width: number; height: number; label?: string }) {
  const theme = useTheme();
  const k = width / 390;
  const hill = 179;
  return (
    <View
      accessible={!!label}
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.clip, { width, height }]}>
      <SkyFill />
      <Stars scale={k} />
      <Face
        size={250 * k}
        mood="asleep"
        craters
        style={{ position: 'absolute', left: 70 * k, top: (270 / 844) * height }}
      />
      <View style={styles.bottom}>
        <Hill edge={NIGHT_HILL} height={hill} scale={k} color={theme.background} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
  origin: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
  },
});
