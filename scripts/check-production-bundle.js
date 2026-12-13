#!/usr/bin/env node
/**
 * Fails if an exported bundle contains an e2e-profile-only module (PLAN Slice 0a AC6).
 * Every module under src/e2e/ carries a marker string; see src/e2e/index.ts.
 * Usage: node scripts/check-production-bundle.js <export-dir>
 */
const { scanDirectory } = require('./lib/scan');

const E2E_MARKERS = [{ name: 'src/e2e module', regex: /quranscroll:e2e-only-module/g }];

function main(argv) {
  const dir = argv[2];
  if (!dir) {
    console.error('usage: check-production-bundle <export-dir>');
    return 2;
  }
  const { files, findings } = scanDirectory(dir, E2E_MARKERS);
  if (findings.length === 0) {
    console.log(`check-production-bundle: OK (${files} files, no e2e-only modules)`);
    return 0;
  }
  console.error('check-production-bundle: FAIL, e2e-only code is in this bundle:');
  for (const f of findings) console.error(`  ${f.file}  ${f.pattern}`);
  return 1;
}

if (require.main === module) process.exit(main(process.argv));

module.exports = { E2E_MARKERS, main };
