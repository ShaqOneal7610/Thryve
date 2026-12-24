import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** The words of the promise, also used when asking for notification permission. */
export const NOTIFICATION_PROMISE =
  'One reminder a day at most. Never at night. Just your cue and one small thing. Never about your mood.';

/**
 * The Notification Promise, in plain words. Shown in Settings and in onboarding when asking
 * for notification permission. The scheduler enforces every line of it in code.
 */
export function NotificationPromise() {
  const theme = useTheme();

  return (
    <Card style={[styles.card, { backgroundColor: theme.accentSoft, boxShadow: 'none' }]}>
      <Icon name={{ ios: 'bell', android: 'notifications', web: 'notifications' }} size={22} />
      <View style={styles.text}>
        <ThemedText type="headline">Our promise</ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary">
          {NOTIFICATION_PROMISE}
        </ThemedText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  text: {
    flex: 1,
    gap: Spacing.xs,
  },
});
