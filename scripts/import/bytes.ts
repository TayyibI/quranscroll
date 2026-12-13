import { createHash } from 'node:crypto';

import { ImportError } from './errors.ts';

export function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

const strictUtf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/**
 * Decodes UTF-8 and throws on any invalid sequence, instead of silently substituting U+FFFD.
 * Valid UTF-8 → UTF-16 → UTF-8 is lossless, and the import re-checks every row's bytes anyway.
 */
export function decodeUtf8(bytes: Uint8Array, file: string): string {
  try {
    return strictUtf8.decode(bytes);
  } catch {
    throw new ImportError('is not valid UTF-8', file);
  }
}

export const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf]);
export const LF = 0x0a;
export const CR = 0x0d;
