import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BreathingSession } from '@/components/meditation/breathing-session';
import { ThemedText } from '@/components/themed-text';
import { CloseGlyph } from '@/components/ui/glyphs';
import { IconButton } from '@/components/ui/icon-button';
import { Layout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A minute of breathing, opened from the breathing habit. Finishing it ticks the habit. */
export default function BreathingScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(Spacing.xl, insets.top + Spacing.sm),
            paddingBottom: Math.max(Spacing.xxxl, insets.bottom + Spacing.lg),
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <IconButton
          label="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.close}>
          <CloseGlyph color={theme.text} />
        </IconButton>
        <ThemedText type="largeTitle" accessibilityRole="header">
          Breathe
        </ThemedText>
        <BreathingSession />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Layout.screenPadding,
    gap: Spacing.xl,
  },
  close: {
    marginLeft: -14,
  },
});
