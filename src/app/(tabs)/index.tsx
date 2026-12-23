import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import type { FaceMood } from '@/components/face/face';
import { faceLabel } from '@/components/face/scenes';
import { HabitRow } from '@/components/home/habit-row';
import { useHeaderSize } from '@/components/home/header-parts';
import { HomeWords } from '@/components/home/home-words';
import { InkHomeHeader } from '@/components/home/ink-home-header';
import { COVER_FADE, NightCover } from '@/components/home/night-cover';
import { SkyHomeHeader } from '@/components/home/sky-home-header';
import { useWeekParty, type WeekParty } from '@/components/home/use-week-party';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { EdgeFade } from '@/components/ui/edge-fade';
import { Layout, Spacing } from '@/constants/theme';
import { useHabits, type TickResult } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { isEarlyDays } from '@/data/gentle';
import { groupHabits, homeGreeting, homeLine, isAsleep, numberWord, type HomeMoment } from '@/data/today';
import { useHour } from '@/hooks/use-clock';
import { useTheme } from '@/hooks/use-theme';
import { softSuccess, tickTap, tinyTap } from '@/utils/haptics';

/** The last tick pops and the smile widens before the face falls asleep. */
const FALL_ASLEEP = 1400;

/** Rows fade over this much as they slide under the small header, and at the bottom bar. */
const FADE = { top: 28, bottom: 20 };

/** "Week complete. Five days done" */
function weekLine({ count, last }: WeekParty): string {
  const days = `${numberWord(count)} ${count === 1 ? 'day' : 'days'}`;
  // Short enough for one line on a small phone, so it stays clear of the small faces.
  const done = `${days.charAt(0).toUpperCase()}${days.slice(1)} done`;
  return last ? `Last week complete. ${done}` : `Week complete. ${done}`;
}

/** Turns true a moment after `asleep` does, straight away on the first paint. */
function useSettled(asleep: boolean): boolean {
  const [settled, setSettled] = useState(asleep);
  if (!asleep && settled) setSettled(false);
  useEffect(() => {
    if (!asleep || settled) return;
    const timer = setTimeout(() => setSettled(true), FALL_ASLEEP);
    return () => clearTimeout(timer);
  }, [asleep, settled]);
  return asleep && settled;
}

/**
 * Home: the face, a greeting, one short line and today's habits. The main action is the
 * list: tap a circle = done, hold = tiny, tap a row = its page.
 */
export default function HomeScreen() {
  const theme = useTheme();
  const hour = useHour();
  const focused = useIsFocused();
  const { bearCommentsOn } = usePreferences();
  const {
    habits, completedOn, tinyOn, autoDoneOn, toggleHabit, markTiny, isGoEasy, activePause,
    endPause, startedOn, comebackDays, ledger,
  } = useHabits();
  const { today } = ledger;
  const party = useWeekParty(focused);
  const size = useHeaderSize(theme.scene);

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  const completed = completedOn(today);
  const tiny = tinyOn(today);
  const auto = autoDoneOn(today);
  const total = habits.length;
  const done = habits.filter((habit) => completed.includes(habit.id)).length;
  const paused = !!activePause;
  const empty = total === 0;
  const moment: HomeMoment = {
    hour, done, total, paused, cameBack: comebackDays.includes(today), goEasy: isGoEasy(today),
  };

  const asleep = useSettled(isAsleep(moment)) && !party;
  const greeting = homeGreeting(asleep ? moment : { ...moment, done: 0, paused: false });
  // The empty line is the instruction for the button under it, so it always shows.
  const line = !bearCommentsOn && !empty ? null : party ? weekLine(party) : homeLine(moment);
  const mood: FaceMood = party ? 'celebrating' : asleep || paused ? 'asleep' : 'awake';
  const label = party
    ? `A happy, laughing face. ${weekLine(party)}`
    : paused
      ? 'The face is asleep. Everything is paused'
      : faceLabel(done, total, asleep);

  // Sky, everything done at night: the sleeping moon fills the screen until it's tapped.
  const [listShown, setListShown] = useState(false);
  if (!asleep && listShown) setListShown(false);
  const covered = theme.scene === 'night' && asleep && !paused && !listShown;

  const reduceMotion = useReducedMotion();
  const listOpacity = useSharedValue(covered ? 0 : 1);
  useEffect(() => {
    const to = covered ? 0 : 1;
    if (reduceMotion) listOpacity.set(to);
    else if (covered) listOpacity.set(withTiming(to, { duration: COVER_FADE }));
    else listOpacity.set(withDelay(COVER_FADE / 2, withTiming(to, { duration: COVER_FADE })));
  }, [covered, reduceMotion, listOpacity]);
  const listFade = useAnimatedStyle(() => ({ opacity: listOpacity.get() }));
  // Nothing is under the header until it has shrunk all the way.
  const shrinks = size.full - size.small;
  const topFade = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, (scrollY.get() - shrinks) / 12)),
  }));

  /** Soft Signature: a fuller tick in a habit's first two weeks, then the light tap. */
  const respond = (habitId: string, result: TickResult) => {
    if (!result.logged) return;
    if (result.comeback) softSuccess();
    else if (result.kind === 'tiny') tinyTap();
    else tickTap(isEarlyDays(startedOn[habitId], today));
  };

  const ink = theme.scene === 'ink';
  const words = (
    <HomeWords greeting={greeting} line={line} onSky={size.wordsOnSky} announce={focused && !covered} />
  );
  const smile = total ? done / total : 0;
  const header = { scrollY, size, smile, mood, label, party: party?.count ?? null };
  // An empty or paused day isn't waiting for anything, so the sun sits a little higher.
  // The widest smile needs more room than the hill leaves it, so it rises for a week too.
  const climb = empty ? 0.5 : party ? Math.max(0.5, smile) : paused ? Math.max(0.25, smile) : smile;
  // Dark icons over a light face or sky, light icons over a dark one.
  const barStyle = ink ? (theme.isDark ? 'dark' : 'light') : theme.isDark ? 'light' : 'dark';

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {focused ? <StatusBar style={barStyle} /> : null}

      <Animated.View
        style={[styles.screen, listFade]}
        aria-hidden={covered}
        importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={covered}>
        {ink ? (
          <InkHomeHeader {...header} />
        ) : (
          <SkyHomeHeader {...header} climb={climb}>{size.wordsOnSky ? words : null}</SkyHomeHeader>
        )}

        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          alwaysBounceVertical={false}
          contentInsetAdjustmentBehavior="never"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingTop: size.full + (ink ? 26 : 5) }]}>
          {size.wordsOnSky ? null : <View style={styles.words}>{words}</View>}

          <View style={[styles.list, ink ? styles.inkList : styles.skyList]}>
            {paused ? (
              <View style={styles.startAgain}>
                <Button label="Resume" variant="soft" onPress={endPause} />
              </View>
            ) : null}

            {empty ? (
              <View style={styles.empty}>
                <Button label="Add a habit" onPress={() => router.push('/add-habit')} />
              </View>
            ) : null}

            {groupHabits(habits).map((group) => (
              <View key={group.title}>
                <ThemedText
                  type="label"
                  themeColor="textSecondary"
                  accessibilityRole="header"
                  style={styles.heading}>
                  {group.title}
                </ThemedText>
                {group.habits.map((habit) => (
                  <HabitRow
                    key={habit.id}
                    habit={habit}
                    state={tiny.includes(habit.id) ? 'tiny' : completed.includes(habit.id) ? 'done' : 'open'}
                    auto={!!auto[habit.id] && !tiny.includes(habit.id)}
                    quiet={paused}
                    onToggle={() => respond(habit.id, toggleHabit(today, habit.id))}
                    onTiny={() => respond(habit.id, markTiny(today, habit.id))}
                  />
                ))}
              </View>
            ))}
          </View>
        </Animated.ScrollView>
        <EdgeFade from="top" height={FADE.top} style={[{ top: size.small }, topFade]} />
        <EdgeFade from="bottom" height={FADE.bottom} style={styles.bottomFade} />
      </Animated.View>

      {/* No fade when the app opens straight into the night scene. */}
      <LayoutAnimationConfig skipEntering>
        {covered ? (
          <NightCover
            greeting={greeting}
            line={line}
            label={label}
            wordsTop={size.wordsTop}
            announce={focused}
            onShowHabits={() => setListShown(true)}
          />
        ) : null}
      </LayoutAnimationConfig>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: 'hidden',
  },
  content: {
    paddingBottom: Spacing.xxl,
  },
  bottomFade: {
    bottom: 0,
  },
  words: {
    marginBottom: 18,
  },
  list: {
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Layout.screenPadding,
  },
  // Measured from the pictures, where a heading is a touch taller than 18.
  inkList: {
    gap: 19,
  },
  skyList: {
    gap: 11,
  },
  heading: {
    marginBottom: Spacing.xs,
  },
  startAgain: {
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  empty: {
    marginTop: Spacing.sm,
  },
});
