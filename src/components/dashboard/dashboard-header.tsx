import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Radius, Spacing } from '@/constants/theme';

type DashboardHeaderProps = {
  /** Letter shown in the avatar until profile photos exist. */
  initial: string;
};

export function DashboardHeader({ initial }: DashboardHeaderProps) {
  return (
    <View style={styles.header}>
      <View>
        <ThemedText type="wordmark" themeColor="accent" accessibilityRole="header">
          THRYVE
        </ThemedText>
        <ThemedText type="tagline" themeColor="textMuted" style={styles.tagline}>
          YOUR WELLNESS, YOUR WAY.
        </ThemedText>
      </View>
      <View style={styles.avatar} accessibilityLabel="Your profile">
        <ThemedText themeColor="accent" style={styles.avatarText}>
          {initial}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tagline: {
    marginTop: Spacing.xs,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
  },
});
