/**
 * Builds the bundled content DBs from the human-downloaded files in data-sources/
 * (ARCHITECTURE §2.3, PLAN Slice 1a). Run: `npm run import:quran [-- --without-translation]`.
 *
 * Exit codes: 0 success, 1 import failure (the message names the file), 2 usage error.
 */
import path from 'node:path';
import { parseArgs } from 'node:util';

import { OUTPUT_FILES, runImport } from './import/build.ts';
import { ImportError } from './import/errors.ts';

const root = path.resolve(import.meta.dirname, '..');

let args;
try {
  args = parseArgs({
    options: {
      root: { type: 'string', default: root },
      out: { type: 'string' },
      'without-translation': { type: 'boolean', default: false },
    },
  }).values;
} catch (e) {
  console.error(`usage error: ${(e as Error).message}`);
  process.exit(2);
}

try {
  const report = runImport({
    root: args.root,
    outDir: args.out,
    withoutTranslation: args['without-translation'],
  });
  console.log(
    `import OK · content_version ${report.contentVersion} · SQLite ${report.sqliteVersion}`,
  );
  console.log(
    `  ${report.counts.surahs} surahs, ${report.counts.ayahs} ayahs, ${report.counts.juzs} juz`,
  );
  console.log(
    `  inline ayah numbers: uthmani=${report.inlineAyahNumbers.uthmani} simple_clean=${report.inlineAyahNumbers.simple_clean}`,
  );
  console.log(`  first ayahs starting with the 1:1 bytes: ${report.basmalaPrefix.count}`);
  if (!report.translation.imported)
    console.log('  WARNING: translation NOT imported (--without-translation)');
  for (const o of report.outputs) console.log(`  ${o.file}: ${o.bytes} bytes`);
  console.log(`  report: ${OUTPUT_FILES.report}`);
} catch (e) {
  if (e instanceof ImportError) {
    console.error(`IMPORT FAILED: ${e.message}`);
    process.exit(1);
  }
  throw e;
}
