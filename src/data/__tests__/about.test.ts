import { AboutDataError, buildAboutModel, type SourceRow, TAFSIR_ATTRIBUTION } from '@/data/about';

// Placeholder rows: the real attributions come from the content DB (scripts/__tests__/import.data.test.ts).
const row = (id: string): SourceRow => ({
  id,
  title: `title ${id}`,
  homepage_url: `https://example.org/${id}`,
  attribution: `attribution ${id}`,
  licence_name: `licence ${id}`,
  licence_url: `https://example.org/licence/${id}`,
});
const SOURCES = [
  'tanzil-uthmani',
  'tanzil-simple-clean',
  'tanzil-quran-data',
  'clearquran-allah',
].map(row);
const META = {
  content_version: 'v1',
  tanzil_notice: '#  notice one',
  tanzil_notice_simple_clean: '#  notice two',
  translation: 'clearquran-allah',
};

describe('buildAboutModel', () => {
  it('builds sections in order, passing notices and attributions through unchanged', () => {
    const model = buildAboutModel(SOURCES, META);
    expect(model.contentVersion).toBe('v1');
    expect(model.sections.map((s) => s.id)).toEqual([
      'quranText',
      'searchText',
      'metadata',
      'translation',
      'tafsir',
    ]);
    expect(model.sections[0]).toEqual({
      id: 'quranText',
      attribution: 'attribution tanzil-uthmani',
      attributionUrl: 'https://example.org/tanzil-uthmani',
      licence: {
        label: 'licence tanzil-uthmani',
        url: 'https://example.org/licence/tanzil-uthmani',
      },
      notice: '#  notice one',
    });
    expect(model.sections[1]!.notice).toBe('#  notice two');
    expect(model.sections[2]!.notice).toBeUndefined();
  });

  it('carries the DATA §10 tafsir credit, licence link and changes note', () => {
    const tafsir = buildAboutModel(SOURCES, META).sections.at(-1)!;
    expect(tafsir).toMatchObject(TAFSIR_ATTRIBUTION);
    expect(tafsir.attribution).toContain('Tafsir Center for Quranic Studies (tafsir.net)');
    expect(tafsir.licence).toEqual({
      label: 'CC BY 4.0',
      url: 'https://creativecommons.org/licenses/by/4.0/',
    });
    expect(tafsir.note).toMatch(/AI-generated summaries.*changes were made.*does not endorse/);
  });

  it('omits the translation section when no translation is bundled', () => {
    const model = buildAboutModel(SOURCES.slice(0, 3), { ...META, translation: 'none' });
    expect(model.sections.map((s) => s.id)).not.toContain('translation');
  });

  it.each([
    ['a missing sources row', SOURCES.slice(1), META, /no sources row "tanzil-uthmani"/],
    [
      'an empty attribution',
      [{ ...row('tanzil-uthmani'), attribution: '' }, ...SOURCES.slice(1)],
      META,
      /empty attribution/,
    ],
    ['a missing notice', SOURCES, { ...META, tanzil_notice: '' }, /no meta "tanzil_notice"/],
    ['a missing translation row', SOURCES.slice(0, 3), META, /no sources row "clearquran-allah"/],
  ])('refuses %s', (_name, sources, meta, message) => {
    expect(() => buildAboutModel(sources, meta)).toThrow(AboutDataError);
    expect(() => buildAboutModel(sources, meta)).toThrow(message);
  });
});
