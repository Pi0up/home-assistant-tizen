import { describe, expect, it } from 'vitest';
import {
  buildTargetUrl,
  loadConfig,
  normalizeDashboardPath,
  normalizeServerUrl,
  saveConfig,
} from '../tizen-app/src/storage';

describe('storage & URL helpers', () => {
  it('normalizes server URLs with or without protocol and trailing slashes', () => {
    expect(normalizeServerUrl('192.168.1.50:8123')).toBe('http://192.168.1.50:8123');
    expect(normalizeServerUrl('https://ha.example.com/')).toBe('https://ha.example.com');
    expect(normalizeServerUrl('  http://homeassistant.local:8123///  ')).toBe(
      'http://homeassistant.local:8123',
    );
    expect(normalizeServerUrl('')).toBeNull();
    expect(normalizeServerUrl('ftp://invalid.local')).toBeNull();
  });

  it('normalizes optional dashboard paths', () => {
    expect(normalizeDashboardPath('')).toBe('');
    expect(normalizeDashboardPath('/')).toBe('');
    expect(normalizeDashboardPath('lovelace/tv')).toBe('/lovelace/tv');
    expect(normalizeDashboardPath('/dashboard-living/0')).toBe('/dashboard-living/0');
  });

  it('builds target URL with tizen_tv, hide_sidebar and theme flags', () => {
    expect(
      buildTargetUrl({
        serverUrl: '192.168.1.50:8123',
        dashboardPath: 'lovelace/tv',
        hideSidebar: true,
        theme: 'dark',
      }),
    ).toBe('http://192.168.1.50:8123/lovelace/tv?tizen_tv=1&hide_sidebar=1&theme=dark');

    expect(
      buildTargetUrl({
        serverUrl: 'https://ha.example.com',
        dashboardPath: '',
        hideSidebar: false,
        theme: 'light',
      }),
    ).toBe('https://ha.example.com/?tizen_tv=1&theme=light');
  });

  it('persists and reloads config in localStorage', () => {
    localStorage.clear();
    expect(loadConfig().serverUrl).toBe('');
    expect(loadConfig().theme).toBe('dark');

    saveConfig({
      serverUrl: 'http://homeassistant.local:8123',
      dashboardPath: '/lovelace/tv',
      hideSidebar: false,
      theme: 'light',
    });

    expect(loadConfig()).toEqual({
      serverUrl: 'http://homeassistant.local:8123',
      dashboardPath: '/lovelace/tv',
      hideSidebar: false,
      theme: 'light',
    });
  });
});
