import { useEffect, useMemo, useState } from 'react';
import { go } from '../../app/routes';
import { db } from '../../db/db';
import { getSettings } from '../../db/settings';
import { addExerciseToSession, deleteSession, exerciseMap, finish, historyFor, logsOf, saveLog, saveSession } from '../../data/snc';
import { scheduleRpeReminder } from '../../app/notify';
import { adjustSetsByPercent } from '../../domain/snc/adjust';
import { primaryUnit } from '../../domain/snc/measures';
import { sessionParagraph } from '../../domain/snc/paragraph';
import { suggestNext } from '../../domain/snc/progression';
import { plannedFor } from '../../domain/snc/session';
import { formatDateTime, minutesBetween } from '../../lib/time';
import type { Exercise, ExerciseLog, Session } from '../../types';
import { kindFamily } from '../../types';
import { useLive } from '../../ui/hooks/useLive';
import { Chips, Sheet, Stepper } from '../../ui/widgets';
import { ExerciseCard } from './ExerciseCard';
import { ExercisePicker } from './ExercisePicker';
import { FinishSheet } from './FinishSheet';

export function SessionScreen({ id }: { id: string }) {
  // null = not found; undefined = still loading.
  const session = useLive(async () => (await db.sessions.get(id)) ?? null, [id]);
  const logs = useLive(() => logsOf(id), [id]);
  const exercises = useLive(() => exerciseMap(), []);
  const planned = useLive(async () => (session?.plannedSessionId ? db.plannedSessions.get(session.plannedSessionId) : undefined), [session?.plannedSessionId]);
  const week = useLive(async () => (session?.weekId ? db.weeks.get(session.weekId) : undefined), [session?.weekId]);
  const [picker, setPicker] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [pct, setPct] = useState(false);

  if (session === undefined || !logs || !exercises) return null;
  if (session === null) return <p className="muted">This session no longer exists.</p>;

  const finished = session.status === 'finished';
  // BJJ and striking sessions have no exercise list (their logging arrives in Phase 3).
  const isGym = kindFamily(session.kind) === 'snc' || logs.length > 0;
  return (
    <>
      <section className="card">
        <div className="row spread">
          <h2>{session.title ?? 'S&C session'}</h2>
          <span className={`pill ${finished ? 'good' : 'warn'}`}>{finished ? 'Finished' : 'In progress'}</span>
        </div>
        <p className="small muted">Started {formatDateTime(session.start)}{finished && ` · ${session.durationMin} min · RPE ${session.rpe ?? '–'}${session.rpeStatus === 'provisional' ? ' (to confirm)' : ''} · load ${session.loadAU ?? '–'}`}</p>
        {isGym && <SessionParagraph session={session} logs={logs} exercises={exercises} />}
        {session.source === 'notion' && <p className="small muted">Imported from Notion.</p>}
        {session.notes && <p style={{ whiteSpace: 'pre-line' }}>{session.notes}</p>}
        {!finished && logs.length > 0 && (
          <button type="button" className="btn small" onClick={() => setPct(true)}>± % to everything</button>
        )}
      </section>

      {logs.map((log) => {
        const ex = exercises.get(log.exerciseId);
        if (!ex) return null;
        return <ExerciseCard key={log.id} log={log} ex={ex} planned={plannedFor(planned, log.exerciseId)} week={week} sessionStart={session.start} />;
      })}

      {isGym && <button type="button" className="btn block" onClick={() => setPicker(true)}>+ Add exercise</button>}
      {!finished ? (
        <button type="button" className="btn primary block" onClick={() => setFinishing(true)}>Finish session</button>
      ) : (
        <button type="button" className="btn block" onClick={() => setFinishing(true)}>Edit end-of-session details</button>
      )}
      <button type="button" className="btn block danger ghost" onClick={async () => {
        if (confirm('Delete this whole session? This cannot be undone.')) { await deleteSession(session.id); go('log'); }
      }}>Delete session</button>

      <Sheet open={picker} title="Add exercise" onClose={() => setPicker(false)}>
        <ExercisePicker exercises={[...exercises.values()]} onPick={async (exId) => { await addExerciseToSession(session, exId); setPicker(false); }} />
      </Sheet>

      <Sheet open={finishing} title={finished ? 'Session details' : 'Finish session'} onClose={() => setFinishing(false)}>
        <FinishSheet session={session} defaultMinutes={finished ? session.durationMin : Math.max(1, minutesBetween(session.start, new Date()))}
          onSave={async (input) => {
            if (finished) {
              await saveSession({ ...session, ...input, durationMin: input.durationMin ?? session.durationMin });
            } else {
              const done = await finish(session, input);
              scheduleRpeReminder(done, (await getSettings()).notificationsOptIn);
            }
            setFinishing(false);
          }} />
      </Sheet>

      <Sheet open={pct} title="Adjust every remaining set" onClose={() => setPct(false)}>
        <PercentAdjust logs={logs} exercises={exercises} onDone={() => setPct(false)} />
      </Sheet>
    </>
  );
}

/** The paragraph at the top, with each exercise's suggested value. */
function SessionParagraph({ session, logs, exercises }: { session: Session; logs: ExerciseLog[]; exercises: Map<string, Exercise> }) {
  const [text, setText] = useState('');
  const key = logs.map((l) => l.exerciseId).join(',');
  const planned = useLive(async () => (session.plannedSessionId ? db.plannedSessions.get(session.plannedSessionId) : undefined), [session.plannedSessionId]);
  const week = useLive(async () => (session.weekId ? db.weeks.get(session.weekId) : undefined), [session.weekId]);
  useEffect(() => {
    let live = true;
    (async () => {
      const items = [];
      for (const l of logs) {
        const ex = exercises.get(l.exerciseId);
        if (!ex) continue;
        const pe = plannedFor(planned, ex.id);
        const s = suggestNext(ex, await historyFor(ex.id, session.start, 4, session.id), pe, week);
        items.push({ name: ex.name, scheme: pe?.scheme, value: s.value, unit: primaryUnit(ex) });
      }
      if (live) setText(sessionParagraph(session.title ?? 'S&C session', week, items));
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, planned?.id, week?.id]);
  return <p>{text}</p>;
}

function PercentAdjust({ logs, exercises, onDone }: { logs: ExerciseLog[]; exercises: Map<string, Exercise>; onDone: () => void }) {
  const [p, setP] = useState(5);
  const preview = useMemo(() => `${p > 0 ? '+' : ''}${p}%`, [p]);
  return (
    <div className="stack">
      <p className="muted small">Changes the main value (weight, time or distance) of every set you haven't done yet, rounded to each exercise's step.</p>
      <Chips label="Quick picks" options={[-10, -5, 5, 10].map((v) => ({ value: v, label: `${v > 0 ? '+' : ''}${v}%` }))} value={p} onChange={setP} />
      <Stepper label="Percent" unit="%" step={1} min={-50} max={50} value={p} onChange={setP} />
      <button type="button" className="btn primary block" onClick={async () => {
        for (const l of logs) {
          const ex = exercises.get(l.exerciseId);
          if (ex) await saveLog({ ...l, sets: adjustSetsByPercent(ex, l.sets, p) });
        }
        onDone();
      }}>Apply {preview} to everything</button>
    </div>
  );
}
