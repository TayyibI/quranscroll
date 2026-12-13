# PROGRESS.md — Quran Scroll App v1

## Slice 0a · Scaffold, build profiles, unit CI — **in progress (blocked on devices)**

Updated 2026-12-13. Built in a Linux cloud container with no iOS Simulator, no Android emulator (no KVM) and no access to `api.expo.dev`. Anything that needs a device or an Expo account is marked as such.

### Acceptance criteria

| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Clean clone: `npm ci`, `typecheck`, `lint`, `test` pass locally and in CI | **Pass** (local and CI) | Local: `npm ci` from an empty `node_modules`, then every script, exit 0. CI: [run 49157685369](https://github.com/TayyibI/quranscroll/actions/runs/49157685369) on `6612f98`, both jobs green, including the e2e-bundle self-test |
| 2 | `development` build runs on sim and emu; `e2e` build launches | **Not done: no device** | `eas.json` profiles exist; `expo prebuild --platform android` generates the native project; `expo export` bundles iOS and Android. No build has been installed or launched |
| 3 | Every DESIGN §2 token exists for light and dark; text pairs ≥ 4.5:1, non-text ≥ 3:1 | **Pass** | `src/theme/__tests__/theme.tokens.test.ts`, `theme.contrast.test.ts`. The computed ratios match DESIGN §2's numbers to one decimal |
| 4 | Lint fails on `left`/`right`/`marginLeft`/`textAlign: 'left'` outside the allowlist; passes on `start`/`end` and on `textAlign: 'right'` in the three allowlisted components | **Pass** | `src/__tests__/lint.direction.test.ts` (RuleTester, 25 cases), and a real `npm run lint` failing on a probe file |
| 5 | CI fails when a fake `sk-ant-` key reaches the JS bundle | **Pass, with one gap** | `scripts/__tests__/bundle-checks.test.ts` compiles a fake key into real Hermes bytecode with `hermesc` and the scan fails. CI runs the scan on the real production export. *Gap:* there is no CI build of the whole app with an injected key |
| 6 | CI fails when the `production` bundle contains an `e2e`-only module | **Pass** | `check-production-bundle` passes the production export (0 markers) and fails the e2e export (1 marker), locally and as a CI self-test step |
| 7 | Hermes `Intl.PluralRules` support recorded in DECISIONS; polyfill if missing; Arabic resolves all six categories | **Partial** | D-061: on-device support is **unverified**; a conditional polyfill is installed. `src/i18n/__tests__/plurals.ar.test.ts` proves six categories via both the polyfill and i18next |

### Scope delivered
- **Repository (D-060):** Expo SDK 58 app (TypeScript strict, Expo Router) at the root; workspaces `packages/contracts` (zod) and `worker/` (Cloudflare Worker, `GET /v1/health`, Vitest in workerd); `scripts/`, `pipelines/`, `data-sources/` (`CHECKSUMS` format documented), `docs/licences/`, `evals/`, `.maestro/`.
- **Tooling:** ESLint 9 + Prettier, the direction rule (`eslint-rules/`), Jest + RNTL, Vitest. npm scripts: `typecheck`, `lint`, `test`, `e2e`, `format`, `format:check`, `bundle:export`, `bundle:check`.
- **Build profiles:** `development`, `e2e`, `preview`, `production` in `eas.json` (D-002, D-063).
- **App setup:** DESIGN tokens (`src/theme`); i18next with English and the pseudo-locale (accented, +40%, RTL); Sentry EU with no PII, off until a DSN is set (D-064).
- **CI:** typecheck, lint, format check, Jest + Vitest, production export with the secret scan and the e2e-module check, plus the e2e-bundle self-test.

### Open items
- **Devices (AC2):** run `npx expo run:ios` / `npx expo run:android` and `npm run e2e` on a Mac or a PC with an emulator. Then record `needsPluralRulesPolyfill()` per platform (D-061).
- **EAS:** `eas init` needs the Expo account (no `projectId` in `app.json` yet). No EAS build has run.
- **Bundle ID:** `com.quranscroll.app` is a placeholder until the store name (E11) is chosen.
- **Sentry:** create the EU project, then set the DSN and upload secrets (D-064).
- **`expo-doctor`:** not run (needs `api.expo.dev`).
- **Pseudo-locale on device:** switching into it (and RTL via `I18nManager`) is exercised by `smoke-rtl.yaml` in Slice 0c.
- **Fonts:** Figtree, Noto Sans Arabic, Amiri and Amiri Quran are not embedded yet. Text uses the system font until Slice 2.
- **`pipelines/`:** no tests yet, so CI doesn't run pytest.
- **Done gate:** the reviewer and QA subagents and `/slice-done` arrive in Slice 0b.

---

## Slice 1a · Import pipeline — **code done; blocked on the source files**

Updated 2026-12-13. This branch is built on the Slice 0a branch (`claude/inspiring-lamport-xjwlzy`, not merged to `main`), because the import has to live in its `package.json`, Jest and CI. The 0b branches (`fervent-cray`, `intelligent-sagan`, `keen-mccarthy`) are **not** merged in here.

**Blocking input:** the human-downloaded files in `data-sources/` (`tanzil-uthmani.txt`, `tanzil-simple-clean.txt` in "Text (with aya numbers)" format; `quran-data.xml`; `clearquran-allah-edition.zip`), their lines in `CHECKSUMS` and `NOTICES`, and the archived licence evidence under `docs/licences/`. Until then the 23 real-data tests **fail on purpose** (they never skip), so CI on this branch is red.

### Acceptance criteria

| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | SHA-256 mismatch → non-zero exit naming the file | **Pass (synthetic)**; real-file test written | `import.pipeline.test.ts` (CLI exit 1, stderr names the file); `import.data.test.ts` flips a bit in a copy of the real file |
| 2 | Changed Tanzil licence header → non-zero exit | **Pass (synthetic)**; real-file test written | Text-file notice and `quran-data.xml` header, each with CHECKSUMS updated (D-067) |
| 3 | 114 surahs, 6,236 ayahs; per-surah counts = metadata; 30 increasing juz starts from 1 | Enforced by the import; **test waits for data** | `import.data.test.ts` compares DB, `quran-data.xml` and both text files, each read independently |
| 4 | Byte-identical Arabic: import read-back of every row + independent re-read | Import read-back done; **test waits for data** | Your 10 spot checks (1:1, 1:7, 2:1, 2:255, 2:282, 9:1, 27:30, 108:1, 112:1, 114:6) × both scripts, plus first/middle/last of every surah (342). The scanner (`scripts/test-helpers/source-scan.ts`) shares no code with the importer. A mutation run (adding `.trim()`) was caught |
| 5 | Translation: 6,236 rows, exact substrings, no gaps, duplicates or footnotes | **Not started: needs the file** | The row parser is deliberately unwritten until the zip's format has been seen. `import.translation.test.ts` fails until then |
| 6 | Determinism: regenerate and compare canonical dumps | **Pass (synthetic)**; real test waits for data | Dumps exclude FTS shadow tables; no build time in the DB (D-066) |
| 7 | `meta.tanzil_notice` byte-exact; every `sources` row complete | **Pass (synthetic)**; real test waits for data | Also `tanzil_notice_simple_clean`, `quran_data_header` |
| 8 | Report: inline ayah numbers per script; output sizes | **Pass (synthetic)** | `import-report.json`; also `basmalaPrefix` (D-069) |

### Delivered
- `scripts/import-quran.ts` (`npm run import:quran [-- --without-translation]`) and `scripts/import/`: checksum and licence-evidence gate, notice gate, byte-offset Tanzil parser, narrow `quran-data.xml` reader, content DB (surah, ayah, juz, Simple Clean search table + FTS5 with no folding, script flags, sources, meta), read-back, canonical dump, report. Outputs go to a temp dir and are moved into place only if every step passed.
- `data-sources/NOTICES` + README section (D-067). `better-sqlite3` 13.0.1 pinned (D-065).
- About stub: `src/data/about.ts` (model from `sources` + `meta`), `src/screens/about-screen.tsx`, `about.*` strings (D-070).
- Tests: 64 new passing (parser units, whole pipeline on an ASCII corpus, CLI exit codes, About model and screen) + 23 real-data tests waiting on the files.

### Next
1. **You:** place the four files, fill in `CHECKSUMS` (I can compute the SHA-256s; please check them against `sha256sum` of your original downloads) and `NOTICES`, and archive the licence pages under `docs/licences/`.
2. Run `npm run import:quran -- --without-translation`, check the report, commit `assets/db/`.
3. Inspect the ClearQuran zip, write its row parser and footnote check, and import with the translation.
4. Decide D-069 (basmala display) before Slice 2.

### Notes
- **Decision-number collision:** `keen-mccarthy` (0b) and this line (0a) both define a **D-060**. Renumber one when the branches are merged.
- The "worker process has failed to exit gracefully" Jest warning comes from 0a's suites (it appears with only those running), not from the import tests.
- No native module was added to the app (`better-sqlite3` is a dev dependency for Node only), so no new development build is needed.
