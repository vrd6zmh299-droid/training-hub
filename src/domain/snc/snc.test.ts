import { describe, expect, it } from 'vitest';
import { config } from '../../config';
import { newRecord } from '../../db/records';
import type { Exercise, ExerciseLog, Session, StrengthSet } from '../../types';
import { adjustSets, adjustSetsByPercent } from './adjust';
import { epley1RM } from './e1rm';
import { SEED_EXERCISES, seedToExercise } from './library';
import { formatSetValue, primaryField } from './measures';
import { suggestNext } from './progression';
import { rirToRpe, sessionLoadAU, suggestExerciseRpe } from './rpe';
import { confirmRpe, doneAsPlanned, exerciseRpeSuggestion, finishSession, needsRpeConfirm, updateSet } from './session';
import { BLOCK_TEMPLATES, buildBlock, mondayOf, weekIndexOn } from './templates';

const lib = new Map(SEED_EXERCISES.map((s) => [s.id, seedToExercise(s, '2026-01-01T00:00:00Z', 1)]));
const E = (id: string): Exercise => lib.get(id)!;

function set(p: Partial<StrengthSet>): StrengthSet {
  return { plannedValue: {}, rpeOverridden: false, done: false, ...p };
}

function log(exerciseId: string, sets: StrengthSet[], start = '2026-11-01T18:00:00Z'): ExerciseLog {
  return newRecord<ExerciseLog>({ sessionId: 's', exerciseId, order: 0, sets, exerciseRpeOverridden: false, sessionStart: start });
}

const doneSet = (kg: number, reps: number, target: number, rir: number) =>
  set({ plannedValue: { kg, reps: target }, actualValue: { kg, reps }, targetReps: target, successfulReps: reps, rir, done: true });

describe('RIR → RPE', () => {
  it('is 10 − RIR, with 5 meaning "5 or more"', () => {
    expect(rirToRpe(0)).toBe(10);
    expect(rirToRpe(2)).toBe(8);
    expect(rirToRpe(5)).toBe(5);
    expect(rirToRpe(7)).toBe(5);
  });
  it('updateSet derives RPE from RIR until overridden', () => {
    let sets = [set({})];
    sets = updateSet(sets, 0, { rir: 3 });
    expect(sets[0].rpe).toBe(7);
    sets = updateSet(sets, 0, { rpe: 9 });
    expect(sets[0]).toMatchObject({ rpe: 9, rpeOverridden: true });
    sets = updateSet(sets, 0, { rir: 1 });
    expect(sets[0].rpe).toBe(9); // override survives a RIR change
  });
});

describe('exercise RPE suggestion', () => {
  it('equals the final set when it was the hardest', () => {
    expect(suggestExerciseRpe([7, 8, 9])).toBe(9);
  });
  it('leans toward the final set when an earlier set was harder', () => {
    // 0.6 × 8 + 0.4 × 10 = 8.8 → 9
    expect(suggestExerciseRpe([10, 8, 8])).toBe(9);
    // 0.6 × 6 + 0.4 × 9 = 7.2 → 7
    expect(suggestExerciseRpe([9, 7, 6])).toBe(7);
  });
  it('rounds to the nearest 0.5 and ignores missing RPEs', () => {
    expect(suggestExerciseRpe([8, undefined, 7])).toBe(7.5); // 0.6×7 + 0.4×8 = 7.4
    expect(suggestExerciseRpe([undefined])).toBeUndefined();
  });
  it('only suggests once every set is done', () => {
    expect(exerciseRpeSuggestion({ sets: [set({ done: true, rir: 2 }), set({})] })).toBeUndefined();
    expect(exerciseRpeSuggestion({ sets: [set({ done: true, rir: 2 }), set({ done: true, rir: 1 })] })).toBe(9);
  });
});

describe('progression rule', () => {
  it('adds 5 kg (lower body) when every set hit target with RIR ≥ 2', () => {
    const s = suggestNext(E('back_squat'), [log('back_squat', [doneSet(100, 5, 5, 2), doneSet(100, 5, 5, 3)])]);
    expect(s).toMatchObject({ rule: 'increase', value: 105 });
  });
  it('adds 2.5 kg for upper body', () => {
    const s = suggestNext(E('bench_press'), [log('bench_press', [doneSet(80, 5, 5, 2)])]);
    expect(s).toMatchObject({ rule: 'increase', value: 82.5 });
  });
  it('holds when target was hit but a set was RIR 0–1', () => {
    const s = suggestNext(E('back_squat'), [log('back_squat', [doneSet(100, 5, 5, 2), doneSet(100, 5, 5, 1)])]);
    expect(s).toMatchObject({ rule: 'hold', value: 100 });
  });
  it('holds when RIR was never recorded', () => {
    const s = suggestNext(E('back_squat'), [log('back_squat', [doneSet(100, 5, 5, undefined as unknown as number)])]);
    expect(s.rule).toBe('hold');
  });
  it('drops 5% (rounded to the plate step) when target reps were missed', () => {
    const s = suggestNext(E('back_squat'), [log('back_squat', [doneSet(100, 5, 5, 0), doneSet(100, 3, 5, 0)])]);
    expect(s).toMatchObject({ rule: 'decrease', value: 95 });
    const b = suggestNext(E('bench_press'), [log('bench_press', [doneSet(82.5, 4, 5, 0)])]);
    expect(b.value).toBe(78.75); // 82.5 × 0.95 = 78.375 → nearest 1.25
  });
  it('keeps the weight on deload weeks', () => {
    const s = suggestNext(E('back_squat'), [log('back_squat', [doneSet(100, 5, 5, 3)])], undefined, { isDeload: true });
    expect(s).toMatchObject({ rule: 'deload', value: 100 });
  });
  it('uses %1RM when the block changes rep scheme', () => {
    const planned = { exerciseId: 'back_squat', sets: [{ target: { reps: 3 }, targetReps: 3 }], intensityPct: 85 };
    const s = suggestNext(E('back_squat'), [log('back_squat', [doneSet(100, 5, 5, 2)])], planned);
    // e1RM = 100 × (1 + 7/30) = 123.3; 85% = 104.8 → 105
    expect(s).toMatchObject({ rule: 'percent_1rm', value: 105 });
  });
  it('adds 5 s to timed holds and 1 rep to bodyweight reps', () => {
    const hang = set({ actualValue: { seconds: 40 }, done: true, rir: 2 });
    expect(suggestNext(E('gi_hang'), [log('gi_hang', [hang])]).value).toBe(45);
    const push = set({ actualValue: { reps: 20 }, targetReps: 20, successfulReps: 20, done: true, rir: 3 });
    expect(suggestNext(E('pushup'), [log('pushup', [push])]).value).toBe(21);
  });
  it('gives no number without history', () => {
    expect(suggestNext(E('back_squat'), []).rule).toBe('none');
  });
});

describe('bulk adjust per measure', () => {
  const sets = () => [
    set({ plannedValue: { kg: 100, reps: 5 }, actualValue: { kg: 100, reps: 5 }, done: true }),
    set({ plannedValue: { kg: 100, reps: 5 } }),
    set({ plannedValue: { kg: 100, reps: 5 } }),
  ];
  it('"+2.5 kg to remaining sets" leaves done sets alone', () => {
    const out = adjustSets(E('back_squat'), sets(), 2.5, 'remaining');
    expect(out.map((s) => s.plannedValue.kg)).toEqual([100, 102.5, 102.5]);
    expect(out[0].actualValue!.kg).toBe(100);
  });
  it('"+2.5 kg to all sets" also corrects logged sets', () => {
    const out = adjustSets(E('back_squat'), sets(), 2.5, 'all');
    expect(out.map((s) => s.plannedValue.kg)).toEqual([102.5, 102.5, 102.5]);
    expect(out[0].actualValue!.kg).toBe(102.5);
  });
  it('uses seconds for time, cm for jumps, reps for reps-only', () => {
    expect(adjustSets(E('plank'), [set({ plannedValue: { seconds: 60 } })], 5, 'remaining')[0].plannedValue.seconds).toBe(65);
    expect(adjustSets(E('broad_jump'), [set({ plannedValue: { cm: 220 } })], 5, 'remaining')[0].plannedValue.cm).toBe(225);
    const r = adjustSets(E('pushup'), [set({ plannedValue: { reps: 20 }, targetReps: 20 })], 1, 'remaining')[0];
    expect(r.plannedValue.reps).toBe(21);
    expect(r.targetReps).toBe(21);
  });
  it('allows negative added weight on assisted bodyweight but not below 0 kg on barbells', () => {
    expect(adjustSets(E('pullup'), [set({ plannedValue: { kg: 0, reps: 5 } })], -5, 'remaining')[0].plannedValue.kg).toBe(-5);
    expect(adjustSets(E('back_squat'), [set({ plannedValue: { kg: 2.5 } })], -5, 'remaining')[0].plannedValue.kg).toBe(0);
  });
  it('"+X% to everything" rounds to the exercise step', () => {
    expect(adjustSetsByPercent(E('back_squat'), sets(), 5).map((s) => s.plannedValue.kg)).toEqual([100, 105, 105]);
    expect(adjustSetsByPercent(E('bench_press'), [set({ plannedValue: { kg: 82.5 } })], 5)[0].plannedValue.kg).toBe(86.25);
    expect(adjustSetsByPercent(E('plank'), [set({ plannedValue: { seconds: 60 } })], 10)[0].plannedValue.seconds).toBe(65); // 66 → nearest 5
  });
  it('primary field per measure', () => {
    expect(primaryField(E('farmers_carry'))).toBe('kg');
    expect(primaryField(E('mas_intervals'))).toBe('workSec');
    expect(primaryField(E('box_jump'))).toBe('cm');
  });
});

describe('estimated 1RM', () => {
  it('uses Epley with RIR-adjusted reps', () => {
    expect(epley1RM(100, 5, 0)).toBe(116.7);
    expect(epley1RM(100, 5, 2)).toBe(123.3);
    expect(epley1RM(140, 1, 0)).toBe(140);
    expect(epley1RM(0, 5)).toBeUndefined();
  });
});

describe('set logging, finish and delayed RPE', () => {
  it('"Done as planned" copies the plan and carries RIR from the previous set', () => {
    let sets = [set({ plannedValue: { kg: 100, reps: 5 }, targetReps: 5 }), set({ plannedValue: { kg: 100, reps: 5 }, targetReps: 5 })];
    sets = doneAsPlanned(sets, 0);
    expect(sets[0]).toMatchObject({ done: true, actualValue: { kg: 100, reps: 5 }, successfulReps: 5, rir: undefined });
    sets = updateSet(sets, 0, { rir: 2 });
    sets = doneAsPlanned(sets, 1);
    expect(sets[1]).toMatchObject({ done: true, rir: 2, rpe: 8 });
  });

  const base = newRecord<Session>({ athleteId: 'me', kind: 'strength', start: '2026-12-03T18:00:00.000Z', durationMin: 0, status: 'in_progress', source: 'manual' });

  it('session load = RPE × minutes, with RPE marked provisional', () => {
    const s = finishSession(base, { rpe: 7, soreness: 2 }, new Date('2026-12-03T19:05:00Z'));
    expect(s).toMatchObject({ durationMin: 65, rpe: 7, loadAU: 455, rpeStatus: 'provisional', status: 'finished' });
    expect(sessionLoadAU(7, 0)).toBeUndefined();
  });
  it('asks to confirm RPE only after 20 minutes, and confirming recomputes load', () => {
    const s = finishSession(base, { rpe: 7, durationMin: 60 }, new Date('2026-12-03T19:00:00Z'));
    expect(needsRpeConfirm(s, new Date('2026-12-03T19:10:00Z'))).toBe(false);
    expect(needsRpeConfirm(s, new Date(`2026-12-03T19:${String(config.delayedRpeMinutes).padStart(2, '0')}:00Z`))).toBe(true);
    const c = confirmRpe(s, 8);
    expect(c).toMatchObject({ rpe: 8, rpeStatus: 'confirmed', loadAU: 480 });
    expect(needsRpeConfirm(c, new Date('2026-12-04T00:00:00Z'))).toBe(false);
  });
});

describe('block templates', () => {
  it('default 12-week block follows accumulate → deload → intensify → deload → power → consolidate', () => {
    const t = BLOCK_TEMPLATES.find((x) => x.id === 'default-12')!;
    expect(t.weeks.map((w) => w.phase)).toEqual([
      'accumulation', 'accumulation', 'accumulation', 'deload',
      'intensification', 'intensification', 'intensification', 'deload',
      'power', 'power', 'power', 'consolidate',
    ]);
  });
  it('sub-elite 9-week block rises for two weeks then one lighter week, three times', () => {
    const t = BLOCK_TEMPLATES.find((x) => x.id === 'subelite-9')!;
    expect(t.weeks.map((w) => w.isDeload)).toEqual([false, false, true, false, false, true, false, false, true]);
  });
  it('builds weeks and sessions that only reference seeded exercises', () => {
    const b = buildBlock('default-12', '2026-12-07');
    expect(b.weeks).toHaveLength(12);
    expect(b.sessions).toHaveLength(48);
    for (const s of b.sessions) for (const e of s.exercises) expect(lib.has(e.exerciseId), e.exerciseId).toBe(true);
    expect(b.sessions.every((s) => s.blockId === b.block.id)).toBe(true);
  });
  it('finds the Monday and the current week', () => {
    expect(mondayOf('2026-12-03')).toBe('2026-11-30');
    expect(mondayOf('2026-11-30')).toBe('2026-11-30');
    const block = { startDate: '2026-11-30', weekCount: 12 };
    expect(weekIndexOn(block, '2026-11-29')).toBeNull();
    expect(weekIndexOn(block, '2026-12-06')).toBe(1);
    expect(weekIndexOn(block, '2026-12-07')).toBe(2);
    expect(weekIndexOn(block, '2027-02-22')).toBeNull();
  });
});

describe('library', () => {
  it('has unique ids, 3–5 cues each, and covers every measure type', () => {
    const ids = SEED_EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of SEED_EXERCISES) expect(e.cues.length, e.id).toBeGreaterThanOrEqual(3);
    for (const e of SEED_EXERCISES) expect(e.cues.length, e.id).toBeLessThanOrEqual(5);
    const measures = new Set(SEED_EXERCISES.map((e) => e.measure));
    expect(measures.size).toBe(9);
  });
  it('formats set values in UK units', () => {
    expect(formatSetValue(E('back_squat'), { kg: 102.5, reps: 5 })).toBe('102.5 kg × 5');
    expect(formatSetValue(E('pullup'), { kg: -10, reps: 6 })).toBe('BW −10 kg × 6');
    expect(formatSetValue(E('bjj_intervals'), { workSec: 117, restSec: 20, rounds: 4, surges: 4 })).toBe('4 × 117 s on / 20 s off, 4 surges');
  });
});

import { sessionParagraph } from './paragraph';
describe('session paragraph', () => {
  it('lists exercises with suggested values and the phase', () => {
    expect(sessionParagraph('Full body A', { index: 5, phase: 'intensification' }, [
      { name: 'Back squat', value: 105, unit: 'kg', scheme: '4×3 @ 85%' },
      { name: 'Gi hang', unit: 's' },
    ])).toBe('Full body A. Week 5: intensification (heavier, fewer reps). Today: Back squat at 105 kg (4×3 @ 85%) and Gi hang.');
  });
});

import { editSetValue, missingPlannedValue } from './session';
describe('typing a value into a set', () => {
  it('later unplanned sets follow set 1; sets planned differently keep their value', () => {
    const sets = [
      set({ plannedValue: { reps: 5 }, targetReps: 5 }),
      set({ plannedValue: { reps: 5 }, targetReps: 5 }),
      set({ plannedValue: { kg: 60, reps: 5 }, targetReps: 5 }),
    ];
    const out = editSetValue(sets, 0, 'kg', 100);
    expect(out.map((s) => (s.actualValue ?? s.plannedValue).kg)).toEqual([100, 100, 60]);
    expect(missingPlannedValue(['kg', 'reps'], sets[0])).toBe(true);
    expect(missingPlannedValue(['kg', 'reps'], out[1])).toBe(false);
  });
  it('bulk adjust starts blank sets from the previous set, never from zero', () => {
    const sets = [
      set({ plannedValue: { kg: 100, reps: 5 }, actualValue: { kg: 100, reps: 5 }, done: true }),
      set({ plannedValue: { reps: 5 } }),
    ];
    expect(adjustSets(E('back_squat'), sets, 2.5, 'remaining')[1].plannedValue.kg).toBe(102.5);
    expect(adjustSets(E('back_squat'), [set({ plannedValue: { reps: 5 } })], 2.5, 'remaining')[0].plannedValue.kg).toBeUndefined();
  });
});

describe('3RM tests and RPE fallback', () => {
  it('strength tests are 3-rep maxes', () => {
    const tests = SEED_EXERCISES.filter((e) => e.isTest && e.measure === 'load_reps');
    expect(tests.map((t) => t.id).sort()).toEqual(['test_bench_3rm', 'test_deadlift_3rm', 'test_squat_3rm']);
    expect(Object.keys(config.testNorms)).not.toContain('bench_1rm');
  });
  it('uses exercise RPE when sets have no RIR (e.g. imported history)', () => {
    const noRir = (kg: number) => set({ plannedValue: { kg, reps: 5 }, actualValue: { kg, reps: 5 }, targetReps: 5, successfulReps: 5, done: true });
    const easy = { ...log('trap_bar_deadlift', [noRir(85), noRir(95), noRir(105)]), exerciseRpe: 5.5 };
    expect(suggestNext(E('trap_bar_deadlift'), [easy])).toMatchObject({ rule: 'increase', value: 110 });
    const hard = { ...log('bench_press', [noRir(50)]), exerciseRpe: 8.5 };
    expect(suggestNext(E('bench_press'), [hard])).toMatchObject({ rule: 'hold', value: 50 });
    const unknown = log('back_squat', [noRir(60)]);
    expect(suggestNext(E('back_squat'), [unknown]).reason).toMatch(/No reps in reserve or RPE recorded/);
  });
  it('rounds an increase up to a weight that exists (2 kg dumbbell steps)', () => {
    const noRir = (kg: number) => set({ plannedValue: { kg, reps: 8 }, actualValue: { kg, reps: 8 }, targetReps: 8, successfulReps: 8, done: true });
    const row = { ...log('db_row', [noRir(30), noRir(34)]), exerciseRpe: 7.5 };
    expect(suggestNext(E('db_row'), [row])).toMatchObject({ rule: 'increase', value: 38 });
  });
});

describe('bodyweight progression', () => {
  it('talks about reps, not "0 kg", for pull-ups at bodyweight', () => {
    const bw = (reps: number) => set({ plannedValue: { kg: 0, reps }, actualValue: { kg: 0, reps }, targetReps: reps, successfulReps: reps, done: true });
    const s = suggestNext(E('pullup'), [log('pullup', [bw(8), bw(8), bw(7)])]);
    expect(s.reason).toMatch(/Bodyweight: match 8 reps/);
    expect(s.reason).not.toMatch(/0 kg/);
  });
});
