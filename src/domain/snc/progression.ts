/**
 * Suggested values for the next session (BUILD_PROMPT §4.6).
 *
 * The rule, in plain English (also shown in the app when you tap "why?"):
 *
 *  1. Same rep target as last time:
 *     - Every set hit its target reps with 2+ reps in reserve → add weight
 *       (+2.5 kg upper body, +5 kg lower body).
 *     - Every set hit its target, but at least one was a grind (0–1 RIR)
 *       → keep the same weight.
 *     - Any set missed its target reps → drop 5%.
 *  2. The block moved to a new rep scheme (e.g. 3×5 → 4×3) and the plan
 *     gives a %1RM → use that % of your best recent estimated 1RM.
 *  3. Deload week → keep the weight, do fewer sets (−40% volume).
 *  4. No history → no suggestion; pick a comfortable starting weight.
 *
 * Non-load exercises use the same logic on their main value: +5 s for
 * timed holds, +1 rep for bodyweight reps. Jumps and intervals just
 * show last time's value to beat.
 */
import { config } from '../../config';
import type { Exercise, ExerciseLog, PlannedExercise, PlannedSet, SetValue, Week } from '../../types';
import { best1RM } from './e1rm';
import { fieldsFor, fmtNum, primaryField, roundToStep, usesReps } from './measures';

export type ProgressionRule = 'increase' | 'hold' | 'decrease' | 'percent_1rm' | 'deload' | 'none' | 'plan';

export interface Suggestion {
  rule: ProgressionRule;
  /** The suggested primary value (kg, s, cm, reps…), if any. */
  value?: number;
  /** One-sentence reason, shown under the suggestion. */
  reason: string;
}

type Ex = Pick<Exercise, 'measure' | 'loadStepKg' | 'valueStep' | 'distanceUnit' | 'bodyHalf' | 'name'>;

/** Sets from a log that were actually done, with their numbers. */
function doneSets(log: ExerciseLog) {
  return log.sets.filter((s) => s.done && s.actualValue);
}

export function suggestNext(
  ex: Ex,
  history: ExerciseLog[], // most recent first
  planned?: PlannedExercise,
  week?: Pick<Week, 'isDeload'>,
): Suggestion {
  const f = primaryField(ex);
  const unit = fieldsFor(ex).find((s) => s.field === f)!.unit;
  const loadBased = f === 'kg';
  const last = history.find((h) => doneSets(h).length > 0);

  // The plan itself may fix the value (e.g. intervals "4 × 45 s").
  const planValue = planned?.sets[0]?.target[f];

  if (!last) {
    // Rule 2 without history is impossible; fall back to the plan value if it has one.
    if (planValue !== undefined) return { rule: 'plan', value: planValue, reason: 'From the plan.' };
    return { rule: 'none', reason: loadBased ? 'No history yet. Pick a weight you could lift for a couple more reps than planned.' : 'No history yet. Do what feels right and it becomes your baseline.' };
  }

  const sets = doneSets(last);
  // "Working weight" = heaviest set done last time.
  const lastTop = Math.max(...sets.map((s) => s.actualValue![f] ?? 0));
  const step = fieldsFor(ex).find((s) => s.field === f)!.step;

  if (week?.isDeload) {
    return { rule: 'deload', value: lastTop, reason: `Deload week: same ${unit === 'kg' ? 'weight' : 'value'} as last time, fewer sets (−${config.deload.volumeReduction * 100}% volume).` };
  }

  // Rule 2: rep scheme changed and the plan gives a %1RM.
  const lastTarget = sets[0].targetReps;
  const newTarget = planned?.sets[0]?.targetReps;
  if (loadBased && planned?.intensityPct && newTarget !== undefined && lastTarget !== undefined && newTarget !== lastTarget) {
    const e1rm = best1RM(history.slice(0, 4).flatMap(doneSets).map((s) => ({ kg: s.actualValue!.kg, reps: s.successfulReps ?? s.actualValue!.reps, rir: s.rir })));
    if (e1rm) {
      const v = roundToStep((e1rm * planned.intensityPct) / 100, step);
      return { rule: 'percent_1rm', value: v, reason: `New rep scheme: ${planned.intensityPct}% of your estimated 1RM (${fmtNum(e1rm)} kg).` };
    }
  }

  // Jumps, distances and intervals: show last value to beat.
  if (!loadBased && f !== 'seconds' && f !== 'reps') {
    return { rule: 'hold', value: lastTop, reason: `Last time: ${fmtNum(lastTop)} ${unit}. Try to beat it.` };
  }

  // Rule 1.
  const repsApply = usesReps(ex.measure);
  const missed = repsApply && sets.some((s) => s.targetReps !== undefined && (s.successfulReps ?? 0) < s.targetReps);
  if (missed) {
    const v = roundToStep(lastTop * (1 - config.progression.missReduction), step);
    return { rule: 'decrease', value: v, reason: `You missed target reps last time, so drop ${config.progression.missReduction * 100}% (${fmtNum(lastTop)} → ${fmtNum(v)} ${unit}).` };
  }
  // RIR per set is best. If no set has RIR (e.g. imported history), use the
  // exercise RPE instead: RIR ≈ 10 − exercise RPE.
  const noSetRir = sets.every((s) => s.rir === undefined);
  const allEasy = noSetRir
    ? last.exerciseRpe !== undefined && 10 - last.exerciseRpe >= config.progression.addLoadMinRir
    : sets.every((s) => s.rir !== undefined && s.rir >= config.progression.addLoadMinRir);
  // Pull-ups etc. at bodyweight: progress reps first, not weight.
  if (ex.measure === 'bodyweight_plus' && lastTop === 0) {
    const bestReps = Math.max(...sets.map((s) => s.successfulReps ?? s.actualValue!.reps ?? 0));
    if (allEasy) return { rule: 'increase', value: 0, reason: `Bodyweight: aim for ${bestReps + 1} reps on your best set (+1 rep).` };
    return { rule: 'hold', value: 0, reason: `Bodyweight: match ${bestReps} reps on your best set, then add a rep.` };
  }
  if (allEasy) {
    let add: number;
    if (loadBased) add = ex.bodyHalf === 'upper' ? config.progression.addKgUpper : config.progression.addKgLower;
    else if (f === 'seconds') add = config.progression.addSeconds;
    else add = config.progression.addReps;
    // Dumbbells etc. only come in fixed steps (e.g. 2 kg), so round the new
    // value up to the next weight that actually exists.
    const v = step ? Math.ceil((lastTop + add) / step - 1e-9) * step : lastTop + add;
    const rounded = Math.abs(v - (lastTop + add)) > 1e-9 ? `, rounded up to ${fmtNum(v)} kg, the next weight available` : '';
    const why = loadBased ? `(${ex.bodyHalf === 'upper' ? 'upper' : 'lower'} body: +${fmtNum(add)} kg${rounded})` : `(+${fmtNum(add)} ${unit})`;
    const basis = noSetRir ? `Last time's exercise RPE was ${fmtNum(last.exerciseRpe!)} (2+ reps in reserve)` : 'Every set hit target with 2+ reps in reserve last time';
    return { rule: 'increase', value: v, reason: `${basis} ${why}.` };
  }
  if (noSetRir && last.exerciseRpe === undefined) {
    return { rule: 'hold', value: lastTop, reason: `No reps in reserve or RPE recorded last time, so hold at ${fmtNum(lastTop)} ${unit}.` };
  }
  return { rule: 'hold', value: lastTop, reason: `Last time hit target but at least one set was 0–1 reps from failure, so hold at ${fmtNum(lastTop)} ${unit}.` };
}

/** Plain-English rule for the "why?" panel. */
export const PROGRESSION_RULE_TEXT = [
  `All sets hit target reps with ${config.progression.addLoadMinRir}+ reps in reserve → add ${config.progression.addKgUpper} kg (upper body) or ${config.progression.addKgLower} kg (lower body).`,
  'Target reps hit but a set was 0–1 reps from failure → keep the weight.',
  `Target reps missed → drop ${config.progression.missReduction * 100}%.`,
  'New rep scheme in the block → use the plan\'s % of your estimated 1RM.',
  `Deload week → same weight, ${config.deload.volumeReduction * 100}% fewer sets.`,
  `Timed holds add ${config.progression.addSeconds} s; bodyweight reps add ${config.progression.addReps}.`,
  'If reps in reserve weren\'t recorded for the sets, the exercise RPE is used instead (RIR ≈ 10 − RPE).',
];

/** Number of sets after the deload volume cut (at least 1). */
export function deloadSetCount(sets: number): number {
  return Math.max(1, Math.round(sets * config.progression.deloadVolumeFactor));
}

/**
 * Applies a suggestion to the planned sets: fills the primary value of
 * each set (when there is one) and trims sets on deload weeks.
 */
export function applySuggestion(ex: Ex, planned: PlannedSet[], s: Suggestion, isDeload = false): PlannedSet[] {
  const f = primaryField(ex);
  const sets = isDeload ? planned.slice(0, deloadSetCount(planned.length)) : planned;
  if (s.value === undefined) return sets;
  return sets.map((p) => {
    const target: SetValue = { ...p.target, [f]: s.value };
    return { ...p, target, targetReps: f === 'reps' ? s.value : p.targetReps };
  });
}
