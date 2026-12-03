/**
 * Estimated one-rep max (BUILD_PROMPT §4.6). Used for trend charts and for
 * suggesting a starting weight from a %1RM scheme. Always labelled
 * "estimated" in the UI.
 *
 * Epley: 1RM = weight × (1 + reps / 30).
 * We use "RIR-adjusted reps" = reps done + reps in reserve, i.e. the reps
 * you *could* have done. A set of 5 with 2 in reserve counts as a 7RM.
 */
export function epley1RM(kg: number, reps: number, rir = 0): number | undefined {
  if (!(kg > 0) || !(reps > 0)) return undefined;
  const repsToFailure = reps + Math.max(0, rir);
  if (repsToFailure === 1) return kg;
  return Math.round(kg * (1 + repsToFailure / 30) * 10) / 10;
}

/** Best estimated 1RM across a list of sets (each { kg, reps, rir }). */
export function best1RM(sets: { kg?: number; reps?: number; rir?: number }[]): number | undefined {
  let best: number | undefined;
  for (const s of sets) {
    const e = s.kg !== undefined && s.reps !== undefined ? epley1RM(s.kg, s.reps, s.rir) : undefined;
    if (e !== undefined && (best === undefined || e > best)) best = e;
  }
  return best;
}
