import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AccountSetting } from '@/components/settings/account-setting';
import { HabitSettings } from '@/components/settings/habit-settings';
import { ReminderSetting } from '@/components/settings/reminder-setting';
import { SettingsGroup } from '@/components/settings/settings-group';
import { ThemePicker } from '@/components/settings/theme-picker';
import { PlainRow } from '@/components/ui/plain-row';
import { Screen } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';

export default function SettingsScreen() {
  return (
    <Screen title="Settings">
      <View style={styles.groups}>
        <SettingsGroup title="Look">
          <ThemePicker />
        </SettingsGroup>
        <HabitSettings />
        <SettingsGroup title="Reminder">
          <ReminderSetting />
        </SettingsGroup>
        <AccountSetting />
        <SettingsGroup title="More">
          <PlainRow
            title="Your rules"
            detail="Quiet hours, vibration, your data"
            onPress={() => router.push('/your-rules')}
          />
        </SettingsGroup>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  groups: {
    gap: Spacing.xxxl,
  },
});
