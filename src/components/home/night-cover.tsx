import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';

import { NightScene } from '@/components/face/scenes';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

import { HomeWords } from './home-words';

/** The list fades out before the scene fades in, so there are never two moons. */
export const COVER_FADE = 300;

type NightCoverProps = {
  greeting: string;
  line: string | null;
  label: string;
  wordsTop: number;
  announce: boolean;
  onShowHabits: () => void;
};

/**
 * Sky at night with everything done: the moon asleep over dark hills. The scene is as tall
 * as the whole screen, so its hills run on into the bottom bar. Tap anywhere for the list.
 */
export function NightCover({ greeting, line, label, wordsTop, announce, onShowHabits }: NightCoverProps) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  return (
    <Animated.View
      entering={reduceMotion ? undefined : FadeIn.delay(COVER_FADE).duration(700)}
      exiting={reduceMotion ? undefined : FadeOut.duration(COVER_FADE)}
      style={styles.cover}>
      <View style={styles.scene}>
        <NightScene width={width} height={height} label={label} />
      </View>
      {/* A bigger target for the button below, which is the one screen readers find. */}
      <Pressable
        accessible={false}
        focusable={false}
        importantForAccessibility="no"
        onPress={onShowHabits}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.words, { paddingTop: wordsTop }]}>
        <HomeWords greeting={greeting} line={line} onSky announce={announce} />
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onShowHabits}
        style={({ pressed }) => [styles.show, pressed && styles.pressed]}>
        <ThemedText type="label" themeColor="textSecondary">
          Show habits
        </ThemedText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
    overflow: 'hidden',
  },
  scene: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  words: {
    pointerEvents: 'none',
  },
  show: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    minHeight: 48,
    paddingHorizontal: Spacing.xxl,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
