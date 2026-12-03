/**
 * Bulk adjust (BUILD_PROMPT §4.2):
 *   - "+2.5 kg to all remaining sets"
 *   - "+2.5 kg to all sets of this exercise"
 *   - session-wide "+X% to everything"
 * Each works on the measure's primary value (kg, seconds, cm, m or reps),
 * so the same button means "+5 s" on a plank and "+2.5 kg" on a squat.
 */
import type { Exercise, SetValue, StrengthSet } from '../../types';
import { fieldsFor, primaryField, roundToStep } from './measures';

type Ex = Pick<Exercise, 'measure' | 'loadStepKg' | 'valueStep' | 'distanceUnit'>;

function bump(ex: Ex, v: SetValue | undefined, delta: number): SetValue | undefined {
  if (!v) return v;
  const f = primaryField(ex);
  const spec = fieldsFor(ex).find((s) => s.field === f)!;
  const next = roundToStep((v[f] ?? 0) + delta, 0.001);
  return { ...v, [f]: spec.min !== undefined ? Math.max(spec.min, next) : next };
}

/**
 * Adds `delta` (in the measure's own unit) to sets.
 * - scope "remaining": only sets not yet done; changes the planned value.
 * - scope "all": every set; done sets also get their actual value changed
 *   (useful when the bar was loaded differently from what was logged).
 */
export function adjustSets(ex: Ex, sets: StrengthSet[], delta: number, scope: 'remaining' | 'all'): StrengthSet[] {
  const f = primaryField(ex);
  // A set with no value yet starts from the nearest earlier set's value,
  // so "+2.5 kg" never turns a blank set into "2.5 kg".
  let lastKnown: number | undefined;
  return sets.map((s) => {
    const own = (s.actualValue ?? s.plannedValue)[f];
    const base = own ?? lastKnown;
    if (own !== undefined) lastKnown = own;
    if (scope === 'remaining' && s.done) return s;
    if (base === undefined) return s; // nothing to adjust from
    const planned = s.plannedValue[f] === undefined ? { ...s.plannedValue, [f]: base } : s.plannedValue;
    const out: StrengthSet = { ...s, plannedValue: bump(ex, planned, delta)! };
    if (f === 'reps' && out.targetReps !== undefined) out.targetReps = out.plannedValue.reps;
    if (scope === 'all' && s.done) out.actualValue = bump(ex, s.actualValue, delta);
    return out;
  });
}

/**
 * Session-wide "+X%": scales the primary value of every remaining set,
 * rounded to the exercise's step (e.g. nearest 2.5 kg, nearest 5 s).
 * Negative percentages reduce.
 */
export function adjustSetsByPercent(ex: Ex, sets: StrengthSet[], percent: number): StrengthSet[] {
  const f = primaryField(ex);
  const step = fieldsFor(ex).find((s) => s.field === f)!.step;
  return sets.map((s) => {
    if (s.done) return s;
    const cur = s.plannedValue[f];
    if (cur === undefined) return s;
    const next = roundToStep(cur * (1 + percent / 100), step);
    const out: StrengthSet = { ...s, plannedValue: { ...s.plannedValue, [f]: next } };
    if (f === 'reps' && out.targetReps !== undefined) out.targetReps = next;
    return out;
  });
}
