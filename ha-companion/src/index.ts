import { detectTvEnvironment } from './detect';
import { HelpOverlay } from './help-overlay';
import { t } from './i18n';
import { attachRemoteShortcuts } from './shortcuts';
import { SidebarController } from './sidebar';
import { SpatialNavigator } from './spatial-nav';
import { VirtualCursor } from './virtual-cursor';

declare global {
  interface Window {
    __HA_TIZEN_BRIDGE_LOADED__?: boolean;
  }
}

function registerTizenKeysIfAvailable(): void {
  const tizenApi = (
    window as unknown as {
      tizen?: { tvinputdevice?: { registerKey(keyName: string): void } };
    }
  ).tizen;
  const input = tizenApi?.tvinputdevice;
  if (!input) return;
  const keys = ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'ChannelUp', 'ChannelDown'];
  for (const key of keys) {
    try {
      input.registerKey(key);
    } catch {
      // Ignore if already registered or unsupported
    }
  }
}

export function initHATizenBridge(): boolean {
  if (typeof window === 'undefined' || window.__HA_TIZEN_BRIDGE_LOADED__) {
    return false;
  }

  const env = detectTvEnvironment();
  if (!env.isTv) {
    return false;
  }

  window.__HA_TIZEN_BRIDGE_LOADED__ = true;
  registerTizenKeysIfAvailable();

  const start = () => {
    const sidebar = new SidebarController(env.hideSidebar);
    sidebar.start();

    const spatial = new SpatialNavigator();
    const cursor = new VirtualCursor();
    const overlay = new HelpOverlay();

    attachRemoteShortcuts({ spatial, cursor, sidebar, overlay });
    overlay.showToast(t('modeDpad'), 2200);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }

  return true;
}

initHATizenBridge();
