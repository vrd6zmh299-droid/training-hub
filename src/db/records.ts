/**
 * Helpers that stamp the shared fields (id, createdAt, updatedAt,
 * schemaVersion) so no code path forgets them.
 */
import { config } from '../config';
import { ulid } from '../lib/ulid';
import type { BaseRecord, NewRecord } from '../types';

export function newRecord<T extends BaseRecord>(data: NewRecord<T>, now = new Date()): T {
  const iso = now.toISOString();
  return {
    ...data,
    id: data.id ?? ulid(now.getTime()),
    createdAt: data.createdAt ?? iso,
    updatedAt: data.updatedAt ?? iso,
    schemaVersion: data.schemaVersion ?? config.schemaVersion,
  } as T;
}

export function touch<T extends BaseRecord>(record: T, now = new Date()): T {
  return { ...record, updatedAt: now.toISOString() };
}
