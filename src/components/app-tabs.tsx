import { router } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeGlyph, PlusGlyph, SettingsGlyph } from '@/components/ui/glyphs';
import { Layout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * The bottom bar: Home, Settings and one round Add button. Drawn in code, the same on
 * Android, iPhone and web, because the system tab bars can't hold the Add button.
 */
export default function AppTabs() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs style={[styles.root, { backgroundColor: theme.background }]}>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <View
          style={{
            // One plain object: the router's slot doesn't take a list of styles.
            ...styles.bar,
            backgroundColor: theme.background,
            paddingBottom: Math.max(24, insets.bottom + 8),
          }}>
          {/* The router only finds triggers that sit directly in here. */}
          <TabTrigger name="index" href="/" asChild>
            <TabButton label="Home" glyph={HomeGlyph} first />
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <TabButton label="Settings" glyph={SettingsGlyph} />
          </TabTrigger>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add habit"
            onPress={() => router.push('/add-habit')}
            style={({ pressed }) => [
              styles.add,
              { backgroundColor: theme.accent },
              pressed && styles.pressed,
            ]}>
            <PlusGlyph color={theme.onAccent} size={24} />
          </Pressable>
        </View>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'children'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    label: string;
    first?: boolean;
    glyph: (props: { color: string; selected: boolean }) => React.ReactNode;
  };

function TabButton({ label, glyph: Glyph, first, isFocused, ...props }: TabButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [styles.tab, first && styles.first, pressed && styles.pressed]}>
      <Glyph color={isFocused ? theme.text : theme.tabIdle} selected={!!isFocused} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  slot: {
    flex: 1,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    // Keeps the Add button clear of the last circle in a long list.
    paddingTop: Spacing.md,
    paddingHorizontal: Layout.screenPadding,
  },
  // The 26 px icons line up with the text; their 48 px targets hang outside it.
  first: {
    marginLeft: -12,
    marginRight: 8,
  },
  tab: {
    width: 48,
    height: 48,
    padding: 11,
  },
  add: {
    marginLeft: 'auto',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
