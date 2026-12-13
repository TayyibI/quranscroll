/** Byte-level scan of an exported bundle directory (JS, Hermes bytecode, assets). */
const fs = require('node:fs');
const path = require('node:path');

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile()) yield full;
  }
}

/**
 * Returns every match of every pattern in every file under `dir`.
 * Files are read as latin1 so ASCII strings inside binary files (Hermes .hbc) are visible.
 * @param {string} dir
 * @param {{ name: string, regex: RegExp }[]} patterns  regexes must have the `g` flag
 */
function scanDirectory(dir, patterns) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    throw new Error(`Not a directory: ${dir}`);
  }
  const findings = [];
  let files = 0;
  for (const file of walk(dir)) {
    files += 1;
    const text = fs.readFileSync(file).toString('latin1');
    for (const { name, regex } of patterns) {
      for (const m of text.matchAll(regex)) {
        findings.push({
          file: path.relative(dir, file),
          pattern: name,
          match: m[0],
          index: m.index,
        });
      }
    }
  }
  return { files, findings };
}

/** Shows enough of a secret to find it, never the whole value. */
const redact = (s) =>
  s.length <= 12 ? `${s.slice(0, 4)}…` : `${s.slice(0, 10)}…(${s.length} chars)`;

module.exports = { scanDirectory, redact };
