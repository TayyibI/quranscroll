import { i18n, isRTL, resolveInitialLanguage } from '@/i18n';

describe('i18n setup', () => {
  it('resolves English strings by default', () => {
    expect(i18n.t('home.title', { lng: 'en' })).toBe('Quran Scroll');
  });

  it('serves the pseudo-locale from the same keys', () => {
    expect(i18n.t('home.title', { lng: 'pseudo' })).toMatch(/^\[Ǫúŕáñ Šçŕóľľ ~+\]$/);
  });

  it('marks only the pseudo-locale as right to left', () => {
    expect(isRTL('pseudo')).toBe(true);
    expect(isRTL('en')).toBe(false);
  });

  it('picks the override, then the first supported device language, then English', () => {
    expect(resolveInitialLanguage('pseudo', ['en'])).toBe('pseudo');
    expect(resolveInitialLanguage(undefined, ['fr', 'en'])).toBe('en');
    expect(resolveInitialLanguage(undefined, ['fr', null])).toBe('en');
    expect(resolveInitialLanguage('xx', ['fr'])).toBe('en');
    // The pseudo-locale is never picked up from the device.
    expect(resolveInitialLanguage(undefined, ['pseudo'])).toBe('en');
  });
});
