import type { SessionKind } from './session';

export type ThemePref = 'dark' | 'light' | 'system';

/** Stored as a single row in the `meta` table under the key "settings". */
export interface AppSettings {
  theme: ThemePref;
  readAloud: {
    enabled: boolean;
    voiceURI?: string;
    rate: number;
  };
  summaryProvider: {
    /** "template" (default) or "openai-compatible". */
    id: 'template' | 'openai-compatible';
    baseUrl?: string;
    model?: string;
    apiKey?: string;
  };
  notificationsOptIn: boolean;
  /** Per-kind push behaviour (BUILD_PROMPT §7.2). */
  stravaPush: Partial<Record<SessionKind, boolean>>;
  notionSync: boolean;
  workerUrl?: string;
  /** Shared secret header for the Worker. Stored only on this device. */
  workerSecret?: string;
  lastBackupAt?: string;
}
