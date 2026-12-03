/**
 * Tiny hash router. The app has five tabs plus Settings, so a routing
 * library isn't worth the bundle size. Hash URLs (#/plan) also work on
 * GitHub Pages without any server-side rewrite rules.
 */
export type Route = 'today' | 'log' | 'progress' | 'plan' | 'body' | 'settings';

export const TABS: { route: Exclude<Route, 'settings'>; label: string }[] = [
  { route: 'today', label: 'Today' },
  { route: 'log', label: 'Log' },
  { route: 'progress', label: 'Progress' },
  { route: 'plan', label: 'Plan' },
  { route: 'body', label: 'Body' },
];

const ALL: Route[] = ['today', 'log', 'progress', 'plan', 'body', 'settings'];

export function parseHash(hash: string): Route {
  const r = hash.replace(/^#\/?/, '').split('/')[0] as Route;
  return ALL.includes(r) ? r : 'today';
}
