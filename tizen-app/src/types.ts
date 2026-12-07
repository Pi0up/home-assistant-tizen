export type ThemeMode = 'dark' | 'light';

export interface AppConfig {
  serverUrl: string;
  dashboardPath: string;
  hideSidebar: boolean;
  theme: ThemeMode;
}

export interface ProbeResult {
  ok: boolean;
  url: string;
  error?: string;
}

export interface TizenApplication {
  exit(): void;
}

export interface TizenApi {
  tvinputdevice?: {
    registerKey(keyName: string): void;
    unregisterKey?(keyName: string): void;
  };
  application?: {
    getCurrentApplication(): TizenApplication;
  };
}

declare global {
  interface Window {
    tizen?: TizenApi;
    __HA_TIZEN_DISCOVERED_URL__?: string;
  }
}
