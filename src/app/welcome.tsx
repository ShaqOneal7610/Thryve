import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  ScrollView,
  StyleSheet,
  type Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SmallFace } from '@/components/face/face';
import { InkHeader, SKY_HEADER, SkyHeader } from '@/components/face/scenes';
import { growIn } from '@/components/habit/month-faces';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { softTap } from '@/utils/haptics';
import { moveFocusTo } from '@/utils/move-focus';

const SLIDES = [
  { title: 'Small habits, one happy face.', line: 'It smiles a little more with everything you do.' },
  { title: 'Tie each one to your day.', line: null },
  { title: 'Rest days count too.', line: 'Take a day off when you need one. Come back whenever you like.' },
] as const;

/** The example on the second slide, one piece at a time. */
const SENTENCE: { text: string; quiet?: boolean }[][] = [
  [{ text: 'After', quiet: true }, { text: 'I brush my teeth,' }],
  [{ text: 'I will', quiet: true }, { text: 'stretch.' }],
];

/** How wide the smile is on each slide. The sun starts high enough to show it. */
const INK_SMILES = [0.1, 0.5, 1];
const SKY_SMILES = [0.3, 0.6, 1];

/** The empty sky above the sun, in the units of the pictures. Short screens lose some of it. */
const SPARE_SKY = 110;

/** A week with two rest days, for the third slide. */
const WEEK = ['done', 'done', 'rest', 'done', 'done', 'rest', 'done'] as const;

/** First launch: three short slides under one big face, then straight to a first habit. */
export default function WelcomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;
  const slide = SLIDES[index];
  const ink = theme.scene === 'ink';
  const Header = ink ? InkHeader : SkyHeader;
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const short = height < 700;
  const headerWidth = Math.min(width, Layout.maxContentWidth);
  const scale = headerWidth / Layout.designWidth;
  const cropped = ink
    ? 0
    : Math.min(SPARE_SKY * scale, Math.max(0, SKY_HEADER * scale - height * 0.46));

  const titleRef = useRef<ComponentRef<typeof Text>>(null);
  const show = useCallback((next: number) => {
    setIndex(next);
    // The Back button a screen reader was on isn't there on the first slide.
    if (next === 0) moveFocusTo(titleRef);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    const { title, line } = SLIDES[next];
    AccessibilityInfo.announceForAccessibility(`${title} ${line ?? 'After I brush my teeth, I will stretch.'}`);
  }, []);

  // Android's back button goes to the slide before.
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        if (index === 0) return false;
        show(index - 1);
        return true;
      });
      return () => back.remove();
    }, [index, show])
  );

  const rise = (order: number) =>
    reduceMotion ? undefined : FadeInDown.duration(360).delay(80 + order * 110);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {/* It sits on the big face or the sky. Only the white face and the day sky are light. */}
      <StatusBar style={theme.scene === 'night' || (ink && !theme.isDark) ? 'light' : 'dark'} />
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}>
        <View style={{ marginTop: -cropped }}>
          <Header
            width={headerWidth}
            smile={(ink ? INK_SMILES : SKY_SMILES)[index]}
            mood={last ? 'celebrating' : 'awake'}
          />
        </View>
        <View key={index} style={[styles.content, short && styles.contentShort]}>
          <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(220)}>
            <ThemedText
              ref={titleRef}
              type="sentence"
              accessibilityRole="header"
              maxFontSizeMultiplier={1.5}>
              {slide.title}
            </ThemedText>
          </Animated.View>
          {slide.line ? (
            <Animated.View entering={rise(0)}>
              <ThemedText type="lead" themeColor="textSecondary">
                {slide.line}
              </ThemedText>
            </Animated.View>
          ) : null}
          {index === 1 ? (
            <View
              accessible
              accessibilityLabel="After I brush my teeth, I will stretch."
              style={styles.sentence}>
              {SENTENCE.map((line, row) => (
                <View key={row} style={styles.line}>
                  {line.map((piece, order) => (
                    <Animated.View key={piece.text} entering={rise((row * 2 + order) * 2)}>
                      <ThemedText type="title" themeColor={piece.quiet ? 'textQuiet' : 'text'}>
                        {piece.text}
                      </ThemedText>
                    </Animated.View>
                  ))}
                </View>
              ))}
            </View>
          ) : null}
          {last ? (
            <View
              accessible
              accessibilityLabel="A week with five finished days and two rest days"
              style={styles.week}>
              {WEEK.map((day, order) => (
                <Animated.View
                  key={order}
                  style={!reduceMotion && growIn(200 + order * 70)}>
                  {day === 'done' ? (
                    <SmallFace size={40} />
                  ) : (
                    <View style={[styles.rest, { backgroundColor: theme.restFill }]} />
                  )}
                </Animated.View>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View
        style={[styles.footer, { paddingBottom: Math.max(Spacing.xxxl, insets.bottom + Spacing.lg) }]}>
        {index > 0 ? (
          <Button label="Back" variant="plain" onPress={() => show(index - 1)} />
        ) : null}
        <Button
          label={last ? 'Pick my first habit' : 'Next'}
          accessibilityHint={`Slide ${index + 1} of ${SLIDES.length}`}
          onPress={() => {
            softTap();
            if (last) router.push({ pathname: '/add-habit', params: { first: '1' } });
            else show(index + 1);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
  },
  scroll: {
    flex: 1,
  },
  page: {
    paddingBottom: Spacing.xl,
  },
  content: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.huge,
    gap: Spacing.lg,
  },
  contentShort: {
    paddingTop: Spacing.xl,
    gap: Spacing.md,
  },
  sentence: {
    marginTop: Spacing.sm,
  },
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 6,
  },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
  rest: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  footer: {
    paddingTop: Spacing.sm,
    paddingHorizontal: Layout.screenPadding,
    gap: Spacing.xs,
  },
});
