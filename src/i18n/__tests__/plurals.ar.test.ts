/**
 * PLAN Slice 0a AC7: Arabic resolves all six plural categories, natively or via the polyfill.
 * Strings here are Latin placeholders: no Arabic copy lives in tests (Slice 0b guard).
 */
import { PluralRules as PolyfillPluralRules } from '@formatjs/intl-pluralrules';
import { createInstance } from 'i18next';

import { arabicPluralCategories, needsPluralRulesPolyfill } from '@/i18n/intl-polyfills';

const SAMPLES: [number, string][] = [
  [0, 'zero'],
  [1, 'one'],
  [2, 'two'],
  [3, 'few'],
  [11, 'many'],
  [100, 'other'],
];

describe('Arabic plural rules', () => {
  it('the polyfill implementation resolves all six categories', () => {
    // Load the Arabic data into the polyfill class (not Node's ICU) by installing it globally
    // for the duration of the require, exactly as installIntlPolyfills does on Hermes.
    const native = Intl.PluralRules;
    (Intl as { PluralRules: unknown }).PluralRules = PolyfillPluralRules;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- side-effect data module
      jest.isolateModules(() => require('@formatjs/intl-pluralrules/locale-data/ar'));
    } finally {
      (Intl as { PluralRules: unknown }).PluralRules = native;
    }
    const pr = new PolyfillPluralRules('ar');
    expect(SAMPLES.map(([n]) => pr.select(n))).toEqual(SAMPLES.map(([, c]) => c));
    expect([...pr.resolvedOptions().pluralCategories].sort()).toEqual([
      'few',
      'many',
      'one',
      'other',
      'two',
      'zero',
    ]);
  });

  it('this engine resolves all six categories (after installIntlPolyfills)', () => {
    expect(arabicPluralCategories()).toEqual(SAMPLES.map(([, c]) => c));
    expect(needsPluralRulesPolyfill()).toBe(false);
  });

  it('i18next picks the right Arabic plural key for each count', async () => {
    const i = createInstance();
    await i.init({
      lng: 'ar',
      resources: {
        ar: {
          translation: {
            ayah_zero: 'zero',
            ayah_one: 'one',
            ayah_two: 'two',
            ayah_few: 'few',
            ayah_many: 'many',
            ayah_other: 'other',
          },
        },
      },
    });
    // The app's typed keys don't include this test-only resource.
    const t = i.t as unknown as (key: string, options: { count: number }) => string;
    for (const [n, category] of SAMPLES) expect(t('ayah', { count: n })).toBe(category);
  });
});

describe('needsPluralRulesPolyfill', () => {
  const original = Intl.PluralRules;
  afterEach(() => {
    (Intl as { PluralRules: unknown }).PluralRules = original;
  });

  it('is true when the engine has no Intl.PluralRules (Hermes without it)', () => {
    (Intl as { PluralRules: unknown }).PluralRules = undefined;
    expect(needsPluralRulesPolyfill()).toBe(true);
  });

  it('is true when the engine resolves Arabic wrongly', () => {
    (Intl as { PluralRules: unknown }).PluralRules = class {
      static supportedLocalesOf = (l: string[]) => l;
      select = () => 'other';
    };
    expect(needsPluralRulesPolyfill()).toBe(true);
  });
});
