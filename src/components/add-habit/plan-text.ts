import { actionOf, joinCue, splitCue, type CueParts } from '@/data/sentence';
import type { Habit } from '@/types/habits';

export type Idea = {
  action: string;
  tiny: string;
  /** Picks this library habit instead of making a new one. */
  libraryId?: string;
};

const WALK: Idea = { action: 'walk outside', tiny: 'Step outside for one minute' };

/** The everyday moments on the chips, each with small things that fit it. */
const MOMENTS: { cue: CueParts; ideas: Idea[] }[] = [
  {
    cue: { lead: 'After', moment: 'I wake up' },
    ideas: [
      { action: 'drink some water', tiny: 'A few sips' },
      { action: 'make my bed', tiny: 'Pull up the blanket' },
      { action: 'stretch for 5 minutes', tiny: 'Touch my toes once' },
      { action: 'write down my top task', tiny: 'Write one word' },
    ],
  },
  {
    cue: { lead: 'When', moment: 'I sit down in class' },
    ideas: [
      { action: 'take two pages of notes', tiny: 'Write one line' },
      { action: 'write down 3 key ideas', tiny: 'Write down one' },
      { action: 'write one question to ask', tiny: 'Note one confusing word' },
      { action: 'put my phone in my bag', tiny: 'Turn it face down' },
      { action: 'record the lesson, if allowed', tiny: 'Record the first 5 minutes' },
    ],
  },
  {
    cue: { lead: 'After', moment: 'my last class' },
    ideas: [
      { action: 'review my notes', tiny: 'Reread one page' },
      { action: "write down what's due", tiny: 'Write the next due date' },
      { action: 'work on one assignment', tiny: 'Read the instructions' },
      WALK,
    ],
  },
  {
    cue: { lead: 'After', moment: 'dinner' },
    ideas: [
      { action: 'study for 10 minutes', tiny: 'Open my notes' },
      WALK,
      { action: 'pack my bag for tomorrow', tiny: 'Pack one thing' },
      { action: 'wash my dishes', tiny: 'Rinse my plate' },
    ],
  },
  {
    cue: { lead: 'After', moment: 'I plug in my phone' },
    ideas: [
      { action: 'leave my phone across the room', tiny: 'Turn it face down' },
      { action: 'read two pages', tiny: 'Read one sentence' },
      { action: 'breathe for 1 minute', tiny: '3 slow breaths', libraryId: 'breathing' },
      { action: "set out tomorrow's clothes", tiny: 'Pick a shirt' },
    ],
  },
];

export const CUES: CueParts[] = MOMENTS.map(({ cue }) => cue);

const NO_IDEAS: Idea[] = [];

/** The sentence draws its own comma and full stop. */
const trimEnd = (text: string) => text.trim().replace(/[.,\s]+$/, '');

/** What was typed, cleaned up: "after dinner," becomes After + "dinner". */
export function tidyCue({ lead, moment }: CueParts): CueParts {
  const text = trimEnd(moment);
  return text ? splitCue(joinCue({ lead, moment: text })) : { lead: 'After', moment: '' };
}

export function tidyAction(action: string): string {
  return trimEnd(action.replace(/^\s*I(?: will|['’]ll)\s+/i, ''));
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function sameCue(a: CueParts, b: CueParts): boolean {
  return a.lead === b.lead && same(a.moment, b.moment);
}

/** The ideas for a moment on a chip. A typed moment has none. */
export function ideasFor(cue: CueParts): Idea[] {
  return MOMENTS.find((item) => sameCue(item.cue, cue))?.ideas ?? NO_IDEAS;
}

/** Finds an idea by its words, on any list: typed out, it still brings its tiny version. */
export function ideaFor(action: string, ideas = MOMENTS.flatMap((item) => item.ideas)) {
  const text = tidyAction(action);
  return ideas.find((idea) => same(idea.action, text));
}

export type SentenceWords = {
  cue: CueParts;
  action: string;
  /** The action came from an idea chip and hasn't been typed over. */
  tapped: boolean;
};

/**
 * The sentence with a new moment. A tapped idea goes when the new moment doesn't list it.
 * Typed words, and the words of a habit being edited, always stay.
 */
export function withCue(words: SentenceWords, cue: CueParts, editing: boolean): SentenceWords {
  const stays =
    !words.tapped || editing || !cue.moment || !!ideaFor(words.action, ideasFor(cue));
  return stays ? { ...words, cue } : { cue, action: '', tapped: false };
}

/** What the screen starts with when it edits a habit. */
export function savedPlan(habit: Habit, libraryTitle?: string) {
  return {
    cue: splitCue(habit.cue),
    action: actionOf(habit, libraryTitle),
    tiny: habit.tinyAction ?? '',
  };
}

/** Rest days fill the rest of the week, up to two. */
export function restDaysForTarget(target: number): number {
  return Math.min(2, 7 - target);
}
