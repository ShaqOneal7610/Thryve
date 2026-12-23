# Thryve design: Ink and Sky

Chosen by Luke on December 23, 2026. **This file wins over any older design note.**

The bear, emerald green and amber are gone. The smiley is the interface: it is the
Home header, every checkmark and every finished day.

Pictures and source are in `new-look/`. The PNGs show the target. Read the
`.dc.html` files for exact sizes and shapes, since they don't open on their own.
Live version, with working taps: https://claude.ai/artifact/MWXumpVGJgv9ZGThk7e3CN
Ignore its "First try" page.

| Screen | Ink | Sky |
|---|---|---|
| Home | `ink-home.png` | `sky-home.png` |
| Habit page | `ink-habit.png` | `sky-habit.png` |
| Add and edit habit | `ink-add.png` | `sky-add.png` |
| Dark or night | `ink-dark-home.png` | `sky-night.png` |

## Themes

Three themes replace the old three: **Ink** (default), **Ink Dark** and **Sky**.
If someone saved an old theme, move them to Ink without an error.

| Token | Ink | Ink Dark | Sky |
|---|---|---|---|
| Background | `#FFFFFF` | `#0E0E0E` | `#FFFFFF` |
| Text and main buttons | `#111111` | `#F5F5F5` | `#0C2B4B` |
| Text on main buttons | `#FFFFFF` | `#0E0E0E` | `#FFFFFF` |
| Small text | `#666666` | `#A3A3A3` | `#56697D` |
| Empty circle outline | `#8C8C8C` | `#8A8A8A` | `#7C90A3` |
| Checkmark face | `#111111` | `#F5F5F5` | `#FFE27A` |
| Eyes and mouth | `#FFFFFF` | `#0E0E0E` | `#0C2B4B` |
| Soft buttons | `#EDEDED` | `#262626` | `#E3F1FC` |
| Day done | `#111111` | `#F5F5F5` | `#2F8FE0` |
| Rest day | `#EDEDED` | `#262626` | `#A9D4F5` |
| Open day in the grid | none | none | `#EAF1F7` |

Sky only: day sky `#6FBDF3` to `#D9EFFC`, sun `#FFF3B8`, night sky `#14305A` to
`#2C5590`, moon `#E8EFFA`, night hills `#0A1B33`, night small text `#C5D8EE`.

## Type and space

- System font. No custom fonts.
- Day count 60 bold, Add habit sentence 38 bold, Home title 34 bold, habit name
  20 semibold, cue and labels 15.
- 24 px side margins. Rows are 66 px tall, separated by space.
- No cards around rows, no shadows, no divider lines, no all caps.

## The face

- One shared component: a circle, two oval eyes and one curved mouth.
- The smile grows from slight to wide as habits are finished.
- **It is never sad, angry or disappointed.** With nothing done, it is calm.
- It blinks about every 6 seconds. It sleeps when the day is done at night.

## Screens

**Home, Ink.** A huge face hangs from the top edge, cropped by the screen. Then the
greeting, a short line such as "Two down, two to go", and habits grouped by time of
day. Each row has the name, its cue and one big circle.

**Home, Sky.** Same list. The face is the sun and climbs a dotted arc as habits are
finished. From 8 pm to 5 am the sky is dark and the face is the moon, which sleeps
once everything is done. Unfinished habits stay tickable at night.

With a long list or large text, the header shrinks as you scroll so habits stay the
focus.

**Habit page.** The day count is the biggest thing: "26 days", then "you showed up
and stretched". Ink shows a month where each finished day is a face. Sky shows a grid
of weeks. Both have the if-then sentence and Edit at the bottom. Tapping a past day
edits it.

**Add and edit habit.** One big sentence, "After my last class, I will walk outside."
Tapping a cue changes the sentence right away. Both parts can be typed. Below it:
the tiny version, days a week, and one button.

**Settings.** Same style: plain rows and lots of space. The theme picker shows three
faces, one for each theme.

Tiny and paused days keep their current rules in `gentle.ts`.

## Don't

Bears, sprouts, emerald, amber, stacked cards, glass, streak flames, percentages,
walls of stats, emoji, or a mood picker on Home.
