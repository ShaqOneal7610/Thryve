import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { paletteFor, resolveThemeName, type Palette, type ThemeName } from '@/constants/theme';
import type { QuizAnswers } from '@/data/quiz';
import { defaultReminder, type Reminder } from '@/data/reminders';
import { useIsNight } from '@/hooks/use-clock';
import { loadSaved, saveJson, startFresh, StorageKeys } from '@/lib/local-store';
import { fillDefaults } from '@/lib/safe-store';
import type { PauseReason } from '@/types/habits';
import type { DayKey } from '@/utils/date';
import { setHapticsEnabled } from '@/utils/haptics';

/** Grid extras that are introduced with one short line, the first time each happens. */
export type GridExtra = 'rest' | 'seal' | 'snow';

/** The Home card slot's cards, each dismissable for the day. */
export type HomeCard = 'comeback' | 'goEasy' | 'slip';

/**
 * Everything saved on this phone only. None of this is synced to an account: it includes
 * the switches in Your rules and private details like why a pause started.
 */
type SavedPreferences = {
  themeName: ThemeName;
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
  /** Short lines on Home. (Named for the old mascot; kept so saved settings still load.) */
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
  themeName: 'ink',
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
    /** Saved choices couldn't be opened. `hydrated` stays false, so nothing is saved. */
    loadFailed: boolean;
    retryLoad: () => Promise<void>;
    /**
     * Keeps a copy of what couldn't be opened and starts from the defaults. False if it
     * can't. `onboarded` skips first-launch setup for someone whose habits are still here.
     */
    startFreshPreferences: (options: { onboarded: boolean }) => Promise<boolean>;
    colors: Palette;
  };

const PreferencesContext = createContext<Preferences | null>(null);

/**
 * Holds the user's theme, bedtime, reminder and the switches in Your rules,
 * saved on the phone only.
 */
export function PreferencesProvider({ children }: PropsWithChildren) {
  const [saved, setSaved] = useState<SavedPreferences>(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const night = useIsNight();

  const load = useCallback(
    () =>
      loadSaved<Partial<SavedPreferences>>(StorageKeys.preferences).then((result) => {
        // Never carry on without data that is there but didn't open: saving would replace it.
        if (result.status === 'failed') {
          setLoadFailed(true);
          return;
        }
        if (result.status === 'ok') {
          const stored = result.value;
          setSaved({
            // Older saves are missing newer fields; the defaults fill them in.
            ...fillDefaults(DEFAULTS, stored),
            // Cozy, dark and warm are gone: anyone who had one starts on Ink.
            themeName: resolveThemeName(stored.themeName),
            quizAnswers: stored.quizAnswers
              ? { ...stored.quizAnswers, theme: resolveThemeName(stored.quizAnswers.theme) }
              : null,
          });
        }
        setLoadFailed(false);
        setHydrated(true);
      }),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const startFreshPreferences = useCallback(
    async ({ onboarded }: { onboarded: boolean }) => {
      if (!(await startFresh(StorageKeys.preferences))) return false;
      setSaved({ ...DEFAULTS, onboarded });
      await load();
      return true;
    },
    [load]
  );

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
      loadFailed,
      retryLoad: load,
      startFreshPreferences,
      colors: paletteFor(saved.themeName, night),
    };
  }, [saved, hydrated, loadFailed, load, startFreshPreferences, night]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): Preferences {
  const preferences = useContext(PreferencesContext);
  if (!preferences) {
    throw new Error('usePreferences must be used inside <PreferencesProvider>.');
  }
  return preferences;
}
