/**
 * Two small SVG charts for the Progress tab, written by hand so the app
 * needs no chart library. Tap (or hover) a point/bar to see its numbers.
 * Colours come from CSS variables, so light and dark themes both work.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(320);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** Round, readable axis steps (1, 2, 2.5, 5 × 10ⁿ). */
function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) { min -= 1; max += 1; }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const lo = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let v = lo; v <= max + step * 0.5; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, ''));
const shortDate = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

export interface LinePoint {
  date: string; // YYYY-MM-DD
  value: number;
  /** Shown in the tooltip under the value. */
  detail?: ReactNode;
}

/** One series over time. Points are spaced by real date, so gaps between sessions show. */
export function LineChart({ points, unit, label }: { points: LinePoint[]; unit: string; label: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const height = 190;
  const pad = { l: 40, r: 14, t: 14, b: 26 };
  if (!points.length) return null;

  const t = points.map((p) => Date.parse(`${p.date}T12:00:00Z`));
  const t0 = Math.min(...t), t1 = Math.max(...t);
  const vals = points.map((p) => p.value);
  // Pad the range so small changes (100 → 105 kg) don't look like huge swings.
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const spread = Math.max(hi - lo, hi * 0.2, 1);
  const ticks = niceTicks(Math.max(0, lo - (spread - (hi - lo)) / 2), hi + (spread - (hi - lo)) / 2);
  const y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const x = (i: number) => (t1 === t0 ? (pad.l + width - pad.r) / 2 : pad.l + ((t[i] - t0) / (t1 - t0)) * (width - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - (v - y0) / (y1 - y0 || 1)) * (height - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const sel = active ?? points.length - 1;
  // Date labels: first, last, and the middle if there's room.
  const dateIdx = [...new Set([0, points.length > 2 && width > 300 ? Math.floor((points.length - 1) / 2) : 0, points.length - 1])];

  return (
    <div ref={ref} className="chart">
      <div className="chart-readout" aria-live="polite">
        <strong>{fmt(points[sel].value)} {unit}</strong>
        <span className="muted small"> · {shortDate(points[sel].date)}/{points[sel].date.slice(0, 4)}</span>
        {points[sel].detail && <div className="small muted">{points[sel].detail}</div>}
      </div>
      <svg width={width} height={height} role="img" aria-label={`${label}, ${points.length} sessions`}
        onPointerLeave={() => setActive(null)}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={width - pad.r} y1={y(v)} y2={y(v)} className="chart-grid" />
            <text x={pad.l - 6} y={y(v)} className="chart-axis" textAnchor="end" dominantBaseline="middle">{fmt(v)}</text>
          </g>
        ))}
        {dateIdx.map((i) => (
          <text key={i} x={x(i)} y={height - 6} className="chart-axis"
            textAnchor={i === 0 && points.length > 1 ? 'start' : i === points.length - 1 && points.length > 1 ? 'end' : 'middle'}>
            {shortDate(points[i].date)}
          </text>
        ))}
        <line x1={x(sel)} x2={x(sel)} y1={pad.t} y2={height - pad.b} className="chart-cross" />
        <path d={path} className="chart-line" />
        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.value)} r={i === sel ? 6 : 4} className="chart-dot" />
        ))}
        {/* Wide invisible hit areas, one per point, so tapping is easy. */}
        {points.map((_, i) => {
          const left = i === 0 ? pad.l : (x(i - 1) + x(i)) / 2;
          const right = i === points.length - 1 ? width - pad.r : (x(i) + x(i + 1)) / 2;
          return <rect key={`h${i}`} x={left - (i === 0 ? pad.l : 0)} y={0} width={Math.max(8, right - left + (i === 0 ? pad.l : 0))} height={height}
            fill="transparent" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} />;
        })}
      </svg>
    </div>
  );
}

export interface StackSeries {
  key: string;
  label: string;
  /** CSS colour, e.g. "var(--series-1)". */
  color: string;
}

export interface StackBar {
  label: string; // x-axis label
  title: string; // tooltip heading
  values: Record<string, number>;
  note?: string;
  /** Shown instead of "Nothing logged" when the total is 0 but something happened. */
  emptyText?: string;
}

/** Stacked bars (e.g. weekly load by S&C / BJJ / striking), with a legend. */
export function StackedBars({ bars, series, unit }: { bars: StackBar[]; series: StackSeries[]; unit: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const height = 170;
  const pad = { l: 40, r: 8, t: 10, b: 24 };
  const totals = bars.map((b) => series.reduce((a, s) => a + (b.values[s.key] ?? 0), 0));
  const ticks = niceTicks(0, Math.max(1, ...totals));
  const top = ticks[ticks.length - 1];
  const slot = (width - pad.l - pad.r) / bars.length;
  const bw = Math.min(28, slot * 0.6);
  const y = (v: number) => pad.t + (1 - v / top) * (height - pad.t - pad.b);
  const sel = active ?? bars.length - 1;

  return (
    <div ref={ref} className="chart">
      <div className="chart-legend">
        {series.map((s) => (
          <span key={s.key} className="small"><i style={{ background: s.color }} />{s.label}</span>
        ))}
      </div>
      <div className="chart-readout" aria-live="polite">
        <strong>{bars[sel].title}: {fmt(totals[sel])} {unit}</strong>
        <div className="small muted">
          {series.filter((s) => bars[sel].values[s.key]).map((s) => `${s.label} ${fmt(bars[sel].values[s.key])}`).join(' · ') || bars[sel].emptyText || 'Nothing logged'}
          {bars[sel].note && ` · ${bars[sel].note}`}
        </div>
      </div>
      <svg width={width} height={height} role="img" aria-label={`Weekly totals in ${unit}`} onPointerLeave={() => setActive(null)}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={width - pad.r} y1={y(v)} y2={y(v)} className="chart-grid" />
            <text x={pad.l - 6} y={y(v)} className="chart-axis" textAnchor="end" dominantBaseline="middle">{fmt(v)}</text>
          </g>
        ))}
        {bars.map((b, i) => {
          const cx = pad.l + slot * (i + 0.5);
          let acc = 0;
          const segs = series.filter((s) => (b.values[s.key] ?? 0) > 0);
          return (
            <g key={i} opacity={i === sel || active === null ? 1 : 0.55}>
              {segs.map((s, j) => {
                const v = b.values[s.key];
                const yTop = y(acc + v), yBot = y(acc);
                acc += v;
                const isTop = j === segs.length - 1;
                const h = Math.max(1, yBot - yTop - (j > 0 ? 2 : 0)); // 2px gap between segments
                return isTop
                  ? <path key={s.key} d={roundedTop(cx - bw / 2, yTop, bw, h, Math.min(4, h))} fill={s.color} />
                  : <rect key={s.key} x={cx - bw / 2} y={yTop} width={bw} height={h} fill={s.color} />;
              })}
              {(slot >= 44 || (bars.length - 1 - i) % 2 === 0) && (
                <text x={cx} y={height - 6} className="chart-axis" textAnchor="middle">{b.label}</text>
              )}
              <rect x={cx - slot / 2} y={0} width={slot} height={height} fill="transparent"
                onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} />
            </g>
          );
        })}
        {bars[sel] && <rect x={pad.l + slot * sel + 1} y={pad.t} width={slot - 2} height={height - pad.t - pad.b} className="chart-sel" />}
      </svg>
    </div>
  );
}

/** A bar with only its top corners rounded (anchored to the baseline). */
function roundedTop(x: number, y: number, w: number, h: number, r: number): string {
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}
