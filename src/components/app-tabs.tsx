import { NativeTabs } from 'expo-router/native-tabs';

import { Colors, Typography } from '@/constants/theme';

/**
 * Native tab bar for iOS and Android.
 *
 * Icons use SF Symbols on iOS (`sf`) and Material Symbols on Android (`md`).
 * Note: on iOS 26+ the system "liquid glass" bar ignores `backgroundColor`; it adapts
 * to the app's dark appearance instead. Tint and label colors still apply.
 */
export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={Colors.background}
      tintColor={Colors.accent}
      iconColor={{ default: Colors.textMuted, selected: Colors.accent }}
      labelStyle={{
        default: { color: Colors.textMuted, fontSize: Typography.footnote.fontSize },
        selected: { color: Colors.accent, fontSize: Typography.footnote.fontSize },
      }}
      indicatorColor={Colors.accentMuted}
      rippleColor={Colors.accentMuted}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="discover">
        <NativeTabs.Trigger.Label>Discover</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'safari', selected: 'safari.fill' }}
          md="explore"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="tracker">
        <NativeTabs.Trigger.Label>Tracker</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'square.grid.3x3', selected: 'square.grid.3x3.fill' }}
          md="grid_view"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }}
          md="person"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
