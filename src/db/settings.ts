import { config } from '../config';
import type { AppSettings } from '../types';
import { db, type TrainingDB } from './db';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  readAloud: { enabled: true, rate: 1 },
  summaryProvider: { id: 'template' },
  notificationsOptIn: false,
  stravaPush: { ...config.strava.defaultPush },
  notionSync: false,
};

export async function getSettings(database: TrainingDB = db): Promise<AppSettings> {
  const row = await database.meta.get('settings');
  // Merge with defaults so new settings added in later versions get a value.
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<AppSettings>) ?? {}) };
}

export async function saveSettings(patch: Partial<AppSettings>, database: TrainingDB = db): Promise<AppSettings> {
  const next = { ...(await getSettings(database)), ...patch };
  await database.meta.put({ key: 'settings', value: next });
  return next;
}
