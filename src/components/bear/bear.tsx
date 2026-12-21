import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { BearColors, BearFeatureColor, type BearColorName } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';

type BearProps = {
  /** Overall width/height in points. */
  size?: number;
  mood?: 'happy' | 'sleepy';
  /** Overrides the user's chosen colour (used for previews in Settings). */
  color?: BearColorName;
  /** Slow breathing motion. Skipped automatically when reduced motion is on. */
  breathe?: boolean;
  /**
   * `hug`: arms open wide (the Comeback Hug). `blanket`: tucked under a blanket up to the
   * chin (Rough Day Mode). The bear never looks sad or worried in any pose.
   */
  pose?: 'hug' | 'blanket';
};

/**
 * Thryve's bear mascot, drawn from simple shapes so it can take any fur colour.
 * All geometry is proportional to `size`.
 */
export function Bear({ size = 120, mood = 'happy', color, breathe = true, pose }: BearProps) {
  const { bearColor, colors } = usePreferences();
  const fur = BearColors[color ?? bearColor];
  const reduceMotion = useReducedMotion();
  const breath = useSharedValue(0);

  useEffect(() => {
    if (!breathe || reduceMotion) {
      breath.set(0);
      return;
    }
    breath.set(
      withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true)
    );
    return () => cancelAnimation(breath);
  }, [breathe, reduceMotion, breath]);

  const breathingStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -breath.get() * size * 0.015 }, { scale: 1 + breath.get() * 0.02 }],
  }));

  const s = (fraction: number) => fraction * size;
  const circle = (diameter: number, left: number, top: number): ViewStyle => ({
    position: 'absolute',
    width: s(diameter),
    height: s(diameter),
    borderRadius: s(diameter) / 2,
    left: s(left),
    top: s(top),
  });
  const oval = (width: number, height: number, left: number, top: number): ViewStyle => ({
    position: 'absolute',
    width: s(width),
    height: s(height),
    borderRadius: s(Math.max(width, height)),
    left: s(left),
    top: s(top),
  });

  const sleepy = mood === 'sleepy';
  const eyeTop = 0.45;

  return (
    <Animated.View
      style={[{ width: size, height: size }, breathingStyle]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        pose === 'hug'
          ? 'A happy bear with its arms open for a hug'
          : pose === 'blanket'
            ? 'A cosy bear under a blanket'
            : sleepy
              ? 'A sleepy bear'
              : 'A happy bear'
      }>
      {pose === 'hug' ? (
        <>
          {/* Arms, open wide behind the head */}
          <View style={[oval(0.2, 0.52, -0.08, 0.5), styles.armLeft, { backgroundColor: fur.fur }]} />
          <View style={[oval(0.2, 0.52, 0.88, 0.5), styles.armRight, { backgroundColor: fur.fur }]} />
          <View style={[circle(0.2, -0.17, 0.46), { backgroundColor: fur.fur }]} />
          <View style={[circle(0.2, 0.97, 0.46), { backgroundColor: fur.fur }]} />
        </>
      ) : null}
      {/* Ears */}
      <View style={[circle(0.3, 0.1, 0.08), { backgroundColor: fur.fur }]} />
      <View style={[circle(0.3, 0.6, 0.08), { backgroundColor: fur.fur }]} />
      <View style={[circle(0.16, 0.17, 0.15), { backgroundColor: fur.innerEar }]} />
      <View style={[circle(0.16, 0.67, 0.15), { backgroundColor: fur.innerEar }]} />

      {/* Head */}
      <View style={[circle(0.8, 0.1, 0.16), { backgroundColor: fur.fur }]} />

      {/* Cheeks */}
      <View style={[oval(0.12, 0.07, 0.2, 0.6), styles.blush, { backgroundColor: colors.blush }]} />
      <View style={[oval(0.12, 0.07, 0.68, 0.6), styles.blush, { backgroundColor: colors.blush }]} />

      {/* Eyes */}
      {sleepy ? (
        <>
          <View style={[styles.closedEye, closedEye(s, 0.31, eyeTop)]} />
          <View style={[styles.closedEye, closedEye(s, 0.6, eyeTop)]} />
        </>
      ) : (
        <>
          <View style={[circle(0.075, 0.33, eyeTop), { backgroundColor: BearFeatureColor }]} />
          <View style={[circle(0.075, 0.595, eyeTop), { backgroundColor: BearFeatureColor }]} />
        </>
      )}

      {/* Muzzle, nose and smile */}
      <View style={[oval(0.34, 0.24, 0.33, 0.55), { backgroundColor: fur.muzzle }]} />
      <View style={[oval(0.12, 0.075, 0.44, 0.58), { backgroundColor: BearFeatureColor }]} />
      <View
        style={[
          styles.smile,
          {
            width: s(0.1),
            height: s(0.05),
            left: s(0.45),
            top: s(0.645),
            borderBottomLeftRadius: s(0.05),
            borderBottomRightRadius: s(0.05),
            borderWidth: Math.max(1.5, s(0.016)),
          },
        ]}
      />

      {pose === 'blanket' ? (
        <View
          style={[
            styles.blanket,
            {
              left: s(0.02),
              top: s(0.66),
              width: s(0.96),
              height: s(0.42),
              borderTopLeftRadius: s(0.48),
              borderTopRightRadius: s(0.48),
              backgroundColor: colors.accentSoft,
              borderColor: colors.accent,
              borderWidth: Math.max(1, s(0.012)),
            },
          ]}>
          {[0.2, 0.4, 0.6, 0.8].map((left) => (
            <View
              key={left}
              style={[
                styles.stitch,
                { left: `${left * 100}%`, width: Math.max(1, s(0.01)), backgroundColor: colors.accent },
              ]}
            />
          ))}
        </View>
      ) : null}

      {sleepy ? (
        <ThemedText
          type="headline"
          themeColor="textTertiary"
          style={[
            styles.snore,
            { left: s(0.9), top: s(-0.12), fontSize: s(0.22), lineHeight: s(0.26) },
          ]}>
          z
        </ThemedText>
      ) : null}
    </Animated.View>
  );
}

function closedEye(s: (fraction: number) => number, left: number, top: number): ViewStyle {
  return {
    width: s(0.12),
    height: s(0.06),
    left: s(left - 0.01),
    top: s(top),
    borderBottomLeftRadius: s(0.06),
    borderBottomRightRadius: s(0.06),
    borderWidth: Math.max(2, s(0.028)),
  };
}

const styles = StyleSheet.create({
  blush: {
    opacity: 0.75,
  },
  closedEye: {
    position: 'absolute',
    borderColor: 'transparent',
    borderBottomColor: BearFeatureColor,
  },
  smile: {
    position: 'absolute',
    borderColor: 'transparent',
    borderBottomColor: BearFeatureColor,
  },
  snore: {
    position: 'absolute',
  },
  armLeft: {
    transform: [{ rotate: '40deg' }],
  },
  armRight: {
    transform: [{ rotate: '-40deg' }],
  },
  blanket: {
    position: 'absolute',
    overflow: 'hidden',
  },
  stitch: {
    position: 'absolute',
    top: '18%',
    bottom: 0,
    opacity: 0.35,
  },
});
