#!/usr/bin/env node
// PostToolUse hook for Edit|Write: run Prettier on the edited file.
//
// Uses the project's own Prettier (node_modules/.bin) when installed, else a
// `prettier` on PATH. Skips files outside the project and data-sources/
// (verbatim source files, docs/DATA.md §0). Unsupported file types are left
// alone (--ignore-unknown). Never blocks: a Prettier error exits 1, which
// Claude Code reports as a non-blocking warning.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const SKIP_DIRS = ["data-sources/"];

const input = JSON.parse(fs.readFileSync(0, "utf8"));
const filePath = input.tool_input?.file_path;
if (!filePath) process.exit(0);

const projectDir = path.resolve(
  process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd(),
);
const abs = path.resolve(input.cwd || projectDir, filePath);
const rel = path.relative(projectDir, abs).split(path.sep).join("/");
if (rel.startsWith("../") || path.isAbsolute(rel)) process.exit(0);
if (SKIP_DIRS.some((d) => rel.startsWith(d))) process.exit(0);
if (!fs.existsSync(abs)) process.exit(0);

const local = path.join(projectDir, "node_modules", ".bin", "prettier");
const bin = fs.existsSync(local) ? local : "prettier";

const r = spawnSync(
  bin,
  ["--write", "--ignore-unknown", "--log-level", "warn", abs],
  {
    cwd: projectDir,
    encoding: "utf8",
  },
);

if (r.error?.code === "ENOENT") {
  process.stderr.write("prettier-format: Prettier not installed; skipped.\n");
  process.exit(0);
}
if (r.status !== 0) {
  process.stderr.write(`prettier-format: failed on ${rel}\n${r.stderr}`);
  process.exit(1);
}
process.exit(0);
