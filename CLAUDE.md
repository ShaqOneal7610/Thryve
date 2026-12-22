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

## No AI look

Thryve should never look like a generated template. Hard rules:

- **Our own theme tokens only.** Colours from `useTheme()`, type from `Typography`, spacing
  from `Spacing`, radii from `Radius`. No new hex values in components or screens.
- **No purple or indigo gradients**, and no gradients as decoration at all.
- **No emoji as icons.** `<Icon>` line icons only (see Look and feel).
- **No stacks of identical cards.** Group with white space, section titles and grouped
  lists. A card is one self-contained thing, not the default wrapper for every block.
- **One clear focus per screen.** One thing the eye lands on first; everything else is
  quieter. This goes with "one main action per screen".
- **Real spacing rhythm.** Use the 4/8 `Spacing` scale. Space between sections is larger
  than space inside them, so related things sit together.
- **System font only.** No custom fonts.
- **The bear is the only illustration style.** No stock illustrations, no other
  mascots, no decorative shapes or blobs.

The mobile-taste skills (Draftbit) are used to review and redesign screens. Where their
defaults clash with this file, this file wins and nothing new gets installed:

- Styling stays `StyleSheet` + our tokens. No NativeWind, React Native Reusables,
  Tailwind config or other component kits.
- Navigation stays as in "Screens": Home, Meditate, Bedtime and Settings tabs. Their
  "no Settings tab" rule doesn't apply here.
- Their motion and haptics advice applies only within "Motion" and the gentle-rewards
  rules below.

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
- Screens: Home (card slot, this week, today's habits, check-ins, habit grid), Meditate
  (timer), Bedtime (wind-down), Settings (theme, bear colour, reminder, Your rules,
  Hibernation). Sheets: Add habit (If-Then Builder), Habit detail, Day, Check-in, Quiz.
- Home has exactly **one card slot**. It shows the first that applies: Comeback Hug, Go easy
  today, Slip line, otherwise the bear's greeting (or the sleeping bear in Hibernation).
- The mock-ups' four tabs (Today, Calm, Grid, Settings) are layout guides only: the app keeps
  Home, Meditate, Bedtime and Settings, and the grid lives on Home.

## Gentle rewards

Based on the dopamine and habit research in `docs/gentle-rewards/` (plan, Phase 1 prompt,
mock-ups). The logic lives in `src/data/gentle.ts`; read it before touching rewards,
streaks, reminders or check-ins. These rules are hard rules:

1. A reward always arrives once it's earned and can never be lost. No random rewards,
   mystery boxes, spins, "chance to win" or loot of any kind.
2. Never show "almost", "so close", "1 more to go" or any near-miss message. An unfinished
   week ends in silence.
3. No daily streak that resets to zero anywhere in the app. Use the weekly target and the
   "Days you showed up" count, which never goes down.
4. No red, no "streak lost", no failure graphics, no sad or worried bear. The bear reacts
   to time of day and the user's own mood, never to what the user didn't do.
5. Rest days, Repair it, Hibernation and the tiny version are free forever and never
   behind a paywall.
6. At most one notification per day, never between bedtime and wake time, never about
   loss, never about mood. Enforced in code by the single scheduler in
   `src/lib/reminder-scheduler.ts`, not just in copy.
7. One main action per screen. Home shows at most **one card** at a time in its card slot.
8. Mood stays on the device. It never appears in a notification, widget or share image.
9. Never use the words "dopamine", "rewire", "treat", "cure", "therapy" or "reduces
   anxiety" in any text the user sees. Thryve is calm habits for everyday stress, not a
   medical product.
10. Praise is specific and factual ("Third Tuesday walk in a row"), never judging
    ("Good job!" / "You failed").
11. Every session has an end state. No infinite lists or feeds.

How the rules map to the model (`src/types/habits.ts`):

- A rest day counts as done and looks filled, with a moon. Up to 2 open past days a week
  become rest days by themselves, so 5 days shown up seals the week exactly like 7.
- A tiny day counts exactly like done: same fill, plus a small cream dot. Tap = done,
  long-press = tiny. On a "Go easy" day every tick is tiny.
- Paused (Hibernation) days are left out of the weekly target and shown as snow.
- `showedUpDays` and `comebackDays` only ever grow; undoing a tick never lowers them.
- A comeback is the first tick after a quiet day (not paused, not repaired). Never say how
  many days were quiet.
- The support card (988) appears only when 10 of the last 14 check-in days were mood 0 or
  1, and stays away 14 days after "Not now". Never from a single day.
- Seed history for screenshots: `src/data/seed.ts` (loads by itself on a dev first launch;
  Settings > Your rules > Developer can reload it or start fresh).

### Mock-ups

Match the layout of these, but always use the app's own tokens, type scale and bear, never
the mock-up colours or font:

| Screen | Mock-up |
| --- | --- |
| Home with the Comeback Hug | ![Home](docs/mockups/01-home-comeback.png) |
| Add habit as one if-then sentence | ![Add habit](docs/mockups/02-add-habit-if-then.png) |
| Grid: sealed week, rest days, Hibernation | ![Grid](docs/mockups/03-grid-week-seal-rest-hibernation.png) |
| Check-in with Rough Day Mode | ![Check-in](docs/mockups/04-checkin-rough-day.png) |
| Bedtime tuck-in (Phase 2) | ![Bedtime](docs/mockups/05-bedtime-tuck-in.png) |
| Widgets (Phase 2) | ![Widgets](docs/mockups/06-widgets.png) |

Not in Phase 1: widgets, Health Connect, Day Tuck-In, Bear's Notebook, Rooted Stages,
"Did that help?", Sunday Letter, Good-Day Jar, Cozy Plus, Month Quilt, storybook pages,
anything social, identity lines, leaderboards.

## Checking UI work

- After changing a screen, screenshot it on the emulator and compare it with these rules.
  Without mobile-mcp, use `adb exec-out screencap -p > shot.png` (adb lives in
  `%LOCALAPPDATA%\Android\Sdk\platform-tools`).
- Run `npx tsc --noEmit` and `npx expo lint` before calling a task done.
- Ask before installing any new dependency.

## Agents

- Project agents live in `.claude/agents/` (UI designer, gentle-rewards reviewer, claims
  checker, QA tester, accessibility reviewer, code reviewer).
- For reviewing many files or docs at once, prefer parallel ad-hoc agents over one custom
  agent: see `docs/agents/ad-hoc-agents.md`.
