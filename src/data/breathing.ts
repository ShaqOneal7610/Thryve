/**
 * Breathing reset: cyclic sighing. A breath in, a short second breath in, then a long,
 * slow breath out. (Only this pattern; the app never includes alternate-nostril breathing.)
 */

export const BREATH_PHASES = [
  { id: 'in', label: 'Breathe in', ms: 2000 },
  { id: 'top-up', label: 'A little more', ms: 1000 },
  { id: 'out', label: 'Slowly breathe out', ms: 6000 },
] as const;

export type BreathPhaseId = (typeof BREATH_PHASES)[number]['id'];

export const BREATH_CYCLE_MS = BREATH_PHASES.reduce((total, phase) => total + phase.ms, 0);

/** Session choices in minutes: 1 by default, 5 as a longer option. */
export const BREATHING_MINUTES = [1, 5] as const;
export type BreathingMinutes = (typeof BREATHING_MINUTES)[number];

/** Whole breaths that fit the chosen length, so a session always ends on a breath out. */
export function breathsFor(minutes: BreathingMinutes): number {
  return Math.round((minutes * 60_000) / BREATH_CYCLE_MS);
}

/** Where the session is, from the time elapsed. */
export function breathAt(elapsedMs: number) {
  const breath = Math.floor(elapsedMs / BREATH_CYCLE_MS);
  let within = elapsedMs - breath * BREATH_CYCLE_MS;
  for (const phase of BREATH_PHASES) {
    if (within < phase.ms) return { breath, phase };
    within -= phase.ms;
  }
  return { breath, phase: BREATH_PHASES[BREATH_PHASES.length - 1] };
}
