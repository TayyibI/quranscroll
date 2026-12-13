#!/usr/bin/env node
/**
 * Fails if an exported app bundle contains a key-shaped string (PLAN Slice 0a AC5, Q2).
 * Usage: node scripts/check-bundle-secrets.js <export-dir>
 */
const { redact, scanDirectory } = require('./lib/scan');

// No \b anchors: Hermes packs its string table without separators, so a key can sit directly
// after another string's last letter. Prefixes are specific enough on their own.
const SECRET_PATTERNS = [
  { name: 'Anthropic API key', regex: /sk-ant-[A-Za-z0-9_-]{20,}/g },
  // Project/service/admin keys, or the legacy 48-character form (no underscores).
  {
    name: 'OpenAI API key',
    regex: /sk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{40,}|sk-[A-Za-z0-9]{48}/g,
  },
  { name: 'RevenueCat/Stripe secret key', regex: /sk_(?:live_|test_)?[A-Za-z0-9]{24,}/g },
  { name: 'AWS access key ID', regex: /AKIA[0-9A-Z]{16}/g },
  { name: 'Google API key', regex: /AIza[0-9A-Za-z_-]{35}/g },
  { name: 'GitHub token', regex: /gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{50,}/g },
  { name: 'Sentry auth token', regex: /sntry[su]_[A-Za-z0-9+/=_-]{20,}/g },
  { name: 'Slack token', regex: /xox[abprs]-[A-Za-z0-9-]{10,}/g },
  { name: 'Private key', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
];

function main(argv) {
  const dir = argv[2];
  if (!dir) {
    console.error('usage: check-bundle-secrets <export-dir>');
    return 2;
  }
  const { files, findings } = scanDirectory(dir, SECRET_PATTERNS);
  if (findings.length === 0) {
    console.log(`check-bundle-secrets: OK (${files} files, ${SECRET_PATTERNS.length} patterns)`);
    return 0;
  }
  console.error(
    `check-bundle-secrets: FAIL, ${findings.length} key-shaped string(s) in the bundle:`,
  );
  for (const f of findings) console.error(`  ${f.file}  ${f.pattern}  ${redact(f.match)}`);
  return 1;
}

if (require.main === module) process.exit(main(process.argv));

module.exports = { SECRET_PATTERNS, main };
