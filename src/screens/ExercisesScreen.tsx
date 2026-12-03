import { useState } from 'react';
import { createExercise, exerciseMap, saveExercise } from '../data/snc';
import { fieldsFor } from '../domain/snc/measures';
import type { BodyHalf, Exercise, Measure, MovementPattern } from '../types';
import { useLive } from '../ui/hooks/useLive';
import { Chips, Sheet } from '../ui/widgets';
import { ExercisePicker } from './session/ExercisePicker';

const MEASURES: [Measure, string][] = [
  ['load_reps', 'Weight × reps'], ['bodyweight_plus', 'Bodyweight ± kg × reps'], ['reps_only', 'Reps'],
  ['time', 'Time'], ['load_time', 'Weight × time'], ['distance', 'Distance'], ['height', 'Height'],
  ['load_distance', 'Weight × distance'], ['intervals', 'Intervals'],
];
const PATTERNS: MovementPattern[] = ['hinge', 'squat', 'horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull', 'carry', 'jump', 'grip', 'core', 'conditioning', 'mobility', 'mat_drill'];

export function ExercisesScreen() {
  const exercises = useLive(exerciseMap, []);
  const [editing, setEditing] = useState<Exercise | 'new' | null>(null);
  if (!exercises) return null;
  return (
    <>
      <button type="button" className="btn primary block" onClick={() => setEditing('new')}>+ New exercise</button>
      <section className="card">
        <p className="small muted">Tap an exercise to edit it.</p>
        <ExercisePicker exercises={[...exercises.values()]} onPick={(id) => setEditing(exercises.get(id)!)} />
      </section>
      <Sheet open={editing !== null} title={editing === 'new' ? 'New exercise' : 'Edit exercise'} onClose={() => setEditing(null)}>
        {editing && <ExerciseForm initial={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </>
  );
}

function ExerciseForm({ initial, onDone }: { initial?: Exercise; onDone: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [measure, setMeasure] = useState<Measure>(initial?.measure ?? 'load_reps');
  const [pattern, setPattern] = useState<MovementPattern>(initial?.pattern ?? 'squat');
  const [half, setHalf] = useState<BodyHalf>(initial?.bodyHalf ?? 'lower');
  const [step, setStep] = useState(initial?.loadStepKg ?? 2.5);
  const [cues, setCues] = useState((initial?.cues ?? []).join('\n'));
  const [aliases, setAliases] = useState((initial?.aliases ?? []).join(', '));
  const [media, setMedia] = useState(initial?.mediaUrl ?? '');
  const [home, setHome] = useState(initial?.setting.includes('home') ?? false);
  const hasLoad = fieldsFor({ measure, loadStepKg: step }).some((f) => f.field === 'kg');

  const save = async () => {
    const data = {
      name: name.trim(), measure, pattern, bodyHalf: half, loadStepKg: hasLoad ? step : 0,
      cues: cues.split('\n').map((c) => c.trim()).filter(Boolean).slice(0, 5),
      aliases: aliases.split(',').map((a) => a.trim()).filter(Boolean),
      mediaUrl: media.trim() || undefined,
      setting: (home ? ['home', 'gym'] : ['gym']) as Exercise['setting'],
      equipment: initial?.equipment ?? [],
    };
    if (initial) await saveExercise({ ...initial, ...data });
    else await createExercise(data);
    onDone();
  };

  return (
    <div className="stack">
      <input className="textin" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" />
      <label className="stack small">What do you record?
        <select className="textin" value={measure} onChange={(e) => setMeasure(e.target.value as Measure)}>
          {MEASURES.map(([m, l]) => <option key={m} value={m}>{l}</option>)}
        </select>
      </label>
      <label className="stack small">Movement pattern
        <select className="textin" value={pattern} onChange={(e) => setPattern(e.target.value as MovementPattern)}>
          {PATTERNS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
        </select>
      </label>
      <Chips label="Body (sets how much weight is added: upper +2.5 kg, lower +5 kg)" value={half}
        options={[{ value: 'upper', label: 'Upper' }, { value: 'lower', label: 'Lower' }, { value: 'full', label: 'Full' }]}
        onChange={(v) => setHalf(v as BodyHalf)} />
      {hasLoad && (
        <Chips label="Weight step (kg)" value={step} options={[1, 1.25, 2, 2.5, 4, 5].map((v) => ({ value: v, label: String(v) }))} onChange={setStep} />
      )}
      <label className="check"><input type="checkbox" checked={home} onChange={(e) => setHome(e.target.checked)} /> Can be done at home</label>
      <label className="stack small">Coaching cues (one per line, up to 5)
        <textarea className="textin" value={cues} onChange={(e) => setCues(e.target.value)} />
      </label>
      <input className="textin" placeholder="Other names (comma separated)" value={aliases} onChange={(e) => setAliases(e.target.value)} aria-label="Aliases" />
      <input className="textin" placeholder="Image or video link (optional)" value={media} onChange={(e) => setMedia(e.target.value)} aria-label="Media link" inputMode="url" />
      <button type="button" className="btn primary block" disabled={!name.trim()} onClick={save}>Save</button>
      {initial && (
        <button type="button" className="btn block ghost" onClick={async () => { await saveExercise({ ...initial, archived: !initial.archived }); onDone(); }}>
          {initial.archived ? 'Restore to the list' : 'Hide from the list'}
        </button>
      )}
    </div>
  );
}
