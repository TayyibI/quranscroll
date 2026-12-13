/**
 * Parser for Tanzil's "Text (with aya numbers)" download: one `surah|ayah|text` line per ayah and a
 * block of `#` lines holding the licence notice.
 *
 * It never builds or edits text. It records byte offsets into the original buffer, and every
 * stored value is `buffer.subarray(start, end)`: the bytes between `surah|ayah|` and the line
 * terminator, with nothing trimmed or normalised (DATA §0).
 */
import { CR, decodeUtf8, LF, UTF8_BOM } from './bytes.ts';
import { ImportError } from './errors.ts';

export type Span = { start: number; end: number };

export type AyahLine = {
  surah: number;
  ayah: number;
  /** Byte offsets of the ayah text in the source buffer. */
  text: Span;
  /** 1-based line number, for error messages. */
  line: number;
};

export type TanzilText = {
  bytes: Buffer;
  ayahs: AyahLine[];
  /** The licence notice: from the first byte of the first `#` line to the last byte of the last. */
  notice: Span;
  lineEnding: 'LF' | 'CRLF';
  hasBom: boolean;
};

type RawLine = { start: number; end: number; n: number; terminated: boolean };

const PIPE = 0x7c;
const HASH = 0x23;
const isDigit = (b: number) => b >= 0x30 && b <= 0x39;

function splitLines(bytes: Buffer, from: number, file: string) {
  const lines: RawLine[] = [];
  let crlf = 0;
  let lf = 0;
  let start = from;
  let n = 1;
  while (start < bytes.length) {
    const nl = bytes.indexOf(LF, start);
    const terminated = nl !== -1;
    let end = terminated ? nl : bytes.length;
    if (terminated) {
      if (end > start && bytes[end - 1] === CR) {
        end -= 1;
        crlf += 1;
      } else {
        lf += 1;
      }
    }
    if (bytes.subarray(start, end).includes(CR)) {
      throw new ImportError(`line ${n} contains a carriage return inside the line`, file);
    }
    lines.push({ start, end, n, terminated });
    start = terminated ? nl + 1 : bytes.length;
    n += 1;
  }
  if (crlf > 0 && lf > 0) {
    throw new ImportError(`mixed line endings (${crlf} CRLF, ${lf} LF)`, file);
  }
  return { lines, lineEnding: crlf > 0 ? ('CRLF' as const) : ('LF' as const) };
}

/** Reads `digits|digits|` at the start of a line; returns null if the line doesn't start so. */
function readKey(bytes: Buffer, line: RawLine) {
  let i = line.start;
  const num = () => {
    const s = i;
    while (i < line.end && isDigit(bytes[i]!)) i += 1;
    if (i === s || i - s > 3 || bytes[s] === 0x30) return null;
    return Number(bytes.toString('latin1', s, i));
  };
  const surah = num();
  if (surah === null || bytes[i] !== PIPE) return null;
  i += 1;
  const ayah = num();
  if (ayah === null || bytes[i] !== PIPE) return null;
  return { surah, ayah, textStart: i + 1 };
}

export function parseTanzilText(bytes: Buffer, file: string): TanzilText {
  decodeUtf8(bytes, file); // the whole file must be valid UTF-8

  const hasBom = bytes.subarray(0, 3).equals(UTF8_BOM);
  const { lines, lineEnding } = splitLines(bytes, hasBom ? 3 : 0, file);

  const ayahs: AyahLine[] = [];
  const noticeLines: RawLine[] = [];
  // Ayah lines and notice lines must each form one contiguous block; blank lines only outside them.
  let block: 'none' | 'ayah' | 'notice' = 'none';
  let ayahBlockDone = false;
  let noticeBlockDone = false;

  for (const line of lines) {
    const empty = line.end === line.start;
    if (empty) {
      if (block === 'ayah') ayahBlockDone = true;
      if (block === 'notice') noticeBlockDone = true;
      block = 'none';
      continue;
    }
    if (bytes[line.start] === HASH) {
      if (noticeBlockDone) throw new ImportError(`line ${line.n}: a second "#" block`, file);
      if (block === 'ayah') ayahBlockDone = true;
      block = 'notice';
      noticeLines.push(line);
      continue;
    }
    const key = readKey(bytes, line);
    if (!key) {
      throw new ImportError(`line ${line.n} is neither "surah|ayah|text", "#…" nor blank`, file);
    }
    if (ayahBlockDone) {
      throw new ImportError(`line ${line.n}: ayah lines must be one contiguous block`, file);
    }
    if (block === 'notice') noticeBlockDone = true;
    block = 'ayah';
    if (key.textStart >= line.end) {
      throw new ImportError(`line ${line.n} (${key.surah}:${key.ayah}) has empty text`, file);
    }

    const prev = ayahs.at(-1);
    const expectedNext = prev
      ? [
          { surah: prev.surah, ayah: prev.ayah + 1 },
          { surah: prev.surah + 1, ayah: 1 },
        ]
      : [{ surah: 1, ayah: 1 }];
    if (!expectedNext.some((e) => e.surah === key.surah && e.ayah === key.ayah)) {
      const after = prev ? ` after ${prev.surah}:${prev.ayah}` : ' as the first ayah';
      throw new ImportError(
        `line ${line.n}: ${key.surah}:${key.ayah} is out of order or duplicated${after}`,
        file,
      );
    }
    ayahs.push({
      surah: key.surah,
      ayah: key.ayah,
      text: { start: key.textStart, end: line.end },
      line: line.n,
    });
  }

  if (ayahs.length === 0) throw new ImportError('contains no "surah|ayah|text" lines', file);
  if (noticeLines.length === 0) {
    throw new ImportError('contains no "#" licence notice; Tanzil requires it in every copy', file);
  }
  return {
    bytes,
    ayahs,
    notice: { start: noticeLines[0]!.start, end: noticeLines.at(-1)!.end },
    lineEnding,
    hasBom,
  };
}

export function spanBytes(bytes: Buffer, span: Span): Buffer {
  return bytes.subarray(span.start, span.end);
}
