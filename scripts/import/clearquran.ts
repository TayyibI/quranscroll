/**
 * ClearQuran (Talal Itani), Allah Edition, CC BY-ND 4.0 (DATA §3).
 *
 * The zip is read and every entry hashed. The per-ayah row parser is **not written yet**: the
 * download's internal format hasn't been seen, and guessing it would be inventing it. Until it
 * exists the import fails, unless it runs with `--without-translation`, which the report records.
 *
 * Contract for the parser (PLAN 1a AC5): exactly 6,236 rows; each row's text is an exact substring
 * of the source file (reformatting into rows is allowed, changing wording is not); no ayah missing
 * or duplicated; no footnote markers. On failure, list the offending lines.
 */
import { unzipSync } from 'fflate';

import { sha256 } from './bytes.ts';
import { ImportError } from './errors.ts';

export type ZipEntry = { name: string; bytes: Buffer; sha256: string };

export function readZip(bytes: Buffer, file: string): ZipEntry[] {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  } catch (e) {
    throw new ImportError(`could not be unzipped (${(e as Error).message})`, file);
  }
  return Object.keys(files)
    .sort()
    .map((name) => {
      const b = Buffer.from(files[name]!);
      return { name, bytes: b, sha256: sha256(b) };
    });
}

export type TranslationRow = { ayahId: number; text: string };

export function parseClearQuran(_entries: readonly ZipEntry[], file: string): TranslationRow[] {
  throw new ImportError(
    'the ClearQuran row parser is not written yet: it is written after inspecting the real ' +
      'download (see scripts/import/clearquran.ts). Use --without-translation to build only content.db',
    file,
  );
}
