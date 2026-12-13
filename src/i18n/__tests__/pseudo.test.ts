import en from '@/i18n/locales/en.json';
import { PSEUDO_EXPANSION, pseudoLocalizeString, pseudoLocalizeTree } from '@/i18n/pseudo';

describe('pseudo-locale', () => {
  it('accents letters, brackets the string and expands it by at least 40%', () => {
    const out = pseudoLocalizeString('Quran Scroll');
    expect(out).toMatch(/^\[Ǫúŕáñ Šçŕóľľ ~+\]$/);
    expect(out.length).toBeGreaterThanOrEqual(
      Math.ceil('Quran Scroll'.length * (1 + PSEUDO_EXPANSION)),
    );
  });

  it('leaves interpolation and Trans placeholders intact', () => {
    const out = pseudoLocalizeString('Hello {{name}}, read <1>{{count}}</1> ayahs');
    expect(out).toContain('{{name}}');
    expect(out).toContain('<1>{{count}}</1>');
    expect(out).toContain('Ĥéľľó');
  });

  it('keeps the same key tree as English', () => {
    const keys = (o: object, p = ''): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        typeof v === 'string' ? [p + k] : keys(v, `${p}${k}.`),
      );
    expect(keys(pseudoLocalizeTree(en))).toEqual(keys(en));
  });
});
