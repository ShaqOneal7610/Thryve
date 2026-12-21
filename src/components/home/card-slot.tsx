import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Bear } from '@/components/bear/bear';
import { HibernatingBear } from '@/components/bear/hibernating-bear';
import { BearGreeting } from '@/components/home/bear-greeting';
import { ShortNightCard } from '@/components/home/short-night-card';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences, type HomeCard } from '@/context/preferences';
import { isRoughMood, isSlipMorning, latestCheckInOn } from '@/data/gentle';
import { isMorningAfterShortNight } from '@/data/sleep';
import { useTheme } from '@/hooks/use-theme';
import { formatLongDate, fromDayKey } from '@/utils/date';

/** Second lines for the Comeback Hug. Never says how long someone was away. */
const COMEBACK_LINES = [
  (count: number) => `That's comeback number ${count}.`,
  () => 'Welcome back. Pick up right where you are.',
  () => 'You picked it back up today. That’s the part that counts.',
];

/** The slip line blames the day, never the person. */
const SLIP_LINES = [
  'Busy days happen. Today’s a new square.',
  'Yesterday was full. Today is a fresh start.',
  'Some days get loud. Your habits are right here.',
];

/**
 * Home's one card slot. Shows the first card that applies, one at a time:
 * Hibernation > Comeback Hug > Go easy today > Slip line > Short night (for a sleep goal) >
 * the bear's greeting.
 * Every card except Hibernation closes with one tap, until tomorrow.
 */
export function CardSlot() {
  const { ledger, habits, completedOn, comebackDays, showedUpDays, stats, checkIns, isGoEasy, setGoEasy, activePause, endPause } =
    useHabits();
  const { isCardDismissed, dismissCard, pauseReasons, quizAnswers } = usePreferences();
  const today = ledger.today;
  const dismissed = (card: HomeCard) => isCardDismissed(card, today);
  const latest = latestCheckInOn(checkIns, today);
  const doneToday = completedOn(today).length;

  if (activePause) {
    const reason = pauseReasons[activePause.id];
    return (
      <SlotCard label="Hibernation">
        <HibernatingBear size={150} />
        <ThemedText type="title" accessibilityRole="header" style={styles.center}>
          The bear is hibernating
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary" style={styles.center}>
          {reason === 'exams' ? 'Exam time. ' : ''}Since {formatLongDate(fromDayKey(activePause.start))}.
          Your week and your reminder are resting too, and nothing is lost.
        </ThemedText>
        <Button label="Wake the bear" variant="plain" onPress={endPause} />
      </SlotCard>
    );
  }

  if (comebackDays.includes(today) && !dismissed('comeback')) {
    const line = COMEBACK_LINES[stats.comebacks % COMEBACK_LINES.length](stats.comebacks);
    return (
      <SlotCard label="Comeback" onClose={() => dismissCard('comeback', today)}>
        <HugBear />
        <ThemedText type="title" accessibilityRole="header" style={styles.center}>
          Coming back is the habit.
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary" style={styles.center}>
          {line}
        </ThemedText>
      </SlotCard>
    );
  }

  if (latest && isRoughMood(latest.mood) && !dismissed('goEasy')) {
    const on = isGoEasy(today);
    return (
      <SlotCard label="Go easy" onClose={() => dismissCard('goEasy', today)}>
        <Bear size={96} pose="blanket" />
        <ThemedText type="title" accessibilityRole="header" style={styles.center}>
          {on ? 'Going easy today' : 'Go easy today?'}
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary" style={styles.center}>
          {on
            ? 'Every habit is on its tiny version today. Tiny still fills the square.'
            : 'Every habit switches to its tiny version for today. Tiny still fills the square.'}
        </ThemedText>
        {on ? (
          <Button label="Back to full versions" variant="plain" onPress={() => setGoEasy(today, false)} />
        ) : (
          <Button label="Go easy today" variant="secondary" onPress={() => setGoEasy(today, true)} />
        )}
      </SlotCard>
    );
  }

  if (isSlipMorning(ledger, showedUpDays) && !dismissed('slip')) {
    const line = SLIP_LINES[showedUpDays.length % SLIP_LINES.length];
    return (
      <SlotCard label="A new day" onClose={() => dismissCard('slip', today)} quiet>
        <View style={styles.slip}>
          <Icon name={{ ios: 'sunrise', android: 'wb_twilight', web: 'wb_twilight' }} size={24} />
          <ThemedText type="callout" style={styles.slipText}>
            {line}
          </ThemedText>
        </View>
      </SlotCard>
    );
  }

  // The order above is fixed (CLAUDE.md). Goals only decide the tips after it: the
  // short-night tip is for people who asked for better sleep.
  // No goals picked (older installs, or Skip) keeps the tip; otherwise only for a sleep goal.
  const wantsSleep = !quizAnswers?.goals.length || quizAnswers.goals.includes('sleep');
  if (wantsSleep && isMorningAfterShortNight(new Date())) return <ShortNightCard />;

  return <BearGreeting done={doneToday} total={habits.length} />;
}

type SlotCardProps = {
  label: string;
  children: ReactNode;
  /** One tap closes the card until tomorrow. */
  onClose?: () => void;
  /** A smaller, quieter card (the slip line). */
  quiet?: boolean;
};

function SlotCard({ label, children, onClose, quiet }: SlotCardProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();

  return (
    <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(500)}>
      <Card
        style={[
          quiet ? styles.quietCard : styles.card,
          quiet && { backgroundColor: theme.accentSoft, boxShadow: 'none' },
        ]}>
        {children}
        {onClose ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Close the ${label.toLowerCase()} card for today`}
            hitSlop={8}
            onPress={onClose}
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
            <Icon name={{ ios: 'xmark', android: 'close', web: 'close' }} size={16} color="textSecondary" />
          </Pressable>
        ) : null}
      </Card>
    </Animated.View>
  );
}

/** The bear with open arms and a warm glow, scaling in softly once (placeholder hug clip). */
function HugBear() {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const grow = useSharedValue(reduceMotion ? 1 : 0.85);

  useEffect(() => {
    if (!reduceMotion) grow.set(withSpring(1, { damping: 14, stiffness: 120 }));
  }, [grow, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: grow.get() }] }));

  return (
    <View style={[styles.glow, { backgroundColor: theme.accentSoft, boxShadow: `0px 0px 36px ${theme.glow}` }]}>
      <Animated.View style={style}>
        <Bear size={96} pose="hug" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
  },
  quietCard: {
    paddingVertical: Spacing.lg,
    paddingRight: Spacing.huge,
  },
  center: {
    textAlign: 'center',
  },
  close: {
    position: 'absolute',
    top: Spacing.xs,
    right: Spacing.xs,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  glow: {
    width: 150,
    height: 150,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  slip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  slipText: {
    flex: 1,
  },
});
