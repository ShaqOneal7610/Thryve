/**
 * Thryve design system.
 *
 * The app is dark-only for now: near-black surfaces with emerald / forest green accents.
 * Every screen and component should pull colors, type, spacing and radii from here
 * instead of hard-coding values.
 */

import '@/global.css';

import { DarkTheme, type Theme } from 'expo-router';
import { Platform, type TextStyle } from 'react-native';

export const Colors = {
  /** App background — nearly black with a green undertone. */
  background: '#090D0B',
  /** Raised surfaces such as cards. */
  surface: '#111A14',
  /** Card outlines. */
  border: '#203B29',
  /** Hairline dividers (e.g. the tab bar edge). */
  divider: '#203027',
  /** Unfilled part of progress bars. */
  track: '#26342B',

  text: '#F0F5F1',
  textSecondary: '#84928A',
  textMuted: '#718078',
  textLabel: '#91A397',

  /** Primary emerald accent. */
  accent: '#48D17B',
  /** Deep forest green used for tinted fills (avatar, selected states). */
  accentMuted: '#173D29',
} as const;

export type ThemeColor = keyof typeof Colors;

/** Contribution-graph intensity scale, from no activity (0) to most activity (4). */
export const ActivityColors = ['#171D19', '#173D29', '#176B3A', '#239D50', '#43D477'] as const;

export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

/** Type scale. Use through `<ThemedText type="…">`. */
export const Typography = {
  /** The THRYVE wordmark. */
  wordmark: { fontSize: 23, fontWeight: '900', letterSpacing: 3 },
  /** Tiny spaced caps under the wordmark. */
  tagline: { fontSize: 9, letterSpacing: 2 },
  /** Spaced caps labels: dates, card labels, section links. */
  eyebrow: { fontSize: 10, letterSpacing: 1.5 },
  /** Screen-level headline ("Good evening."). */
  display: { fontSize: 32, fontWeight: '700' },
  /** Large numeric value (scores). */
  metric: { fontSize: 43, fontWeight: '800' },
  /** Unit that trails a metric ("/ 100"). */
  metricUnit: { fontSize: 17, fontWeight: '400' },
  /** Section titles. */
  heading: { fontSize: 19, fontWeight: '700' },
  /** Intro / supporting copy. */
  body: { fontSize: 15 },
  /** Emphasised list-item titles. */
  bodyStrong: { fontSize: 14, fontWeight: '600' },
  caption: { fontSize: 12 },
  footnote: { fontSize: 11 },
  /** Smallest text, e.g. graph legends. */
  micro: { fontSize: 10 },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof Typography;

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const Radius = {
  xs: 2,
  sm: 3,
  md: 8,
  /** Standard card radius. */
  lg: 16,
  full: 999,
} as const;

export const Layout = {
  /** Horizontal padding for every screen. */
  screenPadding: 22,
  /** Vertical gap between dashboard sections. */
  sectionGap: 30,
  /** Content width cap for large screens / web. */
  maxContentWidth: 640,
} as const;

/** React Navigation theme so native chrome (tab bar, stack backgrounds) matches Thryve. */
export const NavigationTheme: Theme = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.accent,
    background: Colors.background,
    card: Colors.background,
    text: Colors.text,
    border: Colors.divider,
    notification: Colors.accent,
  },
};
