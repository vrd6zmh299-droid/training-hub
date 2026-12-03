import { useEffect, useRef, useState } from 'react';
import { requestNotificationPermission } from '../app/notify';
import { applyTheme } from '../app/theme';
import { db } from '../db/db';
import { backupFilename, exportAll, importAll } from '../db/backup';
import { getSettings, saveSettings } from '../db/settings';
import { storageEstimate } from '../db/storage';
import { formatDateTime } from '../lib/time';
import { importNotionFile, type NotionImportReport } from '../data/notionImport';
import type { AppSettings, ThemePref } from '../types';

export function SettingsScreen() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [storage, setStorage] = useState<Awaited<ReturnType<typeof storageEstimate>>>(null);
  const [includeVideo, setIncludeVideo] = useState(false);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [message, setMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const notionInput = useRef<HTMLInputElement>(null);
  const [notion, setNotion] = useState<{ busy?: boolean; report?: NotionImportReport; error?: string }>({});

  useEffect(() => {
    getSettings().then(setSettings);
    storageEstimate().then(setStorage);
  }, []);

  if (!settings) return null;

  async function setTheme(theme: ThemePref) {
    setSettings(await saveSettings({ theme }));
    applyTheme(theme);
  }

  async function doExport() {
    const data = await exportAll(db, { includeVideo });
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const name = backupFilename();
    const file = new File([blob], name, { type: 'application/json' });
    // On phones, the share sheet lets you save straight to Files / iCloud / Drive.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Training Hub backup' });
      } catch {
        return; // user cancelled the share sheet
      }
    } else {
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    setSettings(await saveSettings({ lastBackupAt: new Date().toISOString() }));
    setMessage('Backup exported.');
  }

  async function doImport(file: File) {
    try {
      if (mode === 'replace' && !confirm('Replace ALL data on this device with the backup? This cannot be undone.')) return;
      const data = JSON.parse(await file.text());
      const res = await importAll(db, data, { mode });
      setMessage(`Imported ${res.written} records (${res.skipped} already up to date).`);
      setSettings(await getSettings());
    } catch (e) {
      setMessage(`Import failed: ${(e as Error).message}`);
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function doNotionImport(file: File) {
    setNotion({ busy: true });
    try {
      setNotion({ report: await importNotionFile(file) });
    } catch (e) {
      setNotion({ error: (e as Error).message });
    } finally {
      if (notionInput.current) notionInput.current.value = '';
    }
  }

  const r = notion.report;
  return (
    <>
      <section className="card">
        <h2>Import from Notion</h2>
        <p className="muted small">Brings in every session from your Notion Training Log, including the weights in the Lifts column.</p>
        <ol className="small">
          <li>In Notion, open the <strong>Training Log</strong> database.</li>
          <li>Tap <strong>•••</strong> (top right) → <strong>Export</strong>.</li>
          <li>Format: <strong>Markdown &amp; CSV</strong>. Tap <strong>Export</strong> and save the .zip file.</li>
          <li>Tap the button below and pick that .zip (or the .csv inside it).</li>
        </ol>
        <input ref={notionInput} type="file" accept=".zip,.csv,application/zip,text/csv" hidden
          onChange={(e) => e.target.files?.[0] && doNotionImport(e.target.files[0])} />
        <button className="btn primary block" disabled={notion.busy} onClick={() => notionInput.current?.click()}>
          {notion.busy ? 'Importing…' : 'Choose Notion export'}
        </button>
        <p className="small muted">Safe to repeat: sessions already imported are updated, not duplicated. Sessions you logged in this app are never changed.</p>
        {notion.error && <p role="status" className="small" style={{ color: 'var(--bad)' }}>Import failed: {notion.error}</p>}
        {r && (
          <div role="status" className="small">
            <p><strong>Done.</strong> {r.sessions} sessions ({r.added} new, {r.updated} updated), {r.sets} sets.</p>
            {r.newExercises.length > 0 && <p>Added to your exercise list: {r.newExercises.join(', ')}.</p>}
            {r.skippedRows > 0 && <p>{r.skippedRows} row{r.skippedRows > 1 ? 's' : ''} had no date and were skipped.</p>}
            {r.warnings.length > 0 && <ul>{r.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Appearance</h2>
        <div className="segmented" role="radiogroup" aria-label="Theme">
          {(['dark', 'light', 'system'] as ThemePref[]).map((t) => (
            <button key={t} role="radio" aria-checked={settings.theme === t}
              className={settings.theme === t ? 'active' : ''} onClick={() => setTheme(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Reminders</h2>
        <label className="check">
          <input type="checkbox" checked={settings.notificationsOptIn} onChange={async (e) => {
            const want = e.target.checked && (await requestNotificationPermission());
            setSettings(await saveSettings({ notificationsOptIn: want }));
            if (e.target.checked && !want) setMessage('Notifications are blocked for this app in your phone settings.');
          }} />
          Notify me to confirm session RPE 20 minutes after a session
        </label>
        <p className="small muted">
          Works while the app is still open or in the background. If it's closed, you'll see a
          "Confirm session RPE" banner next time you open it. On iPhone, notifications only work
          when the app is installed to the home screen.
        </p>
      </section>

      <section className="card">
        <h2>Backup</h2>
        <p className="muted">
          Your data lives only on this phone until you export it.
          Last backup: {settings.lastBackupAt ? formatDateTime(settings.lastBackupAt) : 'never'}.
        </p>
        <label className="check">
          <input type="checkbox" checked={includeVideo} onChange={(e) => setIncludeVideo(e.target.checked)} />
          Include video clips (much larger file)
        </label>
        <button className="btn primary block" onClick={doExport}>Export all data (JSON)</button>

        <h3>Import</h3>
        <div className="segmented" role="radiogroup" aria-label="Import mode">
          <button role="radio" aria-checked={mode === 'merge'} className={mode === 'merge' ? 'active' : ''} onClick={() => setMode('merge')}>Merge</button>
          <button role="radio" aria-checked={mode === 'replace'} className={mode === 'replace' ? 'active' : ''} onClick={() => setMode('replace')}>Replace all</button>
        </div>
        <p className="muted small">
          Merge keeps whichever copy of each record was edited most recently. Replace wipes this device first.
        </p>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden
          onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
        <button className="btn block" onClick={() => fileInput.current?.click()}>Import (JSON)</button>
        {message && <p role="status">{message}</p>}
      </section>

      <section className="card">
        <h2>Storage</h2>
        {storage ? (
          <p className="muted">
            Using {storage.usedMB} MB of about {storage.quotaMB} MB.{' '}
            {storage.persisted
              ? 'Protected: the browser will not clear this data on its own.'
              : 'Not protected yet. Install the app to your home screen so the browser keeps your data.'}
          </p>
        ) : <p className="muted">Storage information isn't available in this browser.</p>}
      </section>

      <section className="card">
        <h2>About</h2>
        <p className="muted small">Training Hub v{__APP_VERSION__} · data stays on this device · UK units</p>
      </section>
    </>
  );
}
