export type Locale = 'en' | 'fr';

const MESSAGES = {
  en: {
    modeDpad: 'D-pad Navigation',
    modeCursor: 'Virtual Cursor',
    sidebarHidden: 'Sidebar hidden',
    sidebarShown: 'Sidebar shown',
    reloading: 'Reloading dashboard…',
    helpTitle: 'Tizen TV Remote Shortcuts',
    keyCh: 'Ch+ / Ch−',
    descCh: 'Next / Previous view',
    keyRed: 'Red (F1)',
    descRed: 'Reload',
    keyGreen: 'Green (F2)',
    descGreen: 'Toggle Sidebar',
    keyYellow: 'Yellow (F3)',
    descYellow: 'Toggle Help',
    keyBlue: 'Blue (F4)',
    descBlue: 'D-pad ↔ Cursor',
    keyBack: 'Back (Esc)',
    descBack: 'Close dialog / Back',
  },
  fr: {
    modeDpad: 'Navigation D-pad',
    modeCursor: 'Curseur virtuel',
    sidebarHidden: 'Sidebar masquée',
    sidebarShown: 'Sidebar affichée',
    reloading: 'Rechargement du dashboard…',
    helpTitle: 'Raccourcis télécommande Tizen TV',
    keyCh: 'Ch+ / Ch−',
    descCh: 'Vue suivante / précédente',
    keyRed: 'Rouge (F1)',
    descRed: 'Recharger',
    keyGreen: 'Vert (F2)',
    descGreen: 'Afficher / masquer sidebar',
    keyYellow: 'Jaune (F3)',
    descYellow: 'Afficher / masquer aide',
    keyBlue: 'Bleu (F4)',
    descBlue: 'D-pad ↔ Curseur',
    keyBack: 'Retour (Échap)',
    descBack: 'Fermer / Retour',
  },
} as const;

export type CompanionMessageKey = keyof typeof MESSAGES.en;

export function detectLocale(lang?: string): Locale {
  const source = (lang ?? (typeof navigator !== 'undefined' ? navigator.language : 'en')).toLowerCase();
  return source.startsWith('fr') ? 'fr' : 'en';
}

export function t(key: CompanionMessageKey, locale?: Locale): string {
  const active = locale ?? detectLocale();
  return MESSAGES[active][key] ?? MESSAGES.en[key];
}
