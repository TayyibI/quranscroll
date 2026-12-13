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
