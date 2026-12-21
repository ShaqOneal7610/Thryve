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
import type { QuizAnswers } from '@/data/quiz';
import { defaultReminder, type Reminder } from '@/data/reminders';
import { loadJson, saveJson, StorageKeys } from '@/lib/local-store';
import type { PauseReason } from '@/types/habits';
import type { DayKey } from '@/utils/date';
import { setHapticsEnabled } from '@/utils/haptics';

/** Grid extras that are introduced with one short line, the first time each happens. */
export type GridExtra = 'rest' | 'seal' | 'snow';

/** The Home card slot's cards, each dismissable for the day. */
export type HomeCard = 'comeback' | 'goEasy' | 'slip';

/**
 * Everything saved on this phone only. None of this is synced to an account: it includes
 * the switches in Your rules and private details like why the bear is hibernating.
 */
type SavedPreferences = {
  themeName: ThemeName;
  bearColor: BearColorName;
  /** The user's own bedtime in minutes after midnight, or null until they pick one. */
  bedtime: number | null;
  /** When the quiet night ends, in minutes after midnight. No reminder before this. */
  wakeTime: number;
  /** The single daily reminder. There is only ever one. */
  reminder: Reminder;
  reminderOn: boolean;
  /** Whether first-launch setup (sign-in, quiz, reminder) is finished. */
  onboarded: boolean;
  /** "Let's get to know you" answers. Null for installs from before the quiz. */
  quizAnswers: QuizAnswers | null;
  /** The day setup finished. The grid stays simple for the first two weeks after it. */
  firstUsedOn: DayKey | null;
  /** Grid extras whose one-line introduction has been shown. */
  seenExtras: GridExtra[];

  // Your rules
  hapticsOn: boolean;
  /** The bear's short lines on Home. */
  bearCommentsOn: boolean;
  showDaysCount: boolean;
  showWeekSeals: boolean;

  /** Habits whose reminder the user switched off (the cue is doing the work). */
  reminderOffIds: string[];
  /** Habits where the user chose to keep the reminder, so the offer doesn't come back. */
  reminderKeptIds: string[];

  /** Home cards dismissed, with the day they were dismissed. */
  dismissedCards: Partial<Record<HomeCard, DayKey>>;
  /** When the support card was last dismissed. It stays away for 14 days after. */
  supportDismissedOn: DayKey | null;
  /** Why each Hibernation pause started. Optional, and never leaves the phone. */
  pauseReasons: Record<string, PauseReason>;
  /** Weeks whose seal has already played its stitching moment ("2026-12-14"). */
  celebratedSeals: DayKey[];
};

const DEFAULTS: SavedPreferences = {
  themeName: Appearance.getColorScheme() === 'dark' ? 'dark' : 'cozy',
  bearColor: 'honey',
  bedtime: null,
  wakeTime: 7 * 60,
  reminder: defaultReminder,
  reminderOn: false,
  onboarded: false,
  quizAnswers: null,
  firstUsedOn: null,
  seenExtras: [],
  hapticsOn: true,
  bearCommentsOn: true,
  showDaysCount: true,
  showWeekSeals: true,
  reminderOffIds: [],
  reminderKeptIds: [],
  dismissedCards: {},
  supportDismissedOn: null,
  pauseReasons: {},
  celebratedSeals: [],
};

type Setters = {
  [K in keyof SavedPreferences as `set${Capitalize<K & string>}`]: (
    value: SavedPreferences[K]
  ) => void;
};

type Preferences = SavedPreferences &
  Setters & {
    /** Hides a Home card until tomorrow. */
    dismissCard: (card: HomeCard, day: DayKey) => void;
    isCardDismissed: (card: HomeCard, day: DayKey) => boolean;
    /** True once saved choices have been read from the phone. */
    hydrated: boolean;
    colors: Palette;
  };

const PreferencesContext = createContext<Preferences | null>(null);

/**
 * Holds the user's theme, bear colour, bedtime, reminder and the switches in Your rules,
 * saved on the phone only.
 */
export function PreferencesProvider({ children }: PropsWithChildren) {
  const [saved, setSaved] = useState<SavedPreferences>(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    loadJson<Partial<SavedPreferences>>(StorageKeys.preferences).then((stored) => {
      // Older saves are missing newer fields; the defaults fill them in.
      if (stored) setSaved({ ...DEFAULTS, ...stored });
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (hydrated) saveJson(StorageKeys.preferences, saved);
  }, [hydrated, saved]);

  useEffect(() => {
    setHapticsEnabled(saved.hapticsOn);
  }, [saved.hapticsOn]);

  const value = useMemo<Preferences>(() => {
    const setters = Object.fromEntries(
      (Object.keys(DEFAULTS) as (keyof SavedPreferences)[]).map((key) => [
        `set${key.charAt(0).toUpperCase()}${key.slice(1)}`,
        (next: unknown) => setSaved((current) => ({ ...current, [key]: next })),
      ])
    ) as Setters;
    return {
      ...saved,
      ...setters,
      dismissCard: (card, day) =>
        setSaved((current) => ({
          ...current,
          dismissedCards: { ...current.dismissedCards, [card]: day },
        })),
      isCardDismissed: (card, day) => saved.dismissedCards[card] === day,
      hydrated,
      colors: Themes[saved.themeName],
    };
  }, [saved, hydrated]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): Preferences {
  const preferences = useContext(PreferencesContext);
  if (!preferences) {
    throw new Error('usePreferences must be used inside <PreferencesProvider>.');
  }
  return preferences;
}
