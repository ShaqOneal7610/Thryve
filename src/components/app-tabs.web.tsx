import { Tabs, TabList, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Colors, Layout, Spacing } from '@/constants/theme';

/**
 * Web tab bar. Browsers have no system tab bar, so this renders a custom bottom bar
 * matching the native tabs (same routes, labels and icons).
 */
export default function AppTabs() {
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
      <TabList style={styles.tabList}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton icon={{ web: 'home' }}>Home</TabButton>
        </TabTrigger>
        <TabTrigger name="discover" href="/discover" asChild>
          <TabButton icon={{ web: 'explore' }}>Discover</TabButton>
        </TabTrigger>
        <TabTrigger name="tracker" href="/tracker" asChild>
          <TabButton icon={{ web: 'grid_view' }}>Tracker</TabButton>
        </TabTrigger>
        <TabTrigger name="profile" href="/profile" asChild>
          <TabButton icon={{ web: 'person' }}>Profile</TabButton>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'children'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    icon: IconName;
    children: string;
  };

function TabButton({ children, icon, isFocused, ...props }: TabButtonProps) {
  const color = isFocused ? 'accent' : 'textMuted';

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [styles.tabButton, pressed && styles.pressed]}>
      <View style={styles.tabContent}>
        <Icon name={icon} size={18} color={color} />
        <ThemedText
          type="footnote"
          themeColor={color}
          style={isFocused ? styles.labelActive : undefined}>
          {children}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  slot: {
    flex: 1,
  },
  tabList: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    backgroundColor: Colors.background,
  },
  tabButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  tabContent: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  labelActive: {
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
});
