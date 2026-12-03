import { go } from '../app/routes';
import { recentSessions, startAdhocSession } from '../data/snc';
import { formatDateTime } from '../lib/time';
import { useLive } from '../ui/hooks/useLive';
import { Placeholder } from '../ui/Placeholder';

export function LogScreen() {
  const sessions = useLive(() => recentSessions(30), []) ?? [];
  return (
    <>
      <button type="button" className="btn primary block" onClick={async () => go('session', (await startAdhocSession()).id)}>
        + New S&C session
      </button>
      <p className="small muted">To log a planned session, start it from Today.</p>

      <section className="card">
        <h2>Recent sessions</h2>
        {sessions.length === 0 && <p className="muted">Nothing logged yet.</p>}
        <ul className="list">
          {sessions.map((s) => (
            <li key={s.id} className="list-item">
              <button type="button" className="list-btn" onClick={() => go('session', s.id)}>
                <strong>{s.title ?? s.kind}</strong>
                <div className="small muted">
                  {formatDateTime(s.start)}
                  {s.status === 'in_progress' ? ' · in progress' : ` · ${s.durationMin ? `${s.durationMin} min` : 'no duration'} · RPE ${s.rpe ?? '–'}${s.rpeStatus === 'provisional' ? '*' : ''} · load ${s.loadAU ?? '–'}`}
                </div>
              </button>
            </li>
          ))}
        </ul>
        {sessions.some((s) => s.rpeStatus === 'provisional') && <p className="small muted">* RPE still to be confirmed.</p>}
      </section>

      <Placeholder title="BJJ / striking" phase={3}><p>20-second session shell and one-tap round buttons.</p></Placeholder>
    </>
  );
}
