import type { BaseRecord, ISODate } from './base';
import type { Belt, Discipline } from './bjj';

/** Spec §3 Athlete, minus goals/injuries which live in their own tables. */
export interface Athlete extends BaseRecord {
  birthYear?: number;
  sex?: 'f' | 'm' | 'x';
  weightKg?: number;
  weightClass?: string;
  belt: Belt;
  stripes: 0 | 1 | 2 | 3 | 4;
  beltStartDate: ISODate;
  disciplines: Discipline[];
  /** BUILD_PROMPT §5: no-gi is the default. */
  defaultDiscipline: Discipline;
  /** Target competition or bout date; drives the Compete phase and taper. */
  competitionDate?: ISODate;
  competitionName?: string;
  /** For HR-based RPE estimates. Defaults to 220 − age if unknown. */
  maxHr?: number;
  onboardedAt?: string;
}

/** Daily body readings: resting HR feeds deload condition 5 (spec §5.3). */
export interface BodyMetric extends BaseRecord {
  date: ISODate;
  restingHr?: number;
  weightKg?: number;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
  source: 'manual' | 'strava' | 'fit';
}
