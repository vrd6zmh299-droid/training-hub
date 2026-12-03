import { useState } from 'react';
import { go } from '../app/routes';
import { db } from '../db/db';
import { exerciseMap } from '../data/snc';
import { FAMILY_LABEL, liftSeries, repsSeries, sum, trainedExercises, weeklyTotals, type ProgressFamily, type WeekTotals } from '../domain/progress';
import { fmtNum, formatSetValue } from '../domain/snc/measures';
import { suggestNext } from '../domain/snc/progression';
import { formatDate, londonDate } from '../lib/time';
import type { Exercise, ExerciseLog, Session } from '../types';
import { BJJ_KINDS, STRIKING_KINDS } from '../types';
import { LineChart, StackedBars, type StackSeries } from '../ui/charts';
import { useLive } from '../ui/hooks/useLive';
import { Chips } from '../ui/widgets';

const SERIES: StackSeries[] = [
  { key: 'snc', label: FAMILY_LABEL.snc, color: 'var(--series-1)' },
  { key: 'bjj', label: FAMILY_LABEL.bjj, color: 'var(--series-2)' },
  { key: 'striking', label: FAMILY_LABEL.striking, color: 'var(--series-3)' },
  { key: 'other', label: FAMILY_LABEL.other, color: 'var(--series-4)' },
];

export function ProgressScreen() {
  const sessions = useLive(() => db.sessions.where('status').equals('finished').toArray(), []);
  const logs = useLive(() => db.exerciseLogs.toArray(), []);
  const exercises = useLive(exerciseMap, []);
  if (!sessions || !logs || !exercises) return null;

  if (!sessions.length) {
    return (
      <section className="card">
        <h2>Nothing to show yet</h2>
        <p className="muted">Log a session, or bring in your Notion history from Settings → Import from Notion.</p>
        <button type="button" className="btn primary block" onClick={() => go('settings')}>Open Settings</button>
      </section>
    );
  }

  // Only logs from finished sessions count as history.
  const finishedIds = new Set(sessions.map((s) => s.id));
  const history = logs.filter((l) => finishedIds.has(l.sessionId));
  return (
    <>
      <ThisWeek sessions={sessions} />
      <NextTargets logs={history} exercises={exercises} />
      <LiftProgress logs={history} exercises={exercises} />
      <WeeklyTraining sessions={sessions} />
      <MatNotes sessions={sessions} />
    </>
  );
}

function ThisWeek({ sessions }: { sessions: Session[] }) {
  const [last, now] = weeklyTotals(sessions, 2, londonDate());
  const cell = (label: string, v: number, prev: number) => (
    <div className="stat">
      <span className="small muted">{label}</span>
      <strong>{fmtNum(v)}</strong>
      <span className="small muted">last week {fmtNum(prev)}</span>
    </div>
  );
  return (
    <section className="card">
      <h2>This week</h2>
      <div className="stat-row">
        {cell('Sessions', sum(now.sessions), sum(last.sessions))}
        {cell('Minutes', sum(now.minutes), sum(last.minutes))}
        {cell('Load', sum(now.load), sum(last.load))}
      </div>
      {now.missingLoad > 0 && <p className="small muted">{now.missingLoad} session{now.missingLoad > 1 ? 's' : ''} this week had no RPE or duration, so they add no load.</p>}
    </section>
  );
}

function historyOf(logs: ExerciseLog[], id: string): ExerciseLog[] {
  return logs.filter((l) => l.exerciseId === id).sort((a, b) => b.sessionStart.localeCompare(a.sessionStart));
}

function NextTargets({ logs, exercises }: { logs: ExerciseLog[]; exercises: Map<string, Exercise> }) {
  const list = trainedExercises(logs, exercises).filter((e) => e.measure === 'load_reps' || e.measure === 'bodyweight_plus');
  if (!list.length) return null;
  return (
    <section className="card">
      <h2>Next time in the gym</h2>
      <p className="small muted">From your last session of each lift. Tap one to see why.</p>
      <ul className="list">
        {list.map((ex) => {
          const h = historyOf(logs, ex.id);
          const last = h[0];
          const top = last.sets.filter((s) => s.done && s.actualValue).reduce((a, b) => ((b.actualValue!.kg ?? 0) >= (a.actualValue!.kg ?? 0) ? b : a));
          const s = suggestNext(ex, h);
          const up = s.rule === 'increase';
          const next = ex.measure === 'bodyweight_plus' && s.value === 0 ? (up ? '+1 rep' : 'same reps') : s.value !== undefined ? `${fmtNum(s.value)} kg` : '—';
          return (
            <li key={ex.id} className="list-item">
              <details className="why" style={{ width: '100%' }}>
                <summary className="target-row">
                  <span>
                    <strong>{ex.name}</strong>
                    <div className="small muted">Last ({formatDate(last.sessionStart)}): {formatSetValue(ex, top.actualValue)}{last.exerciseRpe !== undefined ? ` · RPE ${fmtNum(last.exerciseRpe)}` : ''}</div>
                  </span>
                  <span className={`target-next ${up ? 'up' : ''}`}>{up ? '↑ ' : s.rule === 'decrease' ? '↓ ' : '= '}{next}</span>
                </summary>
                <p className="small muted">{s.reason}</p>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function LiftProgress({ logs, exercises }: { logs: ExerciseLog[]; exercises: Map<string, Exercise> }) {
  const options = trainedExercises(logs, exercises).filter((e) => e.measure === 'load_reps' || e.measure === 'bodyweight_plus');
  const [picked, setPicked] = useState<string | undefined>();
  const [metric, setMetric] = useState<'top' | 'e1rm'>('top');
  if (!options.length) return null;
  const ex = options.find((o) => o.id === picked) ?? options[0];
  const exLogs = historyOf(logs, ex.id);
  const bodyweight = ex.measure === 'bodyweight_plus' && exLogs.every((l) => l.sets.every((s) => !s.actualValue?.kg));

  let chart;
  let rows: { date: string; sets: string; rpe?: number }[];
  if (bodyweight) {
    const pts = repsSeries(exLogs);
    chart = <LineChart label={`${ex.name} best set`} unit="reps" points={pts.map((p) => ({ date: p.date, value: p.reps, detail: `Sets: ${p.sets.join(', ')} reps` }))} />;
    rows = pts.map((p) => ({ date: p.date, sets: p.sets.join(', ') + ' reps' }));
  } else {
    const pts = liftSeries(exLogs);
    const useE = metric === 'e1rm';
    chart = (
      <LineChart label={`${ex.name} ${useE ? 'estimated 1RM' : 'top set'}`} unit="kg"
        points={pts.filter((p) => !useE || p.e1rm).map((p) => ({
          date: p.date, value: useE ? Math.round(p.e1rm! * 2) / 2 : p.topKg,
          detail: useE ? `From ${fmtNum(p.topKg)} kg × ${p.topReps} (Epley)` : `Top set × ${p.topReps}${p.exerciseRpe !== undefined ? ` · RPE ${fmtNum(p.exerciseRpe)}` : ''}`,
        }))} />
    );
    rows = pts.map((p) => ({ date: p.date, sets: p.sets.map((s) => `${fmtNum(s.kg)}×${s.reps}`).join(', '), rpe: p.exerciseRpe }));
  }

  return (
    <section className="card">
      <h2>Lift progress</h2>
      <Chips label="Exercise" value={ex.id} onChange={setPicked} options={options.map((o) => ({ value: o.id, label: o.name }))} />
      {!bodyweight && (
        <Chips label="Show" value={metric} onChange={setMetric}
          options={[{ value: 'top', label: 'Top set (kg)' }, { value: 'e1rm', label: 'Estimated 1RM' }]} />
      )}
      {chart}
      {metric === 'e1rm' && !bodyweight && <p className="small muted">Estimated from your sets with the Epley formula. A guide for trends, not a max to test.</p>}
      <details>
        <summary className="small muted">Show as a table</summary>
        <table className="mini">
          <thead><tr><th>Date</th><th>Sets</th><th>RPE</th></tr></thead>
          <tbody>
            {[...rows].reverse().map((r, i) => (
              <tr key={i}><td>{formatDate(r.date)}</td><td>{r.sets}</td><td>{r.rpe !== undefined ? fmtNum(r.rpe) : '–'}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function WeeklyTraining({ sessions }: { sessions: Session[] }) {
  const [metric, setMetric] = useState<'load' | 'minutes' | 'sessions'>('load');
  const weeks = weeklyTotals(sessions, 8, londonDate());
  const used = SERIES.filter((s) => weeks.some((w) => w.sessions[s.key as ProgressFamily] > 0));
  const unit = metric === 'load' ? 'load' : metric === 'minutes' ? 'min' : 'sessions';
  const valuesOf = (w: WeekTotals) => w[metric];
  return (
    <section className="card">
      <h2>Weekly training</h2>
      <Chips label="Show" value={metric} onChange={setMetric}
        options={[{ value: 'load', label: 'Load' }, { value: 'minutes', label: 'Minutes' }, { value: 'sessions', label: 'Sessions' }]} />
      <StackedBars unit={unit} series={used.length ? used : SERIES.slice(0, 1)}
        bars={weeks.map((w) => ({
          label: `${w.monday.slice(8, 10)}/${w.monday.slice(5, 7)}`,
          title: `Week of ${formatDate(w.monday)}`,
          values: valuesOf(w),
          note: metric === 'load' && w.missingLoad && sum(w.load) > 0 ? `${w.missingLoad} with no RPE or duration` : undefined,
          emptyText: sum(w.sessions) ? `${sum(w.sessions)} session${sum(w.sessions) > 1 ? 's' : ''}, but no RPE or duration recorded` : undefined,
        }))} />
      <p className="small muted">Load = session RPE × minutes. Bars are labelled by the Monday of each week.</p>
      <details>
        <summary className="small muted">Show as a table</summary>
        <table className="mini">
          <thead><tr><th>Week of</th>{used.map((s) => <th key={s.key}>{s.label}</th>)}<th>Total</th></tr></thead>
          <tbody>
            {[...weeks].reverse().map((w) => (
              <tr key={w.monday}>
                <td>{formatDate(w.monday)}</td>
                {used.map((s) => <td key={s.key}>{fmtNum(valuesOf(w)[s.key as ProgressFamily])}</td>)}
                <td>{fmtNum(sum(valuesOf(w)))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function MatNotes({ sessions }: { sessions: Session[] }) {
  const mat = sessions
    .filter((s) => (BJJ_KINDS.includes(s.kind) || STRIKING_KINDS.includes(s.kind)) && s.notes?.trim())
    .sort((a, b) => b.start.localeCompare(a.start))
    .slice(0, 5);
  if (!mat.length) return null;
  return (
    <section className="card">
      <h2>Recent mat notes</h2>
      <ul className="list">
        {mat.map((s) => (
          <li key={s.id} className="list-item">
            <button type="button" className="list-btn" onClick={() => go('session', s.id)}>
              <strong>{s.title}</strong> <span className="small muted">{formatDate(s.start)}</span>
              <div className="small" style={{ whiteSpace: 'pre-line' }}>{s.notes!.split('\n').filter((l) => !l.startsWith('(Notion')).join('\n')}</div>
            </button>
          </li>
        ))}
      </ul>
      <p className="small muted">Skill map and the four progress axes arrive in Phases 3 and 6.</p>
    </section>
  );
}
