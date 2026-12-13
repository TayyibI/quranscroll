/**
 * @jest-environment node
 *
 * Tests on the REAL source files and the committed DBs (PLAN Slice 1a AC1–AC4, AC6–AC8).
 * They fail, never skip, while data-sources/ is incomplete, so CI can't go green without the data.
 *
 * Every expected value comes from the source files, read by test-helpers/source-scan (independent
 * of scripts/import). No Quran text is written in this file.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import Database from 'better-sqlite3';

import { buildAboutModel, type SourceRow } from '../../src/data/about';
import { OUTPUT_FILES, runImport } from '../import/build';
import { parseChecksums } from '../import/checksums';
import {
  ayahBytes,
  ayahCountsFromText,
  surahAyasFromXml,
  tanzilNoticeBytes,
  xmlHeaderBytes,
} from '../test-helpers/source-scan';
import { FILES } from '../test-helpers/synthetic-corpus';

const ROOT = path.resolve(__dirname, '../..');
const DB_DIR = path.join(ROOT, 'assets/db');
const CLI = path.join(ROOT, 'scripts/import-quran.ts');
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

/** The user's 10 spot checks: chosen by position only (edges, longest, no-basmala surah, …). */
const SPOT_CHECKS: [number, number][] = [
  [1, 1],
  [1, 7],
  [2, 1],
  [2, 255],
  [2, 282],
  [9, 1],
  [27, 30],
  [108, 1],
  [112, 1],
  [114, 6],
];

let db: Database.Database;
let src: { uthmani: Buffer; clean: Buffer; meta: Buffer };

beforeAll(() => {
  const missing = [FILES.uthmani, FILES.clean, FILES.meta, 'data-sources/NOTICES']
    .filter((f) => !fs.existsSync(path.join(ROOT, f)))
    .concat(
      fs.existsSync(path.join(DB_DIR, OUTPUT_FILES.contentDb))
        ? []
        : [`assets/db/${OUTPUT_FILES.contentDb}`],
    );
  if (missing.length > 0) {
    throw new Error(
      `Real-data tests need: ${missing.join(', ')}. Place the human-downloaded files in data-sources/ ` +
        '(DATA §0), fill in CHECKSUMS and NOTICES, then run `npm run import:quran`.',
    );
  }
  src = {
    uthmani: fs.readFileSync(path.join(ROOT, FILES.uthmani)),
    clean: fs.readFileSync(path.join(ROOT, FILES.clean)),
    meta: fs.readFileSync(path.join(ROOT, FILES.meta)),
  };
  db = new Database(path.join(DB_DIR, OUTPUT_FILES.contentDb), { readonly: true });
});
afterAll(() => db?.close());

const dbAyah = (table: 'ayah' | 'search_simple_clean', surah: number, ayah: number): Buffer => {
  const row = db
    .prepare(
      `SELECT CAST(t.text AS BLOB) AS b FROM ${table} t JOIN ayah a USING (ayah_id) WHERE a.surah = ? AND a.ayah = ?`,
    )
    .get(surah, ayah) as { b: Buffer } | undefined;
  if (!row) throw new Error(`${table} has no row for ${surah}:${ayah}`);
  return row.b;
};

describe('counts (AC3)', () => {
  it('has exactly 114 surahs and 6,236 ayahs', () => {
    expect(db.prepare('SELECT COUNT(*) FROM surah').pluck().get()).toBe(114);
    expect(db.prepare('SELECT COUNT(*) FROM ayah').pluck().get()).toBe(6236);
    expect(db.prepare('SELECT COUNT(*) FROM search_simple_clean').pluck().get()).toBe(6236);
    expect(db.prepare('SELECT MIN(ayah_id), MAX(ayah_id) FROM ayah').raw().get()).toEqual([
      1, 6236,
    ]);
  });

  it("per-surah ayah counts match the source's metadata and the text files", () => {
    const fromXml = surahAyasFromXml(src.meta);
    const fromText = ayahCountsFromText(src.uthmani);
    const fromClean = ayahCountsFromText(src.clean);
    const inDb = db
      .prepare('SELECT surah, COUNT(*) FROM ayah GROUP BY surah ORDER BY surah')
      .raw()
      .all() as [number, number][];
    const declared = db
      .prepare('SELECT surah, ayah_count FROM surah ORDER BY surah')
      .raw()
      .all() as [number, number][];
    expect(fromXml.size).toBe(114);
    expect(inDb).toEqual([...fromXml.entries()].sort((a, b) => a[0] - b[0]));
    expect(declared).toEqual(inDb);
    expect([...fromText.entries()]).toEqual([...fromXml.entries()]);
    expect([...fromClean.entries()]).toEqual([...fromXml.entries()]);
    // ayah numbers run 1..n in every surah
    const gaps = db
      .prepare(
        'SELECT surah FROM ayah GROUP BY surah HAVING MIN(ayah) <> 1 OR MAX(ayah) <> COUNT(*)',
      )
      .all();
    expect(gaps).toEqual([]);
  });

  it('has 30 juz starts, increasing, the first at ayah 1', () => {
    const starts = db
      .prepare('SELECT start_ayah_id FROM juz ORDER BY juz')
      .pluck()
      .all() as number[];
    expect(starts).toHaveLength(30);
    expect(starts[0]).toBe(1);
    starts.slice(1).forEach((s, i) => expect(s).toBeGreaterThan(starts[i]!));
  });
});

describe('byte-identical Arabic (AC4)', () => {
  it.each(SPOT_CHECKS)(
    'spot check %i:%i equals the source bytes (Uthmani and Simple Clean)',
    (s, a) => {
      expect(dbAyah('ayah', s, a).equals(ayahBytes(src.uthmani, s, a))).toBe(true);
      expect(dbAyah('search_simple_clean', s, a).equals(ayahBytes(src.clean, s, a))).toBe(true);
    },
  );

  it('first, middle and last ayah of every surah equal the source bytes (≥ 3 per surah)', () => {
    const surahs = db.prepare('SELECT surah, ayah_count FROM surah ORDER BY surah').raw().all() as [
      number,
      number,
    ][];
    let checked = 0;
    for (const [s, n] of surahs) {
      for (const a of new Set([1, Math.ceil(n / 2), n])) {
        expect(dbAyah('ayah', s, a).equals(ayahBytes(src.uthmani, s, a))).toBe(true);
        expect(dbAyah('search_simple_clean', s, a).equals(ayahBytes(src.clean, s, a))).toBe(true);
        checked += 1;
      }
    }
    expect(checked).toBe(342); // every surah has ≥ 3 ayahs
  });

  it('Arabic surah names appear verbatim in quran-data.xml', () => {
    for (const [s, name] of db
      .prepare('SELECT surah, CAST(name_ar AS BLOB) FROM surah')
      .raw()
      .all() as [number, Buffer][]) {
      expect([
        s,
        src.meta.includes(Buffer.concat([Buffer.from('name="'), name, Buffer.from('"')])),
      ]).toEqual([s, true]);
    }
  });
});

describe('notices and attribution (AC7)', () => {
  const metaBlob = (key: string) =>
    db.prepare('SELECT CAST(value AS BLOB) FROM meta WHERE key = ?').pluck().get(key) as Buffer;

  it('meta holds the Tanzil notices and the metadata header byte for byte', () => {
    expect(metaBlob('tanzil_notice').equals(tanzilNoticeBytes(src.uthmani))).toBe(true);
    expect(metaBlob('tanzil_notice_simple_clean').equals(tanzilNoticeBytes(src.clean))).toBe(true);
    expect(metaBlob('quran_data_header').equals(xmlHeaderBytes(src.meta))).toBe(true);
  });

  it('every sources row is complete and matches CHECKSUMS', () => {
    const checksums = parseChecksums(
      fs.readFileSync(path.join(ROOT, 'data-sources/CHECKSUMS'), 'utf8'),
    );
    const rows = db.prepare('SELECT * FROM sources').all() as Record<string, string>[];
    expect(rows.length).toBeGreaterThanOrEqual(3);
    for (const r of rows) {
      const entry = checksums.find((e) => e.path === r.input_path);
      expect(entry?.sha256).toBe(r.sha256);
      expect(sha(fs.readFileSync(path.join(ROOT, r.input_path!)))).toBe(r.sha256);
      expect(r.attribution).toBeTruthy();
      expect(r.licence_url).toMatch(/^https:\/\//);
      expect(fs.existsSync(path.join(ROOT, r.licence_archive_path!))).toBe(true);
    }
  });

  it('the About model shows the Tanzil notice exactly as in the source file', () => {
    const sources = db.prepare('SELECT * FROM sources').all() as SourceRow[];
    const meta = Object.fromEntries(
      db.prepare('SELECT key, value FROM meta').raw().all() as [string, string][],
    );
    const model = buildAboutModel(sources, meta);
    const quranText = model.sections.find((s) => s.id === 'quranText')!;
    expect(Buffer.from(quranText.notice!, 'utf8').equals(tanzilNoticeBytes(src.uthmani))).toBe(
      true,
    );
    expect(quranText.attributionUrl).toBe('https://tanzil.net');
    expect(model.sections.map((s) => s.id)).toContain('tafsir');
  });
});

describe('report and flags (AC8)', () => {
  it('the committed report matches the DB flags and states every output size', () => {
    const report = JSON.parse(fs.readFileSync(path.join(DB_DIR, OUTPUT_FILES.report), 'utf8'));
    const flags = Object.fromEntries(
      db.prepare('SELECT script, has_inline_ayah_numbers FROM script_flags').raw().all() as [
        string,
        number,
      ][],
    );
    expect(report.inlineAyahNumbers).toEqual({
      uthmani: flags.uthmani === 1,
      simple_clean: flags.simple_clean === 1,
    });
    expect(report.contentVersion).toBe(
      db.prepare(`SELECT value FROM meta WHERE key = 'content_version'`).pluck().get(),
    );
    expect(report.outputs.map((o: { file: string }) => o.file)).toContain(OUTPUT_FILES.contentDb);
    expect(typeof report.basmalaPrefix.count).toBe('number');
  });
});

describe('determinism (AC6)', () => {
  it('regenerating from data-sources/ reproduces the committed canonical dumps', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qs-regen-'));
    try {
      const translation = db
        .prepare(`SELECT value FROM meta WHERE key = 'translation'`)
        .pluck()
        .get();
      runImport({ root: ROOT, outDir: tmp, withoutTranslation: translation === 'none' });
      const dumps = [
        OUTPUT_FILES.contentDump,
        ...(translation === 'none' ? [] : [OUTPUT_FILES.translationDump]),
      ];
      for (const f of dumps) {
        const fresh = fs.readFileSync(path.join(tmp, f), 'utf8');
        const committed = fs.readFileSync(path.join(DB_DIR, f), 'utf8');
        expect([f, fresh === committed]).toEqual([f, true]);
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 60_000);
});

describe('gates on copies of the real files (AC1, AC2)', () => {
  let root: string;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'qs-gate-'));
    fs.cpSync(path.join(ROOT, 'data-sources'), path.join(root, 'data-sources'), {
      recursive: true,
    });
    fs.cpSync(path.join(ROOT, 'docs/licences'), path.join(root, 'docs/licences'), {
      recursive: true,
    });
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));
  const cli = () =>
    spawnSync(process.execPath, [CLI, '--root', root, '--without-translation'], {
      encoding: 'utf8',
    });

  it('AC1: one flipped bit in the Uthmani file → exit 1 naming the file', () => {
    const p = path.join(root, FILES.uthmani);
    const b = fs.readFileSync(p);
    b[Math.floor(b.length / 2)] ^= 0x01;
    fs.writeFileSync(p, b);
    const r = cli();
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(`IMPORT FAILED: ${FILES.uthmani}: SHA-256 mismatch`);
  });

  it('AC2: a changed notice fails even with CHECKSUMS updated for the changed file', () => {
    const p = path.join(root, FILES.uthmani);
    const b = fs.readFileSync(p);
    const notice = tanzilNoticeBytes(b);
    const at = b.indexOf(notice) + notice.indexOf('#') + 1; // the byte after the first '#'
    b[at] = b[at] === 0x20 ? 0x2d : 0x20; // change one ASCII byte inside the notice
    fs.writeFileSync(p, b);
    const ck = path.join(root, 'data-sources/CHECKSUMS');
    const old = sha(src.uthmani);
    fs.writeFileSync(ck, fs.readFileSync(ck, 'utf8').replace(old, sha(b)));
    const r = cli();
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(`IMPORT FAILED: ${FILES.uthmani}: licence notice changed`);
  });
});
