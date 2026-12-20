import { StyleSheet, View } from 'react-native';

import { Bear } from '@/components/bear/bear';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type BearGreetingProps = {
  done: number;
  total: number;
};

function messageFor(done: number, total: number): string {
  if (total === 0) return 'Nothing planned today. Enjoy the quiet.';
  if (done === 0) return 'One small step is all it takes.';
  if (done === total) return 'All done for today. Time to rest.';
  return `${done} of ${total} done. Nice and steady.`;
}

/** The bear with a short, encouraging note about today's progress. */
export function BearGreeting({ done, total }: BearGreetingProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.halo, { backgroundColor: theme.accentSoft }]}>
        <Bear size={104} />
      </View>
      <View style={styles.text}>
        <ThemedText type="headline">{messageFor(done, total)}</ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary">
          Tap a habit when you&apos;ve done it.
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xl,
  },
  halo: {
    width: 128,
    height: 128,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: Spacing.xs,
  },
});
