import { Colors } from '@/constants/theme';

/**
 * Returns the active color palette.
 *
 * Thryve is dark-only for now, so this always returns the single palette. Components
 * should still read colors through this hook so a light theme can be added later
 * without touching every call site.
 */
export function useTheme() {
  return Colors;
}
