/**
 * Independent readers of the source files, for tests (PLAN 1a AC4: "an independent test re-reads
 * ayahs from the source files"). Deliberately shares no code with scripts/import/: it searches the
 * raw bytes for `\n<surah>|<ayah>|` and slices to the end of that line. No text is decoded,
 * rebuilt or typed.
 */
const LF = 0x0a;
const CR = 0x0d;
const BOM = Buffer.from([0xef, 0xbb, 0xbf]);

function lineEnd(buf: Buffer, from: number): number {
  const nl = buf.indexOf(LF, from);
  const end = nl === -1 ? buf.length : nl;
  return end > from && buf[end - 1] === CR ? end - 1 : end;
}

/** The bytes of one ayah's text in a Tanzil `surah|ayah|text` file. Throws unless found exactly once. */
export function ayahBytes(buf: Buffer, surah: number, ayah: number): Buffer {
  const key = Buffer.from(`${surah}|${ayah}|`, 'latin1');
  const starts: number[] = [];
  const bodyStart = buf.subarray(0, 3).equals(BOM) ? 3 : 0;
  if (buf.subarray(bodyStart, bodyStart + key.length).equals(key)) starts.push(bodyStart);
  const needle = Buffer.concat([Buffer.from([LF]), key]);
  for (let at = buf.indexOf(needle); at !== -1; at = buf.indexOf(needle, at + 1))
    starts.push(at + 1);
  if (starts.length !== 1)
    throw new Error(`${surah}:${ayah} found ${starts.length} times in the source`);
  const textStart = starts[0]! + key.length;
  return buf.subarray(textStart, lineEnd(buf, textStart));
}

/** Count of `surah|…` lines per surah, straight from the text file. */
export function ayahCountsFromText(buf: Buffer): Map<number, number> {
  const counts = new Map<number, number>();
  for (const line of buf.toString('latin1').split('\n')) {
    const m = /^(?:ï»¿)?(\d+)\|\d+\|/.exec(line);
    if (m) counts.set(Number(m[1]), (counts.get(Number(m[1])) ?? 0) + 1);
  }
  return counts;
}

/** The contiguous block of lines starting with `#`: first `#` to the end of the last `#` line. */
export function tanzilNoticeBytes(buf: Buffer): Buffer {
  let first = -1;
  let last = -1;
  let start = 0;
  while (start < buf.length) {
    const nl = buf.indexOf(LF, start);
    const next = nl === -1 ? buf.length : nl + 1;
    if (buf[start] === 0x23) {
      if (first === -1) first = start;
      last = lineEnd(buf, start);
    }
    start = next;
  }
  if (first === -1) throw new Error('no # notice block');
  return buf.subarray(first, last);
}

/** The first `<!-- … -->` comment of an XML file, delimiters included. */
export function xmlHeaderBytes(buf: Buffer): Buffer {
  const start = buf.indexOf('<!--');
  const end = buf.indexOf('-->', start);
  if (start === -1 || end === -1) throw new Error('no XML comment');
  return buf.subarray(start, end + 3);
}

/** `index → ayas` from quran-data.xml, attribute order independent. */
export function surahAyasFromXml(buf: Buffer): Map<number, number> {
  const out = new Map<number, number>();
  for (const el of buf.toString('latin1').match(/<sura\s[^>]*>/g) ?? []) {
    const index = /\sindex="(\d+)"/.exec(el);
    const ayas = /\sayas="(\d+)"/.exec(el);
    if (!index || !ayas) throw new Error(`unreadable element ${el.slice(0, 40)}`);
    out.set(Number(index[1]), Number(ayas[1]));
  }
  return out;
}
