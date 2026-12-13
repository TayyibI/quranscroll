/**
 * A tiny synthetic corpus in Tanzil's formats, ASCII only, for exercising the whole import without
 * any Quran text (CLAUDE.md hard rule). Expected counts are passed to `runImport` via `expected`.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { tanzilNoticeBytes, xmlHeaderBytes } from './source-scan.ts';

export const SYNTHETIC = {
  surahAyahs: [3, 2, 4] as const,
  juzStarts: [
    [1, 1],
    [2, 2],
  ] as const,
  expected: { surahs: 3, ayahs: 9, juzs: 2 },
};

export const FILES = {
  uthmani: 'data-sources/tanzil-uthmani.txt',
  clean: 'data-sources/tanzil-simple-clean.txt',
  meta: 'data-sources/quran-data.xml',
  zip: 'data-sources/clearquran-allah-edition.zip',
} as const;

const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex');

/** Ayah text for the fixture. 2:1 starts with 1:1 plus a space, to exercise the basmala report. */
export function syntheticAyah(script: 'u' | 'c', surah: number, ayah: number): string {
  if (surah === 1 && ayah === 1) return `OPENING ${script}`;
  if (surah === 2 && ayah === 1) return `OPENING ${script} then more`;
  // Trailing double space: the import must keep it (no trimming).
  return `${script}-${surah}-${ayah} words  `;
}

function tanzilFile(script: 'u' | 'c', eol = '\n'): string {
  const lines: string[] = [];
  SYNTHETIC.surahAyahs.forEach((n, i) => {
    for (let a = 1; a <= n; a += 1) lines.push(`${i + 1}|${a}|${syntheticAyah(script, i + 1, a)}`);
  });
  lines.push('', '#  FIXTURE NOTICE', `#  Script: ${script}`, '#', '#  Keep this block.', '');
  return lines.join(eol);
}

function xmlFile(): string {
  let start = 0;
  const suras = SYNTHETIC.surahAyahs.map((n, i) => {
    const el = `\t\t<sura index="${i + 1}" ayas="${n}" start="${start}" name="N${i + 1}" tname="T${i + 1}" ename="E${i + 1}" type="${i === 1 ? 'Medinan' : 'Meccan'}" order="${i + 10}" rukus="1"/>`;
    start += n;
    return el;
  });
  const juzs = SYNTHETIC.juzStarts.map(
    ([s, a], i) => `\t\t<juz index="${i + 1}" sura="${s}" aya="${a}"/>`,
  );
  return [
    '<?xml version="1.0" encoding="utf-8" ?>',
    '<!--',
    '  FIXTURE METADATA HEADER',
    '  License: fixture',
    '-->',
    '<quran type="metadata" version="1.0">',
    '\t<suras alias="chapters">',
    ...suras,
    '\t</suras>',
    '\t<juzs alias="parts">',
    ...juzs,
    '\t</juzs>',
    '</quran>',
    '',
  ].join('\n');
}

/** Rewrites CHECKSUMS and NOTICES from the files currently on disk (as a human would after a download). */
export function writeManifests(
  root: string,
  files: readonly string[] = [FILES.uthmani, FILES.clean, FILES.meta],
): void {
  const read = (f: string) => fs.readFileSync(path.join(root, f));
  const checksums = files.map((f) => {
    const opts =
      f === FILES.meta ? '-' : 'pause_marks=true;sajdah=true;rub_el_hizb=true;tatweel=false';
    return [
      hash(read(f)),
      f,
      'https://tanzil.net/download/',
      '2026-12-14',
      opts,
      'docs/licences/fixture/evidence.txt',
    ].join('\t');
  });
  const notices = files
    .filter((f) => f !== FILES.zip)
    .map((f) =>
      [hash(f === FILES.meta ? xmlHeaderBytes(read(f)) : tanzilNoticeBytes(read(f))), f].join('\t'),
    );
  fs.writeFileSync(
    path.join(root, 'data-sources/CHECKSUMS'),
    `# fixture\n${checksums.join('\n')}\n`,
  );
  fs.writeFileSync(path.join(root, 'data-sources/NOTICES'), `# fixture\n${notices.join('\n')}\n`);
}

export function makeSyntheticCorpus(root: string, opts: { eol?: string } = {}): void {
  fs.mkdirSync(path.join(root, 'data-sources'), { recursive: true });
  fs.mkdirSync(path.join(root, 'docs/licences/fixture'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs/licences/fixture/evidence.txt'), 'fixture evidence\n');
  fs.writeFileSync(path.join(root, FILES.uthmani), tanzilFile('u', opts.eol));
  fs.writeFileSync(path.join(root, FILES.clean), tanzilFile('c', opts.eol));
  fs.writeFileSync(path.join(root, FILES.meta), xmlFile());
  writeManifests(root);
}
