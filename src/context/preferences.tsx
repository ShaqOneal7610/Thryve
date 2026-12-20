import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';
import { Appearance } from 'react-native';

import { Themes, type BearColorName, type Palette, type ThemeName } from '@/constants/theme';
import { defaultReminder, type Reminder } from '@/data/reminders';

type Preferences = {
  themeName: ThemeName;
  setThemeName: (name: ThemeName) => void;
  bearColor: BearColorName;
  setBearColor: (color: BearColorName) => void;
  /** The user's own bedtime in minutes after midnight, or null until they pick one. */
  bedtime: number | null;
  setBedtime: (minutes: number) => void;
  /** The single daily reminder. There is only ever one. */
  reminder: Reminder;
  setReminder: (reminder: Reminder) => void;
  reminderOn: boolean;
  setReminderOn: (on: boolean) => void;
  /** Whether the welcome screen has been seen this session. */
  onboarded: boolean;
  setOnboarded: (done: boolean) => void;
  colors: Palette;
};

const PreferencesContext = createContext<Preferences | null>(null);

/**
 * Holds the user's theme, bear colour, bedtime and daily reminder.
 *
 * In memory only for now — choices reset when the app restarts. Persisting them needs a
 * storage package, which hasn't been added yet.
 */
export function PreferencesProvider({ children }: PropsWithChildren) {
  const [themeName, setThemeName] = useState<ThemeName>(() =>
    Appearance.getColorScheme() === 'dark' ? 'dark' : 'cozy'
  );
  const [bearColor, setBearColor] = useState<BearColorName>('honey');
  const [bedtime, setBedtime] = useState<number | null>(null);
  const [reminder, setReminder] = useState<Reminder>(defaultReminder);
  const [reminderOn, setReminderOn] = useState(false);
  const [onboarded, setOnboarded] = useState(false);

  const value = useMemo(
    () => ({
      themeName,
      setThemeName,
      bearColor,
      setBearColor,
      bedtime,
      setBedtime,
      reminder,
      setReminder,
      reminderOn,
      setReminderOn,
      onboarded,
      setOnboarded,
      colors: Themes[themeName],
    }),
    [themeName, bearColor, bedtime, reminder, reminderOn, onboarded]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): Preferences {
  const preferences = useContext(PreferencesContext);
  if (!preferences) {
    throw new Error('usePreferences must be used inside <PreferencesProvider>.');
  }
  return preferences;
}
