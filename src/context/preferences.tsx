import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';
import { Appearance } from 'react-native';

import { Themes, type BearColorName, type Palette, type ThemeName } from '@/constants/theme';

type Preferences = {
  themeName: ThemeName;
  setThemeName: (name: ThemeName) => void;
  bearColor: BearColorName;
  setBearColor: (color: BearColorName) => void;
  colors: Palette;
};

const PreferencesContext = createContext<Preferences | null>(null);

/**
 * Holds the user's theme and bear colour.
 *
 * In memory only for now — choices reset when the app restarts. Persisting them needs a
 * storage package, which hasn't been added yet.
 */
export function PreferencesProvider({ children }: PropsWithChildren) {
  const [themeName, setThemeName] = useState<ThemeName>(() =>
    Appearance.getColorScheme() === 'dark' ? 'dark' : 'cozy'
  );
  const [bearColor, setBearColor] = useState<BearColorName>('honey');

  const value = useMemo(
    () => ({ themeName, setThemeName, bearColor, setBearColor, colors: Themes[themeName] }),
    [themeName, bearColor]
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
