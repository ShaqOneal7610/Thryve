@AGENTS.md

# Thryve — UI rules

Thryve is a calm-habits app. Right now we focus on UI only; features use placeholder data.
Development happens on Windows and is tested on an Android emulator (Expo Go).

## Look and feel

- Clean, Apple-like look: generous white space, large left-aligned titles, rounded cards,
  soft shadows. Content breathes; never crowd a screen.
- Use the platform system font (SF on iOS, Roboto on Android). Do not add custom fonts.
  Use the type scale in `Typography` (`src/constants/theme.ts`); sentence case for all
  labels, no all-caps eyebrows.
- Simple line icons only: use `<Icon>` (`src/components/ui/icon.tsx`) with outline SF Symbols
  on iOS and Material Symbols on Android/web. No filled or multicolor icons except to show a
  selected or completed state.
- The bear mascot (`src/components/bear/bear.tsx`) is the one playful element. Keep
  everything around it quiet.

## Themes

- Three themes: **cozy** (light), **dark** and **warm**. All palettes live in
  `src/constants/theme.ts`.
- Never hard-code colors in components or screens. Read them with `useTheme()`; add a new
  token to every palette if something is missing. The only exceptions are bear fur colors,
  which live in `BearColors` in the same theme file.
- Check every screen in all three themes before calling it done.

## Motion

- Calm motion only: gentle fades and soft springs (reanimated `withTiming` / `withSpring`).
- No flashing, blinking, shaking, bouncing loops or fast pulses.
- Respect reduced motion (`useReducedMotion()` from reanimated): skip ambient animation
  when it's on.

## Screens

- One main action per screen, shown as the single primary button (or the obvious list
  interaction). Everything else is secondary text or quiet controls.
- Screens: Home (habit grid, today's habits, bear), Meditate (timer), Bedtime (wind-down),
  Settings (theme and bear colour).

## Checking UI work

- After changing a screen, screenshot it on the emulator and compare it with these rules.
  Without mobile-mcp, use `adb exec-out screencap -p > shot.png` (adb lives in
  `%LOCALAPPDATA%\Android\Sdk\platform-tools`).
- Run `npx tsc --noEmit` and `npx expo lint` before calling a task done.
- Ask before installing any new dependency.
