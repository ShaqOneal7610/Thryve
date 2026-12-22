import { StyleSheet, View } from 'react-native';

import { NotificationPromise } from '@/components/reminders/notification-promise';
import { AccountSetting } from '@/components/settings/account-setting';
import { BearColorPicker } from '@/components/settings/bear-color-picker';
import { HabitSettings } from '@/components/settings/quiz-setting';
import { ReminderSetting } from '@/components/settings/reminder-setting';
import { ThemePicker } from '@/components/settings/theme-picker';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { Spacing } from '@/constants/theme';

export default function SettingsScreen() {
  return (
    <Screen title="Settings">
      {/* Four groups, each holding what belongs together: no one-row sections. */}
      <Section title="Look" first>
        <View style={styles.stack}>
          <ThemePicker />
          <BearColorPicker />
        </View>
      </Section>

      <Section title="Reminder">
        <View style={styles.stack}>
          <ReminderSetting />
          <NotificationPromise />
        </View>
      </Section>

      <Section title="Habits">
        <HabitSettings />
      </Section>

      <Section title="Account">
        <AccountSetting />
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: Spacing.lg,
  },
});
