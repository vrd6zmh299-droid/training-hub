/**
 * Fields every stored record carries.
 *
 * - `id` is a ULID: sortable by creation time and safe to generate offline.
 * - `schemaVersion` lets a future migration know which shape a record has.
 * - Timestamps are ISO 8601 strings in UTC. Display code converts them to
 *   Europe/London (see src/lib/time.ts).
 */
export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

/** ISO date, e.g. "2026-12-03". */
export type ISODate = string;
/** ISO datetime in UTC, e.g. "2026-12-03T18:30:00.000Z". */
export type ISODateTime = string;

/** Makes the BaseRecord fields optional, for "create" helpers. */
export type NewRecord<T extends BaseRecord> = Omit<T, keyof BaseRecord> & Partial<BaseRecord>;
