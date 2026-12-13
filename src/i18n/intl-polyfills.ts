/**
 * Intl.PluralRules for i18next plurals (ARCHITECTURE §5.4, PLAN Slice 0a AC7).
 *
 * Arabic needs six categories (zero, one, two, few, many, other). Hermes' support for
 * Intl.PluralRules has not been confirmed on device for this SDK (see DECISIONS D-061), so we
 * install the FormatJS polyfill whenever the native implementation is missing or cannot resolve
 * Arabic correctly. On engines with full ICU (Node, JSC) this is a no-op.
 */

const ARABIC_EXPECTED: readonly [number, Intl.LDMLPluralRule][] = [
  [0, 'zero'],
  [1, 'one'],
  [2, 'two'],
  [3, 'few'],
  [11, 'many'],
  [100, 'other'],
];

/** True when Intl.PluralRules is absent or resolves Arabic cardinals wrongly. */
export function needsPluralRulesPolyfill(): boolean {
  try {
    if (typeof Intl === 'undefined' || typeof Intl.PluralRules !== 'function') return true;
    if (Intl.PluralRules.supportedLocalesOf(['ar', 'en']).length < 2) return true;
    const ar = new Intl.PluralRules('ar');
    return ARABIC_EXPECTED.some(([n, category]) => ar.select(n) !== category);
  } catch {
    return true;
  }
}

/** The Arabic category for each sample number, as this engine resolves it. For diagnostics and tests. */
export function arabicPluralCategories(): Intl.LDMLPluralRule[] {
  const ar = new Intl.PluralRules('ar');
  return ARABIC_EXPECTED.map(([n]) => ar.select(n));
}

export function installIntlPolyfills(): void {
  if (!needsPluralRulesPolyfill()) return;
  // Synchronous on purpose: i18next must see the polyfill before it initialises.
  /* eslint-disable @typescript-eslint/no-require-imports */
  require('@formatjs/intl-pluralrules/polyfill-force');
  require('@formatjs/intl-pluralrules/locale-data/en');
  require('@formatjs/intl-pluralrules/locale-data/ar');
  /* eslint-enable @typescript-eslint/no-require-imports */
}
