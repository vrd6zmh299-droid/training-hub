import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { ensureSeeded } from '../data/snc';
import { getSettings } from '../db/settings';
import { requestPersistentStorage } from '../db/storage';
import { TodayScreen } from '../screens/TodayScreen';
import { LogScreen } from '../screens/LogScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { PlanScreen } from '../screens/PlanScreen';
import { BodyScreen } from '../screens/BodyScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ExercisesScreen } from '../screens/ExercisesScreen';
import { SessionScreen } from '../screens/session/SessionScreen';
import { Icon } from '../ui/Icon';
import { RpeBanner } from './RpeBanner';
import { go, TABS, tabFor } from './routes';
import { applyTheme } from './theme';
import { useRoute } from './useRoute';

const TITLES: Record<string, string> = { settings: 'Settings', session: 'Session', exercises: 'Exercise library' };

export function App() {
  const { route, param } = useRoute();
  const [ready, setReady] = useState(false);

  // Service worker: when a new version is deployed, offer a one-tap reload
  // instead of swapping code mid-session (which could lose an unsaved input).
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();

  useEffect(() => {
    (async () => {
      const s = await getSettings();
      applyTheme(s.theme);
      await ensureSeeded();
      await requestPersistentStorage().catch(() => false);
      setReady(true);
    })();
  }, []);

  const screen = (() => {
    switch (route) {
      case 'today': return <TodayScreen />;
      case 'log': return <LogScreen />;
      case 'progress': return <ProgressScreen />;
      case 'plan': return <PlanScreen />;
      case 'body': return <BodyScreen />;
      case 'settings': return <SettingsScreen />;
      case 'exercises': return <ExercisesScreen />;
      case 'session': return <SessionScreen key={param} id={param!} />;
    }
  })();

  const active = tabFor(route);
  const title = TITLES[route] ?? TABS.find((t) => t.route === route)!.label;
  const sub = route === 'session' || route === 'exercises' || route === 'settings';

  return (
    <div className="app">
      <header className="topbar">
        {sub ? (
          <button className="icon-btn" aria-label="Back" onClick={() => (history.length > 1 ? history.back() : go(active))}>←</button>
        ) : null}
        <h1 className="grow">{title}</h1>
        <button className="icon-btn" aria-label="Settings" onClick={() => go('settings')}>
          <Icon name="settings" />
        </button>
      </header>

      {needRefresh && (
        <div className="banner" role="status">
          <span>A new version is ready.</span>
          <button className="btn small" onClick={() => updateServiceWorker(true)}>Reload</button>
        </div>
      )}
      {ready && <RpeBanner />}

      <main className="content">{ready ? screen : null}</main>

      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.route} className={`tab ${active === t.route ? 'active' : ''}`}
            aria-current={active === t.route ? 'page' : undefined} onClick={() => go(t.route)}>
            <Icon name={t.route} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
