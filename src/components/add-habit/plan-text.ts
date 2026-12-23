import { actionOf, joinCue, splitCue, type CueParts } from '@/data/sentence';
import type { Habit } from '@/types/habits';

/** One everyday moment on a chip. */
export const CUES: CueParts[] = [
  { lead: 'After', moment: 'I wake up' },
  { lead: 'When', moment: 'I sit down in class' },
  { lead: 'After', moment: 'my last class' },
  { lead: 'After', moment: 'dinner' },
  { lead: 'After', moment: 'I plug in my phone' },
];

export type Idea = {
  action: string;
  tiny: string;
  /** Picks this library habit instead of making a new one. */
  libraryId?: string;
};

/** Small things to start with. Each brings its own tiny version. */
export const IDEAS: Idea[] = [
  { action: 'walk outside', tiny: 'Step outside for one minute' },
  { action: 'stretch for 5 minutes', tiny: 'Touch my toes once' },
  { action: 'read two pages', tiny: 'Read one sentence' },
  { action: 'drink some water', tiny: 'A few sips' },
  { action: 'breathe for 1 minute', tiny: '3 slow breaths', libraryId: 'breathing' },
];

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

export function ideaFor(action: string): Idea | undefined {
  const text = tidyAction(action);
  return IDEAS.find((idea) => same(idea.action, text));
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
