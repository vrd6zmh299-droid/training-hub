import type { BaseRecord, ISODateTime } from './base';

export type SyncTarget = 'strava' | 'notion';

/**
 * BUILD_PROMPT §8: remembers that a local record has a twin in Strava or
 * Notion, so syncing again updates it instead of creating a duplicate.
 */
export interface SyncRecord extends BaseRecord {
  target: SyncTarget;
  /** Which local table and record this is about. */
  recordTable: string;
  recordId: string;
  externalId?: string;
  lastSyncedAt?: ISODateTime;
  status: 'pending' | 'synced' | 'error' | 'skipped';
  error?: string;
}

/**
 * The persistent outbox (BUILD_PROMPT §2). Every outgoing change is queued
 * here first and retried with back-off until it succeeds, so logging never
 * waits on the network.
 */
export interface OutboxItem extends BaseRecord {
  target: SyncTarget;
  op: 'upsert' | 'delete';
  recordTable: string;
  recordId: string;
  attempts: number;
  /** Don't retry before this time (exponential back-off, or Retry-After on 429). */
  nextAttemptAt: ISODateTime;
  lastError?: string;
  status: 'queued' | 'in_flight' | 'done' | 'failed';
}

/** Summary of an activity pulled from Strava or a FIT file. */
export interface ImportedActivity extends BaseRecord {
  source: 'strava' | 'fit';
  externalId: string;
  sportType: string;
  name: string;
  start: ISODateTime;
  elapsedSec: number;
  movingSec?: number;
  distanceM?: number;
  avgHr?: number;
  maxHr?: number;
  calories?: number;
  /** The Session created for it in the load model. */
  sessionId?: string;
  hasHrStream?: boolean;
}

/** HR stream, fetched on demand. Same id as the ImportedActivity. */
export interface HrStream {
  id: string;
  /** Seconds from the start. */
  time: number[];
  bpm: number[];
}
