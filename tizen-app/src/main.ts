import { applyTranslations, t } from './i18n';
import { buildTargetUrl, loadConfig, normalizeDashboardPath, normalizeServerUrl, saveConfig } from './storage';
import { probeDefaultLocalServer, probeServer } from './probe';
import { attachSetupDpad, exitTizenApp, KEY_CODES, registerTizenRemoteKeys } from './dpad';
import type { AppConfig, ThemeMode } from './types';

const SPLASH_DURATION_MS = 2000;

const viewSplash = document.getElementById('view-splash') as HTMLElement;
const viewSetup = document.getElementById('view-setup') as HTMLElement;
const splashTarget = document.getElementById('splash-target') as HTMLElement;
const splashStatus = document.getElementById('splash-status') as HTMLElement;
const splashProgressBar = document.getElementById('splash-progress-bar') as HTMLElement;
const btnSplashSettings = document.getElementById('btn-splash-settings') as HTMLButtonElement;

const setupForm = document.getElementById('setup-form') as HTMLFormElement;
const inputServerUrl = document.getElementById('input-server-url') as HTMLInputElement;
const inputDashboardPath = document.getElementById('input-dashboard-path') as HTMLInputElement;
const btnToggleSidebar = document.getElementById('btn-toggle-sidebar') as HTMLButtonElement;
const btnThemeDark = document.getElementById('btn-theme-dark') as HTMLButtonElement;
const btnThemeLight = document.getElementById('btn-theme-light') as HTMLButtonElement;
const btnConnect = document.getElementById('btn-connect') as HTMLButtonElement;
const btnTest = document.getElementById('btn-test') as HTMLButtonElement;
const setupError = document.getElementById('setup-error') as HTMLElement;
const autodiscoverBanner = document.getElementById('autodiscover-banner') as HTMLElement;
const autodiscoverText = document.getElementById('autodiscover-text') as HTMLElement;
const btnUseDiscovered = document.getElementById('btn-use-discovered') as HTMLButtonElement;

let currentConfig: AppConfig = loadConfig();
let splashCancelled = false;
let splashTimer: ReturnType<typeof setInterval> | null = null;
let detachSetupDpad: (() => void) | null = null;
let discoveredServerUrl: string | null = null;

let selectedTheme: ThemeMode = currentConfig.theme;

function applyTheme(theme: ThemeMode): void {
  selectedTheme = theme;
  document.documentElement.dataset.theme = theme;
  const isDark = theme === 'dark';
  btnThemeDark.classList.toggle('is-active', isDark);
  btnThemeDark.setAttribute('aria-pressed', isDark ? 'true' : 'false');
  btnThemeLight.classList.toggle('is-active', !isDark);
  btnThemeLight.setAttribute('aria-pressed', !isDark ? 'true' : 'false');
}

function setToggleState(checked: boolean): void {
  btnToggleSidebar.setAttribute('aria-checked', checked ? 'true' : 'false');
  btnToggleSidebar.classList.toggle('is-checked', checked);
}

function getToggleState(): boolean {
  return btnToggleSidebar.getAttribute('aria-checked') === 'true';
}

function showFeedback(message: string, kind: 'error' | 'success' | 'info' = 'error'): void {
  setupError.textContent = message;
  setupError.className = `alert alert-${kind}`;
  setupError.classList.remove('hidden');
}

function clearFeedback(): void {
  setupError.classList.add('hidden');
  setupError.textContent = '';
}

function readFormConfig(): AppConfig {
  return {
    serverUrl: inputServerUrl.value.trim(),
    dashboardPath: inputDashboardPath.value.trim(),
    hideSidebar: getToggleState(),
    theme: selectedTheme,
  };
}

function populateSetupForm(config: AppConfig): void {
  inputServerUrl.value = config.serverUrl;
  inputDashboardPath.value = config.dashboardPath;
  setToggleState(config.hideSidebar);
  applyTheme(config.theme);
}

function showDiscoveredServer(foundUrl: string): void {
  if (!foundUrl || viewSetup.classList.contains('hidden')) {
    return;
  }
  discoveredServerUrl = foundUrl;
  autodiscoverText.textContent = t('detectedLabel', { url: foundUrl });
  autodiscoverBanner.classList.remove('hidden');
}

function showSetup(errorMessage?: string): void {
  cancelSplash();
  viewSplash.classList.add('hidden');
  viewSetup.classList.remove('hidden');

  populateSetupForm(currentConfig);
  if (errorMessage) {
    showFeedback(errorMessage, 'error');
  } else {
    clearFeedback();
  }

  if (detachSetupDpad) {
    detachSetupDpad();
  }
  detachSetupDpad = attachSetupDpad(viewSetup, () => {
    exitTizenApp();
  });

  // Focus the primary input or connect button
  setTimeout(() => {
    if (currentConfig.serverUrl) {
      btnConnect.focus();
    } else {
      inputServerUrl.focus();
    }
  }, 50);

  // Auto-probe local Home Assistant when no server is saved yet
  if (!currentConfig.serverUrl) {
    void probeDefaultLocalServer().then((foundUrl) => {
      if (foundUrl) {
        showDiscoveredServer(foundUrl);
      }
    });
  }
}

function cancelSplash(): void {
  splashCancelled = true;
  if (splashTimer !== null) {
    clearInterval(splashTimer);
    splashTimer = null;
  }
}

async function launchToHomeAssistant(config: AppConfig): Promise<void> {
  const targetUrl = buildTargetUrl(config);
  if (!targetUrl) {
    showSetup(t('invalidUrl'));
    return;
  }

  splashStatus.textContent = t('splashConnecting');
  const probe = await probeServer(config.serverUrl, 4000);
  if (splashCancelled) {
    return;
  }

  if (!probe.ok) {
    showSetup(t('connectionFailed'));
    return;
  }

  // Register remote control keys before leaving the local widget origin
  registerTizenRemoteKeys();
  window.location.assign(targetUrl);
}

function showSplash(config: AppConfig): void {
  if (detachSetupDpad) {
    detachSetupDpad();
    detachSetupDpad = null;
  }

  splashCancelled = false;
  viewSetup.classList.add('hidden');
  viewSplash.classList.remove('hidden');

  const normalized = normalizeServerUrl(config.serverUrl) ?? config.serverUrl;
  const path = normalizeDashboardPath(config.dashboardPath);
  splashTarget.textContent = `${normalized}${path}`;

  const startedAt = Date.now();
  splashProgressBar.style.width = '0%';
  splashStatus.textContent = t('splashCountdown', { seconds: Math.ceil(SPLASH_DURATION_MS / 1000) });

  const handleSplashKey = (event: KeyboardEvent) => {
    const code = event.keyCode;
    if (
      code === KEY_CODES.RETURN ||
      code === KEY_CODES.ESCAPE ||
      code === KEY_CODES.COLOR_RED ||
      code === KEY_CODES.ENTER
    ) {
      event.preventDefault();
      window.removeEventListener('keydown', handleSplashKey);
      showSetup();
    }
  };
  window.addEventListener('keydown', handleSplashKey);

  btnSplashSettings.onclick = () => {
    window.removeEventListener('keydown', handleSplashKey);
    showSetup();
  };

  splashTimer = setInterval(() => {
    if (splashCancelled) {
      window.removeEventListener('keydown', handleSplashKey);
      return;
    }
    const elapsed = Date.now() - startedAt;
    const progress = Math.min(100, (elapsed / SPLASH_DURATION_MS) * 100);
    splashProgressBar.style.width = `${progress}%`;

    const remaining = Math.max(0, Math.ceil((SPLASH_DURATION_MS - elapsed) / 1000));
    if (remaining > 0) {
      splashStatus.textContent = t('splashCountdown', { seconds: remaining });
    }

    if (elapsed >= SPLASH_DURATION_MS) {
      if (splashTimer !== null) {
        clearInterval(splashTimer);
        splashTimer = null;
      }
      window.removeEventListener('keydown', handleSplashKey);
      void launchToHomeAssistant(config);
    }
  }, 100);
}

function bindSetupEvents(): void {
  // Quick helper chips
  const chips = document.querySelectorAll<HTMLButtonElement>('.chip');
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const action = chip.dataset.action;
      const value = chip.dataset.value ?? '';
      const current = inputServerUrl.value.trim();

      if (action === 'prefix') {
        const stripped = current.replace(/^https?:\/\//i, '');
        inputServerUrl.value = `${value}${stripped}`;
      } else if (action === 'suffix') {
        if (!current.endsWith(value)) {
          inputServerUrl.value = `${current.replace(/\/+$/, '')}${value}`;
        }
      } else if (action === 'replace') {
        inputServerUrl.value = value;
      }
      inputServerUrl.focus();
    });
  }

  btnUseDiscovered.addEventListener('click', () => {
    if (discoveredServerUrl) {
      inputServerUrl.value = discoveredServerUrl;
      autodiscoverBanner.classList.add('hidden');
      btnConnect.focus();
    }
  });

  btnToggleSidebar.addEventListener('click', () => {
    setToggleState(!getToggleState());
  });

  btnThemeDark.addEventListener('click', () => {
    applyTheme('dark');
    currentConfig = { ...currentConfig, theme: 'dark' };
    saveConfig(currentConfig);
  });

  btnThemeLight.addEventListener('click', () => {
    applyTheme('light');
    currentConfig = { ...currentConfig, theme: 'light' };
    saveConfig(currentConfig);
  });

  window.addEventListener('ha-tizen-discovered', (event) => {
    const url = (event as CustomEvent<string>).detail;
    if (typeof url === 'string' && url) {
      showDiscoveredServer(url);
    }
  });

  btnTest.addEventListener('click', async () => {
    clearFeedback();
    const draft = readFormConfig();
    const normalized = normalizeServerUrl(draft.serverUrl);
    if (!normalized) {
      showFeedback(t('invalidUrl'), 'error');
      return;
    }
    showFeedback(t('testing'), 'info');
    const result = await probeServer(normalized, 4000);
    if (result.ok) {
      inputServerUrl.value = result.url;
      showFeedback(t('connectionOk'), 'success');
    } else {
      showFeedback(t('connectionFailed'), 'error');
    }
  });

  setupForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFeedback();
    const draft = readFormConfig();
    const normalized = normalizeServerUrl(draft.serverUrl);
    if (!normalized) {
      showFeedback(t('invalidUrl'), 'error');
      return;
    }

    btnConnect.disabled = true;
    showFeedback(t('testing'), 'info');

    const probe = await probeServer(normalized, 4000);
    btnConnect.disabled = false;

    if (!probe.ok) {
      showFeedback(t('connectionFailed'), 'error');
      return;
    }

    currentConfig = {
      serverUrl: probe.url,
      dashboardPath: normalizeDashboardPath(draft.dashboardPath),
      hideSidebar: draft.hideSidebar,
      theme: draft.theme,
    };
    saveConfig(currentConfig);

    const targetUrl = buildTargetUrl(currentConfig);
    if (targetUrl) {
      registerTizenRemoteKeys();
      window.location.assign(targetUrl);
    }
  });
}

function bootstrap(): void {
  applyTranslations(document);
  applyTheme(currentConfig.theme);
  registerTizenRemoteKeys();
  bindSetupEvents();

  const urlParams = new URLSearchParams(window.location.search);
  const forceSetup = urlParams.get('setup') === '1';

  if (!forceSetup && normalizeServerUrl(currentConfig.serverUrl)) {
    showSplash(currentConfig);
  } else {
    showSetup();
  }
}

bootstrap();
