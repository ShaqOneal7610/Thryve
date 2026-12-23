import { usePreferences } from '@/context/preferences';

/** Returns the active color palette (Ink, Ink Dark or Sky; Sky has a night side). */
export function useTheme() {
  return usePreferences().colors;
}
