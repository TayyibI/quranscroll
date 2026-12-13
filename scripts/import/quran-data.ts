/**
 * Reader for Tanzil's `quran-data.xml` (surah and juz metadata, CC BY 3.0).
 *
 * Deliberately narrow: it reads only self-closing `<sura …/>` and `<juz …/>` elements and their
 * double-quoted attributes. Attribute values are kept exactly as written. A value containing `&`
 * (an XML entity) stops the import instead of being decoded, so names are never rewritten.
 * Anything unexpected fails loudly; nothing is guessed.
 */
import { decodeUtf8 } from './bytes.ts';
import { ImportError } from './errors.ts';
import type { Span } from './tanzil-text.ts';

export type SurahMeta = {
  index: number;
  ayas: number;
  /** 0-based index of the surah's first ayah in mushaf order. */
  start: number;
  name: string;
  tname: string;
  ename: string;
  type: 'Meccan' | 'Medinan';
  order: number;
};

export type JuzMeta = { index: number; sura: number; aya: number };

export type QuranData = {
  surahs: SurahMeta[];
  juzs: JuzMeta[];
  /** The leading `<!-- … -->` comment (the licence header), delimiters included. */
  header: Span;
};

const ATTR = /\s([A-Za-z_][\w-]*)="([^"]*)"/g;

function readAttributes(raw: string, what: string, file: string) {
  const attrs: Record<string, string> = {};
  const rest = raw.replace(ATTR, (_m, key: string, value: string) => {
    if (key in attrs) throw new ImportError(`${what}: duplicate attribute "${key}"`, file);
    if (value.includes('&')) {
      throw new ImportError(
        `${what}: attribute "${key}" contains an XML entity; check by hand`,
        file,
      );
    }
    attrs[key] = value;
    return '';
  });
  if (rest.trim() !== '')
    throw new ImportError(`${what}: unparsed attribute text "${rest.trim()}"`, file);
  return attrs;
}

function int(attrs: Record<string, string>, key: string, what: string, file: string): number {
  const v = attrs[key];
  if (v === undefined) throw new ImportError(`${what}: missing attribute "${key}"`, file);
  if (!/^(0|[1-9]\d*)$/.test(v)) throw new ImportError(`${what}: "${key}" is not an integer`, file);
  return Number(v);
}

function str(attrs: Record<string, string>, key: string, what: string, file: string): string {
  const v = attrs[key];
  if (v === undefined || v === '')
    throw new ImportError(`${what}: missing attribute "${key}"`, file);
  return v;
}

function elements(text: string, tag: string, file: string): Record<string, string>[] {
  // `<sura ` but not `<suras`; the element must be self-closing.
  const open = new RegExp(`<${tag}(?=[\\s/>])`, 'g');
  const full = new RegExp(`^<${tag}((?:\\s+[A-Za-z_][\\w-]*="[^"]*")*)\\s*/>`);
  const out: Record<string, string>[] = [];
  for (const m of text.matchAll(open)) {
    const at = m.index;
    const el = full.exec(text.slice(at));
    if (!el)
      throw new ImportError(
        `a <${tag}> element at offset ${at} is not a self-closing element`,
        file,
      );
    out.push(readAttributes(el[1] ?? '', `<${tag}> #${out.length + 1}`, file));
  }
  return out;
}

export function parseQuranData(bytes: Buffer, file: string): QuranData {
  const text = decodeUtf8(bytes, file);

  const startByte = bytes.indexOf('<!--');
  const endByte = startByte === -1 ? -1 : bytes.indexOf('-->', startByte);
  if (startByte === -1 || endByte === -1) {
    throw new ImportError('has no <!-- … --> licence header', file);
  }
  const firstElement = bytes.indexOf('<sura');
  if (firstElement !== -1 && firstElement < startByte) {
    throw new ImportError('the licence header comment must come before the data', file);
  }

  const surahs = elements(text, 'sura', file).map((a, i): SurahMeta => {
    const what = `<sura> #${i + 1}`;
    const type = str(a, 'type', what, file);
    if (type !== 'Meccan' && type !== 'Medinan') {
      throw new ImportError(`${what}: type "${type}" is neither Meccan nor Medinan`, file);
    }
    return {
      index: int(a, 'index', what, file),
      ayas: int(a, 'ayas', what, file),
      start: int(a, 'start', what, file),
      name: str(a, 'name', what, file),
      tname: str(a, 'tname', what, file),
      ename: str(a, 'ename', what, file),
      type,
      order: int(a, 'order', what, file),
    };
  });

  const juzs = elements(text, 'juz', file).map((a, i): JuzMeta => {
    const what = `<juz> #${i + 1}`;
    return {
      index: int(a, 'index', what, file),
      sura: int(a, 'sura', what, file),
      aya: int(a, 'aya', what, file),
    };
  });

  return { surahs, juzs, header: { start: startByte, end: endByte + 3 } };
}
