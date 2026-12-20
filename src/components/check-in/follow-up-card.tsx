import { openBrowserAsync } from 'expo-web-browser';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import type { Suggestion, SuggestionId } from '@/data/suggestions';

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

/**
 * Shown instead of a suggestion when the lowest face is picked twice in a row.
 * Calm and factual: it offers support without describing or judging how someone feels.
 */
export function CrisisCard({ onClose }: { onClose: () => void }) {
  return (
    <Animated.View entering={ENTER} style={styles.wrap}>
      <Card style={styles.card}>
        <Icon name={{ ios: 'heart', android: 'favorite', web: 'favorite' }} size={28} />
        <View style={styles.text}>
          <ThemedText type="headline">Someone is here if you want to talk</ThemedText>
          <ThemedText type="subhead" themeColor="textSecondary">
            The 988 Suicide and Crisis Lifeline is free, confidential and
            open any time. Call or text 988.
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
      <Button label="Close" variant="plain" onPress={onClose} />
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
    paddingVertical: Spacing.sm,
  },
  center: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
