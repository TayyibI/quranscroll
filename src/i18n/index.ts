import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { installIntlPolyfills } from './intl-polyfills';
import en from './locales/en.json';
import { pseudoLocalizeTree } from './pseudo';

installIntlPolyfills();

/** Interface languages in this build. Arabic joins in Slice 7 (after E6 review). */
export const interfaceLanguages = ['en', 'pseudo'] as const;
export type InterfaceLanguage = (typeof interfaceLanguages)[number];

export const resources = {
  en: { translation: en },
  pseudo: { translation: pseudoLocalizeTree(en) },
} as const;

/** Text direction of the interface. The pseudo-locale is right to left on purpose. */
export function isRTL(language: InterfaceLanguage): boolean {
  return language === 'pseudo';
}

/**
 * `EXPO_PUBLIC_UI_LOCALE=pseudo` (development and e2e builds) forces the pseudo-locale.
 * Otherwise the first supported device language, falling back to English.
 */
export function resolveInitialLanguage(
  override: string | undefined = process.env.EXPO_PUBLIC_UI_LOCALE,
  deviceLanguages: readonly (string | null)[] = getLocales().map((l) => l.languageCode),
): InterfaceLanguage {
  if (override && (interfaceLanguages as readonly string[]).includes(override)) {
    return override as InterfaceLanguage;
  }
  const device = deviceLanguages.find(
    (code): code is InterfaceLanguage =>
      !!code && code !== 'pseudo' && (interfaceLanguages as readonly string[]).includes(code),
  );
  return device ?? 'en';
}

export const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: resolveInitialLanguage(),
  fallbackLng: 'en',
  supportedLngs: [...interfaceLanguages],
  interpolation: { escapeValue: false }, // React already escapes.
  returnNull: false,
  initAsync: false,
});
