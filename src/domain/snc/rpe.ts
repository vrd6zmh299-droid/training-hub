/**
 * RIR, RPE and session load (BUILD_PROMPT §4.2–4.3, spec §4.1).
 */
import { config } from '../../config';
import type { StrengthSet } from '../../types';

/**
 * Set RPE from reps in reserve: RPE = 10 − RIR.
 * RIR is recorded 0–5, where 5 means "5 or more", so the lowest derived
 * RPE is 5.
 */
export function rirToRpe(rir: number): number {
  const clamped = Math.min(5, Math.max(0, rir));
  return 10 - clamped;
}

/** The RPE to show for a set: Oscar's override if he made one, else 10 − RIR. */
export function effectiveSetRpe(set: Pick<StrengthSet, 'rpe' | 'rpeOverridden' | 'rir'>): number | undefined {
  if (set.rpeOverridden && set.rpe !== undefined) return set.rpe;
  if (set.rir !== undefined) return rirToRpe(set.rir);
  return set.rpe;
}

/**
 * Suggested exercise RPE from the set RPEs.
 *
 *   suggested = w × final set RPE + (1 − w) × hardest set RPE
 *
 * with w = config.exerciseRpe.finalSetWeight (0.6), rounded to the nearest
 * 0.5. If the last set was also the hardest, that's simply the hardest set.
 * If an earlier set was harder, the answer sits between the two, leaning
 * toward how the exercise finished.
 *
 * Returns undefined if no set has an RPE yet.
 */
export function suggestExerciseRpe(setRpes: (number | undefined)[]): number | undefined {
  const rpes = setRpes.filter((r): r is number => r !== undefined);
  if (rpes.length === 0) return undefined;
  const w = config.exerciseRpe.finalSetWeight;
  const final = rpes[rpes.length - 1];
  const hardest = Math.max(...rpes);
  return Math.round((w * final + (1 - w) * hardest) * 2) / 2;
}

/** The formula as plain text, for the info tooltip. */
export const EXERCISE_RPE_FORMULA =
  `Suggested = ${config.exerciseRpe.finalSetWeight * 100}% of your final set's RPE + ` +
  `${Math.round((1 - config.exerciseRpe.finalSetWeight) * 100)}% of your hardest set's RPE, ` +
  'rounded to the nearest 0.5. If the last set was the hardest, it is just that set.';

/** Spec §4.1: session load in arbitrary units = session RPE × minutes. */
export function sessionLoadAU(rpe: number | undefined, durationMin: number): number | undefined {
  if (rpe === undefined || !(durationMin > 0)) return undefined;
  return Math.round(rpe * durationMin);
}
