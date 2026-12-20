import { StyleSheet } from 'react-native';

import { BearColorPicker } from '@/components/settings/bear-color-picker';
import { ReminderSetting } from '@/components/settings/reminder-setting';
import { ThemePicker } from '@/components/settings/theme-picker';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { Spacing } from '@/constants/theme';

export default function SettingsScreen() {
  return (
    <Screen title="Settings" subtitle="Make Thryve feel like yours.">
      <Section title="Theme" first>
        <ThemePicker />
      </Section>

      <Section title="Reminder">
        <ReminderSetting />
      </Section>

      <Section title="Bear colour">
        <BearColorPicker />
      </Section>

      <ThemedText type="footnote" themeColor="textTertiary" style={styles.note}>
        Choices aren’t saved yet, so they reset when you close the app.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: {
    marginTop: Spacing.xl,
    textAlign: 'center',
  },
});
