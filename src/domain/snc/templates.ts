/**
 * Seeded training blocks (BUILD_PROMPT §4.6).
 *
 * "default-12": the research doc's default 12-week block
 *   1–3 accumulation (3×5 @ 75→80%) · 4 deload · 5–7 intensification
 *   (4×3 @ ~85%) · 8 deload · 9–11 power/conversion (3×3 @ 70% fast) ·
 *   12 consolidate (or taper if competing).
 * "subelite-9": James's sub-elite 9-week mesocycle, three 3-week blocks,
 *   each rising for two weeks then one lighter week.
 *
 * Every week has two full-body strength sessions (A and B: hinge, squat,
 * press, pull, plus grip twice weekly), one conditioning session and an
 * optional home session for kettlebells, parallettes and mat drills.
 */
import type { Block, BlockPhase, PlannedExercise, PlannedSession, PlannedSet, SetValue, Week } from '../../types';
import { newRecord } from '../../db/records';

export interface WeekSpec {
  phase: BlockPhase;
  isDeload: boolean;
  /** %1RM for the main lifts this week. */
  intensityPct: number;
  /** Main-lift scheme. */
  sets: number;
  reps: number;
  bjjFocus: string;
  sncFocus: string;
  testing?: string;
}

export interface BlockTemplate {
  id: string;
  name: string;
  description: string;
  weeks: WeekSpec[];
}

const accum = (pct: number, testing?: string): WeekSpec => ({
  phase: 'accumulation', isDeload: false, intensityPct: pct, sets: 3, reps: 5,
  bjjFocus: 'One defensive position per week; survive-first positional rounds',
  sncFocus: `Strength accumulation 3×5 @ ${pct}%; MAS intervals 1:1`, testing,
});
const intens = (pct: number, testing?: string): WeekSpec => ({
  phase: 'intensification', isDeload: false, intensityPct: pct, sets: 4, reps: 3,
  bjjFocus: 'Same positions, now escape-to-guard; add one guard and one sweep',
  sncFocus: `Strength intensification 4×3 @ ${pct}%; BJJ-specific intervals`, testing,
});
const power = (testing?: string): WeekSpec => ({
  phase: 'power', isDeload: false, intensityPct: 70, sets: 3, reps: 3,
  bjjFocus: 'Chain: escape → guard → sweep; add one submission from a held position',
  sncFocus: 'Power/conversion 3×3 @ 70%, every rep as fast as possible; shorter, sharper conditioning', testing,
});
const deload = (from: WeekSpec, bjjFocus: string, testing?: string): WeekSpec => ({
  ...from, phase: 'deload', isDeload: true, bjjFocus,
  sncFocus: 'Deload: same weights, 40% fewer sets', testing,
});

const A1 = accum(75, 'Baseline: grip endurance, CMJ, 3RM (squat, bench, deadlift)');

export const BLOCK_TEMPLATES: BlockTemplate[] = [
  {
    id: 'default-12',
    name: 'Default 12-week block',
    description: 'Accumulate → deload → intensify → deload → power → consolidate. The research doc\'s default.',
    weeks: [
      A1, accum(77.5), accum(80),
      deload(accum(80), 'Review and low volume', 'Re-test grip endurance'),
      intens(82.5, 'Mid-block video comparison'), intens(85), intens(87.5),
      deload(intens(85), 'Review week: mini-tests from each position', 'Skill checks'),
      power(), power(), power('Live-round success rates for focus techniques'),
      {
        phase: 'consolidate', isDeload: false, intensityPct: 80, sets: 2, reps: 3,
        bjjFocus: 'Consolidate; competition simulation if relevant',
        sncFocus: 'Consolidate 2×3 @ 80% (taper 40–60% if competing)',
        testing: 'End-of-block re-test and video vs week 1',
      },
    ],
  },
  {
    id: 'subelite-9',
    name: 'Sub-elite 9-week block',
    description: 'Three 3-week blocks, each rising for two weeks then one lighter week.',
    weeks: [
      A1, accum(80),
      deload(accum(80), 'Review and low volume', 'Re-test grip endurance'),
      intens(85, 'Mid-block video comparison'), intens(87.5),
      deload(intens(85), 'Review week: mini-tests from each position', 'Skill checks'),
      power(), power('Live-round success rates for focus techniques'),
      { ...deload(power(), 'Consolidate; competition simulation if relevant', 'End-of-block re-test and video vs week 1'), phase: 'consolidate' },
    ],
  },
];

// ---------------------------------------------------------------------------
// Session layouts
// ---------------------------------------------------------------------------

function sets(n: number, target: SetValue, targetReps?: number): PlannedSet[] {
  return Array.from({ length: n }, () => ({ target: { ...target }, targetReps }));
}

function main(exerciseId: string, w: WeekSpec): PlannedExercise {
  const fast = w.phase === 'power' ? ' fast' : '';
  return {
    exerciseId,
    sets: sets(w.sets, { reps: w.reps }, w.reps),
    scheme: `${w.sets}×${w.reps} @ ${w.intensityPct}%${fast}`,
    intensityPct: w.intensityPct,
    cluster: w.phase === 'intensification' ? 'Optional cluster: 3 reps, 10 s rest, repeat' : undefined,
  };
}

function strengthA(w: WeekSpec): PlannedExercise[] {
  const out: PlannedExercise[] = [];
  if (w.phase === 'power') out.push({ exerciseId: 'box_jump', sets: sets(3, { cm: undefined }), scheme: '3 × 3 jumps, full rest' });
  out.push(main('back_squat', w), main('bench_press', w), main('pullup', w));
  out.push({ exerciseId: 'gi_hang', sets: sets(3, { seconds: 30 }), scheme: '3 × 30–60 s hold' });
  return out;
}

function strengthB(w: WeekSpec): PlannedExercise[] {
  const out: PlannedExercise[] = [];
  if (w.phase === 'power') out.push({ exerciseId: 'broad_jump', sets: sets(3, { cm: undefined }), scheme: '3 × 3 jumps, full rest' });
  out.push(main('trap_bar_deadlift', w), main('overhead_press', w), main('barbell_row', w));
  out.push({ exerciseId: 'farmers_carry', sets: sets(3, { m: 30 }), scheme: '3 × 30 m heavy' });
  return out;
}

function conditioning(w: WeekSpec): PlannedExercise[] {
  if (w.phase === 'accumulation' || (w.isDeload && w.intensityPct < 85)) {
    const n = w.isDeload ? 2 : 4;
    return [{ exerciseId: 'mas_intervals', sets: sets(n, { workSec: 45, restSec: 45, rounds: 6 }), scheme: `${n} sets × 6 × 45 s @100% / 45 s @75%, 3–5 min between` }];
  }
  const n = w.isDeload ? 2 : w.phase === 'power' ? 3 : 4;
  const work = w.phase === 'power' ? 150 : 117;
  return [{ exerciseId: 'bjj_intervals', sets: sets(n, { workSec: work, restSec: 20, rounds: 1, surges: 4 }), scheme: `${n} rounds × ${work} s work / 20 s rest, 4 surges of 3–5 s` }];
}

function home(w: WeekSpec): PlannedExercise[] {
  const n = w.isDeload ? 2 : 3;
  return [
    { exerciseId: 'goblet_squat', sets: sets(n, { reps: 8 }, 8), scheme: `${n}×8` },
    { exerciseId: 'kb_swing', sets: sets(n, { reps: 15 }, 15), scheme: `${n}×15` },
    { exerciseId: 'parallette_pushup', sets: sets(n, { reps: 12 }, 12), scheme: `${n}×12` },
    { exerciseId: 'kb_row', sets: sets(n, { reps: 10 }, 10), scheme: `${n}×10 each side` },
    { exerciseId: 'l_sit', sets: sets(n, { seconds: 15 }), scheme: `${n} × 15 s` },
    { exerciseId: 'technical_standup', sets: sets(2, { reps: 10 }, 10), scheme: '2×10 each side' },
    { exerciseId: 'shrimping', sets: sets(2, { reps: 10 }, 10), scheme: '2×10 each side' },
  ];
}

// ---------------------------------------------------------------------------
// Build a block
// ---------------------------------------------------------------------------

export interface BuiltBlock {
  block: Block;
  weeks: Week[];
  sessions: PlannedSession[];
}

/** Creates the block, its weeks and planned sessions, starting on `startDate` (ISO date). */
export function buildBlock(templateId: string, startDate: string, now = new Date()): BuiltBlock {
  const t = BLOCK_TEMPLATES.find((x) => x.id === templateId);
  if (!t) throw new Error(`Unknown block template "${templateId}"`);

  const block = newRecord<Block>({ name: t.name, templateId: t.id, startDate, weekCount: t.weeks.length, status: 'active' }, now);
  const weeks: Week[] = [];
  const sessions: PlannedSession[] = [];

  t.weeks.forEach((w, i) => {
    const week = newRecord<Week>({
      blockId: block.id, index: i + 1, phase: w.phase, isDeload: w.isDeload,
      volumeFactor: w.isDeload ? 0.6 : 1, bjjFocus: w.bjjFocus, sncFocus: w.sncFocus, testing: w.testing,
    }, now);
    weeks.push(week);
    const layout: [string, PlannedSession['kind'], PlannedSession['setting'], number, PlannedExercise[]][] = [
      ['Full body A', 'strength', 'gym', 2, strengthA(w)],
      ['Conditioning', 'conditioning', 'gym', 4, conditioning(w)],
      ['Full body B', 'strength', 'gym', 5, strengthB(w)],
      ['Home (optional)', 'strength', 'home', 7, home(w)],
    ];
    layout.forEach(([name, kind, setting, dayOfWeek, exercises], order) => {
      sessions.push(newRecord<PlannedSession>({ blockId: block.id, weekId: week.id, name, kind, setting, dayOfWeek, exercises, order }, now));
    });
  });

  return { block, weeks, sessions };
}

/** The Monday on or before an ISO date (blocks start on Mondays). */
export function mondayOf(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

/** Which week of the block (1-based) a date falls in, or null if outside it. */
export function weekIndexOn(block: Pick<Block, 'startDate' | 'weekCount'>, isoDate: string): number | null {
  const days = Math.floor((Date.parse(`${isoDate}T12:00:00Z`) - Date.parse(`${block.startDate}T12:00:00Z`)) / 86_400_000);
  if (days < 0) return null;
  const idx = Math.floor(days / 7) + 1;
  return idx <= block.weekCount ? idx : null;
}
