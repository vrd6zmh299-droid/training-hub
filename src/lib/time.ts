/**
 * UK date and time helpers (BUILD_PROMPT §1): DD/MM/YYYY, 24-hour clock,
 * Europe/London. Everything is stored in UTC and converted only for display.
 */
import { config } from '../config';

const { lang, timeZone } = config.locale;

const dateFmt = new Intl.DateTimeFormat(lang, { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat(lang, { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const weekdayFmt = new Intl.DateTimeFormat(lang, { timeZone, weekday: 'short' });
const partsFmt = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });

/** "03/12/2026" */
export function formatDate(iso: string | Date): string {
  return dateFmt.format(toDate(iso));
}

/** "18:30" */
export function formatTime(iso: string | Date): string {
  return timeFmt.format(toDate(iso));
}

/** "Thu 03/12/2026 18:30" */
export function formatDateTime(iso: string | Date): string {
  const d = toDate(iso);
  return `${weekdayFmt.format(d)} ${dateFmt.format(d)} ${timeFmt.format(d)}`;
}

/** The London calendar date of an instant, as "YYYY-MM-DD". */
export function londonDate(iso: string | Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD, which is exactly ISO date order.
  return partsFmt.format(toDate(iso));
}

/** Parses "DD/MM/YYYY" into an ISO date "YYYY-MM-DD", or null if invalid. */
export function parseUkDate(s: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim());
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const d = Number(dd), mo = Number(mm), y = Number(yyyy);
  const test = new Date(Date.UTC(y, mo - 1, d));
  if (test.getUTCFullYear() !== y || test.getUTCMonth() !== mo - 1 || test.getUTCDate() !== d) return null;
  return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
}

/** Whole minutes between two instants (never negative). */
export function minutesBetween(a: string | Date, b: string | Date): number {
  return Math.max(0, Math.round((toDate(b).getTime() - toDate(a).getTime()) / 60000));
}

/** Days between two ISO dates or instants (b − a), fractional. */
export function daysBetween(a: string | Date, b: string | Date): number {
  return (toDate(b).getTime() - toDate(a).getTime()) / 86_400_000;
}

export function nowIso(): string {
  return new Date().toISOString();
}

function toDate(v: string | Date): Date {
  return v instanceof Date ? v : new Date(v);
}

const zoneParts = new Intl.DateTimeFormat('en-GB', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** "2026-11-30" + "16:00" (London wall-clock time) → UTC ISO instant. Handles BST. */
export function londonToIso(date: string, time = '12:00'): string {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  // How far London is ahead of UTC at that moment (0 in winter, 60 min in summer).
  const p = Object.fromEntries(zoneParts.formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
  const shown = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(guess - (shown - guess)).toISOString();
}
