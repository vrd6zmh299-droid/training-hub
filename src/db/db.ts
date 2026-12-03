/**
 * The local database (IndexedDB via Dexie). This is the source of truth;
 * Strava and Notion are only sync targets.
 *
 * Index strings: the first entry is the primary key, the rest are indexes.
 * "[a+b]" is a compound index. Only fields we query by need indexing.
 *
 * To change the schema later: add a new `this.version(n + 1).stores({...})`
 * block below (never edit an old one) and, if records need reshaping, an
 * `.upgrade()` function. Bump `config.schemaVersion` too.
 */
import Dexie, { type EntityTable } from 'dexie';
import type {
  Athlete, BodyMetric, Block, CoachSignoff, CustomTechnique, Evidence, Exercise, ExerciseLog,
  Goal, HrStream, ImportedActivity, Injury, OutboxItem, PlannedSession, Round, SelfRating,
  Session, SyncRecord, TrainingPartner, VideoBlob, VideoClip, Week,
} from '../types';

/** Key/value rows for settings and small app state. */
export interface MetaRow {
  key: string;
  value: unknown;
}

export class TrainingDB extends Dexie {
  meta!: EntityTable<MetaRow, 'key'>;
  athletes!: EntityTable<Athlete, 'id'>;
  sessions!: EntityTable<Session, 'id'>;
  rounds!: EntityTable<Round, 'id'>;
  evidence!: EntityTable<Evidence, 'id'>;
  selfRatings!: EntityTable<SelfRating, 'id'>;
  coachSignoffs!: EntityTable<CoachSignoff, 'id'>;
  injuries!: EntityTable<Injury, 'id'>;
  goals!: EntityTable<Goal, 'id'>;
  partners!: EntityTable<TrainingPartner, 'id'>;
  customTechniques!: EntityTable<CustomTechnique, 'id'>;
  exercises!: EntityTable<Exercise, 'id'>;
  exerciseLogs!: EntityTable<ExerciseLog, 'id'>;
  blocks!: EntityTable<Block, 'id'>;
  weeks!: EntityTable<Week, 'id'>;
  plannedSessions!: EntityTable<PlannedSession, 'id'>;
  bodyMetrics!: EntityTable<BodyMetric, 'id'>;
  importedActivities!: EntityTable<ImportedActivity, 'id'>;
  hrStreams!: EntityTable<HrStream, 'id'>;
  videoClips!: EntityTable<VideoClip, 'id'>;
  videoBlobs!: EntityTable<VideoBlob, 'id'>;
  syncRecords!: EntityTable<SyncRecord, 'id'>;
  outbox!: EntityTable<OutboxItem, 'id'>;

  constructor(name = 'training-hub') {
    super(name);
    this.version(1).stores({
      meta: 'key',
      athletes: 'id',
      sessions: 'id, start, kind, status, [kind+start], blockId, importedActivityId',
      rounds: 'id, sessionId',
      evidence: 'id, techniqueId, sessionId, at, context',
      selfRatings: 'id, at, sessionId',
      coachSignoffs: 'id, at, techniqueId',
      injuries: 'id, occurredAt, region',
      goals: 'id, status',
      partners: 'id, name',
      customTechniques: 'id, category',
      exercises: 'id, name, pattern, isTest',
      exerciseLogs: 'id, sessionId, exerciseId, [exerciseId+sessionStart]',
      blocks: 'id, status, startDate',
      weeks: 'id, blockId, [blockId+index]',
      plannedSessions: 'id, blockId, weekId',
      bodyMetrics: 'id, date',
      importedActivities: 'id, start, [source+externalId], sessionId',
      hrStreams: 'id',
      videoClips: 'id, recordedAt, sessionId',
      videoBlobs: 'id',
      syncRecords: 'id, [target+recordTable+recordId], status',
      outbox: 'id, status, nextAttemptAt, [target+recordTable+recordId]',
    });
    // v2: strength tests changed from 1RM to 3RM. Hide the old 1RM test
    // exercises (any results logged against them are kept).
    this.version(2).stores({}).upgrade(async (tx) => {
      await tx.table('exercises')
        .where('id').anyOf('test_bench_1rm', 'test_squat_1rm', 'test_deadlift_1rm')
        .modify({ archived: true });
    });
  }
}

/** Names of every table, in export order. */
export const TABLE_NAMES = [
  'meta', 'athletes', 'sessions', 'rounds', 'evidence', 'selfRatings', 'coachSignoffs',
  'injuries', 'goals', 'partners', 'customTechniques', 'exercises', 'exerciseLogs',
  'blocks', 'weeks', 'plannedSessions', 'bodyMetrics', 'importedActivities', 'hrStreams',
  'videoClips', 'videoBlobs', 'syncRecords', 'outbox',
] as const;
export type TableName = (typeof TABLE_NAMES)[number];

/** The app's single database instance. Tests create their own. */
export const db = new TrainingDB();
