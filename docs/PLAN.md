# PLAN.md — Quran Scroll App v1 build plan

*Status: **v3**, 2026-12-13, replaces v2 (2026-12-08) · Owner: Tayyib · Inputs: PRODUCT.md v2, DATA.md v2, DESIGN.md v1.1, ARCHITECTURE.md v2, DECISIONS.md (D-001–D-059), REVIEW.md, Claude-Playbook.md*

**Changes from v2 (driven by REVIEW.md and the 2026-12-13 decisions):**
- **Scope:** English + Arabic interface only; IndoPak, translation downloads and follow-up questions removed. The old Slices 7 (follow-ups), 16 (translation downloads) and 25 (IndoPak) are gone.
- **Explain:** split into 5a (offline corpus pipeline on the real licensed tafsir) and 5b (serving + sheet). No runtime LLM.
- **New slices:**
  - 0c: device tests in CI (split from 0a);
  - 1a/1b: the import pipeline split from the in-app content;
  - 3a/3b: the pager split from card, resume and views;
  - 6: report a problem;
  - 19: privacy, analytics and measurement.
- **Gates:** E2, E3 and E10 closed (licences confirmed, DATA §1). E4 now blocks only audio.
- **Acceptance criteria tightened:** onboarding (taps + human test), pager feel (measured proxies), search (a defined spec), import determinism (logical dump), explanations (coverage + per-language review), crash-free (session floor).
- **Release gate:** new checks for the Play closed test, storefronts, attributions, the hotfix drill and the trader status.
- **No slice is L.**

---

## 1. Rules of this plan

**Order: riskiest first.** A risk ranks higher if it can force a rewrite or break a never-cut guardrail (PRODUCT §4.4, §7):
1. Verified text (1a, 1b).
2. Rendering (2). Only a human can catch errors here.
3. The custom pager and the long-ayah handoff (3a, 4).
4. Explanation quality on the real corpus (5a). It can run in parallel from Slice 1a onward, in its own worktree.
5. Serving explanations and reporting problems (5b, 6).
6. The Arabic interface and RTL (7).
7. Money and abuse (8, 9).
8. The rest of the free loop (10–18), then launch requirements (19).
9. The cuttable features (20–24), **in reverse PRODUCT cut order**, so cutting from the end never strands finished work.

**Every slice is a vertical, user-visible capability with its own tests.** The exceptions are 0a, 0b, 0c (foundation) and 5a (offline pipeline).

**Sizes** (solo, with Claude Code; calendar confidence is low):

| Size | Effort | Rule |
|---|---|---|
| **S** | ≤ 2 days | — |
| **M** | 3–5 days | — |
| **L** | > 1 week, or two independent risks in one slice | Split before starting. **No slice below is L** |

**Platform codes:**

| Code | Means |
|---|---|
| **CI** | Node in CI: Jest, Vitest (Workers pool), contract tests, scripts; pytest for `pipelines/` |
| **sim / emu** | iOS Simulator / Android Emulator. Pinned models are recorded in `.maestro/DEVICES.md`; Maestro runs on both in CI (Slice 0c) |
| **iPhone / A-low** | Real devices, run locally. A-low is a 2021 mid-range Android phone |
| **local** | Tayyib's machine (the offline pipeline and review exports) |

**How tests control the environment:**
- **Offline:** airplane mode on emu; the `e2e` mock-network switch on sim.
- **OS settings:** set by the runner script (`xcrun simctl ui`, `adb shell`).
- **Test hooks:** the test clock, settings seeder and diagnostics route exist only in the `e2e` profile.

**Done** means `/slice-done` passes:
- typecheck, lint and tests pass;
- the slice's Maestro flows pass on sim and emu (and on real devices where listed);
- the reviewer and QA subagents have run;
- PROGRESS.md and DECISIONS.md are updated.

**Standing ACs for every UI slice** (not repeated below):
- light and dark themes;
- VoiceOver/TalkBack labels on every control;
- right-to-left under the pseudo-locale (Slices 0a–6), then in real Arabic (Slice 7 on);
- offline behaviour stated and tested;
- no colour or size values outside the DESIGN tokens;
- Quran text only through `<QuranText>` from the content DB.

**Standing verification for every UI slice:**
- `smoke.yaml` and `smoke-rtl.yaml` (sim, emu);
- from Slice 7 on, `rtl-audit.yaml` extended to the slice's new screens (Arabic screenshots).

---

## 2. Overview

| # | Slice | Size | Platforms | Depends on | Requirements |
|---|---|---|---|---|---|
| 0a | Scaffold, build profiles, unit CI | M | CI, sim, emu | — | Q2 (secret scan), F13 groundwork |
| 0b | Claude Code guardrails | S | CI | 0a | Hard rule (DATA §0) |
| 0c | Device tests in CI | S | CI, sim, emu | 0a | Test infrastructure |
| 1a | Import pipeline | M | CI | 0b | F1, F4, F9, Q4 |
| 1b | Verified content in the app | S | CI, sim, emu | 1a, 0c | F1, Q1, Q4 |
| 2 | Quran text renders correctly | M | sim, emu, **iPhone, A-low** | 1b | F1, F14 |
| 3a | Custom pager | M | sim, emu, **iPhone, A-low** | 2 | F1 |
| 3b | Feed card, resume, views, pager accessibility | S | CI, sim, emu, **iPhone, A-low** | 3a | F1, F4, F6 (data), F14 |
| 4 | Long ayahs scroll inside their card | M | sim, emu, **iPhone, A-low** | 3b | F1 |
| 5a | Explanation corpus (offline pipeline) | M | CI, local | 1a | P1, P2 |
| 5b | Explain in the app (first backend deploy) | M | CI, sim, emu | 3b, 5a | P1, P2, Q2, Q5 |
| 6 | Report a problem | S | CI, sim, emu | 5b | F16, Q5 |
| 7 | Arabic interface and RTL | M | CI, sim, emu, **A-low** | 4, 6 | F13, F14 |
| 8 | Subscribe: paywall and premium | M | CI, sim, emu, **iPhone, Android device** | 5b, 7 | P5, Q2 |
| 9 | Free taste, quotas, attestation | S | CI, sim, emu | 8 | P6, Q2 |
| 10 | Jump to any surah, juz or ayah | M | CI, sim, emu | 3b, 7 | F2 |
| 11 | Search | M | CI, sim, emu, **A-low** | 10 | F9, Q1 |
| 12 | Listen to an ayah *(conditional: E4)* | M | CI, sim, emu, **iPhone, A-low** | 3b, 5b, 7 | F5 |
| 13 | Daily goal, streak and Quran progress | M | CI, sim, emu | 3b, 7, 10 | F6, F7 |
| 14 | Save ayahs → first internal build | S | CI, sim, emu | 10 | F8, Q5 |
| 15 | Text sizes, translation line, screen-reader core loop | S | CI, sim, emu, **iPhone, A-low** | 4, 7, 14 | F4, F14 |
| 16 | Verse of the day and daily reminder | S | CI, sim, emu, **iPhone, A-low** | 1b, 3b, 7 | F10 |
| 17 | Share an ayah as an image | M | CI, sim, emu | 2, 15 | F12, Q4 |
| 18 | Onboarding | M | CI, sim, emu | 7, 8, 13, 15, 16 | F15 |
| 19 | Privacy, analytics and measurement | M | CI, sim, emu, **iPhone** | 5b, 9 | Q3, Q5, PRODUCT §7 |
| 20 | Preset theme feeds *(cuttable)* | S | CI, sim, emu | 3b, 5b | P3 (presets) |
| 21 | Free-text theme search *(cuttable)* | M | CI, sim, emu | 8, 19, 20 | P3 |
| 22 | Auto-advance recitation *(cuttable; E4)* | S | CI, sim, emu, **iPhone, A-low** | 12 | F5 |
| 23 | iOS home-screen widget *(cuttable)* | S | CI, sim, **iPhone** | 2, 16 | F11 |
| 24 | Premium card themes *(cuttable, cut first)* | S | CI, sim, emu | 8, 17 | P4 |

**Milestones:**

| Milestone | Slices |
|---|---|
| M1: Text you can trust | 0a–2 |
| M2: The feed | 3a–4 |
| M3: Explain | 5a–6 |
| M4: Arabic and money | 7–9 |
| M5: The free loop | 10–18. **First internal build after Slice 14, and the Google Play closed test (12 testers, 14 days) starts the same day.** Needs E9 |
| M6: Launch requirements | 19 |
| M7: Cuttable features | 20–24 |
| Then | Release gate (§5) |

---

## 3. Gates and inputs

### 3.1 External gates (block release, not building)

| Gate | What | Status | Blocks release of | Stand-in while waiting |
|---|---|---|---|---|
| E1 | KFGQPC terms (optional font upgrade; IndoPak v1.1) | Optional | Nothing in v1 | Amiri Quran |
| E2 | QuranEnc | **Closed**: no longer used (DATA §8) | — | — |
| E3 | Tafsir licence | **Closed**: Al-Mukhtasar is CC BY 4.0 (DATA §1 #5); courtesy email non-blocking | — | — |
| **E4** | Quran Foundation written clearance per reciter | Open (email DATA §9 #1) | 12, 22 | QF development credentials. **If not cleared: cut 12 and 22; Listen hidden** |
| **E5** | A named, qualified reviewer (reads Arabic and English, trained in tafsir) | Open (name needed) | 5a corpus release (R2), 20, 21 (theme eval), 16 (verse list), translation spot-check | Tayyib reviews mechanics only; no quality sign-off |
| **E6** | Native Arabic reviewer for interface strings | Open | 7 | AI-drafted strings, marked unreviewed |
| E7 | Product defaults (pricing, free-taste size, goal, reciters) | Defaults set in PRODUCT §6; confirm | 8, 9, 13, 12 | The defaults |
| E8 | The curated 366-verse list | Open (E5 curates) | 16, 23 | Marked development list that fails a release check |
| **E9** | Apple Developer + Google Play Console accounts. Decide personal vs organisation first (trader status, Play closed-test rule) | Open | 8 (real purchases), 14 (internal builds), 19 (AdServices check), 23 | RevenueCat Test Store, simulators |
| E10 | Metadata licence | **Closed**: Tanzil metadata CC BY 3.0; the import checks the header | — | — |
| E11 | Store name (no collision with existing feed apps; never "Clear Quran") | Open | Release | Working title |

### 3.2 Inputs that block a slice from starting

| Needed before | Input | Status |
|---|---|---|
| 2 | The 15–20 dense-mark test ayahs, chosen with a native reader | Open (Tayyib + reader) |
| 5b | Explain sheet spec | **Done** (DESIGN §11.1) |
| 6 | Report sheet spec | **Done** (DESIGN §11.3) |
| 8 | Paywall spec | **Done** (DESIGN §11.2) |
| 10 | Ayah grid spec | **Done** (DESIGN §11.5) |
| 12 | Swipe-away rule | **Done**: swiping stops recitation (D-057) |
| 13 | Completion moment spec + streak rules | **Done** (DESIGN §11.7, D-052) |
| 17 | Long-ayah share rule | **Done** (DESIGN §10.3, D-059) |
| 18 | Onboarding spec | **Done** (DESIGN §11.8) |
| 20, 21 | Themes spec, AI disclosure spec | **Done** (DESIGN §11.6, §11.4) |

---

## 4. Slices

### Slice 0a · Scaffold, build profiles, unit CI · M
**Platforms:** CI, sim, emu · **Depends on:** —

**Scope:**
- **Repository (D-026):**
  - an Expo SDK 58 app (TypeScript strict, Expo Router);
  - a Cloudflare Worker workspace (Vitest, Workers pool);
  - a shared `contracts` package (zod);
  - `scripts/`, `pipelines/` (Python, offline), `data-sources/` (with the `CHECKSUMS` format documented), `docs/licences/`, `evals/`, `.maestro/`.
- **Tooling:**
  - ESLint with a `start`/`end`-only rule and an allowlist of `QuranText`, `TranslationText` and `TafsirPassage` (D-049);
  - Prettier; Jest + RNTL.
- **Build profiles:** the four EAS profiles (D-002).
- **App setup:** DESIGN §2 tokens; i18next with English + a pseudo-locale; Sentry (EU, no PII).
- **CI:** typecheck, lint, unit and component tests, the JS-bundle secret scan, and the production-bundle check.

**Acceptance criteria**
1. On a clean clone, `npm ci`, `typecheck`, `lint` and `test` pass locally and in CI.
2. A `development` build runs on sim and emu; an `e2e` build launches.
3. Every DESIGN §2 token exists for light and dark, and every text pair computes to ≥ 4.5:1 (non-text ≥ 3:1).
4. Lint fails on `left`/`right`/`marginLeft`/`textAlign: 'left'` fixtures outside the allowlist. It passes on `start`/`end`, and on `textAlign: 'right'` inside the three allowlisted components.
5. CI fails when a fake `sk-ant-` key reaches the JS bundle.
6. CI fails when the `production` bundle contains an `e2e`-only module.
7. Hermes `Intl.PluralRules` support on iOS and Android is recorded in DECISIONS.md; if it's missing, the polyfill is added and Arabic resolves all six categories.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `theme.tokens.test.ts`, `theme.contrast.test.ts` | unit | CI | 3 |
| `lint.direction.test.ts` (RuleTester) | unit | CI | 4 |
| `scripts/check-bundle-secrets` | CI script | CI | 5 |
| `scripts/check-production-bundle` | CI script | CI | 6 |
| `plurals.ar.test.ts` + DECISIONS entry | unit, manual | CI | 7 |
| Local run log | manual | sim, emu | 1, 2 |

---

### Slice 0b · Claude Code guardrails · S
**Platforms:** CI · **Depends on:** 0a

**Scope (Playbook Sessions 3.2–3.4):**
- **Instructions:** CLAUDE.md (≤ ~80 lines); scoped rules `quran-data.md` (`src/data/**`, `scripts/**`, `pipelines/**`) and `ui.md`; a gitignored `CLAUDE.local.md`.
- **Hooks:**
  - Stop: typecheck + tests;
  - PostToolUse: Prettier;
  - PreToolUse: the **Arabic-diacritics guard**.
- **Deny rules:** reading `.env*`, `eas submit`, `rm -rf`, `git push --force`, and editing `docs/licences/**` and the guard allowlist.
- **Subagents:** `reviewer` (read-only) and `qa` (Maestro, evidence required).
- **Skills:** `new-screen`, `/slice-done`.
- **Guard coverage:** the guard also covers locale files (Arabic UI copy is written without harakat). Tests and fixtures that need Quranic code points use `\u` escapes.

**Acceptance criteria**
1. CLAUDE.md is ≤ ~80 lines; the rule files carry `paths:` scopes; `CLAUDE.local.md` is gitignored.
2. An edit adding any of U+064B–U+065F, U+0670 or U+06D6–U+06ED outside `src/data/`, `scripts/` and `pipelines/` makes the guard exit 2; inside them it exits 0.
3. A CI scan fails if a locale file contains those code points, unless the key is in the human-only allowlist.
4. Each hook and deny rule fires once in a recorded session, saved to `docs/evidence/slice-0b/`.
5. `reviewer` is limited to Read/Grep/Glob; `qa` must return screenshots and pass/fail per AC.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `diacritics-guard.test.ts` | unit | CI | 2 |
| `locale-marks.scan.test.ts` | unit | CI | 3 |
| `claude-config.test.ts` | unit | CI | 1, 5 |
| Recorded session transcript | manual | local | 4 |

---

### Slice 0c · Device tests in CI · S
**Platforms:** CI, sim, emu · **Depends on:** 0a

**Scope:**
- **Maestro in CI:** on a pinned iOS simulator (macOS runner or EAS Workflows) and a pinned Android emulator, on every merge to `main`.
- **Flows:** `smoke.yaml`, `smoke-theme.yaml`, `smoke-rtl.yaml`.
- **Native-binary secret scan:** on the nightly preview build.
- **Devices:** `.maestro/DEVICES.md`.

**Acceptance criteria**
1. The three smoke flows pass on sim and emu in CI.
2. With appearance set by the runner, the placeholder switches between DESIGN's light and dark `bg`/`ink`.
3. Under the pseudo-locale, the placeholder lays out right to left with expanded strings and no clipping.
4. The nightly native-binary scan fails on a fixture build containing a fake key in a native string resource.
5. The CI wall-clock time per merge is recorded. If it's over 30 minutes, the device flows move to nightly and that's logged in DECISIONS.md.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `smoke.yaml`, `smoke-theme.yaml`, `smoke-rtl.yaml` | E2E | sim, emu | 1, 2, 3 |
| `scripts/check-native-secrets` + fixture build | CI script | CI (nightly) | 4 |
| CI timing record | manual | CI | 5 |

---

### Slice 1a · Import pipeline · M
**Platforms:** CI · **Depends on:** 0b · **Gates:** none (licences confirmed, DATA §1)

**Scope:**
- **Inputs:** `scripts/import` (Node, pinned `better-sqlite3`) reads Tanzil Uthmani, Tanzil Simple Clean, Tanzil `quran-data.xml` and the ClearQuran Allah Edition zip, all placed by a human with `CHECKSUMS` and archived licence pages.
- **Outputs:**
  - `content.db`: ayahs; surahs (Arabic, English, transliteration, Meccan/Medinan); juz starts; Simple Clean search table; `sources`; `meta` with the **Tanzil notice verbatim**; the ayah-number flag;
  - `translation-en-clearquran.db`: rows + FTS5, `language`/`direction`;
  - a canonical logical dump;
  - an import report.

**Acceptance criteria**
1. Any input whose SHA-256 differs from `CHECKSUMS` makes the import exit non-zero and name the file.
2. Any Tanzil file whose licence header differs from the recorded one makes the import exit non-zero.
3. Exactly 114 surahs and 6,236 ayahs; per-surah counts equal the metadata; 30 juz starts in increasing order, the first being 1.
4. **Byte-identical Arabic, two ways:**
   - the import compares every Uthmani and Simple Clean row with its source line;
   - an independent test re-reads ≥ 3 ayahs per surah from the **source files** and compares them with the DB.
5. **Translation:** exactly 6,236 rows; each is an exact substring of the source file; no ayah is missing or duplicated; no footnote markers. Otherwise the import fails and lists the offending lines.
6. **Determinism:** CI regenerates with the pinned SQLite and compares canonical logical dumps (schema + rows sorted by key) with the committed ones; any difference fails.
7. `meta.tanzil_notice` equals the notice in the source file byte for byte. Every `sources` row has attribution, a licence URL and an archived-licence path, or the import fails.
8. The report states, per script, whether the text carries its own end-of-ayah numbers (expected: no), plus every output's size.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `import.checksum.test.ts` | unit | CI | 1 |
| `import.licenceHeader.test.ts` | unit | CI | 2 |
| `import.counts.test.ts` | unit | CI | 3 |
| `import.roundtrip.test.ts` | unit | CI | 4 |
| `import.translation.test.ts` | unit | CI | 5 |
| `import.dump.test.ts` + CI regeneration step | unit, CI script | CI | 6 |
| `import.attribution.test.ts` | unit | CI | 7 |
| `import.report.test.ts` | unit | CI | 8 |

---

### Slice 1b · Verified content in the app · S
**Platforms:** CI, sim, emu · **Depends on:** 1a, 0c

**Scope:**
- **Data:** the content and translation DBs open from bundled assets (`expo-sqlite` provider), with a synchronous read for first-frame data.
- **Runtime check:** fails to an error screen on mismatch.
- **Types:** an opaque `QuranText` type (D-005).
- **Screens:** About & Licences, built from `sources` and `meta` (the Tanzil notice, attributions, licence links, OFL texts); a dev screen rendering 1:1 through a pass-through `<QuranText>`.

**Acceptance criteria**
1. On sim and emu the app runs an FTS5 query against both bundled DBs and gets results.
2. A first launch with no network opens the content and renders 1:1.
3. A content-version mismatch shows the content-error screen, not a crash.
4. `.trim()`, `.slice()` or `.length` on a `QuranText` fails typecheck; template-literal or `+` concatenation fails lint.
5. `<QuranText>` passes the DB value to `<Text>` unmodified.
6. About & Licences shows every `sources` row's exact attribution and licence link, the Tanzil notice verbatim, and the OFL texts.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `content-fts-on-device.yaml` | E2E | sim, emu | 1 |
| `content-offline-first-launch.yaml` | E2E | sim (mock), emu (airplane) | 2 |
| `content-db.runtime-check.test.ts` | unit | CI | 3 |
| `quranText.opaque.typecheck.ts` + lint fixture | typecheck, lint | CI | 4 |
| `QuranText.passthrough.test.tsx` | component | CI | 5 |
| `AboutScreen.test.tsx`, `about-attributions.yaml` | component, E2E | CI, sim, emu | 6 |

---

### Slice 2 · Quran text renders correctly · M · [device]
**Platforms:** sim, emu, iPhone, A-low · **Depends on:** 1b · **Input:** the dense-mark test ayahs

**Scope:**
- **`<QuranText>`** with Amiri Quran, embedded via `expo-font` with its SHA-256 in `CHECKSUMS`:
  - line height 2.1× (never below 2.0×), padding 0.15 × size;
  - right-to-left and right-aligned in both interface directions;
  - no letter-spacing or transforms; `allowFontScaling={false}`;
  - a font-missing error state.
- **`<AyahMarker>`:** Arabic-Indic digits and an accessible name (Tanzil has no numbers, so it's always drawn).
- **Spike screen:** the DESIGN §4.2 test set at 24/32/48 in light and dark.
- **Probes (half a day each):**
  - an `expo-widgets` target rendering 1:1 in Amiri Quran;
  - a `view-shot` capture of 1:1 and 2:282 at 1080 px.

**Acceptance criteria**
1. The build fails if the Quran font's SHA-256 differs from `CHECKSUMS`.
2. The line-height function maps every size step to the expected px, never below 2.0 × size.
3. `<QuranText>` styles contain no `letterSpacing`, `textTransform`, `fontVariant` or justification, and resolve to RTL right-aligned under both the LTR and pseudo-RTL interfaces.
4. With the font unregistered (`e2e` switch), the card shows the font-error state and no Arabic in any other family.
5. At maximum OS font scale, the Arabic glyph height equals the height at 1.0 (screenshot measurement).
6. `<AyahMarker>` is a separate element, never part of the text string, with the accessible name "Ayah N" and Arabic-Indic digits.
7. Maestro captures the full matrix on sim and emu; the screenshots are committed as the pixel baseline.
8. A native reader reviews the matrix captured on iPhone and A-low and signs off (no clipped, overlapping or misplaced marks). The sign-off, the final line heights and the `includeFontPadding` decision go in DECISIONS.md.
   - If the reader rejects Amiri Quran: repeat with Scheherazade New and log the choice.
9. The widget-probe and share-probe results are recorded in DECISIONS.md. The 2:282 share capture is part of the AC 8 review.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `fonts.checksum.test.ts` | unit | CI | 1 |
| `lineHeight.test.ts` | unit | CI | 2 |
| `QuranText.styles.test.tsx` | component | CI | 3 |
| `QuranText.fontError.test.tsx`, `rendering-font-error.yaml` | component, E2E | CI, sim, emu | 4 |
| `rendering-font-scale.yaml` | E2E | sim, emu | 5 |
| `AyahMarker.test.tsx` | component | CI | 6 |
| `rendering-spike.yaml` | E2E | sim, emu; iPhone, A-low | 7, 8 |
| Native-reader sign-off; probe notes | manual | iPhone, A-low | 8, 9 |

---

### Slice 3a · Custom pager · M · [device]
**Platforms:** sim, emu, iPhone, A-low · **Depends on:** 2

**Scope:**
- **Pager (D-028):** a 3-slot pager on Gesture Handler + Reanimated with a velocity-aware spring snap. It stops at 1:1 and shows the end-of-Quran card after 114:6 (DESIGN §6.1).
- **Comparison:** a native-paging comparison screen (FlashList `pagingEnabled`, dev only).
- **Cards:** fixture cards plus `<QuranText>`.

**Acceptance criteria**
1. Driven over the content order, the reducer visits every `ayah_id` 1→6,236 exactly once forward and once in reverse; it stops at 1:1 and at the end card.
2. On sim and emu:
   - swiping crosses 1:7 → 2:1 with the correct reference;
   - a deep link to 114:5 → one swipe to 114:6 → one swipe to the end card → a further swipe does nothing;
   - the end card's button opens 1:1.
3. **Performance:** in a `preview` build, flinging through 500 cards:
   - A-low: < 5% janky frames (`dumpsys gfxinfo`) and memory growth ≤ 10%;
   - iPhone: hitch ratio < 5 ms/s (Instruments).
4. **Feel, measured:** on both devices, the mean settle time and overshoot are within ±20% of the native-paging screen over 20 recorded flings each. Tayyib also signs off a side-by-side recording. DESIGN §8 already says "native-feeling snap".
5. **Fallback rule:** if AC 3 or 4 fails after tuning, work stops, and the D-028 fallback goes to DESIGN as a decision before Slice 3b.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `pager.state.test.ts` | unit | CI | 1 |
| `feed-swipe.yaml`, `feed-end-of-quran.yaml` | E2E | sim, emu | 2 |
| Profiler runs (`docs/evidence/slice-3a/`) | manual | A-low, iPhone | 3, 5 |
| `scripts/measure-snap` on screen recordings + sign-off | manual | iPhone, A-low | 4 |

---

### Slice 3b · Feed card, resume, views, pager accessibility · S
**Platforms:** CI, sim, emu, iPhone, A-low · **Depends on:** 3a

**Scope:**
- **`FeedCard`** (DESIGN §6.1):
  - the header with the ⋯ menu (Settings only for now);
  - `<QuranText>` + `<AyahMarker>`;
  - the hairline and `<TranslationText>`, shown per the translation setting (seeded; the toggle UI comes in Slice 15);
  - the attribution footer "Translation: Talal Itani, ClearQuran.com".
- **Rail:** reserved, with no buttons yet (no placeholders, D-057).
- **Deep links:** the `ayah/[surah]/[ayah]` route.
- **Position:** written on settle (debounced); `ResumeNote`.
- **Views:** `ayah_views` + the day log after ≥ 2 s settled, as pure functions with an injected clock.
- **Accessibility:** an adjustable element with next/previous actions.

**Acceptance criteria**
1. After a kill and relaunch, the app opens on the last settled card and shows "Welcome back · picking up at S:A", which goes on the first interaction.
2. A card counts as viewed only after ≥ 2 s settled; quick swipes write nothing.
3. With VoiceOver and TalkBack, the "next ayah" action advances and announces the new reference.
4. With the translation setting off (seeded), the card shows no hairline, translation or attribution footer, and the Arabic centres with no reserved gap. With it on, the footer credit is present.
5. The English translation renders left-to-right and left-aligned under both the LTR and pseudo-RTL interfaces.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `resume.test.ts`, `feed-resume.yaml` | unit, E2E | CI, sim, emu | 1 |
| `viewRule.test.ts`, `FeedPager.settle.test.tsx` | unit, component | CI | 2 |
| `FeedPager.a11y.test.tsx` + screen-reader check | component, manual | CI, iPhone, A-low | 3 |
| `FeedCard.translationToggle.test.tsx` | component | CI | 4 |
| `FeedCard.direction.test.tsx` | component | CI | 5 |

---

### Slice 4 · Long ayahs scroll inside their card · M · [device]
**Platforms:** sim, emu, iPhone, A-low · **Depends on:** 3b

**Scope (DESIGN §4.7):**
- **Overflow detection:** with `onLayout`.
- **Inner scroll:** a Gesture Handler `ScrollView` with a 32 px fade and a one-time hint.
- **Handoff:** edge handoff in both directions.
- **Rail modes:** `ActionRail` vertical and bottom-row, tested with fixture actions.
- **Sizes:** from the `e2e` seeder.

**Acceptance criteria**
1. The overflow and rail-mode decision is a pure function of the measured heights.
2. 2:282 at Arabic 32 and 48, with translation 18 and 24 (and with the translation off), can be read to its last word by scrolling inside the card. Nothing is truncated, shrunk or split; screenshots at the top, middle and end.
3. **Edge handoff:**
   - a swipe up at the inner bottom pages to 2:283;
   - a swipe down at the inner top pages to 2:281;
   - a swipe in the middle only scrolls.
   Checked in Maestro on sim and emu and by hand on the real devices.
4. A card that fits has no inner scroll; the pager takes the gesture at once.
5. The 2 s rule counts from settle whether or not the user scrolls inside.
6. The hint appears once per install.
7. The fade shows only while there's content below.
8. With fixture actions, the rail is a bottom row on overflowing cards and vertical on cards that fit. The threshold is recorded in DECISIONS.md.
9. Scrolling 2:282 at Arabic 48 on A-low has < 5% janky frames.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `overflow.test.ts` | unit | CI | 1, 8 |
| `viewRule.longAyah.test.ts` | unit | CI | 5 |
| `FeedCard.longAyah.test.tsx` | component | CI | 4, 7, 8 |
| `feed-long-ayah.yaml`, `feed-long-ayah-hint.yaml` | E2E | sim, emu | 2, 3, 6 |
| Gesture feel + profiler | manual | iPhone, A-low | 3, 9 |

---

### Slice 5a · Explanation corpus (offline pipeline) · M
**Platforms:** CI (pytest), local · **Depends on:** 1a (runs in parallel from here, in its own worktree) · **Gates:** E5 for the quality sign-off only

**Scope (ARCHITECTURE §3.4):**
- **Tafsir import:** `pipelines/explain` loads Al-Mukhtasar Arabic + English from the pinned tafsircenter dataset revision into passages with ayah ranges.
- **Generation:** Anthropic Message Batches API, dated model ID, versioned prompt, structured JSON. The pipeline asserts the ClearQuran text is never in a request.
- **Validator:** citations; the 4-gram Quranic-phrase detector against Tanzil Simple Clean; annotation marks; hadith and ruling flags; up to 2 regenerations.
- **Outputs:**
  - a coverage report;
  - a Google Sheet export (stratified 200 per language + every flagged row) and verdict import;
  - a `corpus_version` record;
  - a load file for D1;
  - a diff report against the previous corpus.

**Acceptance criteria**
1. Every ayah 1–6,236 maps to ≥ 1 Al-Mukhtasar passage in Arabic and in English, or appears in a listed exception file. The counts are in the report.
2. **Validator tests:**
   - a fabricated passage ID → rejected;
   - an Arabic output containing a 4-token Quranic sequence → rejected;
   - a U+06D6–U+06ED character → rejected;
   - hadith and ruling markers in either language → flagged.
   Fixtures use `\u` escapes.
3. A test request built for any ayah contains no ClearQuran row.
4. A full run reports coverage per language; the release target is ≥ 98% (PRODUCT P1). Ayahs without a validated explanation are listed and serve source-only.
5. Export → sheet → import round-trips: verdicts set `approved`, `validated` or `blocked`, and `blocked` rows are excluded from the load file.
6. `corpus_version` records the model ID, prompt version, dataset revision and validator version. Re-running with identical inputs produces a diff report.
7. The run's cost and duration are recorded in DECISIONS.md.
8. **Quality (release gate R2, needs E5):**
   - the reviewer signs off the 200-ayah sample per language: zero fabricated citations, hadith, Quran quotations or rulings, and ≥ 95% judged faithful;
   - every flagged row is reviewed.
   Until then, Tayyib reviews mechanics only.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `test_passages.py` | pytest | CI | 1 |
| `test_validator.py` | pytest | CI | 2 |
| `test_request_builder.py` | pytest | CI | 3 |
| `reports/coverage-<corpus_version>.md` | pipeline output | local | 4 |
| `test_sheet_roundtrip.py` | pytest | CI | 5 |
| `test_corpus_version.py` + diff report | pytest, output | CI, local | 6 |
| DECISIONS entry | manual | — | 7 |
| Reviewer sign-off file in `evals/explain/` | manual | — | 8 |

---

### Slice 5b · Explain in the app (first backend deploy) · M
**Platforms:** CI, sim, emu · **Depends on:** 3b, 5a

**Scope:**
- **Backend:**
  - staging and production Workers with separate secrets; D1 tables per ARCHITECTURE §2.6;
  - a loader script for a `corpus_version`;
  - `GET /v1/explain/:ayah?lang=` (ARCHITECTURE §3.2, without the quota step until Slice 9; an allowlisted staging identity counts as premium until Slice 8);
  - `GET /v1/config` (`ai_enabled`, blocklist epoch);
  - shared zod schemas.
- **App:**
  - the Explain rail button;
  - `ExplainSheet` per DESIGN §11.1: loading, answer, source-only, paused, needs connection;
  - `AILabel`, `<TafsirPassage>`, the attribution footer;
  - config refetch on launch and on foreground when older than 5 minutes.

**Acceptance criteria**
1. A response contains only an `approved` or `validated` explanation for that ayah and language, the verbatim cited passages, the attribution text and `ai_generated: true`.
2. A blocked or missing explanation returns source-only; the sheet shows the source open by default.
3. With `ai_enabled=false`, the next config refresh shows "Explanations are paused" with the source still readable. No app release is needed.
4. A non-allowlisted identity gets `402`, whatever the client claims.
5. The Worker bundle contains no LLM SDK or LLM key name; CI fails if one is added.
6. `<TafsirPassage>` shows the passage byte-identical to the D1 value, never through `<QuranText>`.
7. The AI label and attribution appear in every sheet state that shows an explanation.
8. Related ayahs render as `AyahRef` chips that open the feed at that ayah; out-of-range IDs never reach the app.
9. A breaking schema change without a version bump fails CI.
10. With no network, the sheet shows "needs connection".

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `explain.serve.test.ts` | backend | CI | 1, 2, 8 |
| `killswitch.test.ts` | backend | CI | 3 |
| `explain.entitlement.test.ts` | backend | CI | 4 |
| `scripts/check-worker-no-llm` | CI script | CI | 5 |
| `TafsirPassage.test.tsx` | component | CI | 6 |
| `ExplainSheet.states.test.tsx` | component | CI | 2, 3, 7, 10 |
| `contracts.explain.test.ts` | contract | CI | 9 |
| `explain-premium.yaml`, `explain-paused.yaml`, `explain-offline.yaml` (mock backend) | E2E | sim, emu | 1, 3, 10 |

---

### Slice 6 · Report a problem · S
**Platforms:** CI, sim, emu · **Depends on:** 5b

**Scope:**
- **Entry points:** the header ⋯ menu "Report a problem"; the Explain sheet's report link.
- **UI:** `ReportSheet` per DESIGN §11.3.
- **Backend:**
  - `POST /v1/report` (per-install rate limit 10/day) → D1;
  - a daily digest Cron to Tayyib's inbox;
  - the admin script `block <ayah> <lang> --from-report <id>`.

**Acceptance criteria**
1. A report stores the ayah, category, optional note (≤ 500 chars), app version, content version, corpus version and platform, without leaving the app.
2. With no network, the sheet says so and keeps the draft until it's sent or dismissed.
3. The digest lists the previous day's reports, grouped by category.
4. Blocking from a report makes that explanation source-only on every device after its next config refresh.
5. The 11th report in a day from one install gets `429`; the sheet shows a polite limit message.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `report.test.ts`, `report.ratelimit.test.ts` | backend | CI | 1, 5 |
| `digest.test.ts` | backend | CI | 3 |
| `block-from-report.test.ts` | backend | CI | 4 |
| `ReportSheet.test.tsx` | component | CI | 2, 5 |
| `report-card.yaml`, `report-explain.yaml` (mock backend) | E2E | sim, emu | 1, 2 |

---

### Slice 7 · Arabic interface and RTL · M
**Platforms:** CI, sim, emu, A-low · **Depends on:** 4, 6 · **Gates:** E6

**Scope:**
- **Locale:** the `ar` locale (AI-drafted, flagged unreviewed until E6).
- **Language setting:** English/العربية, with `reloadAsync()` on a direction change, keeping the current ayah.
- **Fonts and digits:** Noto Sans Arabic for the interface; `<AyahRef>` per-locale digits; `<AyahMarker>` per-script digits (D-050).
- **Defaults:** the translation line defaults to off in Arabic (existing users keep their setting).
- **Explain:** requests `lang=ar` in the Arabic interface.
- **Settings:** a theme setting and the first Settings screen (language, theme, About).
- **Audit:** `rtl-audit.yaml` covering every screen built so far.

**Acceptance criteria**
1. Every key exists in `en` and `ar`, and every Arabic plural form parses (six categories). CI fails on a missing key.
2. A release check fails while `ar` is marked unreviewed.
3. Switching to Arabic shows the notice, reloads once, lays every screen out right to left, and keeps the same ayah. Switching back restores LTR.
4. In the Arabic interface, Quran text stays right-aligned and the English translation stays left-aligned.
5. The Arabic screenshot audit of every screen finds no element stuck left to right. Reviewed by Tayyib, then by the E6 reader.
6. `<AyahRef>` renders 2:153 in the correct order with Arabic-Indic digits in `ar` and Western digits in `en`. `<AyahMarker>` uses Arabic-Indic in both.
7. In the Arabic interface, Explain shows the Arabic explanation and the Arabic source passage.
8. The theme setting overrides the system appearance and persists across relaunch.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `i18n.completeness.test.ts`, `plurals.ar.test.ts` | unit | CI | 1 |
| `i18n.reviewState.releaseCheck.test.ts` | unit | CI | 2 |
| `language-switch-rtl.yaml` | E2E | sim, emu | 3, 4 |
| `rtl-audit.yaml` + review | E2E, manual | sim, emu, A-low | 5 |
| `digits.test.ts`, `AyahRef.test.tsx`, `AyahMarker.digits.test.tsx` | unit, component | CI | 6 |
| `explain-arabic.yaml` (mock backend) | E2E | sim, emu | 7 |
| `theme-setting.yaml` | E2E | sim, emu | 8 |

---

### Slice 8 · Subscribe: paywall and premium · M
**Platforms:** CI, sim, emu, iPhone, Android device · **Depends on:** 5b, 7 · **Gates:** E7 (pricing), E9 (stand-in: RevenueCat Test Store)

**Scope:**
- **App:**
  - the RevenueCat SDK;
  - `Paywall` per DESIGN §11.2 (monthly and yearly, trial, store prices, restore, one-tap close, offline state);
  - `PremiumCard` in Settings;
  - a non-premium tap on Explain opens the paywall (until Slice 9).
- **Backend:** `POST /v1/rc-webhook` → D1 entitlement cache, with a REST fallback on a miss. The staging identity is retired.

**Acceptance criteria**
1. On iOS and Android test accounts:
   - buying monthly or yearly unlocks Explain without a restart;
   - a trial unlocks it;
   - cancelling ends access at the period's end;
   - restore after reinstall brings premium back.
2. A purchase seconds old is honoured even if the webhook hasn't arrived.
3. A patched client claiming premium still gets `402`.
4. The paywall closes in one tap and returns to the feed.
5. Prices come only from the store (a test fails on currency literals in paywall code).
6. Offline, the paywall shows its offline state and still closes in one tap.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `entitlement.webhook.test.ts`, `entitlement.fallback.test.ts` | backend | CI | 2 |
| `entitlement.enforce.test.ts` | backend | CI | 3 |
| `Paywall.test.tsx` | component | CI | 4, 5, 6 |
| `paywall-close.yaml`, `premium-gate.yaml` | E2E | sim, emu | 4, 6 |
| Purchase/trial/cancel/restore matrix | manual | iPhone, Android device | 1 |

---

### Slice 9 · Free taste, quotas, attestation · S
**Platforms:** CI, sim, emu · **Depends on:** 8 · **Gates:** E7 (free-taste size), E9 (real attestation)

**Scope:**
- **Free taste:** a per-install Durable Object with N explanations per calendar month (from config, default 3). Reserve on request; commit only when an explanation is served; release on paused, source-only or error.
- **Badge:** `GET /v1/quota` drives the Explain badge (D-034).
- **Rate limits:** per-install limits on every endpoint.
- **Attestation:** `@expo/app-integrity` in monitor mode with an `enforce` flag; App Attest keys and counters in D1.
- **Premium isolation:** free-tier limits never apply to verified premium requests (D-048).

**Acceptance criteria**
1. A non-premium install gets exactly N explanations in a calendar month; the next tap opens the paywall; the count resets on the 1st.
2. Twenty concurrent requests from one install with N = 3 serve exactly 3 explanations.
3. Paused, source-only and failed responses don't consume the free taste.
4. The badge always shows the server's count; the app never decrements it locally.
5. Every request's attestation verdict is logged. Unattested requests succeed in monitor mode and get `401` once `enforce` is set.
6. With 1,000 fake installs exhausting their free taste and rate limits, a premium request still gets `200`.
7. The reinstall-resets-quota behaviour is logged in DECISIONS.md as the accepted v1 risk.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `quota.test.ts` | backend | CI | 1, 3 |
| `quota.concurrency.test.ts` | backend | CI | 2 |
| `RailButton.explainBadge.test.tsx` | component | CI | 4 |
| `attestation.monitor.test.ts`, `attestation.enforce.test.ts` | backend | CI | 5 |
| `premium.isolation.test.ts` | backend | CI | 6 |
| `explain-free-taste.yaml` (mock backend) | E2E | sim, emu | 1, 4 |
| DECISIONS entry | manual | — | 7 |

---

### Slice 10 · Jump to any surah, juz or ayah · M
**Platforms:** CI, sim, emu · **Depends on:** 3b, 7

**Scope:**
- **The sheet** (DESIGN §6.2), opened from the surah name or the ⋯ menu.
- **Tabs:** Surah and Juz (Saved arrives in 14, Themes in 20).
- **Contents:** the continue card (progress arrives in 13); `SurahTile` (FlashList); juz tiles; `AyahGrid` (DESIGN §11.5).
- **Navigation:** a choice opens the feed through the deep-link route.

**Acceptance criteria**
1. 1:1, 2:255 and 114:6 can each be reached from the feed in ≤ 3 taps.
2. After a jump, swiping continues in mushaf order and the resume position updates.
3. Each of the 30 juz tiles opens that juz's first ayah from the content DB.
4. The current surah's tile uses `goldSoft`.
5. Surah names show in English (with transliteration) and Arabic, matching the interface.
6. In surahs over 100 ayahs, the grid's number field opens the typed ayah.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `juz.test.ts` | unit | CI | 3 |
| `surahNames.test.ts` | unit | CI | 5 |
| `SurahTile.test.tsx`, `AyahGrid.test.tsx` | component | CI | 1, 4, 6 |
| `jump-to-ayah.yaml`, `jump-juz.yaml` | E2E | sim, emu | 1, 2, 3 |

---

### Slice 11 · Search · M · [device]
**Platforms:** CI, sim, emu, A-low · **Depends on:** 10

**Scope:**
- **Search pill** in Jump to.
- **Reference parsing:** `2:255`, `2 255`, `٢:٢٥٥`, a bare `255` (current surah).
- **Surah names:** English, Arabic, transliteration.
- **English keyword search:** per the ARCHITECTURE §2.5 spec.
- **Arabic keyword search:** against Simple Clean; only the query is normalised.
- **Results:** a FlashList (reference, surah name, translation snippet when the translation is on); opening a result opens the feed.

**Acceptance criteria**
1. `2:255`, `٢:٢٥٥` and `2 255` open Ayat al-Kursi, and so does `255` while in Al-Baqarah.
2. Searching a surah's English name, transliteration or Arabic name finds it.
3. For a fixed list of 30 English queries, the results equal the independent spec oracle over the translation file.
4. Search runs offline with p95 < 1 s over 20 queries on A-low.
5. An Arabic query typed without hamza finds ayahs whose Simple Clean text has hamza forms. Tatweel in the query is ignored.
6. The search repository returns `ayah_id`s only; nothing from the Simple Clean table reaches a component.
7. No results → the empty state.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `search.reference.test.ts` | unit | CI | 1 |
| `search.surahNames.test.ts` | unit | CI | 2 |
| `search.english.oracle.test.ts` | unit | CI | 3 |
| `search.arabicQuery.test.ts` | unit | CI | 5 |
| `search.repo.idsOnly.test.ts`, `SearchResults.test.tsx` | unit, component | CI | 6, 7 |
| `search-reference.yaml`, `search-keyword-offline.yaml` | E2E | sim, emu | 1, 2, 3 |
| Timing run (`docs/evidence/slice-11/`) | manual | A-low | 4 |

---

### Slice 12 · Listen to an ayah · M · [device] *(conditional: E4)*
**Platforms:** CI, sim, emu, iPhone, A-low · **Depends on:** 3b, 5b, 7 · **Gates:** E4, E7

**Scope:**
- **Backend:** `GET /v1/audio/reciters` holds the QF `client_secret` and returns **cleared** reciters + URL templates (≤ 7 days); a disabled-reciters list in config.
- **Audio service:** a service module on `expo-audio`, foreground only, plays in silent mode.
- **UI:**
  - the Listen/Pause rail button;
  - the reciting state (DESIGN §4.5) and `ReciterStrip`;
  - a reciter picker in Settings;
  - QF + reciter credit in the strip and on About.
- **Cache:** LRU ~200 MB, 7-day TTL.
- **Swiping away** stops playback.

**Acceptance criteria**
1. Tapping Listen plays the current ayah; Pause pauses.
2. While reciting, the Arabic stays `ink`, the marker shows the reciting state and the translation is `dim`.
3. With no connection, the strip shows "Recitation needs a connection" with Retry; the card returns to idle.
4. A cached file older than 7 days is evicted, and the cache never exceeds its cap.
5. Screen readers announce "Reciting <surah> <ayah>, <reciter>" on start.
6. No QF secret is in the bundle; at most one reciters request per week.
7. Swiping to another card stops playback; backgrounding stops playback.
8. Adding a reciter to the disabled list hides it within one config refresh. With no reciter available, the Listen button isn't rendered.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `audio.resolver.test.ts` | backend | CI | 6, 8 |
| `audioCache.lru.test.ts` | unit | CI | 4 |
| `audioService.lifecycle.test.ts` | unit | CI | 7 |
| `FeedCard.reciting.test.tsx`, `ReciterStrip.test.tsx` | component | CI | 2, 3, 5 |
| `RailButton.listenHidden.test.tsx` | component | CI | 8 |
| `audio-play-pause.yaml`, `audio-offline-error.yaml` | E2E | sim, emu | 1, 3, 7 |
| Audible playback + announcement | manual | iPhone, A-low | 1, 5 |

---

### Slice 13 · Daily goal, streak and Quran progress · M
**Platforms:** CI, sim, emu · **Depends on:** 3b, 7, 10

**Scope:**
- **On the feed:** goal segments; the streak chip; `CompletionMoment` (DESIGN §11.7).
- **Settings:** the goal stepper.
- **Progress:** on the continue card.
- **Logic:** pure functions over `ayah_views` + the day log, with an injected clock and zone. Default goal 5, no freeze, the day = the device's local date at view time (D-052).

**Acceptance criteria**
1. Viewing the goal number of distinct ayahs (each settled ≥ 2 s) on one local day fills the segments, shows the completion moment once and adds 1 to the streak.
2. A missed local day resets the streak to 0, with copy from an approved list containing no guilt wording.
3. Re-viewing an ayah already counted today doesn't advance the goal.
4. Progress equals distinct ayahs viewed ÷ 6,236, updates as soon as a card counts, and never decreases.
5. Day boundaries, DST changes and travel across time zones are covered by unit tests.
6. Views in theme feeds count toward the goal, streak and progress.
7. With Reduce Motion on, the completion animation is a fade.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `streak.test.ts`, `goal.test.ts` | unit | CI | 1, 2, 3, 6 |
| `progress.test.ts` | unit | CI | 4 |
| `dayBoundary.test.ts` | unit | CI | 5 |
| `GoalSegments.test.tsx`, `CompletionMoment.reduceMotion.test.tsx` | component | CI | 1, 7 |
| `streak-complete-day.yaml`, `streak-reset.yaml`, `progress.yaml` (test clock) | E2E | sim, emu | 1, 2, 3, 4 |

---

### Slice 14 · Save ayahs → first internal build · S
**Platforms:** CI, sim, emu · **Depends on:** 10 · **Gates:** E9 (for the builds)

**Scope:**
- **Save:** the Save rail toggle; the Saved tab (newest first); `SavedCard` (Arabic first line clipped by a fade mask only); unsave with a 5 s Undo; the empty state.
- **→ After this slice:**
  - a TestFlight internal build and a Play **closed testing** track with ≥ 12 opted-in testers. The 14-day clock for Play production access starts here (R9).
  - If an organisation Play account is used, the clock isn't needed (log which).

**Acceptance criteria**
1. A saved ayah appears at the top of Saved; tapping it opens the feed there.
2. Unsave shows Undo for 5 s; Undo restores the ayah to its original position.
3. The Arabic preview receives the full DB value and is clipped only by the mask.
4. Saved state persists across relaunch and works offline.
5. Save exposes its pressed state to screen readers.
6. The internal build is installed by ≥ 12 closed-test testers (Play), or the organisation-account exemption is logged.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `bookmarks.repo.test.ts` | unit | CI | 1, 4 |
| `SavedCard.test.tsx`, `RailButton.save.test.tsx` | component | CI | 3, 5 |
| `bookmarks.yaml`, `bookmarks-undo.yaml` | E2E | sim, emu | 1, 2, 4 |
| Play Console tester count screenshot | manual | — | 6 |

---

### Slice 15 · Text sizes, translation line, screen-reader core loop · S · [device]
**Platforms:** CI, sim, emu, iPhone, A-low · **Depends on:** 4, 7, 14 (and 12 if audio ships)

**Scope:**
- **Reading group in Settings:** the translation-line switch; Arabic size (24–48) and translation size (15–24) sliders; a live preview with **labelled sample text** from the locale files.
- **Core-loop check:** the end-to-end screen-reader check (open → swipe → save, plus play if audio ships).

**Acceptance criteria**
1. Changing the Arabic size doesn't change the translation size, and vice versa.
2. The preview never shows a real ayah.
3. Size changes apply to the feed at once; the rail collapses at the recorded threshold.
4. The translation switch hides or shows the line, its hairline and its credit on every card at once, and persists.
5. The core loop works end to end with VoiceOver and TalkBack.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `sizes.test.ts`, `SizeSlider.test.tsx`, `SizePreview.test.tsx` | unit, component | CI | 1, 2 |
| `settings-sizes.yaml`, `settings-translation.yaml` | E2E | sim, emu | 1, 3, 4 |
| `core-loop-labels.yaml` + walk-through | E2E, manual | sim, emu; iPhone, A-low | 5 |

---

### Slice 16 · Verse of the day and daily reminder · S
**Platforms:** CI, sim, emu, iPhone, A-low · **Depends on:** 1b, 3b, 7 · **Gates:** E8

**Scope:**
- **The list:** the 366-entry list (IDs; a development list until E8), `list[day_of_year(local date)]`.
- **The reminder:**
  - an opt-in reminder with a permission request and a denied state;
  - rolling local notifications ~30 days ahead, refreshed on each open (iOS 64 limit);
  - each holds the reference + translation (if on) in the interface language and deep-links to the ayah;
  - rescheduled when the time, language or translation setting changes.

**Acceptance criteria**
1. Every user sees the same verse for a local date, including 29 Feb and 31 Dec.
2. Opening a reminder goes to that day's ayah.
3. Switching off cancels all scheduled reminders. Changing the time, language or translation setting reschedules them with the new content.
4. The schedule refreshes on each open and never exceeds the iOS pending limit.
5. Notifications fire at the set time on real devices.
6. A release check fails while the development list is in the content DB.
7. A denied permission shows the denied state with a link to system settings.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `verseOfDay.test.ts` | unit | CI | 1 |
| `reminderSchedule.test.ts` | unit | CI | 3, 4 |
| `votd.releaseCheck.test.ts` | unit | CI | 6 |
| `ReminderSetting.test.tsx` | component | CI | 7 |
| `votd-deeplink.yaml`, `reminder-settings.yaml` | E2E | sim, emu | 2, 3, 7 |
| Notification firing | manual | iPhone, A-low | 5 |

---

### Slice 17 · Share an ayah as an image · M
**Platforms:** CI, sim, emu · **Depends on:** 2, 15

**Scope:**
- **Share rail button.**
- **Templates:** 3+ at 1080 × 1350, light theme, the same `<QuranText>`.
- **Footer:** "Text: Tanzil.net · Translation: Talal Itani, ClearQuran.com" (the translation part only when the translation is on).
- **Long ayahs:** DESIGN §10.3.
- **Pipeline:** `view-shot` → `expo-sharing`.

**Acceptance criteria**
1. The share sheet receives an image with the Arabic, the translation (if on), the reference, the app name and the footer.
2. The shared Arabic matches the Slice 2 share-probe baseline within the pixel-diff tolerance (if the probe failed, this slice creates the baseline and it joins the Slice 2 sign-off).
3. Long ayahs follow the decided rule: no Arabic below 28, never truncated.
4. Sharing works offline.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `shareTemplate.fit.test.ts` | unit | CI | 3 |
| `ShareTemplate.attribution.test.tsx` | component | CI | 1 |
| `share-image.yaml` (saves the image) | E2E | sim, emu | 1, 4 |
| `scripts/pixel-compare` on the saved image | CI script | CI | 2 |

---

### Slice 18 · Onboarding · M
**Platforms:** CI, sim, emu · **Depends on:** 7, 8, 13, 15, 16

**Scope (DESIGN §11.8):** language → translation line → daily goal → reminder → soft paywall.
- The Arabic size is seeded from the OS font scale.
- First launch with no network still reaches the feed.

**Acceptance criteria**
1. With default choices, the first card is reached in ≤ 6 screens and ≤ 8 taps (Maestro counts both).
2. In a five-person test (target users, no help), the median time to the first card is ≤ 60 s. Results are recorded.
3. The paywall closes in one tap and lands in the free feed.
4. Choosing Arabic reloads once into RTL and continues at step 2.
5. With OS font scale ≥ ×1.3, the Arabic size is seeded at 36.
6. With no network, onboarding completes (the paywall shows its offline state) and the feed opens.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `onboarding.seed.test.ts` | unit | CI | 5 |
| `Onboarding.steps.test.tsx` | component | CI | 3, 4 |
| `onboarding-taps.yaml` | E2E | sim, emu | 1, 3 |
| `onboarding-rtl.yaml`, `onboarding-font-scale.yaml`, `onboarding-offline.yaml` | E2E | sim, emu | 4, 5, 6 |
| Hallway test notes (`docs/evidence/slice-18/`) | manual | real devices | 2 |

---

### Slice 19 · Privacy, analytics and measurement · M
**Platforms:** CI, sim, emu, iPhone · **Depends on:** 5b, 9 · **Gates:** E9 (AdServices check on a real build)

**Scope:**
- **Analytics:** PostHog EU, with no advertising ID, autocapture off, and the explicit event list (ARCHITECTURE §5.7). Joined to RevenueCat by app-user ID.
- **Attribution:** RevenueCat `enableAdServicesAttributionTokenCollection()` on iOS + the Apple Ads Advanced integration.
- **Funnel dashboard:** install → trial → paid by attribution source.
- **Privacy:**
  - a privacy policy screen;
  - a processor inventory generated from the dependency list and checked in CI;
  - draft store privacy labels;
  - Sentry scrubbing;
  - an AI-label audit across every screen that shows an explanation.

**Acceptance criteria**
1. Analytics payloads in a test session contain only listed events and no user-typed text.
2. Sentry events contain no search or report-note text.
3. In a real iOS build installed through a test Apple Ads campaign or the AdServices sandbox, RevenueCat shows the attribution token as received for that customer.
4. The funnel dashboard shows install → trial → paid by source, using test data.
5. CI fails if a data-sending dependency is added without an inventory entry; the policy screen and draft labels list exactly the inventory.
6. Every UI state that shows explanation text also shows the `AILabel` (component audit).

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `analytics.events.test.ts` | unit | CI | 1 |
| `sentry.scrub.test.ts` | unit | CI | 2 |
| AdServices receipt in RevenueCat (screenshot) | manual | iPhone | 3 |
| Dashboard screenshot with seeded events | manual | — | 4 |
| `privacy.processors.test.ts` | unit | CI | 5 |
| `aiLabel.audit.test.tsx` | component | CI | 6 |

---

### Slice 20 · Preset theme feeds · S *(cuttable)*
**Platforms:** CI, sim, emu · **Depends on:** 3b, 5b · **Gates:** E5 (list approval)

**Scope:**
- **Backend:** `GET /v1/themes/presets`: reviewer-approved lists (titles in English and Arabic + `ayah_id` lists), validated at load.
- **App:** the Themes tab (DESIGN §11.6); `ThemeFeed` (a second pager instance); presets cached for offline use.

**Acceptance criteria**
1. Every preset ID is within 1–6,236; a list with an out-of-range ID is rejected at load; unapproved lists aren't served.
2. Opening a preset shows exactly its IDs in order, with "n of N" in the header.
3. Closing a theme feed returns to the mushaf position unchanged.
4. Presets work for free users.
5. A preset opened before still opens offline; one never fetched shows "needs connection".

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `presets.validate.test.ts` | backend | CI | 1 |
| `ThemeFeed.test.tsx` | component | CI | 2, 3 |
| `theme-preset.yaml`, `theme-preset-offline.yaml` | E2E | sim, emu | 2, 3, 4, 5 |

---

### Slice 21 · Free-text theme search · M *(cuttable)*
**Platforms:** CI, sim, emu · **Depends on:** 8, 19, 20 · **Gates:** E5 (relevance judgements)

**Scope:**
- **Model check first:** confirm a multilingual embedding model on Workers AI. If none fits, use an external provider under the same disclosure, and log it.
- **Embeddings:** offline, per ayah and language, over our explanation + the Al-Mukhtasar passage (never the ClearQuran text) → Vectorize.
- **Endpoint:** `POST /v1/themes/search` (premium) embeds the query and returns the top-10 IDs. No LLM.
- **Disclosure:** `AIDisclosureSheet` before the first search (DESIGN §11.4).
- **Eval:** `evals/themes-50` (30 English, 20 Arabic themes).

**Acceptance criteria**
1. Results are always `ayah_id`s within 1–6,236.
2. A non-premium request gets `402`; the lock opens the paywall.
3. No search request is sent before the disclosure is accepted; the disclosure appears once.
4. On the eval set, ≥ 80% of top-10 results are judged relevant (E5 judgements stored for regression). **If not, Slice 21 is cut, Slice 20 ships alone, and the cut is logged.**
5. Per-install limit: 30 searches a day; the 31st gets `429` with a message.
6. Offline shows "needs connection".

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `themes.search.test.ts` | backend | CI | 1, 2, 5 |
| `AIDisclosureSheet.gate.test.tsx` | component | CI | 3 |
| `ThemeSearch.test.tsx` | component | CI | 2, 6 |
| `theme-search-premium.yaml` (mock backend) | E2E | sim, emu | 2, 3, 6 |
| `evals/themes-50` | eval | staging | 4 |

---

### Slice 22 · Auto-advance recitation · S *(cuttable; E4)*
**Platforms:** CI, sim, emu, iPhone, A-low · **Depends on:** 12

**Scope:**
- **Auto-next switch:** in `ReciterStrip` and Settings.
- **Advance:** on `didJustFinish`, the feed advances and the next card arrives reciting; the next file is prefetched.
- **Keep-awake:** held only while auto-advance plays.
- **Screen readers:** announce the next reference.

**Acceptance criteria**
1. With auto-next on, the feed moves to the next card when a recitation ends and starts reciting it.
2. Under the emulator's "4G" network profile, there's no buffering state between ayahs.
3. While auto-advance plays, the screen doesn't auto-lock. Keep-awake is released on pause, end or leaving the feed.
4. Screen readers announce the next reference.
5. A manual swipe stops playback (swipe-away rule).
6. Auto-advance stops at 114:6.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `autoAdvance.test.ts`, `keepAwake.test.ts` | unit | CI | 1, 3, 5, 6 |
| `prefetch.test.ts` | unit | CI | 2 |
| `audio-auto-next.yaml` (short mock files) | E2E | sim, emu | 1, 5, 6 |
| Gapless check (4G profile), auto-lock check, announcement | manual | emu, iPhone, A-low | 2, 3, 4 |

---

### Slice 23 · iOS home-screen widget · S *(cuttable)*
**Platforms:** CI, sim, iPhone · **Depends on:** 2, 16 · **Gates:** E8, E9

**Scope:**
- **Widget:** an `expo-widgets` target with an app-pushed 30-day timeline.
- **Arabic:** in Amiri Quran only if the Slice 2 probe passed; otherwise translation + reference.
- **Tap:** opens the ayah.

**Acceptance criteria**
1. The widget shows the current day's verse and reference, and changes at local midnight.
2. Tapping it opens the feed at that ayah.
3. When the timeline runs out, it shows "Open to see today's verse", never a wrong verse.
4. Arabic appears only in the Quran font.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `widgetTimeline.test.ts` | unit | CI | 1, 3 |
| `widget-deeplink.yaml` | E2E | sim | 2 |
| Place widget, next-day check, font check | manual | iPhone | 1, 4 |

---

### Slice 24 · Premium card themes · S *(cuttable, cut first)*
**Platforms:** CI, sim, emu · **Depends on:** 8, 17

**Scope:**
- **Themes:** ≥ 5 extra themes (colour and ornament only; the eight-point star marker), applied to the feed and share templates.
- **Free users:** locked previews that open the paywall.

**Acceptance criteria**
1. Premium users can choose ≥ 5 themes, applied to the feed and share images.
2. Free users see locked previews that open the paywall.
3. Every theme meets DESIGN's contrast rules.
4. No theme sets the Quran text colour to anything but its `ink` token.

**Verification**

| File | Kind | Runs on | Proves |
|---|---|---|---|
| `themes.contrast.test.ts` | unit | CI | 3, 4 |
| `ThemePicker.locked.test.tsx` | component | CI | 2 |
| `premium-themes.yaml` | E2E | sim, emu | 1, 2 |

---

## 5. Release gate (not a slice)

| # | Check | Evidence |
|---|---|---|
| R1 | Every open gate (E4–E9, E11) is closed, or its feature is cut per §7. Logged | DECISIONS.md |
| R2 | **Explanation corpus release** (both languages):<br>• coverage ≥ 98%;<br>• reviewer (E5) sign-off on the 200-ayah sample (zero fabricated citations, hadith, Quran quotations or rulings; ≥ 95% faithful);<br>• every flagged row reviewed;<br>• translation spot-check of 50 ayahs signed off | `evals/explain/` sign-off files, coverage report |
| R3 | Attestation set to **enforce** if the genuine-device failure rate in the last week of internal testing is < 1%; otherwise stay in monitor mode and log why | Logs, DECISIONS.md |
| R4 | `scripts/abuse-test`: unattested, over-quota and fake-install floods are refused, and premium requests are still served | Script output |
| R5 | Crash-free sessions ≥ 99.5% over ≥ 1,000 sessions in internal + closed testing | Sentry |
| R6 | Full Maestro regression on sim and emu, plus the real-device manual checks from Slices 2, 3a, 4, 12, 15 and 16, re-run on the release candidate | Evidence folder |
| R7 | **OTA content hotfix drill:** ship a changed content DB via EAS Update to a preview build; it replaces the on-device copy, passes the runtime check, and leaves bookmarks, streaks and settings intact. The update size is recorded | Drill log |
| R8 | Store listings, privacy policy and data-safety answers match the Slice 19 processor inventory | Store consoles |
| R9 | **Google Play production access:** the closed test has had ≥ 12 testers opted in for 14 consecutive days, or an organisation account is used | Play Console |
| R10 | **Storefronts:** App Store and Play availability equals DATA §7's launch list exactly (Indonesia, Malaysia and Pakistan off) | Console screenshots |
| R11 | **Compliance:**<br>• the AI label is on every explanation surface (EU AI Act Art. 50);<br>• in-app reporting works (Google Play AI-content policy);<br>• EU trader status is declared;<br>• the app name doesn't use "Clear Quran" | Checklist + screenshots |
| R12 | **Attribution audit:** About, Licences, card footer, Explain footer and share images show the DATA §10 texts exactly | Screenshots vs DATA §10 |

## 6. Requirement → slice map

| Requirement | Slices | Requirement | Slices |
|---|---|---|---|
| F1 feed | 1a, 1b, 2, 3a, 3b, 4 | P1 Explain | 5a, 5b, R2 |
| F2 jump to (incl. juz) | 10 | P2 guardrails | 5a, 5b, R2 |
| F4 translation line | 1a, 3b, 15 | P3 theme feeds | 20, 21 |
| F5 recitation | 12, 22 | P4 card themes | 24 |
| F6 goal + streak | 3b (data), 13 | P5 subscriptions | 8 |
| F7 progress | 13 | P6 free taste | 9 |
| F8 bookmarks | 14 | Q1 offline | 1b, 11, 14, 18, 20; standing AC |
| F9 search | 1a, 11 | Q2 backend | 0a, 5b, 8, 9, R3, R4 |
| F10 verse of day | 16 | Q3 privacy | 19, 21, R8 |
| F11 widget | 2 (probe), 23 | Q4 attributions | 1a, 1b, 3b, 5b, 17, R12 |
| F12 share | 2 (probe), 17 | Q5 compliance | 5b, 6, 14, 19, R9, R10, R11 |
| F13 EN + AR interface | 0a, 7; standing AC | PRODUCT §7 metric | 19 |
| F14 display + a11y | 2, 3b, 7, 15; standing AC | PRODUCT §7 text guardrail | 0b, 1a, 2, R7 |
| F15 onboarding | 18 | PRODUCT §7 AI guardrail | 5b (kill switch), 6 (block from report) |
| F16 report | 6 | | |

Every PRODUCT v2 requirement has a slice, and every slice traces to a requirement (§2's last column). F3 is retired from v1.

## 7. Cut order applied

If the schedule slips, cut from the end: **24 (P4) → 23 (F11) → 22 (F5 auto-advance) → 21 (P3 free-text) → 20 (P3 presets).** That matches PRODUCT §4.4.

If E4 doesn't clear: cut 12 and 22; the Listen button is hidden.

**Never cut:**
- F1 (1a–4), F6 (13), F13 (7), F16 (6);
- P1 (5a, 5b), P2 (5a, 5b), P5 (8);
- Q2 (0a, 5b, 8, 9), Q5 (6, 19, R9–R11).

## 8. Doc sync

This plan, PRODUCT v2, DATA v2, DESIGN v1.1, ARCHITECTURE v2 and DECISIONS D-036–D-059 were updated together on 2026-12-13. They're consistent as of that date. REVIEW.md records how each review finding was resolved and the planning gate check.
