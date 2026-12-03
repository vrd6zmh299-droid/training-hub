/**
 * Strength & conditioning types (BUILD_PROMPT §4 and §8).
 */
import type { BaseRecord } from './base';

/** Which inputs a set shows (BUILD_PROMPT §4.1). */
export type Measure =
  | 'load_reps'        // kg, reps
  | 'bodyweight_plus'  // added kg (negative = assisted), reps
  | 'reps_only'        // reps
  | 'time'             // seconds
  | 'load_time'        // kg, seconds
  | 'distance'         // cm or m
  | 'height'           // cm
  | 'load_distance'    // kg, m
  | 'intervals';       // work s, rest s, rounds, optional surges

export type MovementPattern =
  | 'hinge' | 'squat' | 'horizontal_push' | 'vertical_push'
  | 'horizontal_pull' | 'vertical_pull'
  | 'carry' | 'jump' | 'grip' | 'core' | 'conditioning' | 'mobility' | 'mat_drill';

export type Equipment =
  | 'barbell' | 'dumbbell' | 'kettlebell' | 'pullup_bar' | 'gi' | 'towel'
  | 'parallettes' | 'mats' | 'floor' | 'sled' | 'box' | 'bike' | 'rower' | 'treadmill' | 'band' | 'machine';

export type BodyHalf = 'upper' | 'lower' | 'full';

/**
 * The value(s) of one set. Only the fields that the exercise's `measure`
 * uses are filled in; the rest stay undefined.
 */
export interface SetValue {
  kg?: number;
  reps?: number;
  seconds?: number;
  cm?: number;
  m?: number;
  /** Intervals only. */
  workSec?: number;
  restSec?: number;
  rounds?: number;
  surges?: number;
}

export interface Exercise extends BaseRecord {
  name: string;
  aliases: string[];
  measure: Measure;
  pattern: MovementPattern;
  equipment: Equipment[];
  /** Gym, home, or both. */
  setting: ('gym' | 'home')[];
  /** Used by the progression rule: upper body +2.5 kg, lower +5 kg. */
  bodyHalf: BodyHalf;
  /** 3–5 short coaching cues. */
  cues: string[];
  /** Id into the SVG diagram library (Phase 2). */
  diagramId?: string;
  /** Oscar's own image/video link, used when there's no diagram. */
  mediaUrl?: string;
  /** Weight step for the ± buttons and bulk adjust, in kg (1.25 or 2.5 usually). */
  loadStepKg: number;
  /** Step for time (s) or distance (cm/m) measures. */
  valueStep?: number;
  /** For `distance`: whether the input is in cm or m. */
  distanceUnit?: 'cm' | 'm';
  /** Physical tests (spec §8.1) are logged as special exercises. */
  isTest?: boolean;
  testKey?: PhysicalTestKey;
  /** True for library entries shipped with the app (Oscar can still edit them). */
  seeded?: boolean;
  archived?: boolean;
}

export type PhysicalTestKey =
  | 'gi_grip_endurance' | 'gi_chinups' | 'cmj'
  | 'bench_1rm' | 'squat_1rm' | 'deadlift_1rm';

/** BUILD_PROMPT §8: one set as planned and as done. */
export interface StrengthSet {
  /** What the plan (or last session) prescribed. */
  plannedValue: SetValue;
  /** What actually happened. Undefined until the set is logged. */
  actualValue?: SetValue;
  targetReps?: number;
  successfulReps?: number;
  /** Reps in reserve, 0–5 (5 means "5 or more"). */
  rir?: number;
  /** Set RPE. Derived as 10 − RIR unless Oscar overrides it. */
  rpe?: number;
  rpeOverridden: boolean;
  note?: string;
  done: boolean;
  completedAt?: string;
}

/** BUILD_PROMPT §8: one exercise within a logged session. */
export interface ExerciseLog extends BaseRecord {
  sessionId: string;
  exerciseId: string;
  /** Position on the session page. */
  order: number;
  sets: StrengthSet[];
  exerciseRpe?: number;
  exerciseRpeOverridden: boolean;
  summaryText?: string;
  /** Copied from the session for fast "last 4 sessions" queries. */
  sessionStart: string;
}

// ---------------------------------------------------------------------------
// Programmes: blocks → weeks → planned sessions → planned exercises → sets
// ---------------------------------------------------------------------------

export type BlockPhase =
  | 'accumulation' | 'deload' | 'intensification' | 'power' | 'consolidate' | 'taper';

export interface Block extends BaseRecord {
  name: string;
  /** Which seeded template it came from, e.g. "default-12" or "subelite-9". */
  templateId?: string;
  startDate: string; // ISO date (a Monday)
  weekCount: number;
  status: 'planned' | 'active' | 'completed' | 'abandoned';
  /** Set once Oscar has seen the block intro screen. */
  introSeenAt?: string;
  notes?: string;
}

export interface Week extends BaseRecord {
  blockId: string;
  /** 1-based week number within the block. */
  index: number;
  phase: BlockPhase;
  isDeload: boolean;
  /** Volume multiplier vs a normal week. Deload = 0.6 (−40%, spec §5.3). */
  volumeFactor: number;
  bjjFocus?: string;
  sncFocus?: string;
  testing?: string;
}

export interface PlannedSet {
  target: SetValue;
  targetReps?: number;
  /** Optional target RIR. */
  targetRir?: number;
}

export interface PlannedExercise {
  exerciseId: string;
  sets: PlannedSet[];
  /** Human-readable scheme, e.g. "3×5 @ 75–80%". */
  scheme?: string;
  /** Target %1RM, used to suggest a weight from estimated 1RM. */
  intensityPct?: number;
  /** Cluster-set note, e.g. "5 reps, 10 s rest, repeat". */
  cluster?: string;
}

export interface PlannedSession extends BaseRecord {
  blockId: string;
  weekId: string;
  name: string; // e.g. "Lower A"
  /** 1 = Monday … 7 = Sunday, optional. */
  dayOfWeek?: number;
  /** "strength" or "conditioning" usually. */
  kind: 'strength' | 'conditioning' | 'mobility';
  setting: 'gym' | 'home';
  exercises: PlannedExercise[];
  order: number;
}
