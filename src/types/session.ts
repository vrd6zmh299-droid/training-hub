/**
 * The one Session type shared by every kind of training (BUILD_PROMPT §5,
 * spec §3). S&C exercise detail lives in the `exerciseLogs` table and BJJ
 * rounds in the `rounds` table; both link back by `sessionId`.
 */
import type { BaseRecord, ISODateTime } from './base';
import type { BodyRegion, Discipline, DrillBlock, Familiarity, TechniqueId } from './bjj';

/** Spec §3 SessionKind, plus the striking kinds BUILD_PROMPT §5 adds. */
export type SessionKind =
  | 'bjj_technique' | 'bjj_positional' | 'bjj_sparring' | 'bjj_open_mat'
  | 'competition' | 'strength' | 'conditioning' | 'cardio' | 'mobility' | 'recovery'
  | 'muay_thai' | 'mma' | 'wrestling';

export const BJJ_KINDS: SessionKind[] = ['bjj_technique', 'bjj_positional', 'bjj_sparring', 'bjj_open_mat', 'competition'];
export const STRIKING_KINDS: SessionKind[] = ['muay_thai', 'mma', 'wrestling'];
export const SNC_KINDS: SessionKind[] = ['strength', 'conditioning', 'mobility'];

/**
 * Which family a kind belongs to. Used by the duplicate-merge rule, so an
 * S&C session is never merged into a BJJ class straight after it.
 */
export type KindFamily = 'bjj' | 'striking' | 'snc' | 'endurance' | 'recovery';

export function kindFamily(kind: SessionKind): KindFamily {
  if (BJJ_KINDS.includes(kind)) return 'bjj';
  if (STRIKING_KINDS.includes(kind)) return 'striking';
  if (SNC_KINDS.includes(kind)) return 'snc';
  if (kind === 'cardio') return 'endurance';
  return 'recovery';
}

/**
 * How trustworthy the session RPE is:
 * - provisional: pre-filled at the end of the session, awaiting the 20–30 min confirm
 * - confirmed: Oscar confirmed or entered it
 * - estimated: derived from heart rate for an import; excluded from [Evidence] displays
 */
export type RpeStatus = 'provisional' | 'confirmed' | 'estimated';

export interface Niggle {
  region: BodyRegion;
  side?: 'left' | 'right' | 'central';
  note?: string;
}

/** BUILD_PROMPT §5: the lighter log for Muay Thai, MMA and wrestling. */
export interface StrikingLog {
  rounds?: number;
  roundLengthMin?: number;
  sparring?: boolean;
  sparringIntensity?: 1 | 2 | 3;
  partnerFamiliarity?: Familiarity;
  focus?: string;
  workedLive?: 'yes' | 'no' | 'didnt_try';
}

export interface ConditioningBlock {
  name?: string;
  workSec: number;
  restSec: number;
  rounds: number;
  surges?: number;
  sets?: number;
}

export interface MobilityBlock {
  name: string;
  minutes?: number;
}

/** Spec StrengthBlock, kept for compatibility with the spec's shape. */
export interface StrengthBlock {
  exercises: { name: string; sets: number; reps: number; loadKg?: number; rpe?: number; velocity?: number }[];
}

export interface Session extends BaseRecord {
  athleteId: string;
  kind: SessionKind;
  start: ISODateTime;
  /** Set when "Finish" is tapped; duration is derived from start/end but editable. */
  end?: ISODateTime;
  durationMin: number;
  status: 'in_progress' | 'finished';
  discipline?: Discipline;

  // --- Session RPE (spec §4.1; BUILD_PROMPT §4.3 delayed RPE) ---
  rpe?: number;
  rpeStatus?: RpeStatus;
  rpeConfirmedAt?: ISODateTime;
  /** Derived: rpe × durationMin. Recomputed on every save. */
  loadAU?: number;

  // --- End-of-session wellbeing (BUILD_PROMPT §4.3) ---
  soreness?: 1 | 2 | 3 | 4 | 5;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
  niggles?: Niggle[];

  // --- BJJ (spec §3, §6) ---
  drills?: DrillBlock[];
  focusTechniqueId?: TechniqueId;
  focusWorkedLive?: 'yes' | 'no' | 'didnt_try';

  // --- Striking (BUILD_PROMPT §5) ---
  striking?: StrikingLog;

  // --- S&C ---
  blockId?: string;
  weekId?: string;
  plannedSessionId?: string;
  /** Short title, e.g. "Lower A (Week 5)". */
  title?: string;
  strength?: StrengthBlock[];
  conditioning?: ConditioningBlock[];
  mobility?: MobilityBlock[];

  notes?: string;
  videoClipIds?: string[];

  // --- Imports (Strava / FIT) ---
  source: 'manual' | 'strava' | 'fit' | 'notion';
  importedActivityId?: string;
  avgHr?: number;
  maxHr?: number;

  /** Ids of sessions merged into this one by the duplicate rule (spec §10). */
  mergedFromIds?: string[];
}
