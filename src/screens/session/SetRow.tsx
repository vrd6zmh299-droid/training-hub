import { useEffect, useRef, useState } from 'react';
import { fieldsFor, formatSetValue, usesReps } from '../../domain/snc/measures';
import { effectiveSetRpe } from '../../domain/snc/rpe';
import { doneAsPlanned, editSetValue, missingPlannedValue, updateSet } from '../../domain/snc/session';
import type { Exercise, SetValue, StrengthSet } from '../../types';
import { Chips, RIR_OPTIONS, RPE_OPTIONS, Stepper } from '../../ui/widgets';
import { fmtNum } from '../../domain/snc/measures';

interface Props {
  ex: Exercise;
  sets: StrengthSet[];
  index: number;
  /** Next set to do: shown expanded-ish with the big button. */
  isNext: boolean;
  onChange: (sets: StrengthSet[]) => void;
}

/**
 * One set. Collapsed it's a single line plus a big "Done as planned"
 * button; tap the line to change numbers. Every change saves at once.
 */
export function SetRow({ ex, sets, index, isNext, onChange }: Props) {
  const set = sets[index];
  const [open, setOpen] = useState(false);
  const [showRpe, setShowRpe] = useState(false);
  const fields = fieldsFor(ex);
  const repsApply = usesReps(ex.measure);
  const rpe = effectiveSetRpe(set);
  const shown = set.actualValue ?? set.plannedValue;

  /** Edits always go to the actual value, starting from the plan. */
  const edit = (field: keyof SetValue, v: number) => onChange(editSetValue(sets, index, field, v));
  // Optional fields (interval surges) don't block "Done as planned".
  const needsInput = missingPlannedValue(fields.filter((f) => f.field !== 'surges').map((f) => f.field), set);

  const logIt = () => {
    if (!set.actualValue) {
      onChange(doneAsPlanned(sets, index));
    } else {
      onChange(updateSet(sets, index, {
        done: true, completedAt: new Date().toISOString(),
        successfulReps: repsApply ? (set.actualValue.reps ?? set.targetReps) : set.successfulReps,
      }));
    }
    setOpen(false);
  };

  const target = set.targetReps !== undefined && repsApply ? ` (target ${set.targetReps})` : '';

  return (
    <li className={`set ${set.done ? 'done' : ''} ${isNext ? 'next' : ''}`}>
      <div className="set-line">
        <button type="button" className="set-summary" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="set-num">{set.done ? '✓' : index + 1}</span>
          <span className="set-text">
            {formatSetValue(ex, shown)}
            {set.done && rpe !== undefined && <span className="muted"> · RPE {fmtNum(rpe)}</span>}
            {!set.done && <span className="muted small">{target}</span>}
          </span>
        </button>
        {!set.done && !open && (
          needsInput ? (
            <button type="button" className="btn done-btn" onClick={() => setOpen(true)}>
              Enter {fields.find((f) => set.plannedValue[f.field] === undefined)?.label.toLowerCase() ?? 'values'}
            </button>
          ) : (
            <button type="button" className={`btn ${isNext ? 'good' : ''} done-btn`} onClick={logIt}>
              {set.actualValue ? 'Log set' : 'Done as planned'}
            </button>
          )
        )}
      </div>

      {/* After logging, ask for RIR right there: one more tap. */}
      {set.done && set.rir === undefined && !open && (
        <Chips compact label="Reps in reserve?" options={RIR_OPTIONS} value={set.rir}
          onChange={(rir) => onChange(updateSet(sets, index, { rir }))} />
      )}

      {open && (
        <div className="set-edit stack">
          <div className="row wrap">
            {fields.filter((f) => f.field !== 'reps').map((f) => (
              <Stepper key={f.field} label={f.label} unit={f.unit} step={f.step} min={f.min}
                value={shown[f.field]} onChange={(v) => edit(f.field, v)} />
            ))}
            {repsApply && (
              <Stepper label={`Reps${set.targetReps !== undefined ? ` (target ${set.targetReps})` : ''}`} step={1} min={0}
                value={set.actualValue?.reps ?? set.successfulReps ?? set.plannedValue.reps} onChange={(v) => edit('reps', v)} />
            )}
          </div>
          {(ex.measure === 'time' || ex.measure === 'load_time') && (
            <Timer onStop={(s) => edit('seconds', s)} />
          )}
          <Chips compact label="Reps in reserve (5 = 5 or more)" options={RIR_OPTIONS} value={set.rir}
            onChange={(rir) => onChange(updateSet(sets, index, { rir }))} />
          <div className="row spread">
            <span className="muted">
              RPE {rpe !== undefined ? fmtNum(rpe) : '–'}{set.rpeOverridden ? ' (your override)' : set.rir !== undefined ? ' (10 − RIR)' : ''}
            </span>
            <button type="button" className="btn small ghost" onClick={() => setShowRpe(!showRpe)}>
              {showRpe ? 'Hide' : 'Override RPE'}
            </button>
          </div>
          {showRpe && (
            <>
              <Chips compact label="Set RPE" options={RPE_OPTIONS} value={set.rpe}
                onChange={(v) => onChange(updateSet(sets, index, { rpe: v, rpeOverridden: true }))} />
              {set.rpeOverridden && (
                <button type="button" className="btn small" onClick={() => onChange(updateSet(sets, index, { rpeOverridden: false }))}>
                  Use 10 − RIR again
                </button>
              )}
            </>
          )}
          <input className="textin" placeholder="Note (e.g. left knee twinge)" defaultValue={set.note ?? ''}
            onBlur={(e) => e.target.value !== (set.note ?? '') && onChange(updateSet(sets, index, { note: e.target.value || undefined }))} />
          <div className="row">
            {!set.done && <button type="button" className="btn primary grow" onClick={logIt}>Log set</button>}
            {set.done && (
              <button type="button" className="btn grow" onClick={() => { onChange(updateSet(sets, index, { done: false })); }}>
                Mark not done
              </button>
            )}
            <button type="button" className="btn" onClick={() => setOpen(false)}>Close</button>
          </div>
        </div>
      )}
      {set.note && !open && <p className="small muted set-note">“{set.note}”</p>}
    </li>
  );
}

/** Count-up stopwatch for timed holds. Stop fills in the seconds. */
function Timer({ onStop }: { onStop: (seconds: number) => void }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [, tick] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const elapsed = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
  if (startedAt === null) {
    return (
      <button type="button" className="btn block" onClick={() => {
        setStartedAt(Date.now());
        timer.current = window.setInterval(() => tick((n) => n + 1), 250);
      }}>⏱ Start timer</button>
    );
  }
  return (
    <button type="button" className="btn primary block timer" onClick={() => {
      clearInterval(timer.current);
      setStartedAt(null);
      onStop(elapsed);
    }}>■ Stop · {elapsed} s</button>
  );
}
