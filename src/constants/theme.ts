/**
 * Thryve design system — the single source of truth for colors, type, spacing and radii.
 *
 * Three themes: cozy (light), dark and warm. Components read the active palette through
 * `useTheme()` and must never hard-code colors.
 */

import '@/global.css';

import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { Platform, type TextStyle } from 'react-native';

export type ThemeName = 'cozy' | 'dark' | 'warm';

export type Palette = {
  /** Whether the theme is dark (drives status bar and native chrome). */
  isDark: boolean;
  /** Screen background. */
  background: string;
  /** Cards and grouped lists. */
  surface: string;
  /** Quiet fills: segmented control track, empty ring dots, swatch wells. */
  surfaceMuted: string;
  /** Raised controls sitting on a muted track (selected segment). */
  surfaceRaised: string;
  /** Hairlines between list rows. */
  separator: string;
  /** Card outline (transparent in light themes, where shadows do the work). */
  cardBorder: string;
  /** Soft card shadow, as a CSS box-shadow string. */
  shadow: string;

  text: string;
  textSecondary: string;
  textTertiary: string;

  /** Primary accent for fills: buttons, checks, grid, ring. */
  accent: string;
  /** Accent for text and icons on the background — darker where needed for contrast. */
  accentText: string;
  /** Tinted background behind accent content (bear halo, selected tab pill). */
  accentSoft: string;
  /** Text / icons placed on an accent fill. */
  onAccent: string;

  /** Soft glow behind the breathing circle. */
  glow: string;
  /** Bear cheek blush. */
  blush: string;
  /** Habit grid intensity, from no activity (0) to most (4). */
  habitLevels: readonly [string, string, string, string, string];

  /** A done or tiny day square, and a ticked check: at least 3:1 against the background. */
  doneFill: string;
  /** A rest day square: filled and calm, with a moon on top. Rest counts as done. */
  restFill: string;
  /** Hibernation (paused) square: soft snow. */
  snowFill: string;
  /** Snowflakes drawn on a paused square. */
  snowDot: string;
  /** The small cream dot that marks a tiny-version day on a filled square. */
  tinyDot: string;
  /** Week Seal stitching and border (amber). */
  seal: string;
  /** Week Seal text, darker where needed for contrast. */
  sealText: string;
  /** Outline of an empty control (unticked check ring, upcoming square): at least 3:1. */
  controlBorder: string;
};

export type ThemeColor = {
  [K in keyof Palette]: Palette[K] extends string ? K : never;
}[keyof Palette];

export const Themes: Record<ThemeName, Palette> = {
  cozy: {
    isDark: false,
    background: '#F6F5F1',
    surface: '#FFFFFF',
    surfaceMuted: '#ECEBE5',
    surfaceRaised: '#FFFFFF',
    separator: '#E6E4DD',
    cardBorder: 'transparent',
    shadow: '0px 6px 20px rgba(31, 36, 33, 0.07)',
    text: '#1F2421',
    textSecondary: '#5E6661',
    textTertiary: '#646A65',
    accent: '#367F5B',
    accentText: '#2E7350',
    accentSoft: '#DDEEE3',
    onAccent: '#FFFFFF',
    glow: '#8FCFA9',
    blush: '#F2B5AC',
    habitLevels: ['#E9E8E1', '#CBE6D4', '#96CFAB', '#5AAA7E', '#367F5B'],
    doneFill: '#367F5B',
    restFill: '#DCE3EC',
    snowFill: '#E3E8EE',
    snowDot: '#717D8B',
    tinyDot: '#FFF7E6',
    seal: '#A9742A',
    sealText: '#8A5A12',
    controlBorder: '#878D88',
  },
  dark: {
    isDark: true,
    background: '#14171C',
    surface: '#1D2128',
    surfaceMuted: '#2A2F38',
    surfaceRaised: '#3B414C',
    separator: '#2C313A',
    cardBorder: '#262B33',
    shadow: '0px 8px 24px rgba(0, 0, 0, 0.35)',
    text: '#ECEFF3',
    textSecondary: '#A6ADB8',
    textTertiary: '#969EAA',
    accent: '#7FD1A8',
    accentText: '#7FD1A8',
    accentSoft: '#22382F',
    onAccent: '#0F241A',
    glow: '#7FD1A8',
    blush: '#C48C88',
    habitLevels: ['#262B33', '#24443A', '#2F6B52', '#4F9E78', '#7FD1A8'],
    doneFill: '#7FD1A8',
    restFill: '#2A3542',
    snowFill: '#36414E',
    snowDot: '#DCE4EC',
    tinyDot: '#FFF2D6',
    seal: '#E2AA62',
    sealText: '#E8B373',
    controlBorder: '#6B7380',
  },
  warm: {
    isDark: false,
    background: '#FBF1E8',
    surface: '#FFF9F4',
    surfaceMuted: '#F2E3D5',
    surfaceRaised: '#FFF9F4',
    separator: '#EEDDCD',
    cardBorder: 'transparent',
    shadow: '0px 6px 20px rgba(92, 56, 30, 0.08)',
    text: '#3B2A20',
    textSecondary: '#7A6152',
    textTertiary: '#7A6050',
    accent: '#D4913A',
    accentText: '#8E5412',
    accentSoft: '#F7E2C6',
    onAccent: '#3B2A20',
    glow: '#F2BE78',
    blush: '#EFA48D',
    habitLevels: ['#F1E3D5', '#F4D4A8', '#E8B46E', '#D4913A', '#99601E'],
    doneFill: '#B5782A',
    restFill: '#E9DCCF',
    snowFill: '#ECE5DE',
    snowDot: '#8A7868',
    tinyDot: '#FFF9EE',
    seal: '#B8642C',
    sealText: '#8C4515',
    controlBorder: '#A08877',
  },
};

export const ThemeOptions: { name: ThemeName; label: string; description: string }[] = [
  { name: 'cozy', label: 'Cozy light', description: 'Soft daylight with sage green' },
  { name: 'dark', label: 'Dark', description: 'Quiet night tones, easy on the eyes' },
  { name: 'warm', label: 'Warm', description: 'Linen and honey, like lamplight' },
];

/** Bear mascot fur colors. These are illustration colors, shared by every theme. */
export const BearColors = {
  honey: { label: 'Honey', fur: '#C68B59', muzzle: '#F0DCC4', innerEar: '#E2AC82' },
  cocoa: { label: 'Cocoa', fur: '#7E573D', muzzle: '#DCC2A8', innerEar: '#A97C5C' },
  cinnamon: { label: 'Cinnamon', fur: '#B0683C', muzzle: '#F3D6BD', innerEar: '#D9926A' },
  snow: { label: 'Snow', fur: '#EEE8DF', muzzle: '#FFFFFF', innerEar: '#EBCFC6' },
} as const;

export type BearColorName = keyof typeof BearColors;

/** Bear facial features (eyes, nose) — near-black brown that reads on every fur color. */
export const BearFeatureColor = '#2B211B';

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', rounded: 'normal', mono: 'monospace' },
  web: { sans: 'var(--font-display)', rounded: 'var(--font-rounded)', mono: 'var(--font-mono)' },
});

/** Type scale, modeled on Apple's text styles. Always the system font. */
export const Typography = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  /** Countdown digits. */
  timer: { fontSize: 56, lineHeight: 64, fontWeight: '300', fontVariant: ['tabular-nums'] },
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
  huge: 44,
} as const;

export const Radius = {
  sm: 8,
  /** Controls and small tiles. */
  md: 14,
  /** Cards and grouped lists. Soft, not bubbly: 18 keeps cards from reading as pills. */
  lg: 18,
  full: 999,
} as const;

export const Layout = {
  /** Horizontal padding for every screen. */
  screenPadding: 20,
  /** Content width cap for large screens / web. */
  maxContentWidth: 560,
} as const;

/** React Navigation theme so native chrome matches the active palette. */
export function getNavigationTheme(palette: Palette): Theme {
  const base = palette.isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    dark: palette.isDark,
    colors: {
      ...base.colors,
      primary: palette.accent,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.separator,
      notification: palette.accent,
    },
  };
}
