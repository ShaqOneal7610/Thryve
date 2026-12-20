import { usePreferences } from '@/context/preferences';

/** Returns the active color palette (cozy, dark or warm). */
export function useTheme() {
  return usePreferences().colors;
}
