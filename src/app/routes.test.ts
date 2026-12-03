import { describe, expect, it } from 'vitest';
import { parseHash } from './routes';

describe('parseHash', () => {
  it('maps hashes to routes and falls back to Today', () => {
    expect(parseHash('#/plan')).toBe('plan');
    expect(parseHash('#/settings')).toBe('settings');
    expect(parseHash('')).toBe('today');
    expect(parseHash('#/nonsense')).toBe('today');
  });
});
