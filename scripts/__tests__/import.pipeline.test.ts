/**
 * @jest-environment node
 *
 * The whole import on a synthetic ASCII corpus (PLAN Slice 1a AC1, AC2, AC4, AC6, AC7, AC8),
 * including the CLI's exit codes. The real-data tests are in import.data.test.ts.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import Database from 'better-sqlite3';
import { zipSync } from 'fflate';

import { OUTPUT_FILES, runImport } from '../import/build';
import { ayahBytes, tanzilNoticeBytes } from '../test-helpers/source-scan';
import {
  FILES,
  makeSyntheticCorpus,
  SYNTHETIC,
  syntheticAyah,
  writeManifests,
} from '../test-helpers/synthetic-corpus';

const CLI = path.join(__dirname, '..', 'import-quran.ts');
const NOW = new Date('2026-12-14T00:00:00Z');

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'qs-import-'));
  makeSyntheticCorpus(root);
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

const run = (extra: Partial<Parameters<typeof runImport>[0]> = {}) =>
  runImport({ root, withoutTranslation: true, expected: SYNTHETIC.expected, now: NOW, ...extra });
const out = (f: string) => path.join(root, 'assets/db', f);
const open = () => new Database(out(OUTPUT_FILES.contentDb), { readonly: true });

const cli = (...args: string[]) =>
  spawnSync(process.execPath, [CLI, '--root', root, ...args], { encoding: 'utf8' });

describe('import on the synthetic corpus', () => {
  it('builds content.db whose rows equal the source bytes', () => {
    const report = run();
    const db = open();
    const u = fs.readFileSync(path.join(root, FILES.uthmani));
    const c = fs.readFileSync(path.join(root, FILES.clean));
    const rows = db
      .prepare('SELECT surah, ayah, CAST(text AS BLOB) b FROM ayah ORDER BY ayah_id')
      .all() as { surah: number; ayah: number; b: Buffer }[];
    expect(rows).toHaveLength(9);
    for (const r of rows) expect(r.b.equals(ayahBytes(u, r.surah, r.ayah))).toBe(true);
    const clean = db
      .prepare(
        'SELECT a.surah, a.ayah, CAST(s.text AS BLOB) b FROM search_simple_clean s JOIN ayah a USING (ayah_id)',
      )
      .all() as { surah: number; ayah: number; b: Buffer }[];
    for (const r of clean) expect(r.b.equals(ayahBytes(c, r.surah, r.ayah))).toBe(true);
    // Trailing spaces kept: nothing trimmed.
    expect(
      (db.prepare('SELECT text FROM ayah WHERE ayah_id = 2').get() as { text: string }).text,
    ).toBe(syntheticAyah('u', 1, 2));

    const notice = db
      .prepare(`SELECT CAST(value AS BLOB) b FROM meta WHERE key = 'tanzil_notice'`)
      .get() as { b: Buffer };
    expect(notice.b.equals(tanzilNoticeBytes(u))).toBe(true);
    expect(
      db.prepare('SELECT surah, ayah_count, first_ayah_id FROM surah ORDER BY surah').raw().all(),
    ).toEqual([
      [1, 3, 1],
      [2, 2, 4],
      [3, 4, 6],
    ]);
    expect(db.prepare('SELECT juz, start_ayah_id FROM juz ORDER BY juz').raw().all()).toEqual([
      [1, 1],
      [2, 5],
    ]);
    expect(db.prepare(`SELECT value FROM meta WHERE key = 'translation'`).pluck().get()).toBe(
      'none',
    );
    expect(db.pragma('user_version', { simple: true })).toBe(1);
    db.close();

    expect(report.counts).toEqual({ surahs: 3, ayahs: 9, juzs: 2 });
    expect(report.inlineAyahNumbers).toEqual({ uthmani: false, simple_clean: false });
    expect(report.basmalaPrefix).toMatchObject({ count: 1, surahs: [2] });
    expect(report.translation).toMatchObject({ imported: false });
    expect(fs.existsSync(out(OUTPUT_FILES.translationDb))).toBe(false);
  });

  it('FTS5 over the search table returns hits by ayah_id', () => {
    run();
    const db = open();
    const ids = db
      .prepare(
        `SELECT rowid FROM search_simple_clean_fts WHERE search_simple_clean_fts MATCH 'OPENING' ORDER BY rowid`,
      )
      .pluck()
      .all();
    expect(ids).toEqual([1, 4]);
    db.close();
  });

  it('every sources row has attribution, licence URL and archive path (AC7)', () => {
    run();
    const db = open();
    const rows = db.prepare('SELECT * FROM sources ORDER BY id').all() as Record<string, string>[];
    expect(rows.map((r) => r.id)).toEqual([
      'tanzil-quran-data',
      'tanzil-simple-clean',
      'tanzil-uthmani',
    ]);
    for (const r of rows) {
      expect(r.attribution).not.toBe('');
      expect(r.licence_url).toMatch(/^https:\/\//);
      expect(r.licence_archive_path).toBe('docs/licences/fixture/evidence.txt');
    }
    db.close();
  });

  it('is deterministic: two runs give identical dumps and content_version (AC6)', () => {
    run();
    const first = fs.readFileSync(out(OUTPUT_FILES.contentDump), 'utf8');
    run({ now: new Date('2027-01-01T00:00:00Z') });
    expect(fs.readFileSync(out(OUTPUT_FILES.contentDump), 'utf8')).toBe(first);
    expect(first).not.toMatch(/2026-12-14T|2027-01-01T/); // build time is in the report only
  });

  it('CRLF sources import the same text', () => {
    run();
    const lf = fs.readFileSync(out(OUTPUT_FILES.contentDump), 'utf8');
    fs.rmSync(root, { recursive: true });
    makeSyntheticCorpus(root, { eol: '\r\n' });
    const report = run();
    expect(report.tanzilFiles[FILES.uthmani]).toEqual({ lineEnding: 'CRLF', hasBom: false });
    const crlf = fs.readFileSync(out(OUTPUT_FILES.contentDump), 'utf8');
    // Only the notice (CRLF inside it, verbatim), the hashes and content_version may differ.
    const strip = (d: string) =>
      d
        .split('\n')
        .filter((l) => l.startsWith('INSERT INTO "ayah"'))
        .join('\n');
    expect(strip(crlf)).toBe(strip(lf));
  });

  it('flags inline ayah numbers (D-030)', () => {
    const p = path.join(root, FILES.uthmani);
    fs.writeFileSync(
      p,
      fs.readFileSync(p, 'utf8').replace('1|2|u-1-2 words  ', '1|2|u-1-2 words ١'),
    );
    writeManifests(root);
    expect(run().inlineAyahNumbers.uthmani).toBe(true);
  });
});

describe('gates', () => {
  it('AC1: a one-byte change makes the CLI exit 1 and name the file', () => {
    const p = path.join(root, FILES.clean);
    const b = fs.readFileSync(p);
    b[5] = b[5]! ^ 0x01;
    fs.writeFileSync(p, b);
    const r = cli('--without-translation');
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(`IMPORT FAILED: ${FILES.clean}: SHA-256 mismatch`);
    expect(fs.existsSync(out(OUTPUT_FILES.contentDb))).toBe(false);
  });

  it('AC2: a changed notice fails even when CHECKSUMS was updated for the new file', () => {
    const p = path.join(root, FILES.uthmani);
    const notices = fs.readFileSync(path.join(root, 'data-sources/NOTICES'));
    fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('Keep this block.', 'Terms changed.'));
    writeManifests(root);
    fs.writeFileSync(path.join(root, 'data-sources/NOTICES'), notices); // NOTICES not re-accepted
    expect(() => run()).toThrow(`${FILES.uthmani}: licence notice changed`);
  });

  it('AC2: the quran-data.xml header is checked too', () => {
    const p = path.join(root, FILES.meta);
    const notices = fs.readFileSync(path.join(root, 'data-sources/NOTICES'));
    fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('License: fixture', 'License: other'));
    writeManifests(root);
    fs.writeFileSync(path.join(root, 'data-sources/NOTICES'), notices);
    expect(() => run()).toThrow(`${FILES.meta}: licence notice changed`);
  });

  it('refuses a missing file, missing licence evidence, or a missing CHECKSUMS line', () => {
    fs.rmSync(path.join(root, 'docs/licences/fixture/evidence.txt'));
    expect(() => run()).toThrow(
      /licence evidence docs\/licences\/fixture\/evidence.txt does not exist/,
    );
    makeSyntheticCorpus(root);
    fs.rmSync(path.join(root, FILES.meta));
    expect(() => run()).toThrow(`${FILES.meta}: is missing`);
    makeSyntheticCorpus(root);
    writeManifests(root, [FILES.uthmani, FILES.clean]);
    expect(() => run()).toThrow(`${FILES.meta}: has no line in data-sources/CHECKSUMS`);
  });

  it('AC3: fails when per-surah counts disagree with the metadata', () => {
    const p = path.join(root, FILES.meta);
    fs.writeFileSync(
      p,
      fs
        .readFileSync(p, 'utf8')
        .replace('index="2" ayas="2" start="3"', 'index="2" ayas="3" start="3"'),
    );
    writeManifests(root);
    expect(() => run()).toThrow(/surah 2: metadata says 3 ayahs/);
  });

  it('AC3: fails on the wrong total', () => {
    expect(() => run({ expected: { ...SYNTHETIC.expected, ayahs: 10 } })).toThrow(
      /has 9 ayahs, expected 10/,
    );
  });

  it('AC3: fails when juz starts are not increasing', () => {
    const p = path.join(root, FILES.meta);
    fs.writeFileSync(
      p,
      fs
        .readFileSync(p, 'utf8')
        .replace('<juz index="2" sura="2" aya="2"/>', '<juz index="2" sura="1" aya="1"/>'),
    );
    writeManifests(root);
    expect(() => run()).toThrow(/juz 2 does not start after juz 1/);
  });

  it('fails when Simple Clean and Uthmani keys disagree', () => {
    const p = path.join(root, FILES.clean);
    const text = fs.readFileSync(p, 'utf8').replace('3|4|c-3-4 words  \n', '');
    fs.writeFileSync(p, text);
    writeManifests(root);
    expect(() => run()).toThrow(`${FILES.clean}: has 8 ayahs; Uthmani has 9`);
  });

  it('a failed run leaves previous outputs untouched', () => {
    run();
    const before = fs.readFileSync(out(OUTPUT_FILES.contentDump));
    fs.appendFileSync(path.join(root, FILES.clean), 'x');
    expect(() => run()).toThrow(/SHA-256 mismatch/);
    expect(fs.readFileSync(out(OUTPUT_FILES.contentDump)).equals(before)).toBe(true);
    expect(
      fs.readdirSync(path.join(root, 'assets/db')).filter((f) => f.startsWith('.import-')),
    ).toEqual([]);
  });

  it('with the translation requested, fails clearly until the ClearQuran parser exists', () => {
    fs.writeFileSync(
      path.join(root, FILES.zip),
      Buffer.from(zipSync({ 'readme.txt': Buffer.from('fixture') })),
    );
    writeManifests(root, [FILES.uthmani, FILES.clean, FILES.meta, FILES.zip]);
    expect(() => run({ withoutTranslation: false })).toThrow(
      `${FILES.zip}: the ClearQuran row parser is not written yet`,
    );
  });

  it('the CLI reaches parsing once every gate passes; exits 2 on a usage error', () => {
    // The CLI always uses the real counts (114/6,236), so on the synthetic corpus it fails on
    // counts, which proves it got past the checksum, evidence and notice gates.
    const r = cli('--without-translation');
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('has 9 ayahs, expected 6236');
    expect(cli('--bogus').status).toBe(2);
  });
});
