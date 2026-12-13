# Quran Scroll — Claude Code instructions

Expo SDK 58 app (iOS + Android) + Cloudflare Worker + offline Python pipelines, one repo (D-026).
Personal preferences live in `CLAUDE.local.md` (gitignored).

## Commands
Planned in PLAN Slice 0a; `package.json` does not exist yet. When the scaffold lands,
replace this block with the real script names and delete this note.
- Install: `npm ci`
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Unit + component tests (Jest + RNTL): `npm test`
- Single test: `npx jest path/to/file.test.ts -t "test name"`
- Worker tests (Vitest, Workers pool): run from the Worker workspace — command TBD in 0a
- Pipelines: `pytest pipelines` (single: `pytest pipelines/test_x.py::test_name`)
- Dev build (no Expo Go, ever): `npx expo run:ios` / `npx expo run:android`,
  or `eas build --profile development`
- E2E (needs an `e2e` profile build installed): `maestro test .maestro/smoke.yaml`
- Content import: `scripts/import` — entry point TBD in Slice 1a
- Never run `eas submit`.

## Docs
Read the relevant one before starting a slice. Do not edit a past DECISIONS entry; supersede it.
- `docs/PRODUCT.md` — what v1 is, requirement IDs (F*, P*, Q*), cut order
- `docs/PLAN.md` — slices in build order, acceptance criteria, gates E1–E11, Done definition
- `docs/ARCHITECTURE.md` — stack, two-DB design, import pipeline, backend, testing layers
- `docs/DATA.md` — sources, licences, attribution text, the hard rule on Quran text
- `docs/DESIGN.md` — colour/type/spacing tokens, Arabic text rules, screen specs, a11y
- `docs/DECISIONS.md` — numbered decision log (D-001…), rejected alternatives, revisit triggers
- `docs/PROGRESS.md` — what is done, what is next
- `docs/COMPETITORS.md` — competitive check behind PRODUCT pricing/scope

## Conventions
- Folder layout per ARCHITECTURE.md (final layout fixed in Slice 0a, D-026):
  `app/` (Expo Router screens), `src/components/`, `src/theme/` (DESIGN tokens),
  `src/data/` (content + user DB access), `scripts/`, `pipelines/` (Python),
  `data-sources/`, `docs/licences/`, `evals/`, `.maestro/`, a Worker workspace, `contracts` (zod).
- All database access goes through `src/data`. Screens and components never import
  `expo-sqlite` or Drizzle directly and never write SQL.
- Everything keys by `ayah_id` (1–6236) or `(surah, ayah)`, never by text.
- Quran text is the opaque `QuranText` type; only `<QuranText>` unwraps and renders it.
- Layout uses `start`/`end` only; `left`/`right` only inside `QuranText`, `TranslationText`,
  `TafsirPassage` (D-049).
- App and Worker are TypeScript strict; shared schemas in `contracts` (zod). Python only in `pipelines/`.

## Hard rules
- Quran text comes **only** from the bundled content DB built by `scripts/import` from
  checksummed Tanzil files. Never type, paste, normalise, re-encode or "fix" Arabic Quran
  text — not in code, tests, fixtures, locale files, docs or commit messages.
- Tests needing Quranic code points use `\u` escapes. Placeholder Arabic must be sample text
  that says it is sample text (DESIGN §4.6).
- The ClearQuran translation is CC BY-ND: never modify its wording or send it to a model.
- Adding or changing a native module (anything needing a config plugin or native code) means
  a new development build. Say so explicitly in your reply and in PROGRESS.md; an OTA/JS
  reload will not pick it up.
- Never read `.env*`, never edit `docs/licences/**`, never force-push.

## Workflow
At the end of **every** task, before reporting done:
1. Update `docs/PROGRESS.md` (date, slice, what changed, what is verified, what is next/blocked).
2. Log any decision in `docs/DECISIONS.md` as a new D-0xx entry: decision, rejected
   alternative, confidence, revisit-if.
A slice is Done only when PLAN §1 "Done" passes (typecheck, lint, tests, Maestro on sim + emu,
reviewer + QA subagents, both docs updated).

## Gotchas
- Arabic rendering is not done until checked on **both** iOS and Android (sim + emu at minimum,
  real devices where the slice says so). Clipped marks and line-height bugs differ per platform.
- Every UI slice: light + dark, VoiceOver/TalkBack labels, RTL under the pseudo-locale, offline
  behaviour tested (PLAN §1 standing ACs).
- Hermes `Intl.PluralRules` may need a polyfill for Arabic's six plural categories.
- SDK 58 enables R8 on Android release builds: after any upgrade, run a preview build on a
  real Android device.
- Build-time SQLite must be no newer than the one `expo-sqlite` bundles.
