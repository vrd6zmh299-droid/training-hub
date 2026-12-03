/**
 * Turns Oscar's Notion "Training Log" export (CSV) into Training Hub
 * sessions and exercise logs. Pure functions only: the database writes
 * live in src/data/notionImport.ts.
 *
 * Column names are matched loosely ("Duration (min)", "Duration", "duration"
 * all work), so small edits to the Notion database don't break the import.
 */
import type { Discipline, Exercise, SessionKind, SetValue, StrikingLog } from '../../types';
import { parseLifts, type ParsedLift } from './lifts';

export interface NotionRowDraft {
  /** Stable id from date + title, so re-importing updates instead of duplicating. */
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM, London time
  kind: SessionKind;
  discipline?: Discipline;
  durationMin?: number;
  rpe?: number;
  sleep?: number;
  soreness?: number;
  striking?: StrikingLog;
  notes: string;
  lifts: ParsedLift[];
  warnings: string[];
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Notion writes dates in whatever format the user picked, e.g.
 * "October 26, 2026", "26 October 2026", "26/10/2026", "2026/10/26",
 * "2026-10-26", optionally with a time ("4:00 PM", "16:00") or a range ("→").
 * Slash dates are read the UK way (day first).
 */
export function parseNotionDate(input: string): { date: string; time?: string } | null {
  const s = input.split('→')[0].trim();
  if (!s) return null;
  let y: number | undefined, mo: number | undefined, d: number | undefined;
  let m: RegExpExecArray | null;
  if ((m = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s))) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s))) [d, mo, y] = [+m[1], +m[2], +m[3]];
  else if ((m = /([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(s))) [mo, d, y] = [MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, +m[2], +m[3]];
  else if ((m = /(\d{1,2})\s+([A-Za-z]{3,})\.?,?\s+(\d{4})/.exec(s))) [d, mo, y] = [+m[1], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[3]];
  if (!y || !mo || !d || mo < 1 || mo > 12 || d > 31) return null;
  const date = `${y}-${pad(mo)}-${pad(d)}`;
  const t = /(\d{1,2}):(\d{2})\s*(am|pm)?/i.exec(s.replace(/^\d{4}-\d{2}-\d{2}T?/, (x) => x.replace('T', ' ')));
  let time: string | undefined;
  if (t) {
    let h = +t[1];
    if (t[3]?.toLowerCase() === 'pm' && h < 12) h += 12;
    if (t[3]?.toLowerCase() === 'am' && h === 12) h = 0;
    time = `${pad(h)}:${t[2]}`;
  }
  return { date, time };
}

/** Looks up a column by any of several names, ignoring case and punctuation. */
function col(row: Record<string, string>, ...names: string[]): string {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const keys = Object.keys(row);
  for (const n of names) {
    const k = keys.find((key) => norm(key) === norm(n));
    if (k && row[k] !== undefined && row[k] !== '') return row[k];
  }
  return '';
}

function num(s: string): number | undefined {
  const m = /-?\d+(?:\.\d+)?/.exec(s.replace(',', '.'));
  return m ? Number(m[0]) : undefined;
}

function slug(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}

const EMPTY = /^(none|nothing( to report)?|n\/a|-|no)\.?$/i;

export function kindFromType(type: string, hasLifts: boolean): { kind: SessionKind; discipline?: Discipline } {
  const t = type.toLowerCase().replace(/[^a-z]/g, '');
  if (t === 'nogi') return { kind: 'bjj_technique', discipline: 'nogi' };
  if (t === 'gi' || t === 'bjj') return { kind: 'bjj_technique', discipline: 'gi' };
  if (t.includes('openmat')) return { kind: 'bjj_open_mat' };
  if (t.includes('muaythai') || t === 'thai' || t === 'kickboxing') return { kind: 'muay_thai' };
  if (t === 'mma') return { kind: 'mma' };
  if (t.includes('wrestl')) return { kind: 'wrestling' };
  if (t.includes('weight') || t.includes('gym') || t.includes('strength') || t.includes('lift')) return { kind: 'strength' };
  if (t.includes('run') || t.includes('cardio') || t.includes('cycle') || t.includes('bike')) return { kind: 'cardio' };
  if (t.includes('condition')) return { kind: 'conditioning' };
  if (t.includes('drill') || t.includes('mobility') || t.includes('stretch') || t.includes('yoga')) return { kind: 'mobility' };
  return { kind: hasLifts ? 'strength' : 'recovery' };
}

export function notionRowToDraft(row: Record<string, string>): NotionRowDraft | null {
  const title = col(row, 'Session', 'Name', 'Title');
  const when = parseNotionDate(col(row, 'Date', 'Day', 'When'));
  const warnings: string[] = [];
  if (!when) return null; // rows without a date can't be placed in the log

  const lifts = parseLifts(col(row, 'Lifts', 'Exercises', 'Sets'));
  const { kind, discipline } = kindFromType(col(row, 'Type', 'Kind', 'Discipline'), lifts.length > 0);

  // A time in the title ("No-gi 12:00") or the notes ("16:00 at the gym") is used as the start time.
  const titleTime = /\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(title) ?? /\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(col(row, 'Notes'));
  const time = when.time ?? (titleTime ? `${pad(+titleTime[1])}:${titleTime[2]}` : undefined);

  const parts: string[] = [];
  const add = (label: string, v: string) => { if (v && !EMPTY.test(v.trim())) parts.push(label ? `${label}: ${v}` : v); };
  add('Taught', col(row, 'Taught'));
  add('Worked', col(row, 'Worked', 'What worked'));
  add('Stuck in', col(row, 'Stuck in', 'Stuck'));
  add('', col(row, 'Notes'));
  add('Niggles', col(row, 'Niggles'));
  const phase = col(row, 'Phase');
  const week = col(row, 'Block week', 'Week');
  if (phase || week) parts.push(`(Notion: ${[phase && `phase ${phase}`, week && `block week ${week}`].filter(Boolean).join(', ')})`);
  for (const l of lifts.filter((x) => !x.skipped && x.sets.length === 0)) warnings.push(`Couldn't read the numbers in "${l.raw}".`);

  const clamp15 = (n?: number) => (n !== undefined && n >= 1 && n <= 5 ? Math.round(n) : undefined);
  const rpe = num(col(row, 'RPE', 'Session RPE'));
  const striking: StrikingLog | undefined = ['muay_thai', 'mma', 'wrestling'].includes(kind) && col(row, 'Taught')
    ? { focus: col(row, 'Taught') } : undefined;

  return {
    id: `notion-${when.date}-${slug(title || kind)}`,
    title: title || 'Notion session',
    date: when.date,
    time,
    kind,
    discipline,
    durationMin: num(col(row, 'Duration (min)', 'Duration', 'Minutes', 'Mins')),
    rpe: rpe !== undefined && rpe >= 0 && rpe <= 10 ? rpe : undefined,
    sleep: clamp15(num(col(row, 'Sleep'))),
    soreness: clamp15(num(col(row, 'Soreness'))),
    striking,
    notes: parts.join('\n'),
    lifts,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// Matching written exercise names to the library
// ---------------------------------------------------------------------------

/** Shorthand seen in training notes → words the library uses. */
const SHORTHAND: [RegExp, string][] = [
  [/\bdl\b/g, 'deadlift'],
  [/\bdb\b/g, 'dumbbell'],
  [/\bkb\b/g, 'kettlebell'],
  [/\bbb\b/g, 'barbell'],
  [/\bsingle[- ]arm\b|\bone[- ]arm\b|\b1[- ]arm\b/g, 'single arm'],
];

/** "Pull-ups" → "pullup", "Farmer's carry" → "farmercarry", "Trap-bar DL" → "trapbardeadlift". */
export function normaliseName(s: string): string {
  let t = s.toLowerCase().replace(/['’]s\b/g, '');
  for (const [re, rep] of SHORTHAND) t = t.replace(re, rep);
  return t
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w) => (w.length > 4 && w.endsWith('ies') ? `${w.slice(0, -3)}y` : w.length >= 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .join('');
}

export function matchExercise(name: string, exercises: Pick<Exercise, 'id' | 'name' | 'aliases' | 'archived'>[]): string | undefined {
  const target = normaliseName(name);
  if (!target) return undefined;
  const live = exercises.filter((e) => !e.archived);
  const keys = (e: (typeof live)[number]) => [e.name, ...(e.aliases ?? [])].map(normaliseName);
  const exact = live.find((e) => keys(e).includes(target));
  if (exact) return exact.id;
  // "Pallof" → "Pallof press": accept a prefix only when it's unambiguous.
  const prefix = live.filter((e) => keys(e).some((k) => k.startsWith(target) && target.length >= 4));
  return prefix.length === 1 ? prefix[0].id : undefined;
}

/** Converts parsed numbers into the fields an exercise's measure uses. */
export function toSetValue(measure: Exercise['measure'], s: { kg?: number; reps?: number; seconds?: number; m?: number }): SetValue {
  switch (measure) {
    case 'load_reps': return { kg: s.kg, reps: s.reps };
    case 'bodyweight_plus': return { kg: s.kg ?? 0, reps: s.reps };
    case 'reps_only': return { reps: s.reps };
    case 'time': return { seconds: s.seconds ?? s.reps };
    case 'load_time': return { kg: s.kg, seconds: s.seconds };
    case 'load_distance': return { kg: s.kg, m: s.m };
    case 'distance': return { m: s.m };
    default: return { ...s };
  }
}

/** Best guess at a measure for an exercise the library doesn't know. */
export function guessMeasure(l: ParsedLift): Exercise['measure'] {
  const s = l.sets[0] ?? {};
  if (s.kg !== undefined && s.m !== undefined) return 'load_distance';
  if (s.kg !== undefined && s.seconds !== undefined) return 'load_time';
  if (s.seconds !== undefined) return 'time';
  if (s.m !== undefined) return 'distance';
  if (s.kg !== undefined) return 'load_reps';
  return 'reps_only';
}
