import { describe, expect, it } from 'vitest';
import { detectLocale, t } from '../tizen-app/src/i18n';

describe('tizen-app i18n', () => {
  it('detects French and defaults to English for other locales', () => {
    expect(detectLocale('fr-FR')).toBe('fr');
    expect(detectLocale('fr-CA')).toBe('fr');
    expect(detectLocale('en-US')).toBe('en');
    expect(detectLocale('de-DE')).toBe('en');
  });

  it('interpolates parameters properly', () => {
    expect(t('splashCountdown', { seconds: 2 }, 'en')).toBe('Opening in 2s…');
    expect(t('splashCountdown', { seconds: 2 }, 'fr')).toBe('Ouverture dans 2 s…');
  });
});
