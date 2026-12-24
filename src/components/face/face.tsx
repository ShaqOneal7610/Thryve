import { memo, useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

import { BendingCurve, Curve } from './curve';
import { SMALL, SUN, type FaceGeometry, type Quad } from './geometry';

/**
 * The Thryve face: a circle, two oval eyes and one curved mouth. It is the Home header,
 * every checkmark and every finished day. It is calm, happy or asleep, and never sad,
 * angry or disappointed: there is no shape here that turns the mouth down.
 */
export type FaceMood = 'awake' | 'asleep' | 'celebrating';

const SMILE = { duration: 450, easing: Easing.out(Easing.cubic) };
/** With nothing done yet the face is calm, with just the start of a smile. */
const CALM = 0.15;
const BLINK_EVERY = 6000;
const BLINK = 150;

/** Happy closed eyes, curved the other way from sleep. */
function joyEye(x: number, geometry: FaceGeometry): Quad {
  const { y, rx, ry } = geometry.eyes;
  return [x - rx * 1.5, y + ry * 0.4, x, y - ry * 1.1, x + rx * 1.5, y + ry * 0.4];
}

type FaceFeaturesProps = {
  geometry: FaceGeometry;
  scale: number;
  color: string;
  /** 0 is calm, with the start of a smile; 1 is the widest smile. */
  smile: number;
  mood?: FaceMood;
};

/** Eyes and mouth only, laid over whatever circle the parent draws. */
export function FaceFeatures({
  geometry,
  scale,
  color,
  smile,
  mood = 'awake',
}: FaceFeaturesProps) {
  const reduceMotion = useReducedMotion();
  const rest = smile < 0.5 ? CALM + smile * (1 - 2 * CALM) : smile;
  const amount = useSharedValue(rest);
  const lids = useSharedValue(1);

  useEffect(() => {
    const target = mood === 'celebrating' ? 1.12 : rest;
    amount.set(reduceMotion ? target : withTiming(target, SMILE));
  }, [amount, rest, mood, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || mood !== 'awake') return;
    // A plain timer: a delayed, repeating animation would keep the phone drawing every frame.
    const timer = setInterval(() => {
      lids.set(
        withSequence(withTiming(0.1, { duration: BLINK }), withTiming(1, { duration: BLINK }))
      );
    }, BLINK_EVERY);
    return () => {
      clearInterval(timer);
      cancelAnimation(lids);
      lids.set(1);
    };
  }, [lids, mood, reduceMotion]);

  const { eyes, sleep } = geometry;
  const lidStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: lids.get() }] }));
  const eye = (x: number): ViewStyle => ({
    position: 'absolute',
    left: (x - eyes.rx) * scale,
    top: (eyes.y - eyes.ry) * scale,
    width: eyes.rx * 2 * scale,
    height: eyes.ry * 2 * scale,
    borderRadius: eyes.rx * scale,
    backgroundColor: color,
  });
  // One set of eyes fades out as the next fades in, both ways.
  const swap = {
    entering: reduceMotion ? undefined : FadeIn.duration(220),
    exiting: reduceMotion ? undefined : FadeOut.duration(180),
    style: StyleSheet.absoluteFill,
  };

  return (
    <LayoutAnimationConfig skipEntering skipExiting>
      {/* Kept as a real view on phones, so the skip above has something to hold on to. */}
      <View collapsable={false} style={StyleSheet.absoluteFill}>
        {mood === 'asleep' ? (
          <Animated.View key="asleep" {...swap}>
            {[sleep.left, sleep.right, sleep.mouth].map((quad, index) => (
              <Curve
                key={index}
                quad={quad}
                stroke={sleep.stroke}
                color={color}
                scale={scale}
                pieces={8}
              />
            ))}
          </Animated.View>
        ) : null}
        {mood === 'celebrating' ? (
          <Animated.View key="joy" {...swap}>
            {[eyes.left, eyes.right].map((x) => (
              <Curve
                key={x}
                quad={joyEye(x, geometry)}
                stroke={geometry.stroke}
                color={color}
                scale={scale}
                pieces={8}
              />
            ))}
          </Animated.View>
        ) : null}
        {mood === 'awake' ? (
          <Animated.View key="eyes" {...swap}>
            <Animated.View style={[eye(eyes.left), OVAL, lidStyle]} />
            <Animated.View style={[eye(eyes.right), OVAL, lidStyle]} />
          </Animated.View>
        ) : null}
        {mood !== 'asleep' ? (
          <Animated.View key="mouth" {...swap}>
            <BendingCurve
              from={geometry.calm}
              to={geometry.wide}
              amount={amount}
              stroke={geometry.stroke}
              color={color}
              scale={scale}
            />
          </Animated.View>
        ) : null}
      </View>
    </LayoutAnimationConfig>
  );
}

/** Percentages make a true ellipse on every platform, not a pill. */
const OVAL: ViewStyle = { borderRadius: '50%' as unknown as number };

type FaceProps = {
  size: number;
  smile?: number;
  mood?: FaceMood;
  geometry?: FaceGeometry;
  /** Circle and feature colours. Default to the theme's big face. */
  color?: string;
  feature?: string;
  /** Soft craters, which turn the face into the moon. */
  craters?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Read by screen readers. Leave out when nearby text already says it. */
  label?: string;
};

const CRATERS = [
  { x: 112, y: 34, r: 11 },
  { x: 26, y: 100, r: 8 },
  { x: 118, y: 112, r: 6 },
];

/** A round face: the sun, the moon, the theme picker, empty states and first launch. */
export function Face({
  size,
  smile = 0.5,
  mood = 'awake',
  geometry = SUN,
  color,
  feature,
  craters,
  style,
  label,
}: FaceProps) {
  const theme = useTheme();
  const scale = size / geometry.box;

  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color ?? theme.bigFace },
        style,
      ]}>
      {craters
        ? CRATERS.map(({ x, y, r }) => (
            <View
              key={x}
              style={{
                position: 'absolute',
                left: (x - r) * scale,
                top: (y - r) * scale,
                width: r * 2 * scale,
                height: r * 2 * scale,
                borderRadius: r * scale,
                backgroundColor: theme.crater,
              }}
            />
          ))
        : null}
      <FaceFeatures
        geometry={geometry}
        scale={scale}
        color={feature ?? theme.faceFeature}
        smile={smile}
        mood={mood}
      />
    </View>
  );
}

type SmallFaceProps = {
  size?: number;
  color?: string;
  feature?: string;
  /** Marks the tiny version with a small dot. It counts exactly the same. */
  tiny?: boolean;
};

/** The small smiley: a checkmark on Home and a finished day in the month. Still, and cheap. */
export const SmallFace = memo(function SmallFace({ size = 44, color, feature, tiny }: SmallFaceProps) {
  const theme = useTheme();
  const scale = size / SMALL.box;
  const { eyes } = SMALL;
  const ink = feature ?? theme.faceFeature;
  const dot = size * 0.27;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color ?? theme.face,
      }}>
      {[eyes.left, eyes.right].map((x) => (
        <View
          key={x}
          style={[
            {
              position: 'absolute',
              left: (x - eyes.rx) * scale,
              top: (eyes.y - eyes.ry) * scale,
              width: eyes.rx * 2 * scale,
              height: eyes.ry * 2 * scale,
              backgroundColor: ink,
            },
            OVAL,
          ]}
        />
      ))}
      <Curve quad={SMALL.mouth} stroke={SMALL.stroke} color={ink} scale={scale} />
      {tiny ? (
        <View
          style={{
            position: 'absolute',
            right: -1,
            top: -1,
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            borderWidth: 2,
            borderColor: theme.background,
            backgroundColor: theme.textSecondary,
          }}
        />
      ) : null}
    </View>
  );
});
