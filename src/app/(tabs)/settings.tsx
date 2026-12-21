import { StyleSheet, View } from 'react-native';

import { NotificationPromise } from '@/components/reminders/notification-promise';
import { AccountSetting } from '@/components/settings/account-setting';
import { BearColorPicker } from '@/components/settings/bear-color-picker';
import { QuizSetting } from '@/components/settings/quiz-setting';
import { ReminderSetting } from '@/components/settings/reminder-setting';
import { HibernationLink, YourRulesLink } from '@/components/settings/rules-links';
import { ThemePicker } from '@/components/settings/theme-picker';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { Spacing } from '@/constants/theme';

export default function SettingsScreen() {
  return (
    <Screen title="Settings" subtitle="Make Thryve feel like yours.">
      <Section title="Theme" first>
        <ThemePicker />
      </Section>

      <Section title="Habits">
        <QuizSetting />
      </Section>

      <Section title="Reminder">
        <View style={styles.stack}>
          <ReminderSetting />
          <NotificationPromise />
        </View>
      </Section>

      <Section title="Your rules">
        <YourRulesLink />
      </Section>

      <Section title="Hibernation">
        <HibernationLink />
      </Section>

      <Section title="Bear colour">
        <BearColorPicker />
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
