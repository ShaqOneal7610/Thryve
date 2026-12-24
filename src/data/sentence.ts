/**
 * A habit as one if-then sentence: "After my last class, I will walk outside." Turns saved
 * cues and titles into that sentence and back, and into the line on the habit page ("you
 * showed up and stretched"). Pure text rules, with a safe fallback for anything unusual.
 */

import type { Habit } from '@/types/habits';

export type Lead = 'After' | 'When' | 'Before';

export type CueParts = { lead: Lead; moment: string };

/** "When I get into bed" → When + "I get into bed". No lead means After. */
export function splitCue(cue: string | undefined): CueParts {
  const text = (cue ?? '').trim();
  const match = /^(after|when|before)\s+(.*)$/i.exec(text);
  if (!match) return { lead: 'After', moment: text };
  const lead = match[1].toLowerCase();
  return {
    lead: lead === 'when' ? 'When' : lead === 'before' ? 'Before' : 'After',
    moment: match[2],
  };
}

export function joinCue({ lead, moment }: CueParts): string {
  // Someone who types the whole thing ("After dinner") shouldn't get "After After dinner".
  const typed = splitCue(moment);
  return typed.moment === moment.trim() ? `${lead} ${moment.trim()}` : `${typed.lead} ${typed.moment}`;
}

/** Library titles are names ("10-minute walk"), so their actions are written out. */
const LIBRARY: Record<string, { action: string; past: string; verb: string }> = {
  walk: { action: 'take a 10-minute walk', past: 'walked', verb: 'Walked' },
  breathing: { action: 'breathe for 1 minute', past: 'took a slow minute', verb: 'Breathed' },
  bedtime: { action: 'get into bed by my time', past: 'got to bed', verb: 'In bed' },
  'phone-down': { action: 'put my phone on the charger', past: 'put your phone down', verb: 'Phone down' },
  outside: { action: 'step outside', past: 'stepped outside', verb: 'Outside' },
  water: { action: 'drink a glass of water', past: 'drank water', verb: 'Drank' },
  friend: { action: 'text a friend', past: 'texted a friend', verb: 'Texted' },
  caffeine: { action: 'have my last caffeine by 2 PM', past: 'kept caffeine early', verb: 'Done' },
  faith: { action: 'read a faith passage', past: 'read', verb: 'Read' },
};

/** Lower case for an ordinary first word; names like "TikTok" or "I" keep their capitals. */
export const lowerFirst = (text: string) =>
  /^([A-Z][a-z]+|A)(?![A-Za-z])/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
export const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const trimEnd = (text: string) => text.trim().replace(/[.,!?\s]+$/, '');

type Named = Pick<Habit, 'id' | 'title' | 'custom'>;

/** What follows "I will": "walk outside". */
export function actionOf(habit: Named, libraryTitle?: string): string {
  const entry = LIBRARY[habit.id];
  // Once someone rewrites a library habit, their own words win.
  if (entry && (libraryTitle === undefined || libraryTitle === habit.title)) return entry.action;
  return lowerFirst(trimEnd(habit.title));
}

/** The name shown on Home, from what was typed after "I will". */
export function titleOf(action: string): string {
  return upperFirst(trimEnd(action).replace(/^I(?: will|['’]ll)\s+/i, ''));
}

export type PlanSentence = { cue: string | null; action: string };

/**
 * The two lines at the foot of the habit page: "After I brush my teeth," / "I stretch."
 * Without a verb we know it says "I will", which is what it was typed after.
 */
export function planLines(habit: Named & Pick<Habit, 'cue'>, libraryTitle?: string): PlanSentence {
  const cue = habit.cue?.trim();
  const action = actionOf(habit, libraryTitle).replace(/^I(?: will|['’]ll)\s+/i, '');
  const known = pastTense(action.split(/\s+/)[0] ?? '') !== null;
  return { cue: cue ? `${trimEnd(cue)},` : null, action: `I ${known ? '' : 'will '}${action}.` };
}

// ─── Past tense ─────────────────────────────────────────────────────────────

const IRREGULAR: Record<string, string> = {
  bring: 'brought', build: 'built', buy: 'bought', choose: 'chose', do: 'did', draw: 'drew',
  drink: 'drank', eat: 'ate', feed: 'fed', find: 'found', get: 'got', give: 'gave', go: 'went',
  have: 'had', keep: 'kept', learn: 'learned', leave: 'left', lie: 'lay', make: 'made', meet: 'met',
  pay: 'paid', put: 'put', read: 'read', ride: 'rode', run: 'ran', say: 'said', send: 'sent', set: 'set',
  sing: 'sang', sit: 'sat', sleep: 'slept', speak: 'spoke', spend: 'spent', stand: 'stood', swim: 'swam',
  take: 'took', teach: 'taught', tell: 'told', think: 'thought', wear: 'wore', write: 'wrote',
};

const REGULAR = new Set(
  ('ask bake breathe brush call check chop clean climb close cook count cycle dance dust floss fold ' +
    'garden hug hike iron journal jog jump kick knit laugh listen lift look meditate mop move open ' +
    'organize pack paint play plan practice pray prepare rake reach relax rest review rinse roll save ' +
    'say share smile sketch skip start step stretch study sweep talk text thank tidy turn type use ' +
    'visit wait walk wash watch water wipe work').split(' ')
);

const DOUBLED = new Set(['chop', 'hug', 'jog', 'mop', 'plan', 'skip', 'step', 'knit']);

/** "walk" → "walked". Null when the word isn't a verb we know, so nothing odd is ever shown. */
export function pastTense(verb: string): string | null {
  const word = verb.toLowerCase();
  if (IRREGULAR[word]) return IRREGULAR[word];
  if (word === 'sweep') return 'swept';
  if (!REGULAR.has(word)) return null;
  if (DOUBLED.has(word)) return word === 'knit' ? 'knitted' : `${word}${word.at(-1)}ed`;
  if (word.endsWith('e')) return `${word}d`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ied`;
  return `${word}ed`;
}

const STOPS_THE_OBJECT =
  /^(for|at|in|on|with|before|after|until|by|to|from|about|every|each|and|a|an|the|some|one|two|three|four|five|six|seven|eight|nine|ten|\d.*)$/i;

/** Verbs that say too little alone: "you showed up and made". */
const NEEDS_OBJECT =
  /^(do|get|have|make|put|take|give|go|set|keep|use|turn|send|bring|find|leave|spend|wear|lie|check|open|close|start|tell|say|think|buy|feed|look)$/i;

/**
 * What to say after "you showed up": "stretched", "walked outside", "made your bed". Null
 * when the title doesn't start with a known verb; then the page just says "you showed up".
 */
export function pastAction(habit: Named, libraryTitle?: string): string | null {
  const entry = LIBRARY[habit.id];
  if (entry && (libraryTitle === undefined || libraryTitle === habit.title)) return entry.past;
  const [first = '', ...rest] = trimEnd(habit.title).split(/\s+/);
  const past = pastTense(first);
  if (!past) return null;
  const needsObject = NEEDS_OBJECT.test(first);
  // "called someone I miss" can't be said back to them.
  if (rest.some((word) => /^(i|me|i['’]\w+)$/i.test(word))) return needsObject ? null : past;
  if (rest.length === 0) return needsObject ? null : past;
  const plain = rest.length <= 3 && !STOPS_THE_OBJECT.test(rest[0]);
  if (plain || (needsObject && rest.length <= 4)) {
    return `${past} ${rest.join(' ')}`.replace(/\bmy\b/gi, 'your').replace(/\bmyself\b/gi, 'yourself');
  }
  return needsObject ? null : past;
}

/** One word for the key under the Sky grid: "Read". */
export function doneWord(habit: Named, libraryTitle?: string): string {
  const entry = LIBRARY[habit.id];
  if (entry && (libraryTitle === undefined || libraryTitle === habit.title)) return entry.verb;
  const [verb = ''] = trimEnd(habit.title).split(/\s+/);
  const past = NEEDS_OBJECT.test(verb) ? null : pastTense(verb);
  return past ? upperFirst(past) : 'Done';
}

/** "26 days", "1 day". */
export function dayCount(count: number): string {
  return count === 1 ? '1 day' : `${count} days`;
}
