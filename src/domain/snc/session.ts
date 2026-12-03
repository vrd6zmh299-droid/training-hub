/**
 * Pure helpers for an S&C session: building it from a plan, logging sets,
 * finishing it and confirming the delayed RPE. No database code here, so
 * it's all unit-testable; src/data/snc.ts does the saving.
 */
import { config } from '../../config';
import { newRecord } from '../../db/records';
import { minutesBetween } from '../../lib/time';
import type {
  Exercise, ExerciseLog, Niggle, PlannedExercise, PlannedSession, PlannedSet, Session, SetValue, StrengthSet, Week,
} from '../../types';
import { applySuggestion, suggestNext, type Suggestion } from './progression';
import { effectiveSetRpe, rirToRpe, sessionLoadAU, suggestExerciseRpe } from './rpe';

export function plannedToSets(planned: PlannedSet[]): StrengthSet[] {
  return planned.map((p) => ({
    plannedValue: { ...p.target },
    targetReps: p.targetReps,
    rpeOverridden: false,
    done: false,
  }));
}

/** Planned sets for an exercise added outside the plan: copy last time's sets. */
export function setsFromHistory(last: ExerciseLog | undefined, fallbackCount = 3): PlannedSet[] {
  const done = last?.sets.filter((s) => s.done) ?? [];
  if (done.length) return done.map((s) => ({ target: { ...(s.actualValue ?? s.plannedValue) }, targetReps: s.targetReps }));
  return Array.from({ length: fallbackCount }, () => ({ target: {} }));
}

export interface BuiltSession {
  session: Session;
  logs: ExerciseLog[];
  suggestions: Record<string, Suggestion>;
}

/**
 * Starts a session from a planned session. Each exercise gets the plan's
 * sets with the progression rule's suggested value filled in.
 */
export function buildSessionFromPlan(
  planned: PlannedSession,
  week: Week | undefined,
  exercises: Map<string, Exercise>,
  history: Map<string, ExerciseLog[]>, // per exercise, most recent first
  athleteId: string,
  now = new Date(),
): BuiltSession {
  const start = now.toISOString();
  const session = newRecord<Session>({
    athleteId, kind: planned.kind, start, durationMin: 0, status: 'in_progress', source: 'manual',
    blockId: planned.blockId, weekId: planned.weekId, plannedSessionId: planned.id,
    title: week ? `${planned.name} (Week ${week.index})` : planned.name,
  }, now);
  const suggestions: Record<string, Suggestion> = {};
  const logs = planned.exercises
    .filter((pe) => exercises.has(pe.exerciseId))
    .map((pe, i) => {
      const ex = exercises.get(pe.exerciseId)!;
      const s = suggestNext(ex, history.get(pe.exerciseId) ?? [], pe, week);
      suggestions[pe.exerciseId] = s;
      return newLog(session, pe.exerciseId, i, applySuggestion(ex, pe.sets, s, week?.isDeload), now);
    });
  return { session, logs, suggestions };
}

/** An empty session to add exercises to. */
export function buildAdhocSession(athleteId: string, title = 'S&C session', now = new Date()): Session {
  return newRecord<Session>({
    athleteId, kind: 'strength', start: now.toISOString(), durationMin: 0, status: 'in_progress', source: 'manual', title,
  }, now);
}

export function newLog(session: Pick<Session, 'id' | 'start'>, exerciseId: string, order: number, planned: PlannedSet[], now = new Date()): ExerciseLog {
  return newRecord<ExerciseLog>({
    sessionId: session.id, exerciseId, order, sets: plannedToSets(planned),
    exerciseRpeOverridden: false, sessionStart: session.start,
  }, now);
}

/** Which planned exercise a log came from, for showing the scheme. */
export function plannedFor(planned: PlannedSession | undefined, exerciseId: string): PlannedExercise | undefined {
  return planned?.exercises.find((e) => e.exerciseId === exerciseId);
}

// ---------------------------------------------------------------------------
// Logging a set
// ---------------------------------------------------------------------------

/**
 * "Done as planned": one tap logs the set exactly as prescribed.
 * RIR is carried over from the previous set if there is one (one more tap
 * to change it); otherwise it's left blank, which the progression rule
 * treats conservatively ("hold").
 */
export function doneAsPlanned(sets: StrengthSet[], index: number, now = new Date()): StrengthSet[] {
  const prevRir = [...sets.slice(0, index)].reverse().find((s) => s.done && s.rir !== undefined)?.rir;
  return sets.map((s, i) => {
    if (i !== index) return s;
    const rir = s.rir ?? prevRir;
    return {
      ...s,
      actualValue: { ...s.plannedValue },
      successfulReps: s.targetReps ?? s.plannedValue.reps,
      rir,
      rpe: s.rpeOverridden ? s.rpe : rir !== undefined ? rirToRpe(rir) : undefined,
      done: true,
      completedAt: now.toISOString(),
    };
  });
}

/**
 * Changes one value of a set (e.g. weight) the way you'd expect in the gym:
 * the set's actual value changes, and any later sets not yet done that
 * were planned at the same value (or had no value) follow it. So typing
 * 100 kg into set 1 fills sets 2 and 3 with 100 kg too.
 */
export function editSetValue(sets: StrengthSet[], index: number, field: keyof SetValue, value: number): StrengthSet[] {
  const cur = sets[index];
  const old = (cur.actualValue ?? cur.plannedValue)[field];
  const patch: Partial<StrengthSet> = { actualValue: { ...(cur.actualValue ?? cur.plannedValue), [field]: value } };
  if (field === 'reps') patch.successfulReps = value;
  let out = updateSet(sets, index, patch);
  if (!cur.done) {
    out = out.map((s, i) => {
      if (i <= index || s.done || s.actualValue) return s;
      const p = s.plannedValue[field];
      if (p !== undefined && p !== old) return s;
      return { ...s, plannedValue: { ...s.plannedValue, [field]: value }, targetReps: field === 'reps' && s.targetReps !== undefined ? value : s.targetReps };
    });
  }
  return out;
}

/** True if the plan leaves a value blank that the set needs (e.g. no weight yet). */
export function missingPlannedValue(fields: (keyof SetValue)[], set: StrengthSet): boolean {
  return !set.actualValue && fields.some((f) => set.plannedValue[f] === undefined);
}

/** Updates one set; keeps the derived RPE in step with RIR unless overridden. */
export function updateSet(sets: StrengthSet[], index: number, patch: Partial<StrengthSet>): StrengthSet[] {
  return sets.map((s, i) => {
    if (i !== index) return s;
    const next = { ...s, ...patch };
    if (patch.rpe !== undefined && patch.rpeOverridden === undefined) next.rpeOverridden = true;
    if (!next.rpeOverridden) next.rpe = next.rir !== undefined ? rirToRpe(next.rir) : undefined;
    return next;
  });
}

/** Suggested exercise RPE, once every set is done. */
export function exerciseRpeSuggestion(log: Pick<ExerciseLog, 'sets'>): number | undefined {
  if (log.sets.length === 0 || log.sets.some((s) => !s.done)) return undefined;
  return suggestExerciseRpe(log.sets.map(effectiveSetRpe));
}

// ---------------------------------------------------------------------------
// Finishing and the delayed RPE
// ---------------------------------------------------------------------------

export interface FinishInput {
  rpe: number;
  durationMin?: number;
  soreness?: Session['soreness'];
  sleepQuality?: Session['sleepQuality'];
  niggles?: Niggle[];
  notes?: string;
}

/**
 * Finishes a session. The RPE entered now is "provisional": spec §4.1 says
 * session RPE is best given 20–30 minutes after, so the app asks again later.
 */
export function finishSession(s: Session, input: FinishInput, now = new Date()): Session {
  const end = s.end ?? now.toISOString();
  const durationMin = input.durationMin ?? minutesBetween(s.start, end);
  return {
    ...s,
    ...input,
    end,
    durationMin,
    status: 'finished',
    rpeStatus: 'provisional',
    loadAU: sessionLoadAU(input.rpe, durationMin),
    updatedAt: now.toISOString(),
  };
}

export function confirmRpe(s: Session, rpe: number, now = new Date()): Session {
  return {
    ...s, rpe, rpeStatus: 'confirmed', rpeConfirmedAt: now.toISOString(),
    loadAU: sessionLoadAU(rpe, s.durationMin), updatedAt: now.toISOString(),
  };
}

/** Sessions whose provisional RPE is due for confirmation (≥ 20 min after the end). */
export function needsRpeConfirm(s: Session, now = new Date()): boolean {
  if (s.status !== 'finished' || s.rpeStatus !== 'provisional' || !s.end) return false;
  return now.getTime() - Date.parse(s.end) >= config.delayedRpeMinutes * 60_000;
}

/** Re-derives load if duration or RPE were edited later. */
export function withLoad(s: Session): Session {
  return { ...s, loadAU: sessionLoadAU(s.rpe, s.durationMin) };
}
