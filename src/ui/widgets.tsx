/**
 * Gym-friendly controls: big ± steppers instead of keyboards, chip rows
 * for small scales (RIR, RPE, 1–5), and a bottom sheet for dialogs.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { fmtNum } from '../domain/snc/measures';

export function Stepper(props: {
  label: string;
  unit?: string;
  value: number | undefined;
  step: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
}) {
  const { label, unit, value, step, min, max, onChange } = props;
  const [editing, setEditing] = useState(false);
  const set = (v: number) => {
    let n = Math.round(v * 1000) / 1000;
    if (min !== undefined) n = Math.max(min, n);
    if (max !== undefined) n = Math.min(max, n);
    onChange(n);
  };
  return (
    <div className="stepper">
      <span className="stepper-label">{label}</span>
      <div className="stepper-row">
        <button type="button" className="step-btn" aria-label={`${label} minus ${fmtNum(step)}`}
          onClick={() => set((value ?? 0) - step)}>−</button>
        {editing ? (
          <input className="step-input" type="number" inputMode="decimal" autoFocus
            defaultValue={value ?? ''} aria-label={label}
            onBlur={(e) => { setEditing(false); if (e.target.value !== '') set(Number(e.target.value)); }}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
        ) : (
          // Tapping the number opens the keyboard for big jumps.
          <button type="button" className="step-value" onClick={() => setEditing(true)} aria-label={`${label}: ${value ?? 'not set'}. Tap to type.`}>
            {value === undefined ? '–' : fmtNum(value)}{unit && <small> {unit}</small>}
          </button>
        )}
        <button type="button" className="step-btn" aria-label={`${label} plus ${fmtNum(step)}`}
          onClick={() => set((value ?? 0) + step)}>+</button>
      </div>
    </div>
  );
}

export function Chips<T extends string | number>(props: {
  label: string;
  options: { value: T; label: string }[];
  value: T | undefined;
  onChange: (v: T) => void;
  compact?: boolean;
}) {
  return (
    <div className="chips-wrap">
      <span className="stepper-label">{props.label}</span>
      <div className={`chips ${props.compact ? 'compact' : ''}`} role="radiogroup" aria-label={props.label}>
        {props.options.map((o) => (
          <button key={String(o.value)} type="button" role="radio" aria-checked={props.value === o.value}
            className={`chip ${props.value === o.value ? 'active' : ''}`} onClick={() => props.onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export const RIR_OPTIONS = [0, 1, 2, 3, 4, 5].map((v) => ({ value: v, label: v === 5 ? '5+' : String(v) }));
export const RPE_OPTIONS = [5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => ({ value: v, label: fmtNum(v) }));
export const SESSION_RPE_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => ({ value: v, label: String(v) }));
export const ONE_TO_FIVE = [1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) }));

/** A dialog that slides up from the bottom; within thumb reach. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}>
      <div className="sheet-body">
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}

/** A small "i" button that toggles an explanation. */
export function Info({ children, label = 'How is this worked out?' }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="info-btn" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)}>i</button>
      {open && <div className="info-panel" role="note">{children}</div>}
    </>
  );
}
