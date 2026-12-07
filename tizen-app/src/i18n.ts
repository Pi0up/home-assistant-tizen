export type Locale = 'en' | 'fr';

const MESSAGES = {
  en: {
    appTitle: 'Home Assistant',
    setupTitle: 'Home Assistant for Tizen TV',
    setupSubtitle: 'Connect your Samsung TV to your existing Lovelace dashboard.',
    serverUrlLabel: 'Home Assistant Server URL',
    dashboardPathLabel: 'Dashboard Path (optional, e.g. /lovelace/tv)',
    hideSidebarTitle: 'Clean TV Mode (Hide Sidebar)',
    hideSidebarDesc: 'Automatically hide the Home Assistant sidebar on TV.',
    themeTitle: 'Appearance',
    themeDark: 'Dark',
    themeLight: 'Light',
    scanningLan: 'Searching local network for Home Assistant…',
    connectBtn: 'Save & Connect',
    testBtn: 'Test Connection',
    testing: 'Checking connection…',
    connectionOk: 'Home Assistant is reachable!',
    connectionFailed: 'Could not reach Home Assistant. Check the URL and make sure your TV is on the same network.',
    invalidUrl: 'Please enter a valid http:// or https:// URL.',
    splashConnecting: 'Connecting to Home Assistant…',
    splashCountdown: 'Opening in {seconds}s…',
    splashHint: 'Press Back / Return to open Settings',
    openSettings: 'Open Settings',
    detectedLabel: 'Home Assistant detected at {url}',
    useDetected: 'Use this server',
    footerNavHint: 'Use remote arrows to navigate • OK to select • Back to exit',
  },
  fr: {
    appTitle: 'Home Assistant',
    setupTitle: 'Home Assistant pour Tizen TV',
    setupSubtitle: 'Connectez votre TV Samsung à votre dashboard Lovelace existant.',
    serverUrlLabel: 'URL du serveur Home Assistant',
    dashboardPathLabel: 'Chemin du dashboard (optionnel, ex. /lovelace/tv)',
    hideSidebarTitle: 'Mode TV épuré (masquer la sidebar)',
    hideSidebarDesc: 'Masque automatiquement la barre latérale sur la TV.',
    themeTitle: 'Apparence',
    themeDark: 'Sombre',
    themeLight: 'Clair',
    scanningLan: 'Recherche de Home Assistant sur le réseau local…',
    connectBtn: 'Enregistrer et connecter',
    testBtn: 'Tester la connexion',
    testing: 'Vérification de la connexion…',
    connectionOk: 'Home Assistant est joignable !',
    connectionFailed: 'Impossible de joindre Home Assistant. Vérifiez l’URL et que la TV est sur le même réseau.',
    invalidUrl: 'Veuillez saisir une URL valide commençant par http:// ou https://.',
    splashConnecting: 'Connexion à Home Assistant…',
    splashCountdown: 'Ouverture dans {seconds} s…',
    splashHint: 'Appuyez sur Retour pour ouvrir les réglages',
    openSettings: 'Ouvrir les réglages',
    detectedLabel: 'Home Assistant détecté sur {url}',
    useDetected: 'Utiliser ce serveur',
    footerNavHint: 'Flèches pour naviguer • OK pour valider • Retour pour quitter',
  },
} as const;

export type MessageKey = keyof typeof MESSAGES.en;

export function detectLocale(lang?: string): Locale {
  const source = (lang ?? (typeof navigator !== 'undefined' ? navigator.language : 'en')).toLowerCase();
  return source.startsWith('fr') ? 'fr' : 'en';
}

export function t(key: MessageKey, params?: Record<string, string | number>, locale?: Locale): string {
  const activeLocale = locale ?? detectLocale();
  let template: string = MESSAGES[activeLocale][key] ?? MESSAGES.en[key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      template = template.replace(`{${k}}`, String(v));
    }
  }
  return template;
}

export function applyTranslations(root: ParentNode = document, locale?: Locale): void {
  const elements = root.querySelectorAll<HTMLElement>('[data-i18n]');
  for (const el of elements) {
    const key = el.getAttribute('data-i18n') as MessageKey | null;
    if (key && key in MESSAGES.en) {
      el.textContent = t(key, undefined, locale);
    }
  }
}
