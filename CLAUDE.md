@AGENTS.md

# Thryve — UI rules

Thryve is a calm-habits app for college students. Right now we focus on UI; features use
data saved on the phone. Development happens on Windows. Preview in a browser at phone size
(390 x 844, `npx expo start --web`); Android and iPhone are the real targets.

## Look and feel: Ink and Sky

The design is `docs/design/thryve-design.md`; the pictures and exact sizes are in
`docs/design/new-look/`. It
wins on anything visual. In short:

- **The smiley is the interface.** It is the Home header, every checkmark and every finished
  day. Always draw it with `src/components/face/` (`Face`, `SmallFace`, the scenes). It is
  the only illustration in the app.
- **The face is never sad, angry or disappointed.** With nothing done it is calm. In Sky the
  hill never covers or cuts the mouth: that reads as a frown. Its smile
  grows as habits are finished, it blinks about every 6 seconds, and it sleeps when the day
  is done at night.
- Plain backgrounds, large type, lots of space. 24 px side margins, rows 66 px tall and
  separated by space. No cards around rows, no shadows, no divider lines, no all caps.
- System font only (SF on iOS, Roboto on Android), through `Typography`: day count 60 bold,
  Add habit sentence 38 bold, Home title 34 bold, habit name 20 semibold, cue and labels 15.
- Icons: `<Icon>` (SF Symbols on iPhone, Material Symbols on Android). Home, Settings, Back,
  Forward and Close are drawn in `src/components/ui/glyphs.tsx` instead, because no platform
  symbol matches the pictures. Never emoji.
- The face and its scenes are drawn in code with plain views and Reanimated. No SVG package, no stock art.

Hard rules:

- **Our own theme tokens only.** Colours from `useTheme()`, type from `Typography`, spacing
  from `Spacing`, radii from `Radius`. No hex values in components or screens.
- The only gradient is the sky behind the sun or moon (`SkyFill`). `EdgeFade` isn't a colour of
  its own: it fades a scrolling list into the plain background.
- No bears, sprouts, emerald, amber, stacked cards, glass, streak flames, percentages,
  walls of stats, or a mood picker on Home.
- One clear focus per screen, and one main action.

Skills clash with this file sometimes. This file wins: `StyleSheet` + our tokens, no
NativeWind or component kits, two tabs including Settings, and nothing new gets installed.

## Themes

- Three themes: **Ink** (default), **Ink Dark** and **Sky**, all in `src/constants/theme.ts`.
  Sky turns dark from 8 pm to 5 am (`SkyNight`); `useTheme()` hands out the right palette.
- Older saved themes (cozy, dark, warm) move to Ink through `resolveThemeName`.
- If a colour is missing, add a token to every palette, `SkyNight` included.
- Check every screen in all three themes, and Sky at night, before calling it done.

## Motion

- Calm motion only: gentle fades and soft springs with Reanimated, on the UI thread. Taps
  respond instantly. No flashing, blinking lights, shaking or endless bouncing.
- The moments that matter: the tick face pops and the big smile widens (in Sky the sun
  climbs), the week-complete celebration (once, then calm), the grid filling as a wave, a
  Home row opening into its habit page, the Add habit sentence building, first launch.
- Skia isn't set up for the web preview, so don't use it for anything new.
- Respect reduced motion (`useReducedMotion()`): every animation has a simple version.

## Screens

- Two tabs: **Home** and **Settings**, plus a round Add button in the bottom bar.
- Home: the face header, a greeting, one short line, and habits grouped by time of day. The
  header shrinks on scroll. Tap a circle = done, long-press = tiny, tap a row = habit page.
- Home's one short line is where everything else goes (comeback, pause, go easy). There are
  no cards on Home. With one habit left it says what is done ("Three done today").
- Habit page: that habit's own day count, then its days (a month of faces in Ink, a grid of
  weeks in Sky), then the if-then sentence and Edit. Tapping a past day edits it; that
  replaced "Repair it".
- Add habit: one big if-then sentence. The same screen edits a habit. Archiving a habit
  keeps its history.
- First launch: 3 short slides, then one habit. No sign-in and no quiz.
- Hidden for version 1, code and saved data kept: Meditate, Bedtime, mood check-ins, the
  quiz and first-launch sign-in. Breathing opens from the breathing habit. Account options
  show in Settings only for someone already signed in.
- "Hibernation" is called **Pause** in the app. The code and saved data keep the old name.

## Gentle rewards

Based on the dopamine and habit research in `docs/gentle-rewards/` (plan and Phase 1 prompt).
The logic lives in `src/data/gentle.ts`; read it before touching rewards,
streaks, reminders or check-ins. These rules are hard rules:

1. A reward always arrives once it's earned and can never be lost. No random rewards,
   mystery boxes, spins, "chance to win" or loot of any kind.
2. Never show "almost", "so close", "1 more to go" or any near-miss message. An unfinished
   week ends in silence.
3. No daily streak that resets to zero anywhere in the app. Use the weekly target and the
   "Days you showed up" count, which never drops because of a missed day.
4. No red, no "streak lost", no failure graphics, no sad or worried face. The face reacts
   to time of day and to what was done, never to what wasn't.
5. Rest days, editing a past day, Pause and the tiny version are free forever and never
   behind a paywall.
6. At most one notification per day, never between bedtime and wake time, never about
   loss, never about mood. Enforced in code by the single scheduler in
   `src/lib/reminder-scheduler.ts`, not just in copy.
7. One main action per screen. Home shows one short line under the greeting, never a stack of
   messages.
8. Mood stays on the device. It never appears in a notification, widget or share image.
9. Never use the words "dopamine", "rewire", "treat", "cure", "therapy" or "reduces
   anxiety" in any text the user sees. Thryve is calm habits for everyday stress, not a
   medical product.
10. Praise is specific and factual ("Third Tuesday walk in a row"), never judging
    ("Good job!" / "You failed").
11. Every session has an end state. No infinite lists or feeds.

How the rules map to the model (`src/types/habits.ts`):

- A rest day counts as done and has its own soft fill. Up to 2 open past days a week
  become rest days by themselves, so 5 days shown up seals the week exactly like 7. When
  every habit has a smaller weekly target, the largest of them seals it instead.
- A tiny day counts exactly like done: same face, plus a small dot. Tap = done,
  long-press = tiny. On a "Go easy" day every tick is tiny.
- Paused days are left out of the weekly target and shown as snow.
- A sealed week is always celebrated once: a week finished away from Home waits for the next
  visit, into the week after.
- A habit's day count never drops because of a missed day. Undoing a tick does lower it: that
  day wasn't done. The saved `showedUpDays` and `comebackDays` lists still only ever grow.
- A comeback is the first tick after two or more quiet days in a row. Rest, repaired and
  paused days aren't quiet: they are stepped over. Never say how many days were quiet.
- Sky rest days have no mark of their own, only the soft fill. Screen readers say "rest day".
- The support card (988) appears only when 10 of the last 14 check-in days were mood 0 or
  1, and stays away 14 days after "Not now". Never from a single day.
- Seed history for screenshots: `src/data/seed.ts` (Settings > Your rules > Developer
  loads it or starts fresh).

Not in version 1: widgets, Health Connect, Day Tuck-In, Bear's Notebook, Rooted Stages,
"Did that help?", Sunday Letter, Good-Day Jar, Cozy Plus, Month Quilt, storybook pages,
anything social, identity lines, leaderboards.

## Checking UI work

- After changing a screen, screenshot it in the browser at 390 x 844 in every theme and put it
  next to its picture in `docs/design/new-look/`.
- Reminders, vibration, TalkBack and real performance can only be checked on a phone.
- Run `npx tsc --noEmit` and `npx expo lint` before calling a task done.
- Ask before installing any new dependency.

## Agents

- Project agents live in `.claude/agents/` (UI designer, gentle-rewards reviewer, claims
  checker, QA tester, accessibility reviewer, code reviewer).
- For reviewing many files or docs at once, prefer parallel ad-hoc agents over one custom
  agent: see `docs/agents/ad-hoc-agents.md`.
