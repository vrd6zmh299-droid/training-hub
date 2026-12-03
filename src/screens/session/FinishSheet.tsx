import { useState } from 'react';
import { REGION_LABELS, SIDED } from '../../domain/body';
import type { FinishInput } from '../../domain/snc/session';
import type { BodyRegion, Niggle, Session } from '../../types';
import { Chips, ONE_TO_FIVE, SESSION_RPE_OPTIONS, Stepper } from '../../ui/widgets';

/** End-of-session fields, entered once (BUILD_PROMPT §4.3). */
export function FinishSheet({ session, defaultMinutes, onSave }: { session: Session; defaultMinutes: number; onSave: (i: FinishInput) => void }) {
  const [rpe, setRpe] = useState<number | undefined>(session.rpe);
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [soreness, setSoreness] = useState(session.soreness);
  const [sleep, setSleep] = useState(session.sleepQuality);
  const [niggles, setNiggles] = useState<Niggle[]>(session.niggles ?? []);
  const [notes, setNotes] = useState(session.notes ?? '');

  const toggle = (region: BodyRegion) =>
    setNiggles((n) => (n.some((x) => x.region === region) ? n.filter((x) => x.region !== region) : [...n, { region }]));
  const patch = (region: BodyRegion, p: Partial<Niggle>) =>
    setNiggles((n) => n.map((x) => (x.region === region ? { ...x, ...p } : x)));

  return (
    <div className="stack">
      <Chips label="Session RPE (how hard was the whole session?)" options={SESSION_RPE_OPTIONS} value={rpe} onChange={setRpe} compact />
      <p className="small muted">
        {session.rpeStatus === 'confirmed'
          ? 'Confirmed.'
          : 'This is provisional. Session RPE is most accurate 20–30 minutes after you finish, so the app will ask you to confirm it then.'}
      </p>
      <Stepper label="Time in gym" unit="min" step={5} min={1} value={minutes} onChange={setMinutes} />
      <Chips label="Soreness (1 = none, 5 = very sore)" options={ONE_TO_FIVE} value={soreness} onChange={(v) => setSoreness(v as Session['soreness'])} compact />
      <Chips label="Last night's sleep quality (optional, 1 = poor, 5 = great)" options={ONE_TO_FIVE} value={sleep} onChange={(v) => setSleep(v as Session['sleepQuality'])} compact />

      <div className="chips-wrap">
        <span className="stepper-label">Niggles (tap any that bother you)</span>
        <div className="chips">
          {REGION_LABELS.map(([r, label]) => (
            <button key={r} type="button" aria-pressed={niggles.some((n) => n.region === r)}
              className={`chip ${niggles.some((n) => n.region === r) ? 'active' : ''}`} onClick={() => toggle(r)}>{label}</button>
          ))}
        </div>
      </div>
      {niggles.map((n) => (
        <div key={n.region} className="stack niggle">
          {SIDED.includes(n.region) && (
            <Chips compact label={REGION_LABELS.find(([r]) => r === n.region)![1]} value={n.side}
              options={[{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }, { value: 'central', label: 'Both' }]}
              onChange={(side) => patch(n.region, { side: side as Niggle['side'] })} />
          )}
          <input className="textin" placeholder={`What's up with it? (${REGION_LABELS.find(([r]) => r === n.region)![1]})`}
            value={n.note ?? ''} onChange={(e) => patch(n.region, { note: e.target.value || undefined })} />
        </div>
      ))}
      <textarea className="textin" placeholder="Session notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <button type="button" className="btn primary block" disabled={rpe === undefined}
        onClick={() => onSave({ rpe: rpe!, durationMin: minutes, soreness, sleepQuality: sleep, niggles, notes: notes || undefined })}>
        {rpe === undefined ? 'Pick a session RPE' : 'Save'}
      </button>
    </div>
  );
}
