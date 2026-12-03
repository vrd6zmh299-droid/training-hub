/**
 * Imports Oscar's Notion "Training Log" export into the app.
 *
 * How to get the file (also in SETUP.md): in Notion open the Training Log
 * database → ••• → Export → "Markdown & CSV" → Export. Pick the downloaded
 * .zip (or the .csv inside it) in Settings → Import from Notion.
 *
 * Safe to repeat: each Notion row becomes a session whose id comes from its
 * date and title, so importing again updates those sessions rather than
 * adding copies. Sessions logged in the app itself are never touched.
 */
import { db } from '../db/db';
import { newRecord } from '../db/records';
import { guessMeasure, matchExercise, notionRowToDraft, toSetValue, type NotionRowDraft } from '../domain/import/notion';
import { usesReps } from '../domain/snc/measures';
import { parseCsv } from '../lib/csv';
import { londonDate, londonToIso } from '../lib/time';
import { isZip, unzip } from '../lib/unzip';
import type { Exercise, ExerciseLog, Session, StrengthSet } from '../types';
import { ATHLETE_ID, ensureSeeded } from './snc';

export interface NotionImportReport {
  sessions: number;
  added: number;
  updated: number;
  sets: number;
  newExercises: string[];
  warnings: string[];
  skippedRows: number;
}

/** Pulls the Training Log CSV(s) out of whatever file Oscar picked. */
export async function csvTextsFromFile(name: string, bytes: Uint8Array): Promise<string[]> {
  const dec = new TextDecoder();
  if (!isZip(bytes)) return [dec.decode(bytes)];
  const entries = (await unzip(bytes)).filter((e) => e.name.toLowerCase().endsWith('.csv'));
  // Notion includes both "X.csv" (current view) and "X_all.csv" (every row): prefer _all.
  const alls = entries.filter((e) => /_all\.csv$/i.test(e.name));
  const chosen = alls.length ? alls : entries;
  if (!chosen.length) throw new Error(`No CSV file found inside ${name}. Export the database as "Markdown & CSV".`);
  return chosen.map((e) => dec.decode(e.data));
}

/** Only rows from a training-log-shaped table (has a date and a title/type column). */
export function draftsFromCsv(texts: string[]): { drafts: NotionRowDraft[]; skippedRows: number } {
  const drafts: NotionRowDraft[] = [];
  let skippedRows = 0;
  for (const text of texts) {
    const rows = parseCsv(text);
    if (!rows.length) continue;
    const headers = Object.keys(rows[0]).map((h) => h.toLowerCase());
    const looksLikeLog = headers.includes('date') && (headers.includes('session') || headers.includes('type') || headers.includes('lifts'));
    if (!looksLikeLog) continue; // e.g. the "Lift Sets" table: its numbers are already in the Lifts text
    for (const r of rows) {
      const d = notionRowToDraft(r);
      if (d) drafts.push(d);
      else skippedRows++;
    }
  }
  if (!drafts.length && !skippedRows) throw new Error('This doesn\'t look like the Training Log export (no Date / Session columns).');
  return { drafts, skippedRows };
}

function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export async function importNotionDrafts(drafts: NotionRowDraft[], skippedRows = 0, now = new Date()): Promise<NotionImportReport> {
  await ensureSeeded();
  const nowIso = now.toISOString();
  const report: NotionImportReport = { sessions: drafts.length, added: 0, updated: 0, sets: 0, newExercises: [], warnings: [], skippedRows };

  await db.transaction('rw', db.sessions, db.exerciseLogs, db.exercises, async () => {
    const exercises = await db.exercises.toArray();
    const existing = (await db.sessions.toArray()).filter((s) => s.source === 'notion' || s.id.startsWith('notion-'));

    for (const d of drafts) {
      // Re-use the session from an earlier import of the same row (same date + title).
      const prev = existing.find((s) => s.id === d.id)
        ?? existing.find((s) => londonDate(s.start) === d.date && (s.title ?? '').trim() === d.title.trim());
      const id = prev?.id ?? d.id;
      const start = londonToIso(d.date, d.time);
      const duration = d.durationMin ?? 0;

      const skipped = d.lifts.filter((l) => l.skipped).map((l) => l.name);
      const notes = [d.notes, skipped.length ? `Skipped: ${skipped.join(', ')}.` : '', d.durationMin === undefined ? 'Duration not recorded in Notion.' : '']
        .filter(Boolean).join('\n');

      const session: Session = {
        id,
        createdAt: prev?.createdAt ?? nowIso,
        updatedAt: nowIso,
        schemaVersion: prev?.schemaVersion ?? 1,
        athleteId: ATHLETE_ID,
        kind: d.kind,
        discipline: d.discipline,
        start,
        end: duration ? new Date(Date.parse(start) + duration * 60_000).toISOString() : undefined,
        durationMin: duration,
        status: 'finished',
        source: 'notion',
        title: d.title,
        rpe: d.rpe,
        rpeStatus: d.rpe !== undefined ? 'confirmed' : undefined,
        loadAU: d.rpe !== undefined && duration ? Math.round(d.rpe * duration) : undefined,
        sleepQuality: d.sleep as Session['sleepQuality'],
        soreness: d.soreness as Session['soreness'],
        niggles: prev?.niggles ?? [],
        striking: d.striking,
        notes,
      };
      await db.sessions.put(session);
      if (prev) report.updated++; else report.added++;

      // Replace this session's exercise logs with the freshly parsed ones.
      await db.exerciseLogs.where('sessionId').equals(id).delete();
      let order = 0;
      for (const lift of d.lifts.filter((l) => !l.skipped && l.sets.length)) {
        let exId = matchExercise(lift.name, exercises);
        if (!exId) {
          // Unknown exercise: add it to the library so the history isn't lost.
          const measure = guessMeasure(lift);
          const created = newRecord<Exercise>({
            name: titleCase(lift.name), aliases: [], measure, pattern: 'core', equipment: [], setting: ['gym'],
            bodyHalf: 'full', cues: [], loadStepKg: 2.5, seeded: false,
          }, now);
          await db.exercises.add(created);
          exercises.push(created);
          report.newExercises.push(created.name);
          exId = created.id;
        }
        const ex = exercises.find((e) => e.id === exId)!;
        const note = [lift.perSide ? 'per side' : '', lift.note ?? ''].filter(Boolean).join(', ') || undefined;
        const sets: StrengthSet[] = lift.sets.map((s) => {
          const v = toSetValue(ex.measure, s);
          const reps = usesReps(ex.measure) ? v.reps : undefined;
          return { plannedValue: v, actualValue: v, targetReps: reps, successfulReps: reps, rpeOverridden: false, done: true, completedAt: start, note };
        });
        const log: ExerciseLog = {
          id: `${id}-${order}-${exId}`,
          createdAt: nowIso, updatedAt: nowIso, schemaVersion: 1,
          sessionId: id, exerciseId: exId, order: order++, sessionStart: start, sets,
          exerciseRpe: lift.rpe, exerciseRpeOverridden: lift.rpe !== undefined,
        };
        await db.exerciseLogs.put(log);
        report.sets += sets.length;
      }
      report.warnings.push(...d.warnings.map((w) => `${d.title}: ${w}`));
    }
  });
  return report;
}

/** One call from the Settings screen: file in, report out. */
export async function importNotionFile(file: File): Promise<NotionImportReport> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { drafts, skippedRows } = draftsFromCsv(await csvTextsFromFile(file.name, bytes));
  return importNotionDrafts(drafts, skippedRows);
}
