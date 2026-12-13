# PROGRESS.md — Quran Scroll App v1

## 2026-12-13 · Slice 0b (partial) · Claude Code instructions
- **Done:** `CLAUDE.md` (74 lines), scoped rules `.claude/rules/quran-data.md` (`src/data/**`, `scripts/**`) and `.claude/rules/ui.md` (`app/**`, `src/components/**`), gitignored `CLAUDE.local.md`. See D-060.
- **Not verified:** the Commands section is planned, not run. No `package.json` exists yet; fix the commands when Slice 0a lands.
- **Still open in 0b:** hooks (Stop, PostToolUse Prettier, PreToolUse diacritics guard), deny rules, `reviewer`/`qa` subagents, `new-screen` and `/slice-done` skills, `claude-config.test.ts`, recorded evidence in `docs/evidence/slice-0b/`.
- **Order note:** PLAN puts 0b after 0a; these instruction files were written first, before any code.
- **Next:** Slice 0a (scaffold).
