import { describe, expect, it } from 'vitest';
import { parseHash, tabFor } from './routes';

describe('parseHash', () => {
  it('maps hashes to routes and falls back to Today', () => {
    expect(parseHash('#/plan')).toEqual({ route: 'plan' });
    expect(parseHash('#/settings')).toEqual({ route: 'settings' });
    expect(parseHash('')).toEqual({ route: 'today' });
    expect(parseHash('#/nonsense')).toEqual({ route: 'today' });
  });
  it('reads a session id and highlights the Log tab', () => {
    expect(parseHash('#/session/01ABC')).toEqual({ route: 'session', param: '01ABC' });
    expect(parseHash('#/session')).toEqual({ route: 'log' });
    expect(tabFor('session')).toBe('log');
  });
});
