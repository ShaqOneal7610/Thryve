/**
 * The onboarding habit quiz. It only suggests habits someone could try: no score, no grade,
 * nothing that reads as a diagnosis. Answers aren't saved.
 */

import type { Reminder } from '@/data/reminders';

export type QuizQuestion = {
  id: QuestionId;
  prompt: string;
  /** Optional quiet line under the question. */
  note?: string;
  options: { id: string; label: string }[];
};

export type QuestionId =
  | 'sleep'
  | 'move'
  | 'caffeine'
  | 'phoneInBed'
  | 'windDown'
  | 'outside'
  | 'stress'
  | 'friends';

export type QuizAnswers = Partial<Record<QuestionId, string>>;

export const quizQuestions: QuizQuestion[] = [
  {
    id: 'sleep',
    prompt: 'How many hours do you usually sleep?',
    options: [
      { id: 'under6', label: 'Under 6' },
      { id: '6-7', label: '6–7' },
      { id: '7-9', label: '7–9' },
      { id: '9plus', label: '9+' },
    ],
  },
  {
    id: 'move',
    prompt: 'How often do you walk or exercise for 10+ minutes?',
    options: [
      { id: 'rarely', label: 'Rarely' },
      { id: '1-2', label: '1–2 days a week' },
      { id: '3-4', label: '3–4 days a week' },
      { id: 'most', label: 'Most days' },
    ],
  },
  {
    id: 'caffeine',
    prompt: 'Coffee, tea or energy drinks after 2 PM?',
    options: [
      { id: 'most', label: 'Most days' },
      { id: 'sometimes', label: 'Sometimes' },
      { id: 'rarely', label: 'Rarely' },
    ],
  },
  {
    id: 'phoneInBed',
    prompt: 'Do you use your phone in bed?',
    options: [
      { id: 'most', label: 'Most nights' },
      { id: 'sometimes', label: 'Sometimes' },
      { id: 'rarely', label: 'Rarely' },
    ],
  },
  {
    id: 'windDown',
    prompt: 'Do you have a wind-down before sleep?',
    options: [
      { id: 'no', label: 'No' },
      { id: 'sometimes', label: 'Sometimes' },
      { id: 'yes', label: 'Yes' },
    ],
  },
  {
    id: 'outside',
    prompt: 'How much time do you spend outside on a normal day?',
    options: [
      { id: 'hardly', label: 'Hardly any' },
      { id: 'little', label: 'A little' },
      { id: 'good', label: 'A good amount' },
    ],
  },
  {
    id: 'stress',
    prompt: 'When does your day feel busiest?',
    note: 'Only used to time your one daily reminder.',
    options: [
      { id: 'work', label: 'School or work' },
      { id: 'evenings', label: 'Evenings' },
      { id: 'mornings', label: 'Mornings' },
      { id: 'random', label: 'Random' },
    ],
  },
  {
    id: 'friends',
    prompt: 'How often do you talk to a friend or family member just to catch up?',
    options: [
      { id: 'rarely', label: 'Rarely' },
      { id: 'weekly', label: 'Weekly' },
      { id: 'most', label: 'Most days' },
    ],
  },
];

export const MIN_SUGGESTIONS = 3;
export const MAX_SUGGESTIONS = 5;

/**
 * Simple placeholder rules from answers to habit ids, in order of priority. Always 3–5
 * habits; gentle all-rounders fill in when few rules match. Never suggests Faith passage.
 */
export function suggestHabits(answers: QuizAnswers): string[] {
  const picks: string[] = [];
  const add = (...ids: string[]) => ids.forEach((id) => picks.includes(id) || picks.push(id));

  if (answers.sleep === 'under6' || answers.sleep === '6-7') add('bedtime', 'phone-down');
  if (answers.move === 'rarely' || answers.move === '1-2') add('walk');
  if (answers.caffeine === 'most' || answers.caffeine === 'sometimes') add('caffeine');
  if (answers.phoneInBed === 'most') add('phone-down');
  if (answers.windDown === 'no') add('bedtime');
  if (answers.outside === 'hardly' || answers.outside === 'little') add('outside');
  if (answers.friends === 'rarely') add('friend');
  if (answers.stress) add('breathing');

  for (const filler of ['breathing', 'walk', 'water', 'outside']) {
    if (picks.length >= MIN_SUGGESTIONS) break;
    add(filler);
  }
  return picks.slice(0, MAX_SUGGESTIONS);
}

/**
 * Quick, frequent habits first: they become automatic soonest, so they make the easiest
 * first win. Effortful ones (walks, bedtimes, caffeine) take months, so they come later.
 */
const STARTER_ORDER = ['water', 'breathing', 'phone-down', 'outside', 'friend', 'walk', 'bedtime', 'caffeine'];

/** The one habit to start with, picked from the quiz's suggestions. Never Faith passage. */
export function suggestStarter(answers: QuizAnswers): string {
  const picks = suggestHabits(answers).filter((id) => id !== 'faith');
  const rank = (id: string) => {
    const index = STARTER_ORDER.indexOf(id);
    return index === -1 ? STARTER_ORDER.length : index;
  };
  return [...picks].sort((a, b) => rank(a) - rank(b))[0] ?? 'breathing';
}

/** Times the single reminder from when the day feels busiest. */
export function reminderFor(answers: QuizAnswers): Reminder | null {
  switch (answers.stress) {
    case 'work':
      return { anchor: 'dinner', minutes: 19 * 60 + 30 };
    case 'evenings':
      return { anchor: 'dinner', minutes: 19 * 60 + 30 };
    case 'mornings':
      return { anchor: 'time', minutes: 7 * 60 + 30 };
    case 'random':
      return { anchor: 'teeth', minutes: 21 * 60 + 30 };
    default:
      return null;
  }
}
