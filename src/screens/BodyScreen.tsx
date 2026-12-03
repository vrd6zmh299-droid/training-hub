import { config } from '../config';
import { db } from '../db/db';
import { historyFor } from '../data/snc';
import { best1RM } from '../domain/snc/e1rm';
import { fmtNum } from '../domain/snc/measures';
import { formatDate } from '../lib/time';
import type { Exercise, ExerciseLog, PhysicalTestKey } from '../types';
import { useLive } from '../ui/hooks/useLive';
import { Placeholder } from '../ui/Placeholder';

/** The best result in a logged test, in the test's unit. */
function testResult(ex: Exercise, log: ExerciseLog): number | undefined {
  const done = log.sets.filter((s) => s.done && s.actualValue);
  if (!done.length) return undefined;
  switch (ex.measure) {
    case 'time': return Math.max(...done.map((s) => s.actualValue!.seconds ?? 0));
    case 'reps_only': return Math.max(...done.map((s) => s.actualValue!.reps ?? s.successfulReps ?? 0));
    case 'height': return Math.max(...done.map((s) => s.actualValue!.cm ?? 0));
    case 'load_reps': return best1RM(done.map((s) => ({ kg: s.actualValue!.kg, reps: s.successfulReps ?? s.actualValue!.reps, rir: s.rir })));
    default: return undefined;
  }
}

export function BodyScreen() {
  const tests = useLive(() => db.exercises.filter((e) => !!e.isTest).toArray(), []) ?? [];
  return (
    <>
      <section className="card">
        <h2>Physical tests</h2>
        <p className="small muted">Log these like any exercise (add them to a session). Your own trend comes first; the research ranges are just for context.</p>
        <ul className="list">{tests.map((t) => <TestRow key={t.id} ex={t} />)}</ul>
      </section>
      <Placeholder title="Injuries, load and recovery" phase={3} />
    </>
  );
}

function TestRow({ ex }: { ex: Exercise }) {
  const history = useLive(() => historyFor(ex.id, '9999', 6), [ex.id]) ?? [];
  const results = history.map((h) => ({ at: h.sessionStart, v: testResult(ex, h) })).filter((r) => r.v !== undefined);
  const norm = ex.testKey ? config.testNorms[ex.testKey as PhysicalTestKey] : undefined;
  const unit = ex.measure === 'time' ? 's' : ex.measure === 'height' ? 'cm' : ex.measure === 'load_reps' ? 'kg' : 'reps';
  const [latest, prev] = results;
  return (
    <li className="list-item stack" style={{ alignItems: 'stretch' }}>
      <strong>{ex.name.replace('Test: ', '')}</strong>
      {latest ? (
        <span>
          {fmtNum(latest.v!)} {unit}{ex.measure === 'load_reps' ? ' (estimated 1RM)' : ''} on {formatDate(latest.at)}
          {prev && <span className="muted"> · previous {fmtNum(prev.v!)} {unit} ({latest.v! >= prev.v! ? '+' : ''}{fmtNum(latest.v! - prev.v!)})</span>}
        </span>
      ) : <span className="muted">Not tested yet</span>}
      {norm && (
        <span className="small muted">
          Research ranges: {norm.beginner ? `beginner ${norm.beginner[0]}–${norm.beginner[1]} ${norm.unit}, ` : ''}elite {norm.elite[0]}–{norm.elite[1]} {norm.unit}
        </span>
      )}
    </li>
  );
}
