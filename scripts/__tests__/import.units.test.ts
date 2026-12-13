/**
 * @jest-environment node
 *
 * Unit tests for the import's parsers and dump (PLAN Slice 1a). ASCII fixtures only: no Quran text.
 */
import Database from 'better-sqlite3';

import { parseChecksums, parseNotices } from '../import/checksums';
import { canonicalDump } from '../import/dump';
import { ImportError } from '../import/errors';
import { parseQuranData } from '../import/quran-data';
import { parseTanzilText, spanBytes } from '../import/tanzil-text';

const H = 'a'.repeat(64);
const line = (...f: string[]) => f.join('\t');
const OK_LINE = line(
  H,
  'data-sources/x.txt',
  'https://tanzil.net/download/',
  '2026-12-14',
  'tatweel=false;sajdah=true',
  'docs/licences/x.pdf',
);

describe('parseChecksums', () => {
  it('parses a valid line and ignores comments and blank lines', () => {
    const [e] = parseChecksums(`# c\n\n${OK_LINE}\n`);
    expect(e).toEqual({
      sha256: H,
      path: 'data-sources/x.txt',
      url: 'https://tanzil.net/download/',
      date: '2026-12-14',
      options: { tatweel: 'false', sajdah: 'true' },
      licence: 'docs/licences/x.pdf',
    });
  });

  it.each([
    ['five fields', line(H, 'a', 'https://x', '2026-12-14', '-'), /expected 6/],
    ['uppercase hash', OK_LINE.replace(H, 'A'.repeat(64)), /sha256/],
    ['impossible date', OK_LINE.replace('2026-12-14', '2026-02-30'), /date/],
    ['http url', OK_LINE.replace('https://', 'http://'), /https/],
    ['path escape', OK_LINE.replace('data-sources/x.txt', 'data-sources/../x'), /invalid path/],
    [
      'licence outside docs/licences',
      OK_LINE.replace('docs/licences/x.pdf', 'x.pdf'),
      /docs\/licences/,
    ],
    ['bad option', OK_LINE.replace('tatweel=false;sajdah=true', 'tatweel'), /invalid option/],
    ['duplicate path', `${OK_LINE}\n${OK_LINE}`, /duplicate path/],
    ['CRLF', `${OK_LINE}\r\n`, /LF/],
  ])('rejects %s', (_name, text, message) => {
    expect(() => parseChecksums(text)).toThrow(message);
  });

  it('accepts "-" for options and licence', () => {
    const [e] = parseChecksums(line(H, 'a.txt', 'https://x.y/', '2026-01-01', '-', '-'));
    expect(e!.options).toEqual({});
    expect(e!.licence).toBeNull();
  });
});

describe('parseNotices', () => {
  it('parses sha256 + path and rejects malformed lines', () => {
    expect(parseNotices(`# c\n${line(H, 'data-sources/x.txt')}\n`)).toEqual([
      { sha256: H, path: 'data-sources/x.txt' },
    ]);
    expect(() => parseNotices(line(H, 'a', 'b'))).toThrow(/expected 2/);
  });
});

describe('parseTanzilText', () => {
  const NOTICE = '#  NOTICE\n#  line two\n#';
  const file = (body: string) => Buffer.from(body, 'utf8');

  it('records byte spans without trimming, and the notice block verbatim', () => {
    const buf = file(`1|1|alpha  \n1|2|beta\n2|1|gamma\n\n${NOTICE}\n`);
    const t = parseTanzilText(buf, 'f');
    expect(t.ayahs.map((a) => [a.surah, a.ayah, spanBytes(buf, a.text).toString()])).toEqual([
      [1, 1, 'alpha  '],
      [1, 2, 'beta'],
      [2, 1, 'gamma'],
    ]);
    expect(spanBytes(buf, t.notice).toString()).toBe(NOTICE);
    expect(t.lineEnding).toBe('LF');
    expect(t.hasBom).toBe(false);
  });

  it('handles CRLF (terminator excluded, notice keeps its inner CRLFs) and a BOM', () => {
    const body = `1|1|alpha\r\n1|2|beta\r\n\r\n#  A\r\n#  B\r\n`;
    const buf = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), file(body)]);
    const t = parseTanzilText(buf, 'f');
    expect(spanBytes(buf, t.ayahs[0]!.text).toString()).toBe('alpha');
    expect(spanBytes(buf, t.notice).toString()).toBe('#  A\r\n#  B');
    expect(t.lineEnding).toBe('CRLF');
    expect(t.hasBom).toBe(true);
  });

  it('accepts a notice block before the ayahs', () => {
    const t = parseTanzilText(file(`${NOTICE}\n\n1|1|a\n`), 'f');
    expect(t.ayahs).toHaveLength(1);
  });

  it.each([
    ['mixed line endings', `1|1|a\r\n1|2|b\n${NOTICE}`, /mixed line endings/],
    ['an out-of-order ayah', `1|1|a\n1|3|b\n${NOTICE}`, /out of order/],
    ['a duplicated ayah', `1|1|a\n1|1|b\n${NOTICE}`, /out of order or duplicated/],
    ['a skipped surah', `1|1|a\n3|1|b\n${NOTICE}`, /out of order/],
    ['not starting at 1:1', `1|2|a\n${NOTICE}`, /first ayah/],
    ['empty text', `1|1|\n${NOTICE}`, /empty text/],
    ['a noise line', `1|1|a\nhello\n${NOTICE}`, /neither/],
    ['a leading-zero key', `01|1|a\n${NOTICE}`, /neither/],
    ['a blank line inside the ayahs', `1|1|a\n\n1|2|b\n${NOTICE}`, /contiguous/],
    ['no notice', `1|1|a\n`, /licence notice/],
    ['two notice blocks', `#a\n1|1|a\n#b\n`, /second "#" block/],
    ['a CR inside a line', `1|1|a\rb\n${NOTICE}`, /carriage return/],
  ])('rejects %s', (_name, body, message) => {
    expect(() => parseTanzilText(file(body), 'f')).toThrow(message);
  });

  it('rejects invalid UTF-8 instead of substituting U+FFFD', () => {
    const buf = Buffer.concat([file('1|1|a'), Buffer.from([0xc3, 0x28]), file(`\n${NOTICE}`)]);
    expect(() => parseTanzilText(buf, 'f')).toThrow(/not valid UTF-8/);
  });

  it('names the file in errors', () => {
    try {
      parseTanzilText(file('junk'), 'data-sources/x.txt');
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(ImportError);
      expect((e as ImportError).file).toBe('data-sources/x.txt');
    }
  });
});

describe('parseQuranData', () => {
  const xml = (suraAttrs: string, extra = '') =>
    Buffer.from(
      `<?xml version="1.0"?>\n<!-- HEADER -->\n<quran><suras alias="chapters">\n` +
        `<sura ${suraAttrs}/>\n</suras>\n<juzs alias="parts"><juz index="1" sura="1" aya="1"/></juzs>${extra}</quran>\n`,
    );
  const GOOD =
    'index="1" ayas="7" start="0" name="N" tname="T" ename="E" type="Meccan" order="5" rukus="1"';

  it('reads surahs, juzs and the header span', () => {
    const buf = xml(GOOD);
    const d = parseQuranData(buf, 'f');
    expect(d.surahs).toEqual([
      { index: 1, ayas: 7, start: 0, name: 'N', tname: 'T', ename: 'E', type: 'Meccan', order: 5 },
    ]);
    expect(d.juzs).toEqual([{ index: 1, sura: 1, aya: 1 }]);
    expect(spanBytes(buf, d.header).toString()).toBe('<!-- HEADER -->');
  });

  it.each([
    ['an entity in a value', GOOD.replace('ename="E"', 'ename="A &amp; B"'), /XML entity/],
    ['a missing attribute', GOOD.replace(' order="5"', ''), /missing attribute "order"/],
    ['a bad type', GOOD.replace('Meccan', 'Other'), /neither Meccan nor Medinan/],
    ['a non-integer', GOOD.replace('ayas="7"', 'ayas="7a"'), /not an integer/],
  ])('rejects %s', (_name, attrs, message) => {
    expect(() => parseQuranData(xml(attrs), 'f')).toThrow(message);
  });

  it('rejects a non-self-closing element and a missing header', () => {
    expect(() => parseQuranData(Buffer.from('<!-- h --><sura index="1"></sura>'), 'f')).toThrow(
      /self-closing/,
    );
    expect(() => parseQuranData(Buffer.from('<quran/>'), 'f')).toThrow(/licence header/);
  });
});

describe('canonicalDump', () => {
  const build = (order: number[]) => {
    const db = new Database(':memory:');
    db.exec(`CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT) STRICT;
             CREATE VIRTUAL TABLE f USING fts5 (v, content='t', content_rowid='id');`);
    const ins = db.prepare('INSERT INTO t VALUES (?, ?)');
    for (const i of order) ins.run(i, `v'${i}`);
    db.exec(`INSERT INTO f (f) VALUES ('rebuild')`);
    return db;
  };

  it('is independent of insertion order and leaves out FTS shadow tables', () => {
    const a = canonicalDump(build([1, 2, 3]));
    expect(a).toBe(canonicalDump(build([3, 1, 2])));
    expect(a).toContain(`INSERT INTO "t" VALUES (1, 'v''1');`);
    expect(a).not.toMatch(/f_data|f_idx|f_config|f_docsize/);
    expect(a).toContain('CREATE VIRTUAL TABLE f USING fts5');
  });
});
