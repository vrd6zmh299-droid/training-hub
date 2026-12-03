import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatTime, londonDate, minutesBetween, parseUkDate } from './time';

describe('UK time formatting', () => {
  it('formats dates as DD/MM/YYYY', () => {
    expect(formatDate('2026-12-03T10:00:00Z')).toBe('03/12/2026');
  });
  it('uses a 24-hour clock in GMT (winter)', () => {
    expect(formatTime('2026-12-03T18:05:00Z')).toBe('18:05');
  });
  it('shifts to BST in summer', () => {
    expect(formatTime('2026-07-01T18:05:00Z')).toBe('19:05');
  });
  it('uses the London calendar date near midnight in summer', () => {
    // 23:30 UTC on 30 June is 00:30 on 1 July in London.
    expect(londonDate('2026-06-30T23:30:00Z')).toBe('2026-07-01');
  });
  it('formats a full date-time', () => {
    expect(formatDateTime('2026-12-03T18:05:00Z')).toBe('Thu 03/12/2026 18:05');
  });
  it('parses DD/MM/YYYY and rejects impossible dates', () => {
    expect(parseUkDate('3/12/2026')).toBe('2026-12-03');
    expect(parseUkDate('31/02/2026')).toBeNull();
    expect(parseUkDate('2026-12-03')).toBeNull();
  });
  it('counts whole minutes between instants', () => {
    expect(minutesBetween('2026-12-03T18:00:00Z', '2026-12-03T19:14:40Z')).toBe(75);
    expect(minutesBetween('2026-12-03T19:00:00Z', '2026-12-03T18:00:00Z')).toBe(0);
  });
});
