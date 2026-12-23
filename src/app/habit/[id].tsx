import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SKY_HABIT_HEADER, SkyHabitHeader } from '@/components/face/scenes';
import {
  countDays,
  describeCounts,
  habitStart,
  monthIndex,
  monthName,
  monthWeeks,
  pageTitle,
  pageWeeks,
  weekPages,
} from '@/components/habit/days';
import { MonthFaces } from '@/components/habit/month-faces';
import { PeriodSwipe } from '@/components/habit/period-swipe';
import { PeriodTitle } from '@/components/habit/period-title';
import { PlanFooter } from '@/components/habit/plan-footer';
import { ReminderNote } from '@/components/habit/reminder-note';
import { GridKey, WeekGrid } from '@/components/habit/week-grid';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { BackGlyph } from '@/components/ui/glyphs';
import { IconButton } from '@/components/ui/icon-button';
import { Layout, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { habitLibrary } from '@/data/habits';
import { dayCount, doneWord, pastAction, planLines } from '@/data/sentence';
import { useTheme } from '@/hooks/use-theme';
import type { Habit } from '@/types/habits';
import type { DayKey } from '@/utils/date';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** After the last cell has grown in. Later months simply appear. */
const WAVE_OVER = 900;

/** One habit up close: how many days, a month of faces (or weeks of squares) and the plan. */
export default function HabitPage() {
  const { id, y } = useLocalSearchParams<{ id: string; y?: string }>();
  const { library } = useHabits();
  const habit = library.find((item) => item.id === id);
  return habit ? <HabitView key={habit.id} habit={habit} from={Number(y)} /> : <NotHere />;
}

function HabitView({ habit, from }: { habit: Habit; from: number }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { ledger, startedOn, daysFor, isActive, setHabitActive } = useHabits();
  const arrive = useArrival(from);
  const wave = useWave();

  const sky = theme.scene !== 'ink';
  const { count } = daysFor(habit.id);
  const original = habitLibrary.find((item) => item.id === habit.id)?.title;
  const start = habitStart(ledger, habit.id, startedOn[habit.id]);
  const paddingTop = Math.max(Spacing.xl, insets.top + Spacing.sm);
  const gridWidth = Math.min(width, Layout.maxContentWidth) - Layout.screenPadding * 2;
  // Seven 48 px targets don't fit between the margins of a small phone.
  const bleed = Math.max(0, Math.min(12, (7 * 48 - gridWidth) / 2));

  const openDay = (date: DayKey) =>
    router.push({ pathname: '/day/[date]', params: { date, habit: habit.id } });

  const top = (
    <>
      <IconButton label="Back" onPress={goBack} style={styles.back}>
        <BackGlyph color={sky ? theme.onSky : theme.text} />
      </IconButton>
      <Animated.View style={arrive}>
        <Headline count={count} past={pastAction(habit, original)} sky={sky} width={width} />
      </Animated.View>
    </>
  );
  const shared = { habit, start, startedOn: startedOn[habit.id], width: gridWidth, wave, openDay };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.page}
      showsVerticalScrollIndicator={false}
      bounces={!sky}
      overScrollMode={sky ? 'never' : 'auto'}>
      {sky ? (
        <SkyTop width={width} paddingTop={paddingTop}>
          {top}
        </SkyTop>
      ) : (
        <View style={[styles.column, { paddingTop }]}>{top}</View>
      )}
      <Animated.View
        style={[
          styles.column,
          styles.body,
          { paddingBottom: Math.max(Spacing.xxxl, insets.bottom + Spacing.lg) },
          arrive,
        ]}>
        {sky ? (
          <Weeks {...shared} doneWord={doneWord(habit, original)} />
        ) : (
          <Month {...shared} width={gridWidth + bleed * 2} bleed={bleed} />
        )}
        <ReminderNote habit={habit} ledger={ledger} />
        <PlanFooter
          plan={planLines(habit, original)}
          archived={!isActive(habit.id)}
          onEdit={() => router.push({ pathname: '/add-habit', params: { id: habit.id } })}
          onBringBack={() => setHabitActive(habit.id, true)}
          onBreathe={habit.id === 'breathing' ? () => router.push('/breathing') : undefined}
        />
      </Animated.View>
    </ScrollView>
  );
}

// ─── The count ──────────────────────────────────────────────────────────────

type HeadlineProps = { count: number; past: string | null; sky: boolean; width: number };

/** "26 days / you showed up and stretched". Before the first day: an open invitation. */
function Headline({ count, past, sky, width }: HeadlineProps) {
  const { fontScale } = useWindowDimensions();
  // On the sky the line breaks early, so it stays clear of the sun.
  const join = sky ? '\n' : ' ';
  const words =
    count === 0 ? `is whenever${join}you like` : `you showed up${past ? `${join}and ${past}` : ''}`;
  const color = sky ? 'onSky' : undefined;
  return (
    <View accessible accessibilityRole="header" style={sky ? styles.skyHeadline : styles.headline}>
      <ThemedText type="count" themeColor={color ?? 'text'}>
        {count === 0 ? 'Day one' : dayCount(count)}
      </ThemedText>
      <ThemedText
        type="lead"
        themeColor={color ?? 'textSecondary'}
        style={sky && fontScale <= BESIDE_SUN && { maxWidth: (width / Layout.designWidth) * 196 * fontScale }}>
        {words}
      </ThemedText>
    </View>
  );
}

/** Up to this text size the words fit beside the sun. Larger text goes above it instead. */
const BESIDE_SUN = 1.15;
/** The lowest the words may reach in the picture: beside the sun, or above it. */
const WORDS_END = { beside: 246, above: 156 };

/** The sky with the sun peeking in. With large text the sky simply gets taller. */
function SkyTop({ width, paddingTop, children }: { width: number; paddingTop: number; children: ReactNode }) {
  const theme = useTheme();
  const [wordsEnd, setWordsEnd] = useState(0);
  const { fontScale } = useWindowDimensions();
  const k = width / Layout.designWidth;
  const lowest = fontScale <= BESIDE_SUN ? WORDS_END.beside : WORDS_END.above;
  const taller = Math.max(0, wordsEnd - lowest * k);
  return (
    <View style={{ height: SKY_HABIT_HEADER * k + taller, backgroundColor: theme.skyTop }}>
      <View style={styles.scene}>
        <SkyHabitHeader width={width} />
      </View>
      <View
        style={[styles.column, { paddingTop }]}
        onLayout={({ nativeEvent }) => setWordsEnd(Math.round(nativeEvent.layout.height))}>
        {children}
      </View>
    </View>
  );
}

// ─── The days ───────────────────────────────────────────────────────────────

type DaysProps = {
  habit: Habit;
  start: DayKey;
  startedOn?: DayKey;
  width: number;
  wave: boolean;
  openDay: (date: DayKey) => void;
};

function Month({ habit, start, startedOn, width, wave, openDay, bleed }: DaysProps & { bleed: number }) {
  const { ledger } = useHabits();
  const last = monthIndex(ledger.today);
  const first = Math.min(last, monthIndex(start));
  // How many months back, so the page stays on "this month" when a new one begins.
  const [back, setBack] = useState(0);
  const month = Math.max(first, last - back);
  const weeks = monthWeeks(ledger, habit, month, startedOn);
  const change = (next: number) => setBack(last - next);
  const range = { period: month, first, last, onChange: change };

  return (
    <View style={styles.month}>
      <PeriodTitle
        {...range}
        title={monthName(month, ledger.today)}
        summary={describeCounts(countDays(weeks.flat(), ledger.today))}
        nameOf={(index) => monthName(index, ledger.today)}
      />
      <PeriodSwipe {...range}>
        <View style={{ marginHorizontal: -bleed }}>
          <MonthFaces
            key={month}
            weeks={weeks}
            today={ledger.today}
            width={width}
            wave={wave}
            onDay={openDay}
          />
        </View>
      </PeriodSwipe>
    </View>
  );
}

function Weeks({ habit, start, startedOn, width, wave, openDay, doneWord }: DaysProps & { doneWord: string }) {
  const { ledger } = useHabits();
  const { today } = ledger;
  const oldest = weekPages(today, start) - 1;
  const [back, setBack] = useState(0);
  const page = Math.min(back, oldest);
  const weeks = pageWeeks(ledger, habit, page, start, startedOn);
  const titleOf = (index: number) => pageTitle(today, index, start);
  // Pages count back in time, periods count forward.
  const range = { period: -page, first: -oldest, last: 0, onChange: (next: number) => setBack(-next) };

  return (
    <View style={styles.weeks}>
      <PeriodTitle {...range} title={titleOf(page)} nameOf={(period) => titleOf(-period)} />
      <PeriodSwipe {...range}>
        <WeekGrid
          key={page}
          weeks={weeks}
          today={today}
          start={start}
          width={width}
          wave={wave}
          onDay={openDay}
        />
      </PeriodSwipe>
      <GridKey weeks={weeks} doneWord={doneWord} />
    </View>
  );
}

// ─── Motion ─────────────────────────────────────────────────────────────────

/** The page rises (or settles) into place from the Home row that was tapped. */
function useArrival(from: number) {
  const reduceMotion = useReducedMotion();
  const offset = Number.isFinite(from) ? Math.max(-60, Math.min(120, (from - 130) * 0.25)) : 16;
  const arrived = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (!reduceMotion) arrived.set(withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }));
  }, [arrived, reduceMotion]);
  return useAnimatedStyle(() => ({
    opacity: arrived.get(),
    transform: [{ translateY: (1 - arrived.get()) * offset }],
  }));
}

/** True for the first moment only, while the days fill in. */
function useWave(): boolean {
  const reduceMotion = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setPlaying(false), WAVE_OVER);
    return () => clearTimeout(timer);
  }, []);
  return playing && !reduceMotion;
}

// ─── Not found ──────────────────────────────────────────────────────────────

function NotHere() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.page,
        styles.column,
        styles.notHere,
        {
          paddingTop: Math.max(Spacing.xl, insets.top + Spacing.sm),
          paddingBottom: Math.max(Spacing.xxxl, insets.bottom + Spacing.lg),
        },
      ]}>
      <IconButton label="Back" onPress={goBack} style={styles.back}>
        <BackGlyph color={theme.text} />
      </IconButton>
      <View style={styles.notHereWords}>
        <ThemedText type="largeTitle" accessibilityRole="header">
          This habit isn&apos;t on this phone
        </ThemedText>
        <ThemedText type="lead" themeColor="textSecondary">
          Everything else is on Home.
        </ThemedText>
      </View>
      <View style={styles.home}>
        <Button label="Go to Home" onPress={() => router.replace('/')} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
  },
  column: {
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Layout.screenPadding,
  },
  body: {
    flexGrow: 1,
  },
  // The arrow itself lines up with the text; the target around it is 48 px.
  back: {
    marginLeft: -14,
  },
  headline: {
    marginTop: Spacing.xl,
    gap: 10,
  },
  skyHeadline: {
    marginTop: 14,
    gap: 10,
  },
  scene: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  month: {
    paddingTop: Spacing.huge,
    gap: Spacing.lg,
  },
  weeks: {
    paddingTop: Spacing.lg,
    gap: Spacing.xl,
  },
  notHere: {
    gap: Spacing.xl,
  },
  notHereWords: {
    gap: 10,
  },
  home: {
    marginTop: 'auto',
  },
});
