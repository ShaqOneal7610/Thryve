import { Tabs, TabList, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Layout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Web tab bar. Browsers have no system tab bar, so this renders a bottom bar with the
 * same routes, labels and icons as the native tabs.
 */
export default function AppTabs() {
  const theme = useTheme();

  return (
    <Tabs style={[styles.root, { backgroundColor: theme.background }]}>
      <TabSlot style={styles.slot} />
      <TabList
        style={[styles.tabList, { backgroundColor: theme.background, borderTopColor: theme.separator }]}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton icon={{ web: 'home' }}>Home</TabButton>
        </TabTrigger>
        <TabTrigger name="meditate" href="/meditate" asChild>
          <TabButton icon={{ web: 'self_improvement' }}>Meditate</TabButton>
        </TabTrigger>
        <TabTrigger name="bedtime" href="/bedtime" asChild>
          <TabButton icon={{ web: 'bedtime' }}>Bedtime</TabButton>
        </TabTrigger>
        <TabTrigger name="settings" href="/settings" asChild>
          <TabButton icon={{ web: 'settings' }}>Settings</TabButton>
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
  const color = isFocused ? 'accentText' : 'textTertiary';

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [styles.tabButton, pressed && styles.pressed]}>
      <View style={styles.tabContent}>
        <Icon name={icon} size={22} color={color} />
        <ThemedText type="caption" themeColor={color}>
          {children}
        </ThemedText>
      </View>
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
  tabList: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingVertical: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  tabContent: {
    alignItems: 'center',
    gap: Spacing.xxs,
  },
  pressed: {
    opacity: 0.7,
  },
});
