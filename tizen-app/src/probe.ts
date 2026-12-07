import type { ProbeResult } from './types';
import { normalizeServerUrl } from './storage';

export const DEFAULT_LOCAL_CANDIDATES = [
  'http://homeassistant.local:8123',
  'http://homeassistant:8123',
] as const;

export const DEFAULT_LOCAL_CANDIDATE = DEFAULT_LOCAL_CANDIDATES[0];

/**
 * Probes a Home Assistant server URL with a timeout.
 * Uses mode: 'no-cors' so that standard Home Assistant instances (which don't send CORS headers
 * to file:// origins) still resolve cleanly when reachable on the LAN.
 */
export async function probeServer(
  rawUrl: string,
  timeoutMs = 4000,
  fetchImpl: typeof fetch = window.fetch.bind(window),
): Promise<ProbeResult> {
  const normalized = normalizeServerUrl(rawUrl);
  if (!normalized) {
    return { ok: false, url: rawUrl, error: 'INVALID_URL' };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const fetchPromise = fetchImpl(`${normalized}/manifest.json`, {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller?.signal,
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller?.abort();
        reject(new Error('TIMEOUT'));
      }, timeoutMs);
    });

    await Promise.race([fetchPromise, timeoutPromise]);
    return { ok: true, url: normalized };
  } catch (err) {
    return {
      ok: false,
      url: normalized,
      error: err instanceof Error ? err.message : 'NETWORK_ERROR',
    };
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function probeDefaultLocalServer(
  timeoutMs = 2500,
  fetchImpl?: typeof fetch,
): Promise<string | null> {
  // Prefer native LAN discovery result injected by the Tizen .NET WebView host if available
  if (typeof window !== 'undefined' && window.__HA_TIZEN_DISCOVERED_URL__) {
    return window.__HA_TIZEN_DISCOVERED_URL__;
  }

  for (const candidate of DEFAULT_LOCAL_CANDIDATES) {
    const result = await probeServer(candidate, timeoutMs, fetchImpl);
    if (result.ok) {
      return result.url;
    }
  }
  return null;
}
