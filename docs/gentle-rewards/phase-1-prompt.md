# Claude Code prompt: Thryve gentle-reward and habit-building features (Phase 1)

Paste everything below the line into Claude Code in VS Code, on the Thryve repo, branch `feature/thryve-foundation` (or a new branch off it such as `feature/gentle-habits`).

---

You are working on **Thryve**, an Expo (React Native) app for calm daily habits. I'm on Windows and test on an Android emulator. Before you write any code, read the repo: `CLAUDE.md`, the theme/design tokens, the existing screens (Home/Today, Calm, Grid, Settings), the habit data model and the bear Lottie setup. Keep everything that's already there: the dark emerald design system, the cozy light/dark/warm themes, fonts, spacing, the bear, and every rule in CLAUDE.md. If something below conflicts with CLAUDE.md, CLAUDE.md wins and you tell me.

## What we're building and why

Research on dopamine and habits says: reward people early, make coming back feel good, never punish a miss, tie each habit to a real-life cue instead of a phone ping, and let the celebrations fade as the habit becomes automatic. Habits take about 2 to 3 months, not 21 days. This phase adds 12 small features that do exactly that. Everything is **local only with placeholder data**: no backend changes, no Health Connect, no widgets, no payments yet.

## Hard rules (add these to CLAUDE.md under a "Gentle rewards" heading)

1. A reward always arrives once it's earned and can never be lost. No random rewards, mystery boxes, spins, "chance to win" or loot of any kind.
2. Never show "almost", "so close", "1 more to go" or any near-miss message. An unfinished week ends in silence.
3. No daily streak that resets to zero anywhere in the app. Use the weekly target and the "Days you showed up" count, which never goes down.
4. No red, no "streak lost", no failure graphics, no sad or worried bear. The bear reacts to time of day and the user's own mood, never to what the user didn't do.
5. Rest days, Repair it, Hibernation and the tiny version are free forever and never behind a paywall.
6. At most one notification per day, never between bedtime and wake time, never about loss, never about mood. Enforce this in code (a single scheduler with a hard cap), not just in copy.
7. One main action per screen. Home shows at most **one card** at a time in its card slot.
8. Mood stays on the device. It never appears in a notification, widget or share image.
9. Never use the words "dopamine", "rewire", "treat", "cure", "therapy" or "reduces anxiety" in any text the user sees. Thryve is calm habits for everyday stress, not a medical product.
10. Praise is specific and factual ("Third Tuesday walk in a row"), never judging ("Good job!" / "You failed").
11. Every session has an end state. No infinite lists or feeds.

## Packages

Use what's already in package.json. If these are missing, you may add them because they're Expo SDK packages that work in Expo Go: `expo-haptics`, `expo-notifications`. **Ask me before installing anything else.** No new native modules in this phase (widgets, Health Connect and RevenueCat come in Phase 2 with a dev build).

## Step 0: data model and placeholder data

Add a shared day-state model used by Home, Grid, widgets later and recaps:

```ts
type DayState = 'done' | 'tiny' | 'rest' | 'paused' | 'auto_unconfirmed' | 'empty';

type Habit = {
  id: string;
  cue: string;            // "After I brush my teeth at night"
  action: string;         // "breathe slowly for 1 minute"
  tinyAction: string;     // "3 slow breaths"
  weeklyTarget: number;   // default 5
  restDaysPerWeek: number;// default 2 (target 5 + 2 rest = a full 7-day week)
  createdAt: string;      // ISO date
  stage: 'planting' | 'growing' | 'rooted'; // used in Phase 2, store it now
  reminderTime?: string;  // "21:30", optional
};

type DayLog = { date: string; habitId: string; state: DayState; at?: string };
type CheckIn = { date: string; mood: 0 | 1 | 2 | 3 | 4; goEasy?: boolean };
type Stats = { daysShowedUp: number; comebacks: number };
type Pause = { start: string; end?: string; reason?: 'exams' | 'sick' | 'travel' | 'other' };
```

Rules:
- A "rest" day counts as done for the weekly target and for the grid's look (filled, with a small moon).
- A "tiny" day counts exactly like "done" (same fill, plus a tiny cream dot).
- "paused" days (Hibernation) are excluded from the weekly target and shown as soft snow squares.
- `daysShowedUp` increments on the first done/tiny tick of a calendar day and **never decreases**.
- A "comeback" is the first done/tiny tick after one or more empty days (not rest, not paused).

Write a seed script (`scripts/seed.ts` or an in-app dev menu option) that creates 3 habits and about 10 weeks of fake history, including: two sealed weeks, one week with rest days, one Hibernation week (exam week), a few misses followed by comebacks, and some low check-ins. Use this data for every screenshot.

Take an emulator screenshot of Home and Grid with the seeded data. Then continue.

## Phase 1 steps (do them in this order, screenshot after each)

After each step: run the app on the Android emulator, take a screenshot with mobile-mcp, look at it, fix anything that breaks the design system or the hard rules, then tell me in 2 to 3 lines what changed.

### 1. One-Habit Start (onboarding)
The existing 8-question habits quiz now ends with **one** suggested starter habit (pre-filled cue, action and tiny version) and an obvious "I'll make my own" link. Below it, one line: "Most habits take about 2 to 3 months to feel automatic. Some take longer. That's normal." Don't let the quiz look like a mental health screening (no scores, no clinical questions).

### 2. If-Then Builder (Add habit screen)
The Add habit screen is one sentence: large "After I" + a field, "I will" + a field. Under it, "Pick a moment you already have" with chips written for school and home life: After I wake up, After first period, After school, After practice, Brush teeth at night, When I get into bed, After lunch. Then a card "On rough days, this counts too" for the tiny version, and a card for the weekly target (default "5 days, with 2 rest days", shown as 5 filled mini squares and 2 moons). One primary button: "Add habit". See mock-up `02-add-habit-if-then.png`.

### 3. Tiny Version (Home rows)
Each habit row on Home shows the cue small and the action large. **Tap = Done. Long-press = Tiny** (with a short haptic and a little "Tiny counts" label). Never a split button. Tiny fills the square fully.

### 4. Rest days and Hibernation (Grid and Home)
- Weekly target with rest days as above. A used rest day shows as a filled square with a moon.
- Settings > Hibernation: start a pause (optional reason chips: Exams, Sick, Travel, Other; the reason stays on the device). While paused, the bear sleeps in a snowy cave on Home, days show as snow squares, the target and the reminder go quiet. "Wake the bear" ends it. No time limit.
- Keep the existing "Repair it" behaviour, and make sure it's free.

### 5. Days You Showed Up
A count that never drops, shown on the Grid Month and Year views and on Habit detail (not on Home or a widget). Copy: "Days you showed up: 41. This number never goes down."

### 6. Home card slot
Home gets exactly one card slot above the week strip. Priority order (show the first that applies, one tap to dismiss for today): Comeback > Go easy today > Slip line > nothing. Build the slot now; steps 7 to 9 fill it.

### 7. Comeback Hug
On the first tick after a gap, the card shows the bear hugging (use the existing bear clip with a bounce/scale-in as a placeholder; I'll make a real hug clip later), a warm glow, the line "Coming back is the habit." and a second line from a rotating set, for example: "That's comeback number 4.", "Welcome back. Pick up right where you are.", "Coming back is the hardest part, and you just did it." Increment `comebacks`. **Never** name how many days were missed. See `01-home-comeback.png`.

### 8. Week Seal (Grid Week view)
When a habit's weekly target is met (rest days count), that week's block gets a stitched amber border with a short stitching animation and a soft haptic, plus "Week sealed. Rest days count as done." 5 of 7 gets the same seal as 7 of 7: no bigger tier. An unsealed week gets no message at all. See `03-grid-week-seal-rest-hibernation.png`.

### 9. Slip Reframe and Rough Day Mode
- Slip line: the first time Home opens after a missed day, the card slot shows one quiet line from a rotating set that blames the day, not the person: "Busy days happen. Today's a new square." No chips, no questions, no red.
- Rough Day Mode: after a check-in at mood 0 or 1, show "Go easy today?" with the bear under a blanket and a preview of each habit turning into its tiny version. Primary: "Go easy today". Text link: "Not today". If accepted, every habit's tick counts as tiny for that day. See `04-checkin-rough-day.png`.
- Escalation (build only the logic and the card, copy below): if 10 or more of the last 14 check-ins are 0 or 1, show once a calm card: "Hard stretch lately? Talking to someone can help. In the US you can call or text 988, any time." with a "Not now" link. Never triggered by a single day. Don't show it again for 14 days after dismissal.

### 10. Cue-named reminder that fades
One local daily notification per habit at most, with a **global hard cap of 1 notification per day** across the whole app. The text names the cue: "After you brush your teeth: 1 minute of breathing." Rules:
- Day 2 of a gap: "Tiny counts today: 3 slow breaths." (replaces, never adds)
- After 3 missed days in a row: no more reminders for that habit until the user ticks it again.
- After 21 days where the habit was ticked on at least 5 of 7 days each week: the Habit detail screen offers "Want to turn the reminder off? Your cue might be doing the work now." with "Turn it off" / "Keep it".
- Never between the user's bedtime and wake time.

### 11. Notification Promise and Your Rules (Settings)
- A plain card in Settings and in onboarding when asking for notification permission: "One reminder a day at most. Never at night. Never about what you missed. Never about your mood."
- A "Your rules" screen that gathers every switch: reminders, haptics, the bear's comments, show/hide the Days count, show/hide week seals, Hibernation, data export and delete. Copy stays factual and friendly.

### 12. Soft Signature (haptics)
One consistent haptic family with expo-haptics: light impact on a tick, a soft success pattern on a week seal and a comeback. Sound stays off (no sound in this phase). For each habit, the tick celebration is a bit bigger in its first 14 days and then becomes just the light tap.

## When you're done with Phase 1

- Run through a fresh install with the seed data off and check onboarding to first tick takes under a minute.
- Check every screen against the 11 hard rules and list any you had to bend.
- Take a final set of emulator screenshots: Home (with a comeback card), Add habit, Grid Week (sealed + hibernation), Grid Month (Days you showed up), the Go easy card, Settings > Your rules.
- Don't commit or push unless I ask. Summarise what changed, file by file, in under 15 lines.

## Not in this phase (don't build yet)

Phase 2 (needs an EAS dev build, I'll say when): Face-Tap home screen widget, Health Connect auto-fill with one-tap "That was me" confirm, Day Tuck-In at the end of wind-down and the Night-Light bear widget, Bear's Notebook (one true line a day), Rooted Stages with a weekly "how automatic?" tap, "Did that help?" hearts after Calm sessions, the Sunday Letter, the Good-Day Jar.
Phase 3: Cozy Plus (cosmetics only, via RevenueCat), Month Quilt, morning storybook pages, iOS build.
Parked: any friend/social feature, identity lines, leaderboards of any kind.

Reference mock-ups are in the `mockups` folder I'll add next to this prompt (01 to 06). Match their layout, but use the app's real design tokens, not the mock-up colours.
