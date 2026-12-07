import type { AppConfig } from './types';

export const STORAGE_KEY = 'ha_tizen_config_v1';

export const DEFAULT_CONFIG: AppConfig = {
  serverUrl: '',
  dashboardPath: '',
  hideSidebar: true,
  theme: 'dark',
};

/**
 * Normalizes a Home Assistant base server URL.
 * Adds http:// if protocol is missing, strips trailing slashes.
 * Returns null if the resulting URL is invalid.
 */
export function normalizeServerUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const withProtocol = hasScheme ? trimmed : `http://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname) {
      return null;
    }
    // Strip trailing slashes from origin+pathname
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return null;
  }
}

/**
 * Normalizes an optional Lovelace dashboard path (e.g. "lovelace/tv" -> "/lovelace/tv").
 */
export function normalizeDashboardPath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '/') {
    return '';
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

/**
 * Builds the final redirect URL with companion bridge flags (?tizen_tv=1&hide_sidebar=1).
 */
export function buildTargetUrl(config: AppConfig): string | null {
  const base = normalizeServerUrl(config.serverUrl);
  if (!base) {
    return null;
  }

  const dashPath = normalizeDashboardPath(config.dashboardPath);
  const url = new URL(`${base}${dashPath}`);
  url.searchParams.set('tizen_tv', '1');
  if (config.hideSidebar) {
    url.searchParams.set('hide_sidebar', '1');
  } else {
    url.searchParams.delete('hide_sidebar');
  }
  url.searchParams.set('theme', config.theme === 'light' ? 'light' : 'dark');
  return url.toString();
}

export function loadConfig(storage: Storage = window.localStorage): AppConfig {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_CONFIG };
    }
    const parsed = JSON.parse(raw) as Partial<AppConfig>;
    return {
      serverUrl: typeof parsed.serverUrl === 'string' ? parsed.serverUrl : '',
      dashboardPath: typeof parsed.dashboardPath === 'string' ? parsed.dashboardPath : '',
      hideSidebar: typeof parsed.hideSidebar === 'boolean' ? parsed.hideSidebar : true,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config: AppConfig, storage: Storage = window.localStorage): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(config));
}
