/**
 * @jest-environment node
 *
 * ClearQuran translation DB (PLAN Slice 1a AC5). Fails, never skips, until the translation is
 * imported. The footnote-marker assertion is added with the parser, once the file's format is known.
 */
import fs from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';

import { OUTPUT_FILES } from '../import/build';
import { readZip } from '../import/clearquran';
import { FILES } from '../test-helpers/synthetic-corpus';

const ROOT = path.resolve(__dirname, '../..');

describe('ClearQuran translation (AC5)', () => {
  it('has 6,236 rows keyed 1..6236, each an exact substring of the source', () => {
    const dbPath = path.join(ROOT, 'assets/db', OUTPUT_FILES.translationDb);
    const zipPath = path.join(ROOT, FILES.zip);
    if (!fs.existsSync(zipPath) || !fs.existsSync(dbPath)) {
      throw new Error(
        `Translation NOT imported: needs ${FILES.zip} (human download, DATA §3) and the ClearQuran ` +
          'row parser in scripts/import/clearquran.ts, then `npm run import:quran`.',
      );
    }
    const entries = readZip(fs.readFileSync(zipPath), FILES.zip);
    const db = new Database(dbPath, { readonly: true });
    try {
      const rows = db
        .prepare('SELECT ayah_id, CAST(text AS BLOB) FROM translation ORDER BY ayah_id')
        .raw()
        .all() as [number, Buffer][];
      expect(rows).toHaveLength(6236);
      rows.forEach(([id], i) => expect(id).toBe(i + 1));
      const notFound = rows
        .filter(([, b]) => b.length === 0 || !entries.some((e) => e.bytes.includes(b)))
        .map(([id]) => id);
      expect(notFound).toEqual([]);
      expect(db.prepare(`SELECT value FROM meta WHERE key = 'direction'`).pluck().get()).toBe(
        'ltr',
      );
    } finally {
      db.close();
    }
  });
});
