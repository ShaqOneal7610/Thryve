import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Face } from '@/components/face/face';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type LoadProblemProps = {
  onRetry: () => void | Promise<void>;
  /** Resolves to false when it didn't fully work. Anything already emptied has a copy. */
  onStartFresh: () => Promise<boolean>;
  /** False when the phone couldn't read its storage at all, so no copy can be kept. */
  canStartFresh: boolean;
};

/**
 * Shown instead of the app when saved data couldn't be opened. Nothing is saved while this
 * is up, so the old data stays as it was.
 */
export function LoadProblem({ onRetry, onStartFresh, canStartFresh }: LoadProblemProps) {
  const theme = useTheme();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const run = async (action: () => Promise<string | null>) => {
    setBusy(true);
    setNote(null);
    setNote(await action());
    setBusy(false);
  };
  const retry = () =>
    run(async () => {
      await onRetry();
      // Still on screen after this means it didn't open.
      return 'It still won’t open. Closing Thryve and opening it again may help.';
    });
  const startFresh = () =>
    run(async () => {
      if (await onStartFresh()) return null;
      setConfirming(false);
      return 'Starting fresh didn’t fully work just now. What you saved is still kept on this phone.';
    });

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Face size={96} smile={0} />
        <View style={styles.text}>
          <ThemedText type="largeTitle" accessibilityRole="header">
            {confirming ? 'Start fresh?' : 'Your saved habits didn’t open'}
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            {confirming
              ? 'The part that won’t open starts empty. A copy of it is kept on this phone, and everything else stays as it is.'
              : 'Nothing was deleted. What you saved is still on this phone, and Thryve won’t change it.'}
          </ThemedText>
          <View accessibilityLiveRegion="polite">
            {note && !confirming ? (
              <ThemedText themeColor="textSecondary">{note}</ThemedText>
            ) : null}
          </View>
        </View>
        <View style={styles.actions}>
          {confirming ? (
            <>
              <Button label="Keep a copy and start fresh" onPress={startFresh} disabled={busy} />
              <Button
                label="Go back"
                variant="plain"
                onPress={() => setConfirming(false)}
                disabled={busy}
              />
            </>
          ) : (
            <>
              <Button label="Try again" onPress={retry} disabled={busy} />
              {canStartFresh ? (
                <Button
                  label="Start fresh"
                  variant="plain"
                  accessibilityHint="Explains what happens first"
                  onPress={() => {
                    setNote(null);
                    setConfirming(true);
                  }}
                  disabled={busy}
                />
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    padding: Layout.screenPadding,
    gap: Spacing.xxxl,
  },
  text: {
    gap: Spacing.md,
  },
  actions: {
    gap: Spacing.sm,
  },
});
