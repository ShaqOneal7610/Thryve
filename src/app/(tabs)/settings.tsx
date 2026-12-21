import { AccountSetting } from '@/components/settings/account-setting';
import { BearColorPicker } from '@/components/settings/bear-color-picker';
import { QuizSetting } from '@/components/settings/quiz-setting';
import { ReminderSetting } from '@/components/settings/reminder-setting';
import { ThemePicker } from '@/components/settings/theme-picker';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';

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
        <ReminderSetting />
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
