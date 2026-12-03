import { go } from '../app/routes';
import { activeBlock, currentWeek, inProgressSessions, plannedSessionsFor, sessionsForWeek, startAdhocSession, startPlannedSession } from '../data/snc';
import { formatDate, formatTime, londonDate } from '../lib/time';
import { useLive } from '../ui/hooks/useLive';

const DAY = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function TodayScreen() {
  const inProgress = useLive(inProgressSessions, []) ?? [];
  const block = useLive(activeBlock, []);
  const week = useLive(() => currentWeek(block), [block?.id]);
  const planned = useLive(async () => (week ? plannedSessionsFor(week.id) : []), [week?.id]) ?? [];
  const done = useLive(async () => (week ? sessionsForWeek(week.id) : []), [week?.id]) ?? [];
  const doneIds = new Set(done.map((s) => s.plannedSessionId));
  const next = planned.find((p) => !doneIds.has(p.id));

  const start = async (plannedId: string) => go('session', (await startPlannedSession(plannedId)).id);
  const quick = async () => go('session', (await startAdhocSession()).id);

  return (
    <>
      <p className="muted">{formatDate(new Date())}</p>

      {inProgress.map((s) => (
        <button key={s.id} type="button" className="btn primary block" onClick={() => go('session', s.id)}>
          Resume {s.title ?? 'session'} (started {formatTime(s.start)})
        </button>
      ))}

      {block && week && (
        <section className="card">
          <div className="row spread">
            <h2>Week {week.index} of {block.weekCount}</h2>
            <span className="pill">{week.phase}</span>
          </div>
          <p className="small muted">{week.sncFocus}</p>
          {week.testing && <p className="small">Testing: {week.testing}</p>}
          {next && inProgress.length === 0 && (
            <button type="button" className="btn primary block" onClick={() => start(next.id)}>Start {next.name}</button>
          )}
          <ul className="list">
            {planned.map((p) => (
              <li key={p.id} className="list-item">
                <span>{doneIds.has(p.id) ? '✓ ' : ''}{p.name} <span className="small muted">{p.dayOfWeek ? DAY[p.dayOfWeek] : ''}</span></span>
                {!doneIds.has(p.id) && <button type="button" className="btn small" onClick={() => start(p.id)}>Start</button>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {block && !week && (
        <section className="card">
          <h2>{block.name}</h2>
          <p className="muted">
            {block.startDate > londonDate() ? `Starts ${formatDate(block.startDate)}.` : 'This block has finished. Pick the next one on the Plan tab.'}
          </p>
        </section>
      )}

      {!block && (
        <section className="card">
          <h2>No training block yet</h2>
          <p className="muted">Choose a 12-week or 9-week block on the Plan tab, or just log a session.</p>
          <button type="button" className="btn primary block" onClick={() => go('plan')}>Choose a block</button>
        </section>
      )}

      <button type="button" className="btn block" onClick={quick}>Quick S&C session (no plan)</button>
      <p className="small muted">BJJ and striking logging arrives in Phase 3.</p>
    </>
  );
}
