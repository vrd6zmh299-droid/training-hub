import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/db';
import { suggestNext } from '../domain/snc/progression';
import { unzip } from '../lib/unzip';
import { csvTextsFromFile, draftsFromCsv, importNotionDrafts } from './notionImport';
import { exerciseMap, historyFor } from './snc';

const CSV = [
  'Session,Type,Date,Duration (min),RPE,Lifts,Notes,Niggles,Taught,Worked,Stuck in',
  '"Weights 1",Weights,"January 5, 2026",50,7,"Squat: 50,60,70 kg x5 | Bench 3x5 @ 40 kg RPE 6 | Zercher carry 3x20 m @ 40 kg | Row skipped",Baseline,None,,,',
  '"No-gi 12:00",No-gi,"January 6, 2026",60,5,,,,Guard breaks,Stand-ups,Neck exposed',
  '"Weights 2",Weights,"January 8, 2026",,8,"Squat 3x5 @ 72.5 kg RPE 9",,,,,',
].join('\n');

/** Builds a tiny zip (deflate) the way Notion does, to test the unzip path. */
async function zipOf(files: Record<string, string | Uint8Array>): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = typeof text === 'string' ? enc.encode(text) : text;
    const comp = new Uint8Array(await new Response(new Blob([raw as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    const n = enc.encode(name);
    const local = new Uint8Array(30 + n.length + comp.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(8, 8, true);
    lv.setUint32(18, comp.length, true); lv.setUint32(22, raw.length, true); lv.setUint16(26, n.length, true);
    local.set(n, 30); local.set(comp, 30 + n.length);
    const central = new Uint8Array(46 + n.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(10, 8, true);
    cv.setUint32(20, comp.length, true); cv.setUint32(24, raw.length, true); cv.setUint16(28, n.length, true);
    cv.setUint32(42, offset, true); central.set(n, 46);
    locals.push(local); centrals.push(central); offset += local.length;
  }
  const cdSize = centrals.reduce((a, c) => a + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, centrals.length, true); ev.setUint16(10, centrals.length, true);
  ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
  const all = [...locals, ...centrals, end];
  const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0));
  let p = 0; for (const c of all) { out.set(c, p); p += c.length; }
  return out;
}

describe('Notion import', () => {
  beforeEach(async () => {
    await Promise.all([db.sessions.clear(), db.exerciseLogs.clear(), db.exercises.clear()]);
  });

  it('reads the _all.csv out of a nested Notion zip', async () => {
    const inner = await zipOf({ 'Training Log abc.csv': 'Session,Date\nold,"January 1, 2026"', 'Training Log abc_all.csv': CSV });
    const outer = await zipOf({ 'Export-123/Part-1.zip': inner });
    expect((await unzip(outer)).map((e) => e.name)).toContain('Training Log abc_all.csv');
    const texts = await csvTextsFromFile('Export-123.zip', outer);
    expect(texts).toHaveLength(1);
    expect(draftsFromCsv(texts).drafts).toHaveLength(3);
  });

  it('imports sessions, sets and new exercises, and re-importing updates instead of duplicating', async () => {
    const { drafts } = draftsFromCsv([CSV]);
    const r1 = await importNotionDrafts(drafts);
    expect(r1).toMatchObject({ added: 3, updated: 0, sets: 3 + 3 + 3 + 3, newExercises: ['Zercher carry'] });
    const r2 = await importNotionDrafts(draftsFromCsv([CSV]).drafts);
    expect(r2).toMatchObject({ added: 0, updated: 3, newExercises: [] });
    expect(await db.sessions.count()).toBe(3);
    expect(await db.exerciseLogs.count()).toBe(4);

    const s = (await db.sessions.toArray()).find((x) => x.title === 'Weights 1')!;
    expect(s).toMatchObject({ kind: 'strength', source: 'notion', durationMin: 50, rpe: 7, loadAU: 350, start: '2026-01-05T12:00:00.000Z' });
    expect(s.notes).toContain('Skipped: Row');
    const bjj = (await db.sessions.toArray()).find((x) => x.kind === 'bjj_technique')!;
    expect(bjj).toMatchObject({ discipline: 'nogi', start: '2026-01-06T12:00:00.000Z' });
    expect(bjj.notes).toContain('Stuck in: Neck exposed');

    // History now drives the next-session suggestion.
    const ex = await exerciseMap();
    const squat = await historyFor('back_squat');
    expect(squat[0].sets[0].actualValue).toEqual({ kg: 72.5, reps: 5 });
    expect(suggestNext(ex.get('back_squat')!, squat)).toMatchObject({ rule: 'hold', value: 72.5 });
    expect(suggestNext(ex.get('bench_press')!, await historyFor('bench_press'))).toMatchObject({ rule: 'increase', value: 42.5 });
  });

  it('takes over sessions from the earlier hand-made import (same date and title)', async () => {
    await db.sessions.put({
      id: 'notion-oldpageid', createdAt: '2026-01-05T13:00:00.000Z', updatedAt: '2026-01-05T13:00:00.000Z', schemaVersion: 1,
      athleteId: 'me', kind: 'strength', start: '2026-01-05T12:00:00.000Z', durationMin: 50, status: 'finished', source: 'manual', title: 'Weights 1',
    });
    const r = await importNotionDrafts(draftsFromCsv([CSV]).drafts);
    expect(r).toMatchObject({ added: 2, updated: 1 });
    expect(await db.sessions.get('notion-oldpageid')).toMatchObject({ source: 'notion', createdAt: '2026-01-05T13:00:00.000Z' });
  });

  it('rejects a file that isn\'t the Training Log', () => {
    expect(() => draftsFromCsv(['Name,Colour\nA,Red'])).toThrow(/Training Log/);
  });
});
