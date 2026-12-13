/**
 * About & Licences model (DATA §10, PRODUCT Q4), built from the content DB's `sources` and `meta`
 * tables. Attributions and the Tanzil notices are read from the DB, which the import copied from
 * the source files. They are never retyped here. The one exception is the tafsir credit: tafsir is
 * served by the backend, not bundled, so it has no `sources` row.
 *
 * Wiring to the bundled DB (expo-sqlite) is PLAN Slice 1b. Still to come: the font OFL texts
 * (Slice 2, when the fonts are embedded) and the audio credit (Slice 12, gate E4).
 */

export type SourceRow = {
  id: string;
  title: string;
  homepage_url: string;
  attribution: string;
  licence_name: string;
  licence_url: string;
};

export type AboutLink = { label: string; url: string };

export type AboutSectionId = 'quranText' | 'searchText' | 'metadata' | 'translation' | 'tafsir';

export type AboutSection = {
  id: AboutSectionId;
  /** Exact attribution text (DATA §10), shown as a link to `attributionUrl`. */
  attribution: string;
  attributionUrl: string;
  licence: AboutLink;
  /** A licence notice to show verbatim, as stored (Tanzil: from the downloaded file). */
  notice?: string;
  /** Extra sentence shown with the attribution, verbatim. */
  note?: string;
};

export type AboutModel = { contentVersion: string; sections: AboutSection[] };

/** DATA §10, final wording. Not in `sources`: the tafsir is server-side, never bundled. */
export const TAFSIR_ATTRIBUTION = {
  attribution:
    "Source: Al-Mukhtasar fi Tafsir al-Qur'an al-Karim — Tafsir Center for Quranic Studies (tafsir.net)",
  attributionUrl: 'https://tafsir.net',
  licence: { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  note: 'Explanations in this app are AI-generated summaries of this source; changes were made. The Tafsir Center does not endorse this app.',
} as const;

export class AboutDataError extends Error {}

export function buildAboutModel(
  sources: readonly SourceRow[],
  meta: Readonly<Record<string, string>>,
): AboutModel {
  const source = (id: string) => {
    const row = sources.find((s) => s.id === id);
    if (!row) throw new AboutDataError(`content DB has no sources row "${id}"`);
    for (const key of ['attribution', 'licence_name', 'licence_url', 'homepage_url'] as const) {
      if (!row[key]) throw new AboutDataError(`sources row "${id}" has an empty ${key}`);
    }
    return row;
  };
  const metaValue = (key: string) => {
    const value = meta[key];
    if (!value) throw new AboutDataError(`content DB has no meta "${key}"`);
    return value;
  };
  const fromSource = (id: AboutSectionId, row: SourceRow, notice?: string): AboutSection => ({
    id,
    attribution: row.attribution,
    attributionUrl: row.homepage_url,
    licence: { label: row.licence_name, url: row.licence_url },
    ...(notice === undefined ? {} : { notice }),
  });

  const sections: AboutSection[] = [
    fromSource('quranText', source('tanzil-uthmani'), metaValue('tanzil_notice')),
    fromSource(
      'searchText',
      source('tanzil-simple-clean'),
      metaValue('tanzil_notice_simple_clean'),
    ),
    fromSource('metadata', source('tanzil-quran-data')),
  ];
  const translation = metaValue('translation');
  if (translation !== 'none') sections.push(fromSource('translation', source(translation)));
  sections.push({
    id: 'tafsir',
    ...TAFSIR_ATTRIBUTION,
    licence: { ...TAFSIR_ATTRIBUTION.licence },
  });

  return { contentVersion: metaValue('content_version'), sections };
}
