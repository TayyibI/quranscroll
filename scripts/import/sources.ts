/**
 * The bundled sources and their attribution (DATA §1, §10; final wording, do not paraphrase).
 * Licence terms are not repeated here: the Tanzil notice is copied verbatim from each downloaded
 * file into `meta`, and every row points at the archived licence evidence from CHECKSUMS.
 */
export type SourceId =
  'tanzil-uthmani' | 'tanzil-simple-clean' | 'tanzil-quran-data' | 'clearquran-allah';

export type SourceSpec = {
  id: SourceId;
  /** Input path, relative to the repository root, as listed in CHECKSUMS. */
  path: string;
  title: string;
  publisher: string;
  homepageUrl: string;
  attribution: string;
  licenceName: string;
  licenceUrl: string;
  /** Tanzil text files must carry a `#` notice block, checked against NOTICES. */
  tanzilNotice: boolean;
};

export const SOURCES: readonly SourceSpec[] = [
  {
    id: 'tanzil-uthmani',
    path: 'data-sources/tanzil-uthmani.txt',
    title: 'Tanzil Quran Text (Uthmani)',
    publisher: 'Tanzil Project',
    homepageUrl: 'https://tanzil.net',
    // DATA §10: the notice verbatim (meta.tanzil_notice) plus a link to tanzil.net.
    // "Text: Tanzil.net" is the short credit DATA §2 prescribes for share images.
    attribution: 'Text: Tanzil.net',
    licenceName: 'Tanzil terms of use',
    licenceUrl: 'https://tanzil.net/docs/text_license',
    tanzilNotice: true,
  },
  {
    id: 'tanzil-simple-clean',
    path: 'data-sources/tanzil-simple-clean.txt',
    title: 'Tanzil Quran Text (Simple Clean), search only',
    publisher: 'Tanzil Project',
    homepageUrl: 'https://tanzil.net',
    attribution: 'Text: Tanzil.net',
    licenceName: 'Tanzil terms of use',
    licenceUrl: 'https://tanzil.net/docs/text_license',
    tanzilNotice: true,
  },
  {
    id: 'tanzil-quran-data',
    path: 'data-sources/quran-data.xml',
    title: 'Tanzil Quran metadata',
    publisher: 'Tanzil Project',
    homepageUrl: 'https://tanzil.net',
    attribution: 'Quran metadata: Tanzil Project (tanzil.net), CC BY 3.0.',
    licenceName: 'CC BY 3.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/3.0/',
    tanzilNotice: false,
  },
  {
    id: 'clearquran-allah',
    path: 'data-sources/clearquran-allah-edition.zip',
    title: 'ClearQuran, Allah Edition',
    publisher: 'Talal Itani',
    homepageUrl: 'https://clearquran.com',
    attribution: 'Translation by Talal Itani, ClearQuran.com',
    licenceName: 'CC BY-ND 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-nd/4.0/',
    tanzilNotice: false,
  },
];

export function sourceSpec(id: SourceId): SourceSpec {
  const spec = SOURCES.find((s) => s.id === id);
  if (!spec) throw new Error(`unknown source ${id}`);
  return spec;
}
