import { useState } from 'react';
import { saveLog, removeLog, historyFor } from '../../data/snc';
import { adjustSets } from '../../domain/snc/adjust';
import { best1RM } from '../../domain/snc/e1rm';
import { fmtNum, formatSetValue, primaryStep, primaryUnit } from '../../domain/snc/measures';
import { PROGRESSION_RULE_TEXT, suggestNext } from '../../domain/snc/progression';
import { EXERCISE_RPE_FORMULA } from '../../domain/snc/rpe';
import { exerciseRpeSuggestion } from '../../domain/snc/session';
import { formatDate } from '../../lib/time';
import type { Exercise, ExerciseLog, PlannedExercise, StrengthSet, Week } from '../../types';
import { useLive } from '../../ui/hooks/useLive';
import { Chips, Info, RPE_OPTIONS } from '../../ui/widgets';
import { SetRow } from './SetRow';

interface Props {
  log: ExerciseLog;
  ex: Exercise;
  planned?: PlannedExercise;
  week?: Week;
  sessionStart: string;
  readOnly?: boolean;
}

export function ExerciseCard({ log, ex, planned, week, sessionStart }: Props) {
  const history = useLive(() => historyFor(ex.id, sessionStart, 4, log.sessionId), [ex.id, sessionStart, log.sessionId]) ?? [];
  const [menu, setMenu] = useState(false);
  const [overriding, setOverriding] = useState(false);

  const save = (sets: StrengthSet[]) => saveLog({ ...log, sets });
  const suggestion = suggestNext(ex, history, planned, week);
  const last = history[0];
  const nextIndex = log.sets.findIndex((s) => !s.done);
  const step = primaryStep(ex);
  const unit = primaryUnit(ex);
  const rpeSuggestion = exerciseRpeSuggestion(log);
  const est = ex.measure === 'load_reps'
    ? best1RM(log.sets.filter((s) => s.done).map((s) => ({ kg: s.actualValue?.kg, reps: s.successfulReps, rir: s.rir })))
    : undefined;

  const bulk = (delta: number, scope: 'remaining' | 'all') => { save(adjustSets(ex, log.sets, delta, scope)); setMenu(false); };

  return (
    <article className="card exercise" aria-label={ex.name}>
      <header className="row spread">
        <div>
          <h2>{ex.name}</h2>
          <div className="row wrap">
            {planned?.scheme && <span className="pill">{planned.scheme}</span>}
            {ex.isTest && <span className="pill warn">Test</span>}
            {week?.isDeload && <span className="pill">Deload: fewer sets</span>}
          </div>
        </div>
        <button type="button" className="icon-btn" aria-label={`${ex.name} options`} aria-expanded={menu} onClick={() => setMenu(!menu)}>⋯</button>
      </header>

      {/* Suggested value sits above the inputs (BUILD_PROMPT §4.3). */}
      <p className="suggest">
        {suggestion.value !== undefined
          ? <>Suggested: <strong>{fmtNum(suggestion.value)} {unit === 'reps' ? 'reps' : unit}</strong></>
          : <>No suggestion yet</>}
        <Info label="Why this suggestion?">
          <p>{suggestion.reason}</p>
          <p className="small muted">The rule:</p>
          <ul className="small">{PROGRESSION_RULE_TEXT.map((t) => <li key={t}>{t}</li>)}</ul>
        </Info>
      </p>
      {last && (
        <p className="small muted">
          Last time ({formatDate(last.sessionStart)}): {last.sets.filter((s) => s.done).map((s) => formatSetValue(ex, s.actualValue)).join(', ')}
          {last.exerciseRpe !== undefined && ` · RPE ${fmtNum(last.exerciseRpe)}`}
        </p>
      )}
      {planned?.cluster && <p className="small muted">{planned.cluster}</p>}
      {ex.cues[0] && <p className="small cue">Cue: {ex.cues[0]}</p>}

      {menu && (
        <div className="bulk stack" role="group" aria-label="Adjust sets">
          <div className="row wrap">
            <button type="button" className="btn small" onClick={() => bulk(step, 'remaining')}>+{fmtNum(step)} {unit} to remaining sets</button>
            <button type="button" className="btn small" onClick={() => bulk(-step, 'remaining')}>−{fmtNum(step)} {unit} to remaining sets</button>
            <button type="button" className="btn small" onClick={() => bulk(step, 'all')}>+{fmtNum(step)} {unit} to all sets</button>
          </div>
          <div className="row wrap">
            <button type="button" className="btn small" onClick={() => {
              const lastSet = log.sets.at(-1);
              save([...log.sets, { plannedValue: { ...(lastSet?.actualValue ?? lastSet?.plannedValue ?? {}) }, targetReps: lastSet?.targetReps, rpeOverridden: false, done: false }]);
            }}>+ Add set</button>
            {log.sets.length > 0 && !log.sets.at(-1)!.done && (
              <button type="button" className="btn small" onClick={() => save(log.sets.slice(0, -1))}>− Remove last set</button>
            )}
            <button type="button" className="btn small danger" onClick={() => confirm(`Remove ${ex.name} from this session?`) && removeLog(log.id)}>Remove exercise</button>
          </div>
        </div>
      )}

      <ol className="sets">
        {log.sets.map((_, i) => (
          <SetRow key={i} ex={ex} sets={log.sets} index={i} isNext={i === nextIndex} onChange={save} />
        ))}
      </ol>

      {rpeSuggestion !== undefined && (
        <div className="exercise-rpe stack">
          {log.exerciseRpe !== undefined && !overriding ? (
            <div className="row spread">
              <span>Exercise RPE <strong>{fmtNum(log.exerciseRpe)}</strong>{log.exerciseRpeOverridden ? ' (your call)' : ''}</span>
              <button type="button" className="btn small ghost" onClick={() => setOverriding(true)}>Change</button>
            </div>
          ) : (
            <>
              <div className="row spread">
                <span>Suggested exercise RPE <strong>{fmtNum(rpeSuggestion)}</strong>
                  <Info><p>{EXERCISE_RPE_FORMULA}</p></Info>
                </span>
                <button type="button" className="btn good small" onClick={() => {
                  saveLog({ ...log, exerciseRpe: rpeSuggestion, exerciseRpeOverridden: false });
                  setOverriding(false);
                }}>✓ {fmtNum(rpeSuggestion)}</button>
              </div>
              <Chips compact label="Or pick your own" options={RPE_OPTIONS} value={log.exerciseRpeOverridden ? log.exerciseRpe : undefined}
                onChange={(v) => { saveLog({ ...log, exerciseRpe: v, exerciseRpeOverridden: v !== rpeSuggestion }); setOverriding(false); }} />
            </>
          )}
          {est !== undefined && <p className="small muted">Estimated 1RM today: {fmtNum(est)} kg (estimated, Epley with reps in reserve)</p>}
        </div>
      )}
    </article>
  );
}
