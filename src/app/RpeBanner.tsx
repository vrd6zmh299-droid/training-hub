import { useEffect, useState } from 'react';
import { confirmSessionRpe, provisionalRpeSessions } from '../data/snc';
import { needsRpeConfirm } from '../domain/snc/session';
import { formatDateTime } from '../lib/time';
import { useLive } from '../ui/hooks/useLive';
import { Chips, SESSION_RPE_OPTIONS } from '../ui/widgets';

/**
 * "Confirm session RPE" banner (BUILD_PROMPT §4.3). Shows for any finished
 * session whose provisional RPE is at least 20 minutes old. One tap confirms.
 */
export function RpeBanner() {
  const sessions = useLive(provisionalRpeSessions, []) ?? [];
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const due = sessions.filter((s) => needsRpeConfirm(s, now));
  if (due.length === 0) return null;
  const s = due[0];
  return (
    <section className="banner stack rpe-banner" aria-label="Confirm session RPE">
      <div>
        <strong>Confirm session RPE</strong>
        <p className="small muted">{s.title ?? 'Session'} · {formatDateTime(s.start)}. Now you've cooled down, how hard was it overall?</p>
      </div>
      <Chips compact label="Session RPE" options={SESSION_RPE_OPTIONS} value={undefined} onChange={(v) => confirmSessionRpe(s, v)} />
      {s.rpe !== undefined && (
        <button type="button" className="btn small" onClick={() => confirmSessionRpe(s, s.rpe!)}>Keep {s.rpe}</button>
      )}
      {due.length > 1 && <p className="small muted">{due.length - 1} more to confirm after this.</p>}
    </section>
  );
}
