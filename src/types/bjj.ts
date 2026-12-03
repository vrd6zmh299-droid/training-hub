/**
 * Martial-arts domain types.
 *
 * These follow docs/bjj-app-implementation-spec.md §3 as closely as
 * possible. Where this file differs, a comment says why (usually the
 * BUILD_PROMPT asked for it).
 */
import type { BaseRecord, ISODate, ISODateTime } from './base';

export type Belt = 'white' | 'blue' | 'purple' | 'brown' | 'black';
export const BELTS: Belt[] = ['white', 'blue', 'purple', 'brown', 'black'];

export type Discipline = 'gi' | 'nogi';

export type Familiarity = 'regular' | 'occasional' | 'new';

/**
 * Body regions for injuries and niggles. Spec §8.4 requires at least left
 * and right knee, left and right shoulder, ribcage, lower back, neck, elbow
 * and ankle. Elbow/ankle/wrist get sides through `side` on the record.
 */
export type BodyRegion =
  | 'knee_left' | 'knee_right'
  | 'shoulder_left' | 'shoulder_right'
  | 'ribcage' | 'lower_back' | 'upper_back' | 'neck'
  | 'elbow' | 'wrist' | 'hand_fingers' | 'ankle' | 'foot'
  | 'hip' | 'groin' | 'hamstring' | 'quad' | 'calf' | 'head' | 'other';

export type PositionId = string;
export type TechniqueId = string;

/** Spec §3.1. Static reference data, shipped in code. */
export interface PositionNode {
  id: PositionId;
  name: string;
  role: 'top' | 'bottom' | 'neutral';
  rank: number; // 0 = worst for the occupant, 10 = best
  parent?: PositionId;
  /** Earliest belt at which this node is shown (progressive reveal). */
  revealAt?: Belt;
}

export type TechniqueCategory =
  | 'submission' | 'escape' | 'sweep' | 'pass' | 'takedown'
  | 'back_take' | 'pin' | 'transition' | 'retention';

/** Spec §3.2. Seeded in code; Oscar can add his own (stored in the DB). */
export interface Technique {
  id: TechniqueId;
  name: string;
  category: TechniqueCategory;
  from: PositionId[];
  to: PositionId;
  gi: boolean;
  nogi: boolean;
  beltIntroduced: Belt;
  priority: 1 | 2 | 3 | 4 | 5;
  aliases?: string[];
  /** Belt-required categories (spec §4.6) this technique counts toward. */
  requiredCategories?: RequiredCategory[];
}

export interface CustomTechnique extends Technique, BaseRecord {}

/** Spec §4.6 required categories. */
export type RequiredCategory =
  | 'escape_mount' | 'escape_side' | 'escape_back' | 'guard_retention'
  | 'one_sweep' | 'one_pass' | 'one_submission_from_top'
  | 'guard_offence' | 'two_passes' | 'two_sweeps' | 'submission_chain' | 'back_control'
  | 'three_guards' | 'pressure_passing' | 'movement_passing' | 'leg_entanglement_basics'
  | 'submission_systems' | 'wrestling_entry' | 'teaching_demonstration'
  | 'five_guards' | 'three_passing_styles' | 'full_leg_lock_system' | 'curriculum_explanation';

/** Spec §3.3. Always derived from evidence, never stored as an editable field. */
export type SkillState =
  | 'unseen' | 'introduced' | 'drilled' | 'live'
  | 'reliable' | 'competition_proven' | 'lapsed';

export interface SubmissionEvent {
  techniqueId: TechniqueId;
  attempted: boolean;
  completed: boolean;
  fromPosition: PositionId;
}

/** Spec §3 Round. Stored in its own table, linked by sessionId. */
export interface Round extends BaseRecord {
  sessionId: string;
  /** Order within the session, 1-based. */
  index: number;
  partnerId?: string;
  partnerBelt?: Belt;
  partnerFamiliarity?: Familiarity;
  startPosition?: PositionId;
  endPosition?: PositionId;
  outcome?: 'win' | 'loss' | 'draw' | 'sub_win' | 'sub_loss' | 'points_win' | 'points_loss';
  submissionsFor: SubmissionEvent[];
  submissionsAgainst: SubmissionEvent[];
  sweepsFor: number;
  sweepsAgainst: number;
  passesFor: number;
  passesAgainst: number;
  escapesFor: number;
  pinsHeld: number;
  /** Optional extra counts used by spec §4.5 when captured. */
  timesPinnedPast30s?: number;
  failedPassAttempts?: number;
  failedSweepAttempts?: number;
  intensity?: 1 | 2 | 3;
  /** Spec §10: submission-only rounds may record more than one completed sub. */
  submissionOnly?: boolean;
  clipId?: string;
}

export interface DrillBlock {
  techniqueIds: TechniqueId[];
  reps: number;
  resistance: 'cooperative' | 'light' | 'moderate' | 'full';
  minutes?: number;
}

/** Spec §3.4. Append-only. */
export interface Evidence extends BaseRecord {
  athleteId: string;
  techniqueId: TechniqueId;
  sessionId: string;
  at: ISODateTime;
  context: 'drill_coop' | 'drill_resisted' | 'positional' | 'free_round' | 'competition';
  attempted: number;
  succeeded: number;
  partnerBelt?: Belt;
  partnerFamiliarity?: Familiarity;
  discipline?: Discipline;
  clipId?: string;
  /** Spec §10: competition_proven needs a clip or a coach confirmation. */
  coachConfirmed?: boolean;
}

/**
 * Spec §4.8 / §10: self-ratings live in their own table and are never
 * mixed into pressure performance.
 */
export interface SelfRating extends BaseRecord {
  at: ISODateTime;
  sessionId?: string;
  roundId?: string;
  connection?: 1 | 2 | 3 | 4 | 5;
  base?: 1 | 2 | 3 | 4 | 5;
  pressure?: 1 | 2 | 3 | 4 | 5;
  whatBroke?: string;
}

/**
 * Coach sign-off. Oscar records it; "coach" is an optional person
 * (BUILD_PROMPT §1). Needed to lift the readiness cap above 80 (spec §4.7).
 */
export interface CoachSignoff extends BaseRecord {
  at: ISODateTime;
  coachName?: string;
  /** 1–5 coach rating, feeds the `qualitative` readiness input. */
  rating?: 1 | 2 | 3 | 4 | 5;
  /** Optional: a sign-off can confirm a specific technique (spec §10). */
  techniqueId?: TechniqueId;
  note?: string;
}

/** Spec §3 Injury. */
export interface Injury extends BaseRecord {
  region: BodyRegion;
  side?: 'left' | 'right' | 'central';
  mechanism?: 'traumatic' | 'overuse' | 'unknown';
  occurredAt: ISODate;
  severity: 1 | 2 | 3 | 4 | 5;
  returnToTrainingAt?: ISODate;
  notes?: string;
}

/** Spec §3 Goal. */
export interface Goal extends BaseRecord {
  horizon: '3m' | '6m' | '1y' | '3y';
  type: 'skill' | 'performance' | 'physical' | 'participation';
  statement: string;
  metricKey?: string;
  targetValue?: number;
  dueAt?: ISODate;
  status: 'active' | 'achieved' | 'missed' | 'retired';
}

export interface TrainingPartner extends BaseRecord {
  name: string;
  belt?: Belt;
  familiarity?: Familiarity;
}

/** A video clip stored locally (BUILD_PROMPT §5). The blob lives in its own table. */
export interface VideoClip extends BaseRecord {
  sessionId?: string;
  roundId?: string;
  techniqueIds?: TechniqueId[];
  positionId?: PositionId;
  recordedAt: ISODateTime;
  mimeType: string;
  sizeBytes: number;
  durationSec?: number;
  note?: string;
}

export interface VideoBlob {
  /** Same id as the VideoClip. */
  id: string;
  blob: Blob;
}
