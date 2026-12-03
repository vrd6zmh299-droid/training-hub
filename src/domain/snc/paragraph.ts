/**
 * The short "today's plan" paragraph at the top of a session
 * (BUILD_PROMPT §4.3). Phase 2 replaces this with the full SummaryProvider
 * template engine; this version just lists the plan and suggested numbers.
 */
import type { BlockPhase, Week } from '../../types';
import { fmtNum } from './measures';

const PHASE_WORDS: Record<BlockPhase, string> = {
  accumulation: 'accumulation (building volume)',
  deload: 'deload (fewer sets, same weights)',
  intensification: 'intensification (heavier, fewer reps)',
  power: 'power (moderate weight, move it fast)',
  consolidate: 'consolidation',
  taper: 'taper',
};

export interface ParagraphItem {
  name: string;
  scheme?: string;
  value?: number;
  unit: string;
}

export function sessionParagraph(title: string, week: Pick<Week, 'index' | 'phase'> | undefined, items: ParagraphItem[]): string {
  if (items.length === 0) return `${title}. Add your first exercise below.`;
  const parts = items.map((i) => {
    const v = i.value !== undefined ? ` at ${fmtNum(i.value)} ${i.unit}` : '';
    const s = i.scheme ? ` (${i.scheme})` : '';
    return `${i.name}${v}${s}`;
  });
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
  const phase = week ? ` Week ${week.index}: ${PHASE_WORDS[week.phase]}.` : '';
  return `${title}.${phase} Today: ${list}.`;
}
