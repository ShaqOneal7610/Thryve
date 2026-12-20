import { NativeTabs } from 'expo-router/native-tabs';

import { Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Native tab bar for iOS and Android, colored from the active theme.
 * Outline SF Symbols on iOS (filled only when selected), Material Symbols on Android.
 * On iOS 26+ the system glass bar ignores `backgroundColor`; tint and labels still apply.
 */
export default function AppTabs() {
  const theme = useTheme();
  const label = { fontSize: Typography.caption.fontSize };

  return (
    <NativeTabs
      backgroundColor={theme.background}
      tintColor={theme.accentText}
      iconColor={{ default: theme.textTertiary, selected: theme.accentText }}
      labelStyle={{
        default: { ...label, color: theme.textTertiary },
        selected: { ...label, color: theme.accentText },
      }}
      labelVisibilityMode="labeled"
      indicatorColor={theme.accentSoft}
      rippleColor={theme.accentSoft}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="meditate">
        <NativeTabs.Trigger.Label>Meditate</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'leaf', selected: 'leaf.fill' }}
          md="self_improvement"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="bedtime">
        <NativeTabs.Trigger.Label>Bedtime</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'moon', selected: 'moon.fill' }} md="bedtime" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
          md="settings"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
