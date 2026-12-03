/**
 * Reads the free-text "Lifts" field Oscar used in Notion and turns it into
 * sets. It copes with every style he has used so far, for example:
 *
 *   "Trap-bar DL: 65,85,105 kg x5 | Pull-ups: 10"
 *   "Squat 3x5 @ 60 kg | Split squat 3x8/side @ 12 kg"
 *   "Bench press: 3 x 5 @ 50,50,50 kg RPE 7/8, Single-arm row: 3 x 8 per side @ 30,30,34 kg"
 *   "Copenhagen plank 3x20s/side | Farmer carry 3x30-40 m @ 20 kg each side | Row skipped"
 *
 * Anything it can't read is kept as text, never silently dropped.
 */

export interface ParsedSet {
  kg?: number;
  reps?: number;
  seconds?: number;
  m?: number;
}

export interface ParsedLift {
  /** The exercise name exactly as written, e.g. "Trap-bar DL". */
  name: string;
  sets: ParsedSet[];
  /** "RPE 7/8" → 7.5. */
  rpe?: number;
  /** "per side", "/side", "each hand"… */
  perSide: boolean;
  /** "Row skipped". */
  skipped: boolean;
  /** Ranges like "30-40 m" keep the low end; this notes the original. */
  note?: string;
  /** The original text of this part. */
  raw: string;
}

const NUM = String.raw`\d+(?:\.\d+)?`;

/** Splits the field into one part per exercise. */
export function splitLifts(text: string): string[] {
  return text
    .replace(/\\\|/g, '|') // Notion sometimes escapes the pipe
    .split(/\s*[|;\n]\s*|,\s+(?=[A-Z0-9][^,:@]*:)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseLift(raw: string): ParsedLift {
  let text = raw.trim();
  const lift: ParsedLift = { name: '', sets: [], perSide: false, skipped: false, raw };

  // Exercise RPE: "RPE 7", "RPE 7/8", "RPE 5-6" (a range becomes its midpoint).
  const rpe = new RegExp(String.raw`\bRPE\s*(${NUM})(?:\s*[/-]\s*(${NUM}))?`, 'i').exec(text);
  if (rpe) {
    const a = Number(rpe[1]);
    const b = rpe[2] !== undefined ? Number(rpe[2]) : a;
    lift.rpe = Math.round(((a + b) / 2) * 2) / 2;
    text = text.replace(rpe[0], ' ');
  }

  const sideRe = /\s*(?:\/\s*side|per\s+side|each\s+side|per\s+hand|each\s+hand|per\s+leg|each\s+leg|\/\s*leg)\b/gi;
  if (sideRe.test(text)) {
    lift.perSide = true;
    text = text.replace(sideRe, ' ');
  }

  // Name = text before ":" or before the first number.
  const colon = text.indexOf(':');
  let body: string;
  if (colon >= 0) {
    lift.name = text.slice(0, colon).trim();
    body = text.slice(colon + 1);
  } else {
    const m = /^(.*?[A-Za-z)])\s+(?=\d|@|skip)/i.exec(text);
    lift.name = (m ? m[1] : text).trim();
    body = m ? text.slice(m[0].length) : '';
  }
  lift.name = lift.name.replace(/\s+/g, ' ').replace(/^[-–•*\s]+/, '');

  if (/\bskip(?:ped)?\b/i.test(body) || /\bskip(?:ped)?\b/i.test(lift.name)) {
    lift.name = lift.name.replace(/\s*\bskip(?:ped)?\b.*/i, '').trim();
    lift.skipped = true;
    return lift;
  }

  // Weights: "@ 60 kg", "@ 40,50,55 kg", "65,85,105 kg", "@ __" (unknown).
  let weights: number[] = [];
  const kgRe = new RegExp(String.raw`(?:@\s*)?((?:${NUM}\s*,\s*)*${NUM})\s*kg\b`, 'i');
  const kg = kgRe.exec(body);
  if (kg) {
    weights = kg[1].split(',').map((x) => Number(x.trim()));
    body = body.replace(kg[0], ' ');
  }
  body = body.replace(/@\s*_+/, ' ');

  // Sets × value: "3x5", "3 x 8", "3x20s", "3x30-40 m".
  let setCount: number | undefined;
  let value: number | undefined;
  let unit: 'reps' | 's' | 'm' = 'reps';
  const sxv = new RegExp(String.raw`(\d+)\s*[x×]\s*(${NUM})(?:\s*-\s*(${NUM}))?\s*(s|sec|secs|seconds|m|metres|meters|reps?)?\b`, 'i').exec(body);
  if (sxv) {
    setCount = Number(sxv[1]);
    value = Number(sxv[2]);
    if (sxv[3]) lift.note = `${sxv[2]}–${sxv[3]}${sxv[4] ? ` ${sxv[4]}` : ''}`;
    const u = (sxv[4] ?? '').toLowerCase();
    unit = u.startsWith('s') ? 's' : u.startsWith('m') ? 'm' : 'reps';
  } else {
    // "65,85,105 kg x5" → one set per weight, "x5" reps each.
    const xr = /[x×]\s*(\d+)/i.exec(body);
    if (xr) value = Number(xr[1]);
    else {
      // "Pull-ups: 10" → a single set of 10.
      const lone = new RegExp(String.raw`^\s*(${NUM})\s*(s|sec|secs|m|reps?)?\s*$`, 'i').exec(body);
      if (lone) {
        value = Number(lone[1]);
        const u = (lone[2] ?? '').toLowerCase();
        unit = u.startsWith('s') ? 's' : u === 'm' ? 'm' : 'reps';
        setCount = 1;
      }
    }
  }

  const n = Math.max(setCount ?? 0, weights.length, value !== undefined || weights.length ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const s: ParsedSet = {};
    if (weights.length) s.kg = weights[Math.min(i, weights.length - 1)];
    if (value !== undefined) {
      if (unit === 's') s.seconds = value;
      else if (unit === 'm') s.m = value;
      else s.reps = value;
    }
    lift.sets.push(s);
  }
  return lift;
}

export function parseLifts(text: string | undefined | null): ParsedLift[] {
  if (!text?.trim()) return [];
  return splitLifts(text).map(parseLift).filter((l) => l.name);
}
