/**
 * The content import (ARCHITECTURE §2.3, PLAN Slice 1a). Steps:
 *  1. hash every input and compare with CHECKSUMS; require archived licence evidence
 *  2. compare each Tanzil licence notice/header with NOTICES
 *  3. parse without transforming bytes; cross-check text against metadata
 *  4. write content.db (+ translation DB)
 *  5. read every Arabic row back and byte-compare with its source slice
 *  6. detect inline end-of-ayah numbers (D-030) and a basmala prefix on first ayahs (report only)
 *  7. write canonical dumps and the import report
 * Outputs are written to a temp directory and moved into place only if every step passed.
 */
import fs from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';

import { decodeUtf8, sha256 } from './bytes.ts';
import {
  type ChecksumEntry,
  parseChecksums,
  parseNotices,
  readManifest,
  readVerified,
  requireLicenceEvidence,
} from './checksums.ts';
import { parseClearQuran, readZip, type TranslationRow } from './clearquran.ts';
import { canonicalDump } from './dump.ts';
import { ImportError } from './errors.ts';
import { parseQuranData, type QuranData } from './quran-data.ts';
import {
  CONTENT_SCHEMA,
  EXPECTED,
  IMPORTER_VERSION,
  SCHEMA_VERSION,
  TRANSLATION_SCHEMA,
} from './schema.ts';
import { SOURCES, type SourceSpec } from './sources.ts';
import { parseTanzilText, type Span, spanBytes, type TanzilText } from './tanzil-text.ts';

export const OUTPUT_FILES = {
  contentDb: 'content.db',
  contentDump: 'content.dump.sql',
  translationDb: 'translation-en-clearquran.db',
  translationDump: 'translation-en-clearquran.dump.sql',
  report: 'import-report.json',
} as const;

export type ImportOptions = {
  /** Repository root: CHECKSUMS paths are relative to it. */
  root: string;
  /** Where the outputs go (default `<root>/assets/db`). */
  outDir?: string;
  /** Build content.db only; the report records that the translation was NOT imported. */
  withoutTranslation?: boolean;
  /** Overridable only so tests can run the whole pipeline on a small synthetic corpus. */
  expected?: { surahs: number; ayahs: number; juzs: number };
  checksumsPath?: string;
  noticesPath?: string;
  now?: Date;
};

/** Inline end-of-ayah numbers: ornate parentheses, end-of-ayah sign, Arabic-Indic digits (D-030). */
const AYAH_NUMBER_MARKS = /[﴾﴿۝٠-٩۰-۹]/u;

type Loaded = { spec: SourceSpec; entry: ChecksumEntry; bytes: Buffer; licence: string };

function load(root: string, entries: ChecksumEntry[], spec: SourceSpec): Loaded {
  const entry = entries.find((e) => e.path === spec.path);
  const bytes = readVerified(root, entries, spec.path);
  return { spec, entry: entry!, bytes, licence: requireLicenceEvidence(root, entry!) };
}

function checkNotice(
  notices: { sha256: string; path: string }[],
  file: string,
  bytes: Buffer,
  span: Span,
): void {
  const recorded = notices.find((n) => n.path === file);
  if (!recorded) throw new ImportError('has no line in data-sources/NOTICES', file);
  const actual = sha256(spanBytes(bytes, span));
  if (actual !== recorded.sha256) {
    throw new ImportError(
      `licence notice changed: NOTICES has ${recorded.sha256}, file's notice is ${actual}. ` +
        'Read the new terms before accepting them (DATA §0)',
      file,
    );
  }
}

function checkConsistency(
  uthmani: TanzilText,
  clean: TanzilText,
  meta: QuranData,
  expected: NonNullable<ImportOptions['expected']>,
  files: { uthmani: string; clean: string; meta: string },
): void {
  if (uthmani.ayahs.length !== expected.ayahs) {
    throw new ImportError(
      `has ${uthmani.ayahs.length} ayahs, expected ${expected.ayahs}`,
      files.uthmani,
    );
  }
  if (clean.ayahs.length !== uthmani.ayahs.length) {
    throw new ImportError(
      `has ${clean.ayahs.length} ayahs; Uthmani has ${uthmani.ayahs.length}`,
      files.clean,
    );
  }
  clean.ayahs.forEach((a, i) => {
    const u = uthmani.ayahs[i]!;
    if (a.surah !== u.surah || a.ayah !== u.ayah) {
      throw new ImportError(
        `line ${a.line} is ${a.surah}:${a.ayah}; Uthmani has ${u.surah}:${u.ayah}`,
        files.clean,
      );
    }
  });

  const { surahs, juzs } = meta;
  if (surahs.length !== expected.surahs) {
    throw new ImportError(
      `has ${surahs.length} <sura> elements, expected ${expected.surahs}`,
      files.meta,
    );
  }
  const textCounts = new Map<number, number>();
  for (const a of uthmani.ayahs) textCounts.set(a.surah, (textCounts.get(a.surah) ?? 0) + 1);
  if (textCounts.size !== expected.surahs) {
    throw new ImportError(
      `has ${textCounts.size} surahs, expected ${expected.surahs}`,
      files.uthmani,
    );
  }
  let cumulative = 0;
  surahs.forEach((s, i) => {
    if (s.index !== i + 1)
      throw new ImportError(`<sura> #${i + 1} has index ${s.index}`, files.meta);
    if (s.start !== cumulative) {
      throw new ImportError(
        `surah ${s.index}: start=${s.start}, expected ${cumulative}`,
        files.meta,
      );
    }
    const inText = textCounts.get(s.index) ?? 0;
    if (s.ayas !== inText) {
      throw new ImportError(
        `surah ${s.index}: metadata says ${s.ayas} ayahs, ${files.uthmani} has ${inText}`,
        files.meta,
      );
    }
    cumulative += s.ayas;
  });
  if (cumulative !== expected.ayahs) {
    throw new ImportError(
      `ayah counts sum to ${cumulative}, expected ${expected.ayahs}`,
      files.meta,
    );
  }

  if (juzs.length !== expected.juzs) {
    throw new ImportError(
      `has ${juzs.length} <juz> elements, expected ${expected.juzs}`,
      files.meta,
    );
  }
  let previous = 0;
  juzs.forEach((j, i) => {
    if (j.index !== i + 1)
      throw new ImportError(`<juz> #${i + 1} has index ${j.index}`, files.meta);
    const s = surahs[j.sura - 1];
    if (!s || j.aya < 1 || j.aya > s.ayas) {
      throw new ImportError(
        `juz ${j.index} starts at ${j.sura}:${j.aya}, which doesn't exist`,
        files.meta,
      );
    }
    const id = s.start + j.aya;
    if (i === 0 && id !== 1)
      throw new ImportError(`juz 1 starts at ayah_id ${id}, not 1`, files.meta);
    if (id <= previous)
      throw new ImportError(`juz ${j.index} does not start after juz ${j.index - 1}`, files.meta);
    previous = id;
  });
}

function sameBytes(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && a.equals(b);
}

export type ImportReport = ReturnType<typeof runImport>;

export function runImport(options: ImportOptions) {
  const root = path.resolve(options.root);
  const outDir = path.resolve(options.outDir ?? path.join(root, 'assets/db'));
  const expected = options.expected ?? EXPECTED;
  const withTranslation = !options.withoutTranslation;
  const checksumsPath = options.checksumsPath ?? 'data-sources/CHECKSUMS';
  const noticesPath = options.noticesPath ?? 'data-sources/NOTICES';

  // Step 1: checksums and licence evidence.
  const entries = parseChecksums(readManifest(root, checksumsPath), checksumsPath);
  const notices = parseNotices(readManifest(root, noticesPath), noticesPath);
  const wanted = SOURCES.filter((s) => withTranslation || s.id !== 'clearquran-allah');
  const loaded = new Map(wanted.map((spec) => [spec.id, load(root, entries, spec)]));
  const get = (id: SourceSpec['id']) => loaded.get(id)!;

  // Steps 2–3: parse, check notices, cross-check.
  const uSrc = get('tanzil-uthmani');
  const cSrc = get('tanzil-simple-clean');
  const mSrc = get('tanzil-quran-data');
  const uthmani = parseTanzilText(uSrc.bytes, uSrc.spec.path);
  const clean = parseTanzilText(cSrc.bytes, cSrc.spec.path);
  const quranData = parseQuranData(mSrc.bytes, mSrc.spec.path);
  checkNotice(notices, uSrc.spec.path, uSrc.bytes, uthmani.notice);
  checkNotice(notices, cSrc.spec.path, cSrc.bytes, clean.notice);
  checkNotice(notices, mSrc.spec.path, mSrc.bytes, quranData.header);
  checkConsistency(uthmani, clean, quranData, expected, {
    uthmani: uSrc.spec.path,
    clean: cSrc.spec.path,
    meta: mSrc.spec.path,
  });

  let translationRows: TranslationRow[] | null = null;
  let zipEntries: { name: string; sha256: string; bytes: number }[] = [];
  if (withTranslation) {
    const tSrc = get('clearquran-allah');
    const zip = readZip(tSrc.bytes, tSrc.spec.path);
    zipEntries = zip.map((e) => ({ name: e.name, sha256: e.sha256, bytes: e.bytes.length }));
    translationRows = parseClearQuran(zip, tSrc.spec.path);
  }

  const contentVersion = sha256(
    Buffer.from(
      JSON.stringify({
        importer: IMPORTER_VERSION,
        schema: SCHEMA_VERSION,
        inputs: [...loaded.values()].map((l) => [l.spec.path, l.entry.sha256]).sort(),
      }),
    ),
  ).slice(0, 16);

  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(outDir, '.import-'));
  try {
    // Step 4: content.db.
    const contentPath = path.join(tmp, OUTPUT_FILES.contentDb);
    const db = new Database(contentPath);
    db.pragma('page_size = 4096');
    db.pragma('journal_mode = DELETE');
    db.pragma('foreign_keys = ON');
    db.pragma(`user_version = ${SCHEMA_VERSION}`);
    db.exec(CONTENT_SCHEMA);

    const text = (src: { bytes: Buffer }, span: Span, file: string) =>
      decodeUtf8(spanBytes(src.bytes, span), file);
    const uthmaniFlag = uthmani.ayahs.some((a) =>
      AYAH_NUMBER_MARKS.test(text(uthmani, a.text, uSrc.spec.path)),
    );
    const cleanFlag = clean.ayahs.some((a) =>
      AYAH_NUMBER_MARKS.test(text(clean, a.text, cSrc.spec.path)),
    );
    const metaRows: [string, string][] = [
      ['content_version', contentVersion],
      ['schema_version', String(SCHEMA_VERSION)],
      ['importer_version', IMPORTER_VERSION],
      ['surah_count', String(quranData.surahs.length)],
      ['ayah_count', String(uthmani.ayahs.length)],
      // DATA §2, D-056: the Tanzil notice verbatim, as the file has it.
      ['tanzil_notice', text(uthmani, uthmani.notice, uSrc.spec.path)],
      ['tanzil_notice_simple_clean', text(clean, clean.notice, cSrc.spec.path)],
      ['quran_data_header', text(mSrc, quranData.header, mSrc.spec.path)],
      ['translation', withTranslation ? 'clearquran-allah' : 'none'],
    ];

    db.transaction(() => {
      const insSurah = db.prepare(
        `INSERT INTO surah VALUES (@surah, @name_ar, @name_en, @name_translit, @ayah_count,
                                   @first_ayah_id, @revelation_type, @revelation_order)`,
      );
      for (const s of quranData.surahs) {
        insSurah.run({
          surah: s.index,
          name_ar: s.name,
          name_en: s.ename,
          name_translit: s.tname,
          ayah_count: s.ayas,
          first_ayah_id: s.start + 1,
          revelation_type: s.type,
          revelation_order: s.order,
        });
      }
      const insAyah = db.prepare('INSERT INTO ayah VALUES (?, ?, ?, ?)');
      const insClean = db.prepare('INSERT INTO search_simple_clean VALUES (?, ?)');
      uthmani.ayahs.forEach((a, i) => {
        insAyah.run(i + 1, a.surah, a.ayah, text(uthmani, a.text, uSrc.spec.path));
        insClean.run(i + 1, text(clean, clean.ayahs[i]!.text, cSrc.spec.path));
      });
      db.exec(`INSERT INTO search_simple_clean_fts (search_simple_clean_fts) VALUES ('rebuild')`);
      const insJuz = db.prepare('INSERT INTO juz VALUES (?, ?)');
      for (const j of quranData.juzs)
        insJuz.run(j.index, quranData.surahs[j.sura - 1]!.start + j.aya);
      const insFlag = db.prepare('INSERT INTO script_flags VALUES (?, ?)');
      insFlag.run('uthmani', uthmaniFlag ? 1 : 0);
      insFlag.run('simple_clean', cleanFlag ? 1 : 0);
      const insSource = db.prepare(
        `INSERT INTO sources VALUES (@id, @title, @publisher, @homepage_url, @input_path, @sha256,
           @download_url, @downloaded, @download_options, @attribution, @licence_name, @licence_url,
           @licence_archive_path)`,
      );
      for (const l of loaded.values()) {
        insSource.run({
          id: l.spec.id,
          title: l.spec.title,
          publisher: l.spec.publisher,
          homepage_url: l.spec.homepageUrl,
          input_path: l.spec.path,
          sha256: l.entry.sha256,
          download_url: l.entry.url,
          downloaded: l.entry.date,
          download_options:
            Object.entries(l.entry.options)
              .map(([k, v]) => `${k}=${v}`)
              .join(';') || '-',
          attribution: l.spec.attribution,
          licence_name: l.spec.licenceName,
          licence_url: l.spec.licenceUrl,
          licence_archive_path: l.licence,
        });
      }
      const insMeta = db.prepare('INSERT INTO meta VALUES (?, ?)');
      for (const [k, v] of metaRows) insMeta.run(k, v);
    })();

    // Step 5: read everything back as bytes and compare with the source slices.
    const blobs = (sql: string) => db.prepare(sql).raw().all() as [number, Buffer][];
    const mismatch = (what: string, file: string) => {
      throw new ImportError(`read-back of ${what} differs from the source bytes`, file);
    };
    blobs('SELECT ayah_id, CAST(text AS BLOB) FROM ayah ORDER BY ayah_id').forEach(([id, b], i) => {
      const a = uthmani.ayahs[i]!;
      if (id !== i + 1 || !sameBytes(b, spanBytes(uthmani.bytes, a.text)))
        mismatch(`${a.surah}:${a.ayah}`, uSrc.spec.path);
    });
    blobs('SELECT ayah_id, CAST(text AS BLOB) FROM search_simple_clean ORDER BY ayah_id').forEach(
      ([id, b], i) => {
        const a = clean.ayahs[i]!;
        if (id !== i + 1 || !sameBytes(b, spanBytes(clean.bytes, a.text)))
          mismatch(`${a.surah}:${a.ayah}`, cSrc.spec.path);
      },
    );
    const metaBlob = (key: string) =>
      (
        db.prepare('SELECT CAST(value AS BLOB) FROM meta WHERE key = ?').raw().get(key) as [Buffer]
      )[0];
    if (!sameBytes(metaBlob('tanzil_notice'), spanBytes(uthmani.bytes, uthmani.notice)))
      mismatch('meta.tanzil_notice', uSrc.spec.path);
    if (!sameBytes(metaBlob('tanzil_notice_simple_clean'), spanBytes(clean.bytes, clean.notice)))
      mismatch('meta.tanzil_notice_simple_clean', cSrc.spec.path);
    if (!sameBytes(metaBlob('quran_data_header'), spanBytes(mSrc.bytes, quranData.header)))
      mismatch('meta.quran_data_header', mSrc.spec.path);
    for (const [surah, name] of blobs('SELECT surah, CAST(name_ar AS BLOB) FROM surah')) {
      if (!mSrc.bytes.includes(Buffer.concat([Buffer.from('name="'), name, Buffer.from('"')]))) {
        mismatch(`the Arabic name of surah ${surah}`, mSrc.spec.path);
      }
    }
    const fk = db.pragma('foreign_key_check') as unknown[];
    if (fk.length > 0) throw new ImportError(`foreign key check failed: ${JSON.stringify(fk[0])}`);
    const integrity = db.pragma('integrity_check', { simple: true });
    if (integrity !== 'ok') throw new ImportError(`integrity check failed: ${String(integrity)}`);
    const sqliteVersion = (db.prepare('SELECT sqlite_version() AS v').get() as { v: string }).v;

    // Step 6 (report only): does each surah's first ayah begin with the bytes of 1:1 + space?
    const firstAyah = (s: number) => uthmani.ayahs[quranData.surahs[s - 1]!.start]!;
    const basmala = Buffer.concat([
      spanBytes(uthmani.bytes, uthmani.ayahs[0]!.text),
      Buffer.from(' '),
    ]);
    const prefixed = quranData.surahs
      .filter((s) => s.index !== 1)
      .filter((s) =>
        spanBytes(uthmani.bytes, firstAyah(s.index).text)
          .subarray(0, basmala.length)
          .equals(basmala),
      )
      .map((s) => s.index);

    db.exec('VACUUM');
    const contentDump = canonicalDump(db);
    db.close();
    fs.writeFileSync(path.join(tmp, OUTPUT_FILES.contentDump), contentDump);

    // Step 4b: translation DB.
    if (translationRows) {
      const tdb = new Database(path.join(tmp, OUTPUT_FILES.translationDb));
      tdb.pragma('page_size = 4096');
      tdb.pragma('journal_mode = DELETE');
      tdb.pragma(`user_version = ${SCHEMA_VERSION}`);
      tdb.exec(TRANSLATION_SCHEMA);
      tdb.transaction(() => {
        const ins = tdb.prepare('INSERT INTO translation VALUES (?, ?)');
        for (const r of translationRows) ins.run(r.ayahId, r.text);
        tdb.exec(`INSERT INTO translation_fts (translation_fts) VALUES ('rebuild')`);
        const meta = tdb.prepare('INSERT INTO meta VALUES (?, ?)');
        for (const [k, v] of [
          ['content_version', contentVersion],
          ['source_id', 'clearquran-allah'],
          ['source_sha256', get('clearquran-allah').entry.sha256],
          ['language', 'en'],
          ['direction', 'ltr'],
        ])
          meta.run(k, v);
      })();
      tdb.exec('VACUUM');
      fs.writeFileSync(path.join(tmp, OUTPUT_FILES.translationDump), canonicalDump(tdb));
      tdb.close();
    }

    // Step 7: report, then move everything into place.
    const produced = fs.readdirSync(tmp).sort();
    const report = {
      importerVersion: IMPORTER_VERSION,
      schemaVersion: SCHEMA_VERSION,
      contentVersion,
      sqliteVersion,
      builtAt: (options.now ?? new Date()).toISOString(),
      inputs: [...loaded.values()].map((l) => ({
        id: l.spec.id,
        path: l.spec.path,
        sha256: l.entry.sha256,
        bytes: l.bytes.length,
        options: l.entry.options,
        licenceEvidence: l.licence,
      })),
      tanzilFiles: {
        [uSrc.spec.path]: { lineEnding: uthmani.lineEnding, hasBom: uthmani.hasBom },
        [cSrc.spec.path]: { lineEnding: clean.lineEnding, hasBom: clean.hasBom },
      },
      counts: {
        surahs: quranData.surahs.length,
        ayahs: uthmani.ayahs.length,
        juzs: quranData.juzs.length,
      },
      inlineAyahNumbers: { uthmani: uthmaniFlag, simple_clean: cleanFlag },
      basmalaPrefix: {
        description:
          'Surahs whose first Uthmani ayah begins with the bytes of 1:1 followed by a space. Report only; the text is stored unchanged. How cards display this is a DESIGN decision (Slice 2).',
        count: prefixed.length,
        surahs: prefixed,
      },
      translation: withTranslation
        ? { imported: true, zipEntries }
        : { imported: false, reason: 'run with --without-translation; ClearQuran NOT imported' },
      outputs: produced.map((f) => ({ file: f, bytes: fs.statSync(path.join(tmp, f)).size })),
    };
    fs.writeFileSync(path.join(tmp, OUTPUT_FILES.report), `${JSON.stringify(report, null, 2)}\n`);

    if (!withTranslation) {
      for (const f of [OUTPUT_FILES.translationDb, OUTPUT_FILES.translationDump]) {
        fs.rmSync(path.join(outDir, f), { force: true });
      }
    }
    for (const f of fs.readdirSync(tmp)) fs.renameSync(path.join(tmp, f), path.join(outDir, f));
    return report;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
