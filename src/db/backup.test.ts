import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TrainingDB } from './db';
import { exportAll, importAll, validateExport } from './backup';
import { newRecord } from './records';
import { getSettings, saveSettings } from './settings';
import type { Session } from '../types';

let dbA: TrainingDB;
let dbB: TrainingDB;
let n = 0;

beforeEach(async () => {
  n++;
  dbA = new TrainingDB(`test-a-${n}`);
  dbB = new TrainingDB(`test-b-${n}`);
  await Promise.all([dbA.open(), dbB.open()]);
});
afterEach(async () => {
  await Promise.all([dbA.delete(), dbB.delete()]);
});

function session(overrides: Partial<Session> = {}): Session {
  return newRecord<Session>({
    athleteId: 'me', kind: 'strength', start: '2026-12-03T18:00:00.000Z',
    durationMin: 60, status: 'finished', source: 'manual', rpe: 7, rpeStatus: 'confirmed', loadAU: 420,
    ...overrides,
  });
}

describe('export / import', () => {
  it('round-trips every record into an empty database', async () => {
    const s = session();
    await dbA.sessions.add(s);
    await saveSettings({ theme: 'light' }, dbA);

    const file = JSON.parse(JSON.stringify(await exportAll(dbA)));
    const res = await importAll(dbB, file);

    expect(res.written).toBe(2);
    expect(await dbB.sessions.get(s.id)).toEqual(s);
    expect((await getSettings(dbB)).theme).toBe('light');
  });

  it('merge keeps the newer copy of a record', async () => {
    const old = session({ updatedAt: '2026-12-01T00:00:00.000Z', notes: 'old' });
    const newer = { ...old, updatedAt: '2026-12-02T00:00:00.000Z', notes: 'new' };
    await dbA.sessions.add(old);
    await dbB.sessions.add(newer);

    const res = await importAll(dbB, await exportAll(dbA), { mode: 'merge' });
    expect(res.skipped).toBe(1);
    expect((await dbB.sessions.get(old.id))!.notes).toBe('new');

    // And the other way round, the newer one wins.
    await importAll(dbA, await exportAll(dbB), { mode: 'merge' });
    expect((await dbA.sessions.get(old.id))!.notes).toBe('new');
  });

  it('replace wipes records that are not in the file', async () => {
    await dbB.sessions.add(session({ notes: 'only on device B' }));
    const keep = session();
    await dbA.sessions.add(keep);

    await importAll(dbB, await exportAll(dbA), { mode: 'replace' });
    const all = await dbB.sessions.toArray();
    expect(all.map((s) => s.id)).toEqual([keep.id]);
  });

  it('leaves video out unless asked, and round-trips blobs when included', async () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 255]);
    await dbA.videoBlobs.add({ id: 'clip1', blob: new Blob([bytes], { type: 'video/mp4' }) });

    expect((await exportAll(dbA)).tables.videoBlobs).toBeUndefined();

    const file = JSON.parse(JSON.stringify(await exportAll(dbA, { includeVideo: true })));
    await importAll(dbB, file);
    const row = await dbB.videoBlobs.get('clip1');
    expect(row!.blob.type).toBe('video/mp4');
    expect(new Uint8Array(await row!.blob.arrayBuffer())).toEqual(bytes);
  });

  it('rejects files that are not backups', () => {
    expect(() => validateExport({ hello: 1 })).toThrow(/not a Training Hub backup/);
    expect(() => validateExport({ app: 'training-hub', format: 99, tables: {} })).toThrow(/newer version/);
    expect(() => validateExport({ app: 'training-hub', format: 1, tables: { nope: [] } })).toThrow(/Unknown table/);
  });
});

describe('records', () => {
  it('stamps id, timestamps and schema version', () => {
    const s = session();
    expect(s.id).toHaveLength(26);
    expect(s.createdAt).toBe(s.updatedAt);
    expect(s.schemaVersion).toBe(1);
  });
});
