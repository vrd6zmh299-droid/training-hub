/**
 * Numbers behind the Progress tab: lift history per exercise and weekly
 * training totals. Pure functions so they're easy to test.
 */
import type { Exercise, ExerciseLog, Session } from '../types';
import { kindFamily } from '../types';
import { epley1RM } from './snc/e1rm';
import { londonDate } from '../lib/time';

export interface LiftPoint {
  date: string; // YYYY-MM-DD (London)
  sessionId: string;
  /** Heaviest weight lifted for at least one rep. */
  topKg: number;
  topReps: number;
  /** Best Epley estimate across the session's sets (RIR-adjusted when known). */
  e1rm?: number;
  /** "60 kg × 5, 60 kg × 5…" */
  sets: { kg: number; reps: number }[];
  exerciseRpe?: number;
}

/** One point per session for a weight-based exercise, oldest first. */
export function liftSeries(logs: ExerciseLog[]): LiftPoint[] {
  const points: LiftPoint[] = [];
  for (const log of logs) {
    const sets = log.sets
      .filter((s) => s.done && s.actualValue?.kg !== undefined)
      .map((s) => ({ kg: s.actualValue!.kg!, reps: s.successfulReps ?? s.actualValue!.reps ?? 0, rir: s.rir }));
    const lifted = sets.filter((s) => s.reps > 0);
    if (!lifted.length) continue;
    const top = lifted.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a));
    const e = lifted.map((s) => epley1RM(s.kg, s.reps, s.rir)).filter((x): x is number => x !== undefined);
    points.push({
      date: londonDate(log.sessionStart), sessionId: log.sessionId, topKg: top.kg, topReps: top.reps,
      e1rm: e.length ? Math.max(...e) : undefined, sets: sets.map(({ kg, reps }) => ({ kg, reps })), exerciseRpe: log.exerciseRpe,
    });
  }
  return points.sort((a, b) => a.date.localeCompare(b.date));
}

/** Bodyweight exercises: best reps per session. */
export function repsSeries(logs: ExerciseLog[]): { date: string; sessionId: string; reps: number; sets: number[] }[] {
  return logs
    .map((log) => {
      const reps = log.sets.filter((s) => s.done).map((s) => s.successfulReps ?? s.actualValue?.reps ?? 0);
      return { date: londonDate(log.sessionStart), sessionId: log.sessionId, reps: Math.max(0, ...reps), sets: reps };
    })
    .filter((p) => p.reps > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export type ProgressFamily = 'snc' | 'bjj' | 'striking' | 'other';
export const FAMILY_LABEL: Record<ProgressFamily, string> = { snc: 'S&C', bjj: 'BJJ', striking: 'Striking', other: 'Other' };

export function progressFamily(s: Pick<Session, 'kind'>): ProgressFamily {
  const f = kindFamily(s.kind);
  return f === 'snc' || f === 'bjj' || f === 'striking' ? f : 'other';
}

export interface WeekTotals {
  /** Monday of the week, YYYY-MM-DD. */
  monday: string;
  sessions: Record<ProgressFamily, number>;
  minutes: Record<ProgressFamily, number>;
  load: Record<ProgressFamily, number>;
  /** Sessions with no load (no RPE or no duration recorded). */
  missingLoad: number;
}

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function mondayOfDate(date: string): string {
  const dow = (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7; // Mon = 0
  return addDays(date, -dow);
}

const zero = (): Record<ProgressFamily, number> => ({ snc: 0, bjj: 0, striking: 0, other: 0 });

/** The last `count` weeks (Mon–Sun, London time), oldest first, including the current week. */
export function weeklyTotals(sessions: Session[], count: number, today: string): WeekTotals[] {
  const thisMonday = mondayOfDate(today);
  const weeks: WeekTotals[] = Array.from({ length: count }, (_, i) => ({
    monday: addDays(thisMonday, -7 * (count - 1 - i)), sessions: zero(), minutes: zero(), load: zero(), missingLoad: 0,
  }));
  const byMonday = new Map(weeks.map((w) => [w.monday, w]));
  for (const s of sessions) {
    if (s.status !== 'finished') continue;
    const w = byMonday.get(mondayOfDate(londonDate(s.start)));
    if (!w) continue;
    const f = progressFamily(s);
    w.sessions[f]++;
    w.minutes[f] += s.durationMin || 0;
    if (s.loadAU) w.load[f] += s.loadAU;
    else w.missingLoad++;
  }
  return weeks;
}

export function sum(r: Record<ProgressFamily, number>): number {
  return r.snc + r.bjj + r.striking + r.other;
}

/** Weight-based exercises that have history, most recently trained first. */
export function trainedExercises(logs: ExerciseLog[], exercises: Map<string, Exercise>): Exercise[] {
  const last = new Map<string, string>();
  for (const l of logs) {
    if (!l.sets.some((s) => s.done)) continue;
    if ((last.get(l.exerciseId) ?? '') < l.sessionStart) last.set(l.exerciseId, l.sessionStart);
  }
  return [...last.entries()]
    .sort((a, b) => b[1].localeCompare(a[1]))
    .map(([id]) => exercises.get(id))
    .filter((e): e is Exercise => !!e && !e.archived);
}
