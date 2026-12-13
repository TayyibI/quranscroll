#!/usr/bin/env node
// PreToolUse guard for Edit|Write.
//
// Blocks (exit 2) any edit that ADDS Arabic diacritics — U+064B–U+065F,
// U+0670, U+06D6–U+06ED — to a file outside src/data/ and scripts/.
// Quranic text may only enter the repo from verified source files via the
// import pipeline (docs/DATA.md §0); nobody, including an AI, types it.
//
// "Adds" = for some code point in the range, the new text contains more of it
// than the text it replaces (Edit: old_string; Write: the file on disk).
// Moving or deleting existing marks is allowed; inserting or substituting is not.
//
// Keep this file free of literal Arabic: \u escapes only.
// Fails closed: any unexpected error also exits 2.

import fs from "node:fs";
import path from "node:path";

const MARKS = /[ً-ٰٟۖ-ۭ]/gu;
const ALLOWED_DIRS = ["src/data/", "scripts/"];

function countMarks(text) {
  const counts = new Map();
  for (const ch of (text ?? "").match(MARKS) ?? []) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  return counts;
}

function addedMarks(before, after) {
  const b = countMarks(before);
  const added = [];
  for (const [ch, n] of countMarks(after)) {
    const extra = n - (b.get(ch) ?? 0);
    if (extra > 0) added.push([ch, extra]);
  }
  return added;
}

const hex = (ch) =>
  "U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");

// Resolve symlinks on the deepest existing ancestor so a link inside
// src/data/ cannot be used to write elsewhere.
function realish(p) {
  let cur = p;
  const tail = [];
  while (!fs.existsSync(cur)) {
    const parent = path.dirname(cur);
    if (parent === cur) return p;
    tail.unshift(path.basename(cur));
    cur = parent;
  }
  return path.join(fs.realpathSync(cur), ...tail);
}

function main() {
  const input = JSON.parse(fs.readFileSync(0, "utf8"));
  const ti = input.tool_input ?? {};
  if (!ti.file_path) return 0;

  const projectDir = realish(
    path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()),
  );
  const abs = realish(path.resolve(input.cwd || projectDir, ti.file_path));
  const rel = path.relative(projectDir, abs).split(path.sep).join("/");
  const inside = rel !== "" && !rel.startsWith("../") && !path.isAbsolute(rel);
  if (inside && ALLOWED_DIRS.some((d) => rel.startsWith(d))) return 0;

  let added;
  if (typeof ti.content === "string") {
    // Write: compare against what is on disk now (empty if new file).
    let current = "";
    try {
      current = fs.readFileSync(abs, "utf8");
    } catch {}
    added = addedMarks(current, ti.content);
  } else if (Array.isArray(ti.edits)) {
    // MultiEdit-style payloads, if ever routed here.
    added = addedMarks(
      ti.edits.map((e) => e.old_string ?? "").join("\n"),
      ti.edits.map((e) => e.new_string ?? "").join("\n"),
    );
  } else {
    added = addedMarks(ti.old_string, ti.new_string);
  }
  if (added.length === 0) return 0;

  const list = added.map(([ch, n]) => `${hex(ch)} x${n}`).join(", ");
  process.stderr.write(
    `BLOCKED by Arabic-diacritics guard: this ${input.tool_name ?? "edit"} to ` +
      `${inside ? rel : abs} adds ${list}.\n` +
      `Diacritized Arabic (U+064B-U+065F, U+0670, U+06D6-U+06ED) may only be ` +
      `added under src/data/ or scripts/. Quran text must come from the verified ` +
      `import pipeline, never be typed (docs/DATA.md section 0). In tests/fixtures ` +
      `use \\u escapes; Arabic UI copy is written without harakat.\n`,
  );
  return 2;
}

try {
  process.exit(main());
} catch (err) {
  process.stderr.write(
    `Arabic-diacritics guard failed closed: ${err?.stack ?? err}\n`,
  );
  process.exit(2);
}
