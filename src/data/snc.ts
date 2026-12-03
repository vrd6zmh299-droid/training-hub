/**
 * Database reads and writes for S&C. Screens call these; the logic itself
 * lives in src/domain/snc (pure, tested functions).
 *
 * Everything saves immediately (autosave), so a session can be left and
 * resumed at any point, even if the phone dies mid-set.
 */
import Dexie from 'dexie';
import { config } from '../config';
import { db } from '../db/db';
import { newRecord, touch } from '../db/records';
import { SEED_EXERCISES, seedToExercise } from '../domain/snc/library';
import { buildAdhocSession, buildSessionFromPlan, confirmRpe, finishSession, newLog, setsFromHistory, withLoad, type FinishInput } from '../domain/snc/session';
import { applySuggestion, suggestNext } from '../domain/snc/progression';
import { buildBlock, weekIndexOn } from '../domain/snc/templates';
import { londonDate } from '../lib/time';
import type { Block, Exercise, ExerciseLog, PlannedSession, Session, Week } from '../types';

/** Single-athlete app: every record belongs to "me". */
export const ATHLETE_ID = 'me';

/** Adds any seeded exercises that are missing. Never overwrites Oscar's edits. */
export async function ensureSeeded(): Promise<void> {
  const now = new Date().toISOString();
  const existing = new Set((await db.exercises.toCollection().primaryKeys()) as string[]);
  const missing = SEED_EXERCISES.filter((s) => !existing.has(s.id)).map((s) => seedToExercise(s, now, config.schemaVersion));
  if (missing.length) await db.exercises.bulkAdd(missing);
}

// ---------------------------------------------------------------------------
// Exercises
// ---------------------------------------------------------------------------

export async function exerciseMap(): Promise<Map<string, Exercise>> {
  return new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
}

export async function saveExercise(e: Exercise): Promise<void> {
  await db.exercises.put(touch(e));
}

export async function createExercise(data: Omit<Exercise, 'id' | 'createdAt' | 'updatedAt' | 'schemaVersion'>): Promise<Exercise> {
  const e = newRecord<Exercise>(data);
  await db.exercises.add(e);
  return e;
}

/** Most recent logs for an exercise with at least one done set, newest first. */
export async function historyFor(exerciseId: string, beforeIso = '9999', limit = 4, excludeSessionId?: string): Promise<ExerciseLog[]> {
  const logs = await db.exerciseLogs
    .where('[exerciseId+sessionStart]')
    .between([exerciseId, Dexie.minKey], [exerciseId, beforeIso], true, false)
    .reverse()
    .toArray();
  return logs.filter((l) => l.sessionId !== excludeSessionId && l.sets.some((s) => s.done)).slice(0, limit);
}

// ---------------------------------------------------------------------------
// Blocks and plans
// ---------------------------------------------------------------------------

export async function activeBlock(): Promise<Block | undefined> {
  return (await db.blocks.where('status').equals('active').sortBy('startDate')).at(-1);
}

export async function weeksOf(blockId: string): Promise<Week[]> {
  return db.weeks.where('blockId').equals(blockId).sortBy('index');
}

/** The current week of the active block, by today's London date. */
export async function currentWeek(block: Block | undefined, date = londonDate()): Promise<Week | undefined> {
  if (!block) return undefined;
  const idx = weekIndexOn(block, date);
  if (idx === null) return undefined;
  return db.weeks.where('[blockId+index]').equals([block.id, idx]).first();
}

export async function plannedSessionsFor(weekId: string): Promise<PlannedSession[]> {
  return db.plannedSessions.where('weekId').equals(weekId).sortBy('order');
}

/** Starts a block. Any other active block is marked completed. */
export async function startBlock(templateId: string, startDate: string): Promise<Block> {
  const built = buildBlock(templateId, startDate);
  await db.transaction('rw', db.blocks, db.weeks, db.plannedSessions, async () => {
    const active = await db.blocks.where('status').equals('active').toArray();
    for (const b of active) await db.blocks.put(touch<Block>({ ...b, status: 'completed' }));
    await db.blocks.add(built.block);
    await db.weeks.bulkAdd(built.weeks);
    await db.plannedSessions.bulkAdd(built.sessions);
  });
  return built.block;
}

export async function endBlock(block: Block, status: Block['status'] = 'abandoned'): Promise<void> {
  await db.blocks.put(touch({ ...block, status }));
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export async function inProgressSessions(): Promise<Session[]> {
  return db.sessions.where('status').equals('in_progress').sortBy('start');
}

export async function recentSessions(limit = 20): Promise<Session[]> {
  return db.sessions.orderBy('start').reverse().limit(limit).toArray();
}

export async function logsOf(sessionId: string): Promise<ExerciseLog[]> {
  return db.exerciseLogs.where('sessionId').equals(sessionId).sortBy('order');
}

export async function startPlannedSession(plannedId: string): Promise<Session> {
  const planned = await db.plannedSessions.get(plannedId);
  if (!planned) throw new Error('Planned session not found');
  const week = await db.weeks.get(planned.weekId);
  const exercises = await exerciseMap();
  const history = new Map<string, ExerciseLog[]>();
  for (const pe of planned.exercises) history.set(pe.exerciseId, await historyFor(pe.exerciseId));
  const built = buildSessionFromPlan(planned, week, exercises, history, ATHLETE_ID);
  await db.transaction('rw', db.sessions, db.exerciseLogs, async () => {
    await db.sessions.add(built.session);
    await db.exerciseLogs.bulkAdd(built.logs);
  });
  return built.session;
}

export async function startAdhocSession(): Promise<Session> {
  const s = buildAdhocSession(ATHLETE_ID);
  await db.sessions.add(s);
  return s;
}

/** Adds an exercise to a session, pre-filled from last time (or the progression rule). */
export async function addExerciseToSession(session: Session, exerciseId: string): Promise<void> {
  const ex = await db.exercises.get(exerciseId);
  if (!ex) return;
  const history = await historyFor(exerciseId, '9999', 4, session.id);
  let planned = setsFromHistory(history[0]);
  // A first 3RM test: three build-up sets with a target of 3 reps.
  if (!history[0] && ex.isTest && ex.measure === 'load_reps') planned = planned.map(() => ({ target: { reps: 3 }, targetReps: 3 }));
  const s = suggestNext(ex, history);
  if (s.value !== undefined && history[0]) planned = applySuggestion(ex, planned, s);
  const order = await db.exerciseLogs.where('sessionId').equals(session.id).count();
  await db.exerciseLogs.add(newLog(session, exerciseId, order, planned));
}

export async function saveLog(log: ExerciseLog): Promise<void> {
  await db.exerciseLogs.put(touch(log));
}

export async function removeLog(id: string): Promise<void> {
  await db.exerciseLogs.delete(id);
}

export async function saveSession(s: Session): Promise<void> {
  await db.sessions.put(touch(withLoad(s)));
}

export async function finish(s: Session, input: FinishInput): Promise<Session> {
  const done = finishSession(s, input);
  await db.sessions.put(done);
  return done;
}

export async function confirmSessionRpe(s: Session, rpe: number): Promise<void> {
  await db.sessions.put(confirmRpe(s, rpe));
}

export async function deleteSession(id: string): Promise<void> {
  await db.transaction('rw', db.sessions, db.exerciseLogs, async () => {
    await db.exerciseLogs.where('sessionId').equals(id).delete();
    await db.sessions.delete(id);
  });
}

/** Sessions in a week that came from a given block (for "done" ticks on the plan). */
export async function sessionsForWeek(weekId: string): Promise<Session[]> {
  return (await db.sessions.where('status').anyOf('in_progress', 'finished').toArray()).filter((s) => s.weekId === weekId);
}

/** Every finished session with a provisional RPE (the banner decides which are due). */
export async function provisionalRpeSessions(): Promise<Session[]> {
  return (await db.sessions.where('status').equals('finished').toArray()).filter((s) => s.rpeStatus === 'provisional');
}
