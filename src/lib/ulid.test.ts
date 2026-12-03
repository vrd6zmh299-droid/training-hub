import { describe, expect, it } from 'vitest';
import { ulid, ulidTime } from './ulid';

describe('ulid', () => {
  it('is 26 Crockford base32 characters', () => {
    expect(ulid()).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
  });
  it('encodes its creation time', () => {
    const t = Date.UTC(2026, 11, 3, 18, 30);
    expect(ulidTime(ulid(t))).toBe(t);
  });
  it('sorts in creation order, even within one millisecond', () => {
    const t = Date.now();
    const ids = [ulid(t), ulid(t), ulid(t), ulid(t + 1)];
    expect([...ids].sort()).toEqual(ids);
    expect(new Set(ids).size).toBe(4);
  });
});
