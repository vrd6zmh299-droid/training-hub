/**
 * Tiny hash router. The app has five tabs plus Settings and a session
 * screen, so a routing library isn't worth the bundle size. Hash URLs
 * (#/plan, #/session/01J…) also work on GitHub Pages with no server rules.
 */
export type Route = 'today' | 'log' | 'progress' | 'plan' | 'body' | 'settings' | 'session' | 'exercises';

export const TABS: { route: 'today' | 'log' | 'progress' | 'plan' | 'body'; label: string }[] = [
  { route: 'today', label: 'Today' },
  { route: 'log', label: 'Log' },
  { route: 'progress', label: 'Progress' },
  { route: 'plan', label: 'Plan' },
  { route: 'body', label: 'Body' },
];

const ALL: Route[] = ['today', 'log', 'progress', 'plan', 'body', 'settings', 'session', 'exercises'];

export interface Location {
  route: Route;
  /** e.g. the session id in #/session/<id> */
  param?: string;
}

export function parseHash(hash: string): Location {
  const [r, param] = hash.replace(/^#\/?/, '').split('/');
  const route = ALL.includes(r as Route) ? (r as Route) : 'today';
  if (route === 'session' && !param) return { route: 'log' };
  return param ? { route, param } : { route };
}

/** Which tab to highlight for a screen that isn't itself a tab. */
export function tabFor(route: Route): Route {
  if (route === 'session') return 'log';
  if (route === 'exercises') return 'plan';
  return route;
}

export function href(route: Route, param?: string): string {
  return `#/${route}${param ? `/${param}` : ''}`;
}

export function go(route: Route, param?: string): void {
  location.hash = href(route, param);
}
