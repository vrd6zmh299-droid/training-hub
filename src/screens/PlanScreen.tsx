import { useState } from 'react';
import { go } from '../app/routes';
import { db } from '../db/db';
import { activeBlock, currentWeek, endBlock, exerciseMap, startBlock, weeksOf } from '../data/snc';
import { PROGRESSION_RULE_TEXT } from '../domain/snc/progression';
import { BLOCK_TEMPLATES, mondayOf } from '../domain/snc/templates';
import { formatDate, londonDate } from '../lib/time';
import type { PlannedSession } from '../types';
import { useLive } from '../ui/hooks/useLive';
import { Sheet } from '../ui/widgets';

export function PlanScreen() {
  const block = useLive(activeBlock, []);
  const weeks = useLive(async () => (block ? weeksOf(block.id) : []), [block?.id]) ?? [];
  const week = useLive(() => currentWeek(block), [block?.id]);
  const sessions = useLive(async () => (block ? db.plannedSessions.where('blockId').equals(block.id).toArray() : []), [block?.id]) ?? [];
  const exercises = useLive(exerciseMap, []);
  const [openWeek, setOpenWeek] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);

  return (
    <>
      {block ? (
        <section className="card">
          <h2>{block.name}</h2>
          <p className="small muted">Started {formatDate(block.startDate)} · {block.weekCount} weeks{week ? ` · now in week ${week.index}` : ''}</p>
          <ul className="list">
            {weeks.map((w) => {
              const isOpen = openWeek === w.id || (openWeek === null && w.id === week?.id);
              return (
                <li key={w.id} className="week">
                  <button type="button" className="list-btn week-head" aria-expanded={isOpen} onClick={() => setOpenWeek(isOpen ? '' : w.id)}>
                    <span><strong>Week {w.index}</strong> {w.id === week?.id && <span className="pill good">now</span>}</span>
                    <span className={`pill ${w.isDeload ? 'warn' : ''}`}>{w.phase}</span>
                  </button>
                  {isOpen && (
                    <div className="stack week-body">
                      <p className="small">{w.sncFocus}</p>
                      {w.bjjFocus && <p className="small muted">BJJ: {w.bjjFocus}</p>}
                      {w.testing && <p className="small muted">Testing: {w.testing}</p>}
                      {sessions.filter((s) => s.weekId === w.id).sort((a, b) => a.order - b.order).map((s) => (
                        <PlannedSummary key={s.id} s={s} names={exercises} />
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <button type="button" className="btn block danger ghost" onClick={() => confirm('End this block early?') && endBlock(block)}>End this block</button>
        </section>
      ) : (
        <section className="card">
          <h2>No active block</h2>
          <p className="muted">A block plans your S&C week by week and suggests weights as you go.</p>
        </section>
      )}

      <button type="button" className="btn primary block" onClick={() => setChoosing(true)}>{block ? 'Start a new block' : 'Choose a block'}</button>
      <button type="button" className="btn block" onClick={() => go('exercises')}>Exercise library</button>

      <section className="card">
        <h2>How weights are suggested</h2>
        <ul className="small">{PROGRESSION_RULE_TEXT.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="small muted">Estimated 1RM uses Epley with reps in reserve added to reps done. It's only used for trends and %1RM suggestions.</p>
      </section>

      <Sheet open={choosing} title="Choose a block" onClose={() => setChoosing(false)}>
        <ChooseBlock onDone={() => setChoosing(false)} replacing={!!block} />
      </Sheet>
    </>
  );
}

function PlannedSummary({ s, names }: { s: PlannedSession; names?: Map<string, { name: string }> }) {
  return (
    <div className="planned">
      <strong className="small">{s.name}</strong>
      <ul className="small muted">
        {s.exercises.map((e, i) => <li key={i}>{names?.get(e.exerciseId)?.name ?? e.exerciseId}{e.scheme ? ` — ${e.scheme}` : ''}</li>)}
      </ul>
    </div>
  );
}

function ChooseBlock({ onDone, replacing }: { onDone: () => void; replacing: boolean }) {
  const thisMonday = mondayOf(londonDate());
  const d = new Date(`${thisMonday}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7);
  const nextMonday = d.toISOString().slice(0, 10);
  const [template, setTemplate] = useState(BLOCK_TEMPLATES[0].id);
  const [start, setStart] = useState(thisMonday);
  return (
    <div className="stack">
      {BLOCK_TEMPLATES.map((t) => (
        <button key={t.id} type="button" className={`card choice ${template === t.id ? 'active' : ''}`} aria-pressed={template === t.id} onClick={() => setTemplate(t.id)}>
          <strong>{t.name}</strong>
          <p className="small muted">{t.description}</p>
        </button>
      ))}
      <div className="segmented" role="radiogroup" aria-label="Start date">
        <button type="button" role="radio" aria-checked={start === thisMonday} className={start === thisMonday ? 'active' : ''} onClick={() => setStart(thisMonday)}>This week ({formatDate(thisMonday)})</button>
        <button type="button" role="radio" aria-checked={start === nextMonday} className={start === nextMonday ? 'active' : ''} onClick={() => setStart(nextMonday)}>Next week ({formatDate(nextMonday)})</button>
      </div>
      {replacing && <p className="small muted">Your current block will be marked as completed. Logged sessions are kept.</p>}
      <button type="button" className="btn primary block" onClick={async () => { await startBlock(template, start); onDone(); }}>Start block</button>
    </div>
  );
}
