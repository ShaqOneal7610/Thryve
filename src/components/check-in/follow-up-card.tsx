import { openBrowserAsync } from 'expo-web-browser';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bear } from '@/components/bear/bear';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { tinyFor } from '@/data/habits';
import type { Suggestion, SuggestionId } from '@/data/suggestions';
import type { Habit } from '@/types/habits';

/** Slides up softly; layout animations follow the system reduced-motion setting. */
const ENTER = FadeInDown.springify().damping(22).stiffness(140);

const SUGGESTION_ICONS: Record<SuggestionId, IconName> = {
  breathing: { ios: 'wind', android: 'air', web: 'air' },
  walk: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
  outside: { ios: 'sun.max', android: 'wb_sunny', web: 'wb_sunny' },
};

type SuggestionCardProps = {
  suggestion: Suggestion;
  onAccept: () => void;
  onSkip: () => void;
};

/** One optional small action after a check-in. "Not now" simply closes; nothing is recorded. */
export function SuggestionCard({ suggestion, onAccept, onSkip }: SuggestionCardProps) {
  return (
    <Animated.View entering={ENTER} style={styles.wrap}>
      <ThemedText type="subhead" themeColor="textSecondary">
        Thanks for checking in.
      </ThemedText>
      <Card style={styles.card}>
        <Icon name={SUGGESTION_ICONS[suggestion.id]} size={28} />
        <View style={styles.text}>
          <ThemedText type="headline">{suggestion.question}</ThemedText>
          <ThemedText type="subhead" themeColor="textSecondary">
            {suggestion.detail}
          </ThemedText>
        </View>
      </Card>
      <View style={styles.actions}>
        <Button label={suggestion.action} onPress={onAccept} />
        <Button label="Not now" variant="plain" onPress={onSkip} />
      </View>
    </Animated.View>
  );
}

type GoEasyCardProps = {
  habits: Habit[];
  onAccept: () => void;
  onSkip: () => void;
};

/** A habit with no tiny version of its own would repeat its title; say what counts instead. */
function tinyPreview(habit: Habit): string {
  const tiny = tinyFor(habit);
  return tiny.trim().toLowerCase() === habit.title.trim().toLowerCase() ? 'any small part of it' : tiny;
}

/**
 * Rough Day Mode, after a check-in at mood 0 or 1: an offer to switch every habit to its
 * tiny version for today. "Not today" just closes; nothing is recorded against anyone.
 */
export function GoEasyCard({ habits, onAccept, onSkip }: GoEasyCardProps) {
  return (
    <Animated.View entering={ENTER} style={styles.wrap}>
      <Card style={[styles.card, styles.centerCard]}>
        <Bear size={110} pose="blanket" />
        <ThemedText type="title" style={styles.center}>
          Go easy today?
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary" style={styles.center}>
          Every habit switches to its tiny version for today. Tiny still fills the square.
        </ThemedText>
        {habits.length ? (
          <View style={styles.preview}>
            {habits.map((habit) => (
              <View key={habit.id} style={styles.previewRow} accessible>
                <ThemedText type="footnote" themeColor="textTertiary" style={styles.previewFrom}>
                  {habit.title}
                </ThemedText>
                <ThemedText type="footnote" themeColor="textSecondary" style={styles.previewTo}>
                  becomes{' '}
                  <ThemedText type="footnote" style={styles.bold}>
                    {tinyPreview(habit)}
                  </ThemedText>
                </ThemedText>
              </View>
            ))}
          </View>
        ) : null}
      </Card>
      <View style={styles.actions}>
        <Button label="Go easy today" onPress={onAccept} />
        <Button label="Not today" variant="plain" onPress={onSkip} />
      </View>
    </Animated.View>
  );
}

/**
 * The one escalation path: shown when 10 of the last 14 check-in days were low, never
 * from a single day. Calm and factual; it offers support without describing or judging
 * how someone feels. "Not now" keeps it away for 14 days.
 */
export function SupportCard({ onNotNow }: { onNotNow: () => void }) {
  return (
    <Animated.View entering={ENTER} style={styles.wrap}>
      <Card style={styles.card}>
        <Icon name={{ ios: 'heart', android: 'favorite', web: 'favorite' }} size={28} />
        <View style={styles.text}>
          <ThemedText type="headline">Hard stretch lately?</ThemedText>
          <ThemedText type="subhead" themeColor="textSecondary">
            Talking to someone can help. In the US you can call or text 988, any time. It&apos;s
            free and confidential.
          </ThemedText>
        </View>
      </Card>
      <View style={styles.actions}>
        <Button label="Call 988" onPress={() => Linking.openURL('tel:988').catch(() => {})} />
        <Button
          label="Text 988"
          variant="plain"
          onPress={() => Linking.openURL('sms:988').catch(() => {})}
        />
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityHint="Opens findahelpline.com"
        onPress={() => openBrowserAsync('https://findahelpline.com').catch(() => {})}
        style={({ pressed }) => [styles.fallback, pressed && styles.pressed]}>
        <ThemedText type="footnote" themeColor="textSecondary" style={styles.center}>
          Outside the US or Canada? Find a local line at{' '}
          <ThemedText type="footnote" themeColor="accentText">
            findahelpline.com
          </ThemedText>
        </ThemedText>
      </Pressable>
      <Button label="Not now" variant="plain" onPress={onNotNow} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.lg,
  },
  card: {
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  text: {
    gap: Spacing.xs,
  },
  actions: {
    gap: Spacing.xs,
  },
  fallback: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  center: {
    textAlign: 'center',
  },
  centerCard: {
    alignItems: 'center',
  },
  preview: {
    alignSelf: 'stretch',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  previewRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  previewFrom: {
    flex: 1,
  },
  previewTo: {
    flex: 1.2,
  },
  bold: {
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
