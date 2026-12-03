import { useState } from 'react';
import type { Exercise } from '../../types';

/** Searchable exercise list. Matches names and aliases. */
export function ExercisePicker({ exercises, onPick }: { exercises: Exercise[]; onPick: (id: string) => void }) {
  const [q, setQ] = useState('');
  const [where, setWhere] = useState<'all' | 'gym' | 'home'>('all');
  const needle = q.trim().toLowerCase();
  const list = exercises
    .filter((e) => !e.archived)
    .filter((e) => where === 'all' || e.setting.includes(where))
    .filter((e) => !needle || e.name.toLowerCase().includes(needle) || e.aliases.some((a) => a.toLowerCase().includes(needle)))
    .sort((a, b) => Number(!!a.isTest) - Number(!!b.isTest) || a.name.localeCompare(b.name));
  return (
    <div className="stack">
      <input className="textin" type="search" placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" />
      <div className="segmented" role="radiogroup" aria-label="Where">
        {(['all', 'gym', 'home'] as const).map((w) => (
          <button key={w} type="button" role="radio" aria-checked={where === w} className={where === w ? 'active' : ''} onClick={() => setWhere(w)}>
            {w[0].toUpperCase() + w.slice(1)}
          </button>
        ))}
      </div>
      <ul className="list picker-list">
        {list.map((e) => (
          <li key={e.id} className="list-item">
            <button type="button" className="list-btn" onClick={() => onPick(e.id)}>
              <strong>{e.name}</strong>
              <span className="small muted"> · {e.pattern.replace('_', ' ')}{e.isTest ? ' · test' : ''}</span>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="muted">No match. Add new exercises from Plan → Exercise library.</li>}
      </ul>
    </div>
  );
}
