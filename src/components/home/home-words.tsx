import { useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Layout } from '@/constants/theme';

type HomeWordsProps = {
  greeting: string;
  /** The one short line. Null when short lines are switched off in Your rules. */
  line: string | null;
  onSky?: boolean;
  /** Home is the screen being looked at, so a changed line may be read out. */
  announce?: boolean;
};

/** The greeting and the one short line. A changed line is read out after whatever is being said. */
export function HomeWords({ greeting, line, onSky, announce = true }: HomeWordsProps) {
  const said = useRef(line);

  useEffect(() => {
    if (said.current === line) return;
    said.current = line;
    // Android and web use the live region below; iPhone has none.
    if (line && announce && process.env.EXPO_OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(line, { queue: true });
    }
  }, [line, announce]);

  return (
    <View style={styles.words}>
      <ThemedText type="largeTitle" themeColor={onSky ? 'onSky' : 'text'} accessibilityRole="header">
        {greeting}
      </ThemedText>
      {line ? (
        <ThemedText
          themeColor={onSky ? 'onSkyMuted' : 'textSecondary'}
          accessibilityLiveRegion={announce ? 'polite' : 'none'}
          style={styles.line}>
          {line}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  words: {
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Layout.screenPadding,
  },
  line: {
    marginTop: 6,
  },
});
