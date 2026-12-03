import { describe, expect, it } from 'vitest';
import type { ExerciseLog, Session } from '../types';
import { liftSeries, mondayOfDate, sum, weeklyTotals } from './progress';

const log = (start: string, sets: [number, number][], rpe?: number): ExerciseLog => ({
  id: start, createdAt: start, updatedAt: start, schemaVersion: 1, sessionId: `s-${start}`, exerciseId: 'back_squat', order: 0,
  sessionStart: start, exerciseRpe: rpe, exerciseRpeOverridden: false,
  sets: sets.map(([kg, reps]) => ({ plannedValue: { kg, reps }, actualValue: { kg, reps }, successfulReps: reps, rpeOverridden: false, done: true })),
});
const session = (start: string, kind: Session['kind'], durationMin: number, rpe?: number): Session => ({
  id: start, createdAt: start, updatedAt: start, schemaVersion: 1, athleteId: 'me', kind, start, durationMin, status: 'finished', source: 'manual',
  rpe, loadAU: rpe ? rpe * durationMin : undefined,
});

describe('progress numbers', () => {
  it('lift series: top set, Epley estimate, oldest first', () => {
    const pts = liftSeries([log('2026-11-02T12:00:00Z', [[70, 5], [80, 5]]), log('2026-10-26T12:00:00Z', [[50, 5], [60, 5]])]);
    expect(pts.map((p) => [p.date, p.topKg])).toEqual([['2026-10-26', 60], ['2026-11-02', 80]]);
    expect(pts[1].e1rm).toBeCloseTo(93.3, 1);
  });
  it('weeks run Monday to Sunday in London time', () => {
    expect(mondayOfDate('2026-12-03')).toBe('2026-11-30');
    expect(mondayOfDate('2026-11-30')).toBe('2026-11-30');
    expect(mondayOfDate('2026-12-06')).toBe('2026-11-30');
  });
  it('weekly totals split by family and count sessions with no load', () => {
    const w = weeklyTotals([
      session('2026-11-30T16:00:00Z', 'strength', 50, 7),
      session('2026-12-01T12:00:00Z', 'bjj_technique', 60),
      session('2026-11-24T12:00:00Z', 'muay_thai', 60, 5),
    ], 2, '2026-12-03');
    expect(w.map((x) => x.monday)).toEqual(['2026-11-23', '2026-11-30']);
    expect(w[1]).toMatchObject({ load: { snc: 350, bjj: 0 }, sessions: { snc: 1, bjj: 1 }, missingLoad: 1 });
    expect(sum(w[0].load)).toBe(300);
  });
});
