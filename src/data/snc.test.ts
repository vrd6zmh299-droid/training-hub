import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { db, TrainingDB } from '../db/db';
import type { StrengthSet } from '../types';
import { doneAsPlanned, updateSet } from '../domain/snc/session';
import {
  addExerciseToSession, confirmSessionRpe, ensureSeeded, finish, logsOf, plannedSessionsFor,
  provisionalRpeSessions, saveLog, startAdhocSession, startBlock, startPlannedSession, weeksOf,
} from './snc';

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureSeeded();
});

describe('a gym session, start to finish', () => {
  it('seeds the library once and never duplicates it', async () => {
    const n = await db.exercises.count();
    await ensureSeeded();
    expect(await db.exercises.count()).toBe(n);
  });

  it('keeps Oscar\'s edits to a seeded exercise', async () => {
    const sq = (await db.exercises.get('back_squat'))!;
    await db.exercises.put({ ...sq, loadStepKg: 1.25 });
    await ensureSeeded();
    expect((await db.exercises.get('back_squat'))!.loadStepKg).toBe(1.25);
  });

  it('runs block → planned session → sets → finish → RPE confirm → progression', async () => {
    const block = await startBlock('default-12', '2026-11-30');
    const [week1, week2] = await weeksOf(block.id);
    const [fullBodyA] = await plannedSessionsFor(week1.id);
    expect(fullBodyA.name).toBe('Full body A');

    // Session 1: no history, so no weight suggested; Oscar types 100 kg.
    const s1 = await startPlannedSession(fullBodyA.id);
    let logs = await logsOf(s1.id);
    const squat = logs.find((l) => l.exerciseId === 'back_squat')!;
    expect(squat.sets).toHaveLength(3);
    expect(squat.sets[0].plannedValue.kg).toBeUndefined();

    let sets: StrengthSet[] = squat.sets.map((s) => ({ ...s, plannedValue: { ...s.plannedValue, kg: 100 } }));
    for (let i = 0; i < sets.length; i++) {
      sets = doneAsPlanned(sets, i);
      sets = updateSet(sets, i, { rir: 3 });
    }
    await saveLog({ ...squat, sets });

    const done = await finish((await db.sessions.get(s1.id))!, { rpe: 7, durationMin: 60, soreness: 2 });
    expect(done.loadAU).toBe(420);
    expect((await provisionalRpeSessions()).map((s) => s.id)).toEqual([s1.id]);
    await confirmSessionRpe(done, 8);
    expect((await db.sessions.get(s1.id))!).toMatchObject({ rpeStatus: 'confirmed', loadAU: 480 });

    // Session 2 (week 2, same 3×5 scheme): every set had 3 RIR → +5 kg.
    const [fullBodyA2] = await plannedSessionsFor(week2.id);
    const s2 = await startPlannedSession(fullBodyA2.id);
    logs = await logsOf(s2.id);
    expect(logs.find((l) => l.exerciseId === 'back_squat')!.sets.map((s) => s.plannedValue.kg)).toEqual([105, 105, 105]);
  });

  it('deload weeks keep the weight and cut sets by 40%', async () => {
    const block = await startBlock('default-12', '2026-11-30');
    const weeks = await weeksOf(block.id);
    const s1 = await startPlannedSession((await plannedSessionsFor(weeks[0].id))[0].id);
    const squat = (await logsOf(s1.id)).find((l) => l.exerciseId === 'back_squat')!;
    let sets: StrengthSet[] = squat.sets.map((s) => ({ ...s, plannedValue: { ...s.plannedValue, kg: 100 } }));
    for (let i = 0; i < 3; i++) sets = updateSet(doneAsPlanned(sets, i), i, { rir: 3 });
    await saveLog({ ...squat, sets });

    const deload = weeks.find((w) => w.isDeload)!;
    const s = await startPlannedSession((await plannedSessionsFor(deload.id))[0].id);
    const dl = (await logsOf(s.id)).find((l) => l.exerciseId === 'back_squat')!;
    expect(dl.sets.map((x) => x.plannedValue.kg)).toEqual([100, 100]); // 3 sets × 0.6 → 2
  });

  it('an exercise added to a quick session is pre-filled from last time', async () => {
    const a = await startAdhocSession();
    await addExerciseToSession(a, 'plank');
    const [plank] = await logsOf(a.id);
    let sets: StrengthSet[] = plank.sets.map((s) => ({ ...s, plannedValue: { seconds: 60 } }));
    for (let i = 0; i < sets.length; i++) sets = updateSet(doneAsPlanned(sets, i), i, { rir: 1 });
    await saveLog({ ...plank, sets });

    const b = await startAdhocSession();
    await addExerciseToSession(b, 'plank');
    const [again] = await logsOf(b.id);
    expect(again.sets.map((s) => s.plannedValue.seconds)).toEqual([60, 60, 60]); // RIR 1 → hold
  });
});

describe('schema v2 migration', () => {
  it('hides the old 1RM tests on a phone that had v1, keeping everything else', async () => {
    // Make a v1 database like the one already on Oscar's phone.
    const old = new Dexie('migration-test');
    old.version(1).stores({ exercises: 'id, name, pattern, isTest' });
    await old.open();
    await old.table('exercises').bulkAdd([
      { id: 'test_squat_1rm', name: 'Test: squat 1RM', isTest: true },
      { id: 'back_squat', name: 'Back squat' },
    ]);
    old.close();

    const upgraded = new TrainingDB('migration-test');
    await upgraded.open();
    expect(upgraded.verno).toBe(2);
    expect((await upgraded.exercises.get('test_squat_1rm'))!.archived).toBe(true);
    expect((await upgraded.exercises.get('back_squat'))!.archived).toBeUndefined();
    await upgraded.delete();
  });
});
