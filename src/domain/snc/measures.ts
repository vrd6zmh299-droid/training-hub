/**
 * What each measure type looks like on screen: which inputs a set shows,
 * their units and step sizes, and which value "bulk adjust" changes.
 * (BUILD_PROMPT §4.1)
 */
import type { Exercise, Measure, SetValue } from '../../types';

export type ValueField = keyof SetValue;

export interface FieldSpec {
  field: ValueField;
  label: string;
  unit: string;
  /** Default ± step. Load uses the exercise's own loadStepKg instead. */
  step: number;
  min?: number;
}

/** The inputs each measure shows, in display order. */
export function fieldsFor(ex: Pick<Exercise, 'measure' | 'loadStepKg' | 'valueStep' | 'distanceUnit'>): FieldSpec[] {
  const kg: FieldSpec = { field: 'kg', label: 'Weight', unit: 'kg', step: ex.loadStepKg, min: 0 };
  const reps: FieldSpec = { field: 'reps', label: 'Reps', unit: 'reps', step: 1, min: 0 };
  const seconds: FieldSpec = { field: 'seconds', label: 'Time', unit: 's', step: ex.valueStep ?? 5, min: 0 };
  switch (ex.measure) {
    case 'load_reps': return [kg, reps];
    case 'bodyweight_plus': return [{ ...kg, label: 'Added', min: undefined }, reps];
    case 'reps_only': return [reps];
    case 'time': return [seconds];
    case 'load_time': return [kg, seconds];
    case 'distance':
      return ex.distanceUnit === 'm'
        ? [{ field: 'm', label: 'Distance', unit: 'm', step: ex.valueStep ?? 1, min: 0 }]
        : [{ field: 'cm', label: 'Distance', unit: 'cm', step: ex.valueStep ?? 5, min: 0 }];
    case 'height': return [{ field: 'cm', label: 'Height', unit: 'cm', step: ex.valueStep ?? 1, min: 0 }];
    case 'load_distance': return [kg, { field: 'm', label: 'Distance', unit: 'm', step: ex.valueStep ?? 5, min: 0 }];
    case 'intervals':
      return [
        { field: 'workSec', label: 'Work', unit: 's', step: 5, min: 0 },
        { field: 'restSec', label: 'Rest', unit: 's', step: 5, min: 0 },
        { field: 'rounds', label: 'Rounds', unit: '', step: 1, min: 1 },
        { field: 'surges', label: 'Surges', unit: '', step: 1, min: 0 },
      ];
  }
}

/** Does this measure count reps (so target/successful reps apply)? */
export function usesReps(measure: Measure): boolean {
  return measure === 'load_reps' || measure === 'bodyweight_plus' || measure === 'reps_only';
}

/**
 * The single value that bulk adjust and progression change for a measure:
 * load where there is one, otherwise time, distance, height or reps.
 */
export function primaryField(ex: Pick<Exercise, 'measure' | 'distanceUnit'>): ValueField {
  switch (ex.measure) {
    case 'load_reps': case 'bodyweight_plus': case 'load_time': case 'load_distance': return 'kg';
    case 'reps_only': return 'reps';
    case 'time': return 'seconds';
    case 'distance': return ex.distanceUnit === 'm' ? 'm' : 'cm';
    case 'height': return 'cm';
    case 'intervals': return 'workSec';
  }
}

/** The unit of the primary field, for button labels like "+2.5 kg". */
export function primaryUnit(ex: Pick<Exercise, 'measure' | 'distanceUnit'>): string {
  const f = primaryField(ex);
  return f === 'kg' ? 'kg' : f === 'reps' ? 'reps' : f === 'm' ? 'm' : f === 'cm' ? 'cm' : 's';
}

/** The ± step for the primary field. */
export function primaryStep(ex: Pick<Exercise, 'measure' | 'loadStepKg' | 'valueStep' | 'distanceUnit'>): number {
  const f = primaryField(ex);
  return fieldsFor(ex).find((s) => s.field === f)!.step;
}

/** Rounds to the nearest multiple of `step` (e.g. 1.25 kg plates). Avoids 0.1+0.2 style float noise. */
export function roundToStep(value: number, step: number): number {
  if (!step) return value;
  return Math.round(Math.round(value / step) * step * 1000) / 1000;
}

/** "80 kg × 5", "+10 kg × 8", "45 s", "3 × 117 s / 20 s". */
export function formatSetValue(ex: Pick<Exercise, 'measure' | 'distanceUnit'>, v: SetValue | undefined, reps?: number): string {
  if (!v) return '—';
  const r = v.reps ?? reps;
  const repsPart = r !== undefined ? ` × ${r}` : '';
  const kg = (n?: number) => (n === undefined ? '?' : `${fmtNum(n)} kg`);
  switch (ex.measure) {
    case 'load_reps': return `${kg(v.kg)}${repsPart}`;
    case 'bodyweight_plus': {
      const k = v.kg ?? 0;
      const load = k === 0 ? 'BW' : k > 0 ? `BW +${fmtNum(k)} kg` : `BW −${fmtNum(-k)} kg`;
      return `${load}${repsPart}`;
    }
    case 'reps_only': return `${r ?? '?'} reps`;
    case 'time': return `${v.seconds ?? '?'} s`;
    case 'load_time': return `${kg(v.kg)} for ${v.seconds ?? '?'} s`;
    case 'distance': return ex.distanceUnit === 'm' ? `${fmtNum(v.m ?? 0)} m` : `${fmtNum(v.cm ?? 0)} cm`;
    case 'height': return `${fmtNum(v.cm ?? 0)} cm`;
    case 'load_distance': return `${kg(v.kg)} for ${fmtNum(v.m ?? 0)} m`;
    case 'intervals': {
      const s = v.surges ? `, ${v.surges} surges` : '';
      return `${v.rounds ?? '?'} × ${v.workSec ?? '?'} s on / ${v.restSec ?? '?'} s off${s}`;
    }
  }
}

export function fmtNum(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}
