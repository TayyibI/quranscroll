/**
 * `data-sources/CHECKSUMS` (format: data-sources/README.md) and `data-sources/NOTICES`.
 * Step 1 of ARCHITECTURE §2.3: every input is hashed and compared before anything is parsed.
 */
import fs from 'node:fs';
import path from 'node:path';

import { decodeUtf8, sha256 } from './bytes.ts';
import { ImportError } from './errors.ts';

export type ChecksumEntry = {
  sha256: string;
  /** Relative to the repository root, `/`-separated. */
  path: string;
  url: string;
  date: string;
  options: Readonly<Record<string, string>>;
  /** Archived licence evidence under `docs/licences/`, or null for `-`. */
  licence: string | null;
};

const HEX64 = /^[0-9a-f]{64}$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SAFE_PATH = /^[A-Za-z0-9._\-/]+$/;

function isRealDate(value: string): boolean {
  const m = DATE.exec(value);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toISOString().slice(0, 10) === value;
}

function checkRelativePath(value: string, where: string): void {
  if (
    !SAFE_PATH.test(value) ||
    value.startsWith('/') ||
    value.split('/').some((part) => part === '' || part === '.' || part === '..')
  ) {
    throw new ImportError(`invalid path "${value}"`, where);
  }
}

/** Lines that are blank or start with `#` are ignored; anything else must be a valid entry. */
function dataLines(text: string): { line: string; n: number }[] {
  if (text.includes('\r')) throw new ImportError('must use LF line endings, not CRLF');
  return text
    .split('\n')
    .map((line, i) => ({ line, n: i + 1 }))
    .filter(({ line }) => line.trim() !== '' && !line.startsWith('#'));
}

export function parseChecksums(text: string, file = 'data-sources/CHECKSUMS'): ChecksumEntry[] {
  const seen = new Set<string>();
  return dataLines(text).map(({ line, n }) => {
    const where = `${file}:${n}`;
    const fields = line.split('\t');
    if (fields.length !== 6) {
      throw new ImportError(`expected 6 tab-separated fields, found ${fields.length}`, where);
    }
    const [hash, relPath, url, date, options, licence] = fields as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    if (!HEX64.test(hash))
      throw new ImportError('sha256 must be 64 lowercase hex characters', where);
    checkRelativePath(relPath, where);
    if (seen.has(relPath)) throw new ImportError(`duplicate path "${relPath}"`, where);
    seen.add(relPath);
    if (!/^https:\/\/\S+$/.test(url)) throw new ImportError('url must be an https URL', where);
    if (!isRealDate(date)) throw new ImportError('date must be a real YYYY-MM-DD date', where);

    const parsedOptions: Record<string, string> = {};
    if (options !== '-') {
      for (const pair of options.split(';')) {
        const m = /^([a-z0-9_]+)=(\S+)$/.exec(pair);
        if (!m) throw new ImportError(`invalid option "${pair}" (expected key=value)`, where);
        if (m[1]! in parsedOptions) throw new ImportError(`duplicate option "${m[1]}"`, where);
        parsedOptions[m[1]!] = m[2]!;
      }
    }

    let licencePath: string | null = null;
    if (licence !== '-') {
      checkRelativePath(licence, where);
      if (!licence.startsWith('docs/licences/')) {
        throw new ImportError('licence evidence must be under docs/licences/', where);
      }
      licencePath = licence;
    }

    return {
      sha256: hash,
      path: relPath,
      url,
      date,
      options: parsedOptions,
      licence: licencePath,
    };
  });
}

export type NoticeEntry = { sha256: string; path: string };

/**
 * `data-sources/NOTICES`: `sha256<TAB>path` per Tanzil file, the hash of the licence notice
 * extracted from that file. A new download whose notice changed needs a second, deliberate edit
 * here, so changed licence terms can't slip in with a routine checksum update (PLAN 1a AC2).
 */
export function parseNotices(text: string, file = 'data-sources/NOTICES'): NoticeEntry[] {
  const seen = new Set<string>();
  return dataLines(text).map(({ line, n }) => {
    const where = `${file}:${n}`;
    const fields = line.split('\t');
    if (fields.length !== 2) {
      throw new ImportError(`expected 2 tab-separated fields, found ${fields.length}`, where);
    }
    const [hash, relPath] = fields as [string, string];
    if (!HEX64.test(hash))
      throw new ImportError('sha256 must be 64 lowercase hex characters', where);
    checkRelativePath(relPath, where);
    if (seen.has(relPath)) throw new ImportError(`duplicate path "${relPath}"`, where);
    seen.add(relPath);
    return { sha256: hash, path: relPath };
  });
}

export function readManifest(root: string, relPath: string): string {
  const abs = path.join(root, relPath);
  if (!fs.existsSync(abs)) throw new ImportError('is missing', relPath);
  return decodeUtf8(fs.readFileSync(abs), relPath);
}

/** Reads an input and returns its bytes only if its SHA-256 matches `CHECKSUMS`. */
export function readVerified(
  root: string,
  entries: readonly ChecksumEntry[],
  relPath: string,
): Buffer {
  const entry = entries.find((e) => e.path === relPath);
  if (!entry) throw new ImportError('has no line in data-sources/CHECKSUMS', relPath);
  const abs = path.join(root, relPath);
  if (!fs.existsSync(abs)) {
    throw new ImportError(
      'is missing. Source files are downloaded by a human (DATA §0); place it and retry',
      relPath,
    );
  }
  const bytes = fs.readFileSync(abs);
  const actual = sha256(bytes);
  if (actual !== entry.sha256) {
    throw new ImportError(
      `SHA-256 mismatch: CHECKSUMS has ${entry.sha256}, file is ${actual}. ` +
        'Do not edit CHECKSUMS to match; re-download and re-archive the licence',
      relPath,
    );
  }
  return bytes;
}

/** Every licence-evidence path must exist (DATA §0: archived at the moment of download). */
export function requireLicenceEvidence(root: string, entry: ChecksumEntry): string {
  if (!entry.licence) {
    throw new ImportError(
      'has no archived licence evidence in CHECKSUMS (field 6 is "-")',
      entry.path,
    );
  }
  if (!fs.existsSync(path.join(root, entry.licence))) {
    throw new ImportError(`licence evidence ${entry.licence} does not exist`, entry.path);
  }
  return entry.licence;
}
