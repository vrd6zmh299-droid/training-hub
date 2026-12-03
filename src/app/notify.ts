/**
 * The delayed session-RPE reminder (BUILD_PROMPT §4.3).
 *
 * Reliable route: the in-app banner (RpeBanner) the next time the app opens.
 * Bonus route: if Oscar opted in and allowed notifications, a notification
 * 20 minutes after finishing. Browsers can only do this while the app is
 * still running (open or in the background); a closed PWA can't schedule a
 * notification without a push server. See docs/FUTURE.md.
 */
import { config } from '../config';
import type { Session } from '../types';

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  return (await Notification.requestPermission()) === 'granted';
}

export function scheduleRpeReminder(session: Session, optedIn: boolean): void {
  if (!optedIn || !('Notification' in window) || Notification.permission !== 'granted') return;
  const due = Date.parse(session.end ?? new Date().toISOString()) + config.delayedRpeMinutes * 60_000;
  window.setTimeout(async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    const title = 'Confirm session RPE';
    const body = `How hard was ${session.title ?? 'your session'}, now you've cooled down? (1–10)`;
    if (reg) reg.showNotification(title, { body, tag: `rpe-${session.id}`, icon: 'icon-192.png' });
    else new Notification(title, { body });
  }, Math.max(0, due - Date.now()));
}
