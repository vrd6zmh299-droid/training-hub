/**
 * Every tunable number in the app lives here (spec §3.4 asks for one config
 * object). Rules marked [Design] are product decisions, not measured
 * constants — change them freely. Rules marked [Evidence] come from the
 * cited research; change them only if the research changes.
 */
import type { Belt, RequiredCategory } from './types/bjj';
import type { Evidence } from './types/bjj';
import type { SessionKind } from './types/session';

export const config = {
  /** Bump when a stored record's shape changes; see src/db/migrations. */
  schemaVersion: 1,

  locale: {
    lang: 'en-GB',
    timeZone: 'Europe/London',
  },

  // -------------------------------------------------------------------------
  // Evidence and skill model (spec §3.3, §3.4, §4.4) [Design]
  // -------------------------------------------------------------------------
  contextWeights: {
    drill_coop: 0.2,
    drill_resisted: 0.4,
    positional: 0.8,
    free_round: 1.0,
    competition: 1.5,
  } satisfies Record<Evidence['context'], number>,

  multipliers: {
    unfamiliarPartner: 1.2,
    oneBeltHigher: 1.3,
    twoPlusBeltsHigher: 1.5,
    /** Spec §10: rounds with no partner belt count at 0.7. */
    unknownPartner: 0.7,
  },

  /** z for the Wilson lower bound (95%). */
  wilsonZ: 1.96,
  /** Spec §2.3 / §10: no rate shown below this many attempts. */
  minAttemptsForRate: 8,

  skillState: {
    drilledResistedReps: 10,
    liveAttempts: 5,
    reliableMinAttempts: 10,
    reliableWilsonLB: 0.35,
    reliableWindowDays: 90,
    lapsedAfterDays: 120,
  },

  /** Spec §5.5 spaced review. */
  reviewIntervalDays: {
    introduced: 3,
    drilled: 7,
    live: 14,
    reliable: 30,
    lapsed: 7,
  },
  reviewQueueCap: 5,

  // -------------------------------------------------------------------------
  // Load and recovery (spec §4.2, §5.3) [Design]
  // -------------------------------------------------------------------------
  load: {
    acuteDays: 7,
    chronicWeeks: 4,
    spikeRatio: 1.3,
    monotonyFlag: 2.0,
  },

  deload: {
    conditionsToFire: 3,
    stressRatio: 1.3,
    monotony: 2.0,
    sleepMeanAtOrBelow: 2,
    sorenessMeanAtOrAbove: 4,
    restingHrRiseBpm: 7,
    restingHrBaselineDays: 28,
    hardSessionRpe: 9,
    hardSessionMinMinutes: 90,
    hardSessionCount: 2,
    hardSessionWindowDays: 14,
    /** Recommend a 40% volume reduction (spec §5.3). */
    volumeReduction: 0.4,
  },

  /** Spec §4.1: ask for RPE 20–30 min after the session. */
  delayedRpeMinutes: 20,

  /** Spec §10, adjusted: merge only same-family sessions this close together. */
  duplicateMergeMinutes: 60,

  /** Spec §4.3 consistency targets [Evidence: Beltchecker medians]. */
  beltMedianSessionsPerWeek: {
    white: 2.1,
    blue: 2.5,
    purple: 2.6,
    brown: 2.6,
    black: 2.6,
  } satisfies Record<Belt, number>,
  /** Spec acceptance test 8: injuries at or above this severity exclude a week. */
  injuryExcludeSeverity: 3,

  // -------------------------------------------------------------------------
  // Readiness (spec §4.7) [Design]
  // -------------------------------------------------------------------------
  readiness: {
    weights: { coverage: 0.35, pressurePerf: 0.3, consistency: 0.2, qualitative: 0.15 },
    capWithoutCoverage: 60,
    coverageForUncap: 0.6,
    capWithoutCoachSignoff: 80,
    capWithoutCompetition: 90,
    competitionWindowMonths: 12,
    disclaimer: 'This is a training signal, not a promotion decision. Your coach decides.',
  },

  /** Spec §4.6 required categories, cumulative by belt. */
  requiredCategories: {
    white: ['escape_mount', 'escape_side', 'escape_back', 'guard_retention', 'one_sweep', 'one_pass', 'one_submission_from_top'],
    blue: ['guard_offence', 'two_passes', 'two_sweeps', 'submission_chain', 'back_control'],
    purple: ['three_guards', 'pressure_passing', 'movement_passing', 'leg_entanglement_basics'],
    brown: ['submission_systems', 'wrestling_entry', 'teaching_demonstration'],
    black: ['five_guards', 'three_passing_styles', 'full_leg_lock_system', 'curriculum_explanation'],
  } satisfies Record<Belt, RequiredCategory[]>,

  /** Spec §4.7 belt timing [Evidence: Beltchecker, self-selected data]. */
  beltTiming: [
    { from: 'white', to: 'blue', medianYears: 2.2, iqr: [1.5, 3.3] },
    { from: 'blue', to: 'purple', medianYears: 2.8, iqr: [2.1, 3.9] },
    { from: 'purple', to: 'brown', medianYears: 2.9, iqr: [2.1, 3.9] },
    { from: 'brown', to: 'black', medianYears: 2.7, iqr: [2.0, 3.6] },
  ] as const,

  // -------------------------------------------------------------------------
  // Focus selection and phases (spec §5.1, §5.2) [Design]
  // -------------------------------------------------------------------------
  focus: {
    maxActive: 3,
    staleDays: 21,
    defensiveGapLB: 0.35,
    competitionWindowWeeks: 8,
    competitionWeight: 1.5,
    windowDays: 90,
  },
  taper: { minDays: 8, maxDays: 14, volumeReductionRange: [0.4, 0.6] as const },

  // -------------------------------------------------------------------------
  // S&C progression (BUILD_PROMPT §4.6) [Design]
  // -------------------------------------------------------------------------
  progression: {
    /** All sets hit target reps with RIR ≥ this → add load. */
    addLoadMinRir: 2,
    addKgUpper: 2.5,
    addKgLower: 5,
    /** Target reps missed → reduce by this fraction. */
    missReduction: 0.05,
    deloadVolumeFactor: 0.6,
    /** Non-load measures: added on a "progress" result. */
    addSeconds: 5,
    addReps: 1,
  },

  /**
   * Exercise RPE suggestion (BUILD_PROMPT §4.2): a blend of the final set's
   * RPE (this weight) and the hardest set's RPE. See src/domain/snc/rpe.ts.
   */
  exerciseRpe: { finalSetWeight: 0.6 },

  /** Physical test norms (spec §8.1) [Evidence: Andreato et al.]. */
  testNorms: {
    gi_grip_endurance: { unit: 's', beginner: [28, 36], elite: [54, 63] },
    gi_chinups: { unit: 'reps', beginner: [7, 10], elite: [15, 18] },
    cmj: { unit: 'cm', beginner: [30, 30], elite: [40, 45] },
    // Strength tests are 3-rep maxes (Oscar's choice). The published norms
    // are for 1RM × body mass, so the app compares them using the 3RM's
    // estimated 1RM (Epley) and labels it as estimated.
    bench_3rm: { unit: '× body mass (1RM)', beginner: null, elite: [1.3, 1.5] },
    squat_3rm: { unit: '× body mass (1RM)', beginner: null, elite: [1.2, 1.2] },
    deadlift_3rm: { unit: '× body mass (1RM)', beginner: null, elite: [1.7, 1.7] },
  },

  // -------------------------------------------------------------------------
  // Integrations
  // -------------------------------------------------------------------------
  strava: {
    /** Window for "is there already a matching Garmin upload?" */
    matchWindowMinutes: 30,
    /** Default per-kind push behaviour; editable in Settings. */
    defaultPush: {
      strength: true, conditioning: true, mobility: false, recovery: false, cardio: false,
      bjj_technique: true, bjj_positional: true, bjj_sparring: true, bjj_open_mat: true, competition: true,
      muay_thai: true, mma: true, wrestling: true,
    } satisfies Record<SessionKind, boolean>,
  },
  outbox: {
    baseDelayMs: 30_000,
    maxDelayMs: 6 * 60 * 60 * 1000,
    maxAttempts: 20,
  },
  summary: {
    /** AI provider timeout before falling back to the template (BUILD_PROMPT §4.4). */
    aiTimeoutMs: 3000,
  },
  video: {
    /** Warn before saving clips bigger than this. */
    warnBytes: 50 * 1024 * 1024,
  },
  backup: {
    /** Nudge for a JSON export if the last one is older than this. */
    remindAfterDays: 14,
  },
} as const;

export type Config = typeof config;
