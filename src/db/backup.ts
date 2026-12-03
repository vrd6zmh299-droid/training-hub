/**
 * Export all data to JSON and import it back (BUILD_PROMPT §2).
 *
 * Format:
 *   { app: "training-hub", format: 1, schemaVersion, exportedAt, tables: { name: rows[] } }
 *
 * Video files are large, so they're left out unless `includeVideo` is set.
 * When included, each Blob becomes { __blob: true, type, base64 }.
 *
 * Import has two modes:
 *   - "merge" (default, safe): a row is written if it's new, or if its
 *     `updatedAt` is newer than the copy already on the device.
 *   - "replace": wipe the device and load the file exactly.
 */
import { config } from '../config';
import { TABLE_NAMES, type TableName, type TrainingDB } from './db';

export const EXPORT_FORMAT = 1;

export interface ExportFile {
  app: 'training-hub';
  format: number;
  schemaVersion: number;
  exportedAt: string;
  includesVideo: boolean;
  tables: Partial<Record<TableName, unknown[]>>;
}

export interface ImportResult {
  written: number;
  skipped: number;
  perTable: Partial<Record<TableName, { written: number; skipped: number }>>;
}

interface EncodedBlob {
  __blob: true;
  type: string;
  base64: string;
}

export async function exportAll(database: TrainingDB, opts: { includeVideo?: boolean } = {}): Promise<ExportFile> {
  const tables: ExportFile['tables'] = {};
  for (const name of TABLE_NAMES) {
    if (name === 'videoBlobs' && !opts.includeVideo) continue;
    const rows = await database.table(name).toArray();
    tables[name] = name === 'videoBlobs' ? await Promise.all(rows.map(encodeBlobsInRow)) : rows;
  }
  return {
    app: 'training-hub',
    format: EXPORT_FORMAT,
    schemaVersion: config.schemaVersion,
    exportedAt: new Date().toISOString(),
    includesVideo: !!opts.includeVideo,
    tables,
  };
}

/** Checks the shape of a parsed file and throws a readable error if it's wrong. */
export function validateExport(data: unknown): ExportFile {
  if (!data || typeof data !== 'object') throw new Error('This file is not a Training Hub backup.');
  const f = data as Partial<ExportFile>;
  if (f.app !== 'training-hub') throw new Error('This file is not a Training Hub backup.');
  if (typeof f.format !== 'number' || f.format > EXPORT_FORMAT) {
    throw new Error('This backup was made by a newer version of the app. Update the app first.');
  }
  if (!f.tables || typeof f.tables !== 'object') throw new Error('The backup has no data tables.');
  for (const [name, rows] of Object.entries(f.tables)) {
    if (!(TABLE_NAMES as readonly string[]).includes(name)) throw new Error(`Unknown table "${name}" in backup.`);
    if (!Array.isArray(rows)) throw new Error(`Table "${name}" is not a list.`);
  }
  return f as ExportFile;
}

export async function importAll(
  database: TrainingDB,
  raw: unknown,
  opts: { mode?: 'merge' | 'replace' } = {},
): Promise<ImportResult> {
  const file = validateExport(raw);
  const mode = opts.mode ?? 'merge';
  const result: ImportResult = { written: 0, skipped: 0, perTable: {} };

  const names = Object.keys(file.tables) as TableName[];
  await database.transaction('rw', TABLE_NAMES.map((n) => database.table(n)), async () => {
    if (mode === 'replace') {
      for (const n of TABLE_NAMES) await database.table(n).clear();
    }
    for (const name of names) {
      const table = database.table(name);
      const keyPath = table.schema.primKey.keyPath as string;
      let rows = file.tables[name] ?? [];
      if (name === 'videoBlobs') rows = rows.map(decodeBlobsInRow);
      const stats = { written: 0, skipped: 0 };
      for (const row of rows as Record<string, unknown>[]) {
        if (mode === 'merge') {
          const existing = (await table.get(row[keyPath] as string)) as Record<string, unknown> | undefined;
          if (existing && !isNewer(row, existing)) {
            stats.skipped++;
            continue;
          }
        }
        await table.put(row);
        stats.written++;
      }
      result.perTable[name] = stats;
      result.written += stats.written;
      result.skipped += stats.skipped;
    }
  });
  return result;
}

/** True if `incoming` should overwrite `existing`. Rows without timestamps (meta) always win. */
function isNewer(incoming: Record<string, unknown>, existing: Record<string, unknown>): boolean {
  const a = incoming.updatedAt as string | undefined;
  const b = existing.updatedAt as string | undefined;
  if (!a || !b) return true;
  return a > b; // ISO strings sort chronologically
}

async function encodeBlobsInRow(row: Record<string, unknown>): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = v instanceof Blob ? await blobToEncoded(v) : v;
  }
  return out;
}

function decodeBlobsInRow(row: unknown): unknown {
  const r = row as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(r)) {
    out[k] = isEncodedBlob(v) ? encodedToBlob(v) : v;
  }
  return out;
}

function isEncodedBlob(v: unknown): v is EncodedBlob {
  return !!v && typeof v === 'object' && (v as EncodedBlob).__blob === true;
}

async function blobToEncoded(blob: Blob): Promise<EncodedBlob> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  // Build the string in chunks; one giant String.fromCharCode call overflows the stack.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return { __blob: true, type: blob.type, base64: btoa(binary) };
}

function encodedToBlob(e: EncodedBlob): Blob {
  const binary = atob(e.base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: e.type });
}

/** Filename like "training-hub-backup-2026-12-03.json". */
export function backupFilename(now = new Date()): string {
  return `training-hub-backup-${now.toISOString().slice(0, 10)}.json`;
}
