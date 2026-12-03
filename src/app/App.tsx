import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { getSettings } from '../db/settings';
import { requestPersistentStorage } from '../db/storage';
import { TodayScreen } from '../screens/TodayScreen';
import { LogScreen } from '../screens/LogScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { PlanScreen } from '../screens/PlanScreen';
import { BodyScreen } from '../screens/BodyScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { Icon } from '../ui/Icon';
import { TABS } from './routes';
import { applyTheme } from './theme';
import { useRoute } from './useRoute';

export function App() {
  const [route, go] = useRoute();
  const [ready, setReady] = useState(false);

  // Service worker: when a new version is deployed, offer a one-tap reload
  // instead of swapping code mid-session (which could lose an unsaved input).
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();

  useEffect(() => {
    (async () => {
      const s = await getSettings();
      applyTheme(s.theme);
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
    }
  })();

  const title = route === 'settings' ? 'Settings' : TABS.find((t) => t.route === route)!.label;

  return (
    <div className="app">
      <header className="topbar">
        <h1>{title}</h1>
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

      <main className="content">{ready ? screen : null}</main>

      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.route} className={`tab ${route === t.route ? 'active' : ''}`}
            aria-current={route === t.route ? 'page' : undefined} onClick={() => go(t.route)}>
            <Icon name={t.route} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
