import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { Appearance } from 'react-native';

import { Themes, type BearColorName, type Palette, type ThemeName } from '@/constants/theme';
import { defaultReminder, type Reminder } from '@/data/reminders';
import { loadJson, saveJson, StorageKeys } from '@/lib/local-store';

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
  /** Whether first-launch setup (sign-in, quiz, reminder) is finished. */
  onboarded: boolean;
  setOnboarded: (done: boolean) => void;
  /** True once saved choices have been read from the phone. */
  hydrated: boolean;
  colors: Palette;
};

type SavedPreferences = {
  themeName: ThemeName;
  bearColor: BearColorName;
  bedtime: number | null;
  reminder: Reminder;
  reminderOn: boolean;
  onboarded: boolean;
};

const PreferencesContext = createContext<Preferences | null>(null);

/**
 * Holds the user's theme, bear colour, bedtime and daily reminder, saved on the phone.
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
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    loadJson<SavedPreferences>(StorageKeys.preferences).then((saved) => {
      if (saved) {
        setThemeName(saved.themeName);
        setBearColor(saved.bearColor);
        setBedtime(saved.bedtime);
        setReminder(saved.reminder);
        setReminderOn(saved.reminderOn);
        setOnboarded(saved.onboarded);
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const saved: SavedPreferences = { themeName, bearColor, bedtime, reminder, reminderOn, onboarded };
    saveJson(StorageKeys.preferences, saved);
  }, [hydrated, themeName, bearColor, bedtime, reminder, reminderOn, onboarded]);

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
      hydrated,
      colors: Themes[themeName],
    }),
    [themeName, bearColor, bedtime, reminder, reminderOn, onboarded, hydrated]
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
