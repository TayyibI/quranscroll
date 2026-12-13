# ARCHITECTURE.md — Quran Scroll App v1

*Status: **v2**, 2026-12-13 (v1.1 was 2026-12-08) · Owner: Tayyib · Inputs: PRODUCT.md v2, DATA.md v2, DESIGN.md v1.1, COMPETITORS.md. Build order: PLAN.md v3. Every significant choice names the rejected alternative and has a DECISIONS.md entry.*

**v2 changes:**
- **Content stack:** Tanzil + ClearQuran + Al-Mukhtasar (D-037–D-039).
- **Explanations are pre-written offline;** no language model runs at request time (D-040).
- **Cut:** follow-up questions (D-041), the translation CDN and the QuranEnc cron (one bundled translation, D-038), IndoPak (D-054).
- **New:** Quranic-phrase detection by n-gram match (D-042); a report endpoint (D-044).
- **Theme search:** embeddings only, no LLM rerank (D-047).
- **Quotas:** count only served explanations, and free-tier limits can't affect paying users (D-048).
- **Measurement:** Apple Search Ads via RevenueCat AdServices (D-045).
- **Audio:** conditional, with keep-awake and a per-reciter switch (D-046).

Confidence levels: **high** / **moderate** / **low**. **UNVERIFIED** marks claims not confirmed from a primary source.

---

## 0. Summary

| Area | Decision | Confidence |
|---|---|---|
| Platform | Expo SDK 58 (React Native 0.88, New Architecture only), TypeScript strict, development builds from day one | High |
| Quran text on device | Read-only content SQLite DB, generated at build time by an import script that refuses to run unless the source SHA-256s match `CHECKSUMS` | High |
| User data | A separate read-write user SQLite DB (settings, bookmarks, views, streaks, feed position) | High |
| Translation | One bundled translation DB (ClearQuran) with FTS5; the per-translation-file design is kept so v1.1 can add downloads | High |
| Tafsir | Server-side only (Al-Mukhtasar, Arabic + English) | High |
| Explanations | **Pre-written offline** (Python pipeline + Anthropic Batch API, dated model), validated, sampled by a reviewer, loaded into D1, served as stored text | Moderate (quality); high (mechanics) |
| Backend | Required. Cloudflare Workers + D1 + Durable Objects (+ Vectorize and Workers AI for P3 free-text search only). **No language-model calls at runtime** | High (need); moderate (vendor) |
| Payments | RevenueCat SDK; the server decides access | High |
| Audio | `expo-audio`, per-ayah files from Quran Foundation, foreground only, keep-awake during auto-advance, **conditional on written clearance** | Moderate |
| Feed | Custom 3-slot pager on Gesture Handler + Reanimated; FlashList v2 for every other list | Moderate |
| Navigation / state | Expo Router; SQLite as the source of truth; Drizzle (user DB); Zustand (UI); TanStack Query (network) | High |
| Testing | Jest, Vitest (Workers pool), zod contracts, RNTL, Maestro on iOS and Android, an offline corpus checker for explanations, manual native-reader gates | High |

---

## 1. Platform baseline

**Expo SDK 58** (React Native 0.88, New Architecture only).
- TypeScript strict; ESLint and Prettier.
- **Upgrade policy:** upgrade only between slices. SDK 58 turns on R8 for Android release builds by default, so run a preview build on a real Android device after every upgrade.
- **OTA updates:** EAS Update for JS and assets, including a content-DB hotfix (D-027). Runtime version by fingerprint.
- **The hotfix path is rehearsed before release** (PLAN R7): an OTA-delivered content DB must replace the on-device copy and leave the user DB untouched.

**Rejected:** pinning SDK 54 for the Legacy Architecture (no needed library requires it; FlashList v2 is New-Architecture-only).

---

## 2. Data

### 2.1 Principles

1. **One canonical key for every ayah:** an integer `ayah_id` from 1 to 6,236 in mushaf order, plus `(surah, ayah)` for display and links. Everything keys by `ayah_id`, never by text.
2. **Quran text is opaque in app code.** The data layer returns Quranic text as an opaque `QuranText` type, which only the `<QuranText>` component unwraps.
3. **Content and user data never share a file.**

### 2.2 Storage on device: two databases (D-003)

| | **Content DB** (read-only) | **User DB** (read-write) |
|---|---|---|
| Holds | Surahs (Arabic name, English name, transliteration, ayah count, Meccan/Medinan); juz starts; ayahs (Tanzil Uthmani); the per-script ayah-number flag (false for Tanzil); the Tanzil Simple Clean search table (never rendered); the 366-entry verse-of-day list (IDs); `sources` (title, publisher, version, URL, SHA-256, attribution, licence URL, archived licence path); `meta` (content version, build time, **the Tanzil notice verbatim**) | Settings (language, theme, sizes, translation on/off, goal, reminder, reciter, auto-next), bookmarks, `ayah_views`, the per-local-day log, feed position, audio cache index |
| Created by | The import script (§2.3) | App migrations (Drizzle) |
| Shipped as | App asset, copied to documents on first launch and replaced when the bundled `content_version` changes | Created on first launch |
| Library | `expo-sqlite` with FTS5 | `expo-sqlite` + Drizzle |

IndoPak (v1.1) will get its own table, so adding it needs no schema change to existing tables. Explanations are **not** stored on device in v1 (D-051).

### 2.3 Build-time import pipeline (D-004)

```
data-sources/            downloaded by a human; never by an agent
  CHECKSUMS              SHA-256 + URL + date + options + licence-archive path
  tanzil-uthmani.txt, tanzil-simple-clean.txt, quran-data.xml, clearquran-allah-edition.zip
docs/licences/           archived licence pages (PDF) + dates
        │
scripts/import (Node, local and CI; pinned better-sqlite3 → one SQLite build everywhere)
  1. Hash every input → compare with CHECKSUMS → abort on mismatch
  2. Check the licence header in each Tanzil file (text and metadata) → abort if it changed
  3. Parse without transforming Arabic bytes; split ClearQuran into 6,236 rows
     (each row must be an exact substring of the source)
  4. Write content.db and translation-en-clearquran.db (+ FTS5)
  5. Read every Arabic row back and byte-compare with the source; abort on any difference
  6. Detect end-of-ayah numbers per script → flag + report (D-030)
  7. Write a canonical logical dump (schema + rows sorted by key) and an import report (sizes, flags)
```

Rules:
- The script **never normalises** Arabic text.
- **The generated DBs are committed.** CI regenerates them with the same pinned SQLite and compares the **canonical logical dump**, not the file bytes. Byte layout can differ between SQLite builds; the dump can't.
- The build-time SQLite must be no newer than the one `expo-sqlite` bundles. The app runs an FTS5 query on device in Slice 1b.
- **Runtime check:** on launch, compare `meta.content_version` and the ayah count with compiled constants. On mismatch, show the content-error screen.

### 2.4 Translation (D-038)

- One translation in v1: ClearQuran (Allah Edition), bundled as `translation(ayah_id, text)` plus an FTS5 table, with `language: en` and `direction: ltr` metadata.
- The card shows it when the translation-line setting is on (default on in the English interface, off in the Arabic one).
- It's attached to the content DB connection, so a card is one query.
- **No-derivatives rule:** nothing modifies the text. The explanation pipeline never receives it, and theme embeddings don't use it.
- **v1.1:** downloadable translations (the manifest + hash design from ARCH v1.1 §2.4) once a second licensed translation exists.

### 2.5 Search on device (F9, D-007)

- **Reference search:** `2:255`, `2 255`, Arabic-Indic digits, a bare `255` (current surah), and surah names in English, Arabic and transliteration. Parsed in JS against the surah table.
- **English keyword search spec:**
  - FTS5 `unicode61` with diacritic folding (the translation isn't Quranic text);
  - whole-word match on every term, prefix match on the last term, case-insensitive, AND across terms;
  - ranked by mushaf order.
  - The test oracle is an independent JS implementation of exactly this spec over the translation file.
- **Arabic keyword search:** against the Tanzil Simple Clean FTS table. **Only the user's query** is normalised (hamza and alif variants, tatweel). Hits resolve to `ayah_id`; the card renders the display text.
- **Results:** reference, surah name and a translation snippet. Arabic-interface results with the translation off show the reference and surah name only (no clipped Quran text, D-057).
- **Target:** p95 < 1 s on a 2021 mid-range Android phone (FTS5 over ~6k rows).

**Rejected:** in-memory JS search libraries (heap, speed); server-side search (breaks offline).

### 2.6 Tafsir and explanations (server only, D-008, D-039, D-040)

D1 tables:
- `tafsir_passage(edition_language, passage_id, ayah_from, ayah_to, text, dataset_revision)`
- `explanation(ayah_id, language, corpus_version, summary, points_json, citations_json, related_ayahs_json, status: approved|validated|blocked, reviewed_by, reviewed_at)`
- `blocklist(ayah_id, language, reason, created_at)`

**Rejected:** bundling the tafsir or explanations on the device. It's premium content, it would add 10–20 MB, and it would need its own update and purge path.

### 2.7 Fonts

- **Quran:** Amiri Quran.
- **UI:** Figtree.
- **Arabic interface and Arabic tafsir/explanations:** Noto Sans Arabic.
- **Surah names:** Amiri.
- All OFL; embedded with the `expo-font` config plugin. Quran font SHA-256 in `CHECKSUMS`.
- **The Quran font is a hard dependency (D-029).**

---

## 3. Backend

### 3.1 Needed: yes, for six reasons (D-009)

1. **Entitlement and free-taste enforcement** (P5, P6). Client-side gating is cosmetic.
2. **Premium content stays on the server:** explanations and tafsir passages.
3. **The kill switch and blocklist** (PRODUCT §7), without waiting for app review.
4. **Reports** (F16): Google Play requires in-app reporting for apps with AI-generated content.
5. **The Quran Foundation audio secret** (F5), if audio ships.
6. **P3 free-text search:** query embedding and vector search.

**What the backend does NOT do:**
- call a language model;
- store accounts;
- sync progress;
- serve Quran text or the translation;
- receive analytics (those go to the analytics vendor).

### 3.2 Shape: one small edge service

```
App ──HTTPS──▶ Cloudflare Worker (TypeScript; shares zod schemas with the app)
  GET  /v1/config                 ai_enabled, blocklist epoch, free-taste N, disabled reciters, paywall variant
  GET  /v1/quota                  free explanations left this month (the Explain badge)
  GET  /v1/explain/:ayah?lang=    pre-written explanation + verbatim source passages + attribution + ai_generated:true
  POST /v1/report                 F16
  GET  /v1/themes/presets         curated, reviewer-approved ID lists (free)
  POST /v1/themes/search          P3 free-text (premium; cuttable)
  GET  /v1/audio/reciters         cleared reciters + URL templates (cached ≤ 7 days)   [only if E4 clears]
  POST /v1/rc-webhook             RevenueCat → entitlement cache

Storage:  D1               tafsir passages, explanations, blocklist, presets, reports, entitlement cache, App Attest keys
          Durable Objects  per-install counters (free taste, rate limits)
          Vectorize        per-ayah embeddings (P3 free-text only)
          Workers AI       query embedding (P3 free-text only; model availability checked in Slice 21)
Cron:     daily report digest → email (Email Routing send binding or a transactional provider)
Outbound: RevenueCat REST, Quran Foundation API (audio), Workers AI. No LLM provider.
```

**`GET /v1/explain/:ayah` flow:**
1. **Integrity:** verify the `@expo/app-integrity` token bound to the request. It runs in monitor mode first (D-011); App Attest public keys and counters are stored in D1.
2. **Identity:** the RevenueCat anonymous app-user ID.
3. **Entitlement:** D1 cache from webhooks; on a miss or "not premium", one RevenueCat REST check.
4. **Free taste:** if not premium, **reserve** one unit in the install's Durable Object; if none is left → `402 paywall`.
5. **Kill switch / blocklist:**
   - `ai_enabled=false` → return the source passages with `state: paused`;
   - blocked or missing explanation → source passages with `state: source_only`.
   - **Release the reservation** in both cases.
6. **Serve:** the explanation (status approved or validated) + the cited passages verbatim + attribution + `ai_generated: true` → **commit** the reservation.

**Limits (D-048):**
- Per-install rate limits apply to every endpoint (Durable Object).
- Free-tier limits and any P3 query-embedding budget are tracked separately from premium, so nothing a free or fake install does can switch the service off for subscribers.
- No global spend cap exists, because there is no per-request model cost.

**Secrets:** RevenueCat secret, QF `client_secret` and attestation settings live in `wrangler secret`, with separate staging and production values.
- CI scans the JS bundle and native binaries for key patterns.
- CI fails if any LLM SDK or LLM key name appears in the Worker bundle (the "no runtime LLM" rule as a test).

**Rejected:**
- FastAPI on Fly or Railway: a server to operate alone. Python stays for the offline pipeline (D-058).
- Supabase: auth and Postgres not needed.
- Firebase: its SDK conflicts with the privacy stance.
- No backend: fails Q2.

### 3.3 Payments and entitlements (D-010)

RevenueCat (`react-native-purchases`) handles purchase, trial, restore, regional prices and receipt validation. The app uses `CustomerInfo` only to choose UI; **the server decides access**. On iOS, `enableAdServicesAttributionTokenCollection()` is on for measurement (§5.7).

**Rejected:** `expo-iap` plus our own receipt validation (weeks of billing edge cases).

### 3.4 Explanations: the offline pipeline (D-040, D-042)

```
pipelines/explain/ (Python, run locally; outputs committed or stored as a release artifact)
  1. Load Al-Mukhtasar AR + EN from the pinned tafsircenter dataset revision
     → passages with ayah ranges
  2. For each ayah × {en, ar}: build the request from that ayah's passages
     (+ ayah reference only; never the ClearQuran text)
  3. Anthropic Message Batches API, dated model ID, versioned prompt
     → structured JSON {summary, points[], citations[passage_id], related_ayahs[ayah_id]}
  4. Validate (below); regenerate failures up to 2 times with the failure reason
  5. Coverage report per language; failures listed (those ayahs serve source-only)
  6. Export for review: Google Sheet (ayah, reference, ClearQuran line for context, explanation,
     source passage, flags, verdict column) → reviewer marks a stratified 200/language
     + every flagged row
  7. Import verdicts → status approved / validated / blocked; write corpus_version
     (model, prompt, dataset revision, validator version)
  8. Load into D1 (staging → production) with a diff report against the previous corpus
```

**Validator rules (enforced in code):**
- **Citations:** non-empty, and a subset of the passage IDs retrieved for that ayah and language.
- **Quranic phrases:** reject any sequence of **≥ 4 consecutive Arabic tokens** in the output that matches a 4-gram of the Tanzil Simple Clean index.
  - Detection normalises the *model output* in memory only (diacritics, tatweel, hamza/alif forms) and compares it to Simple Clean as distributed.
  - No source file is ever transformed (DATA §0).
- **Annotation marks:** reject any U+06D6–U+06ED character.
- **Hadith markers** (EN/AR phrase lists) and **ruling markers** (EN/AR: halal/haram/obligatory/permissible/"you must", حلال/حرام/واجب/يجوز…): **flag, not reject.** Every flagged row goes to human review, so legitimate mentions of the Prophet ﷺ aren't thrown away.
- **Related ayahs:** IDs outside 1–6,236 are dropped.
- **Release thresholds** (PRODUCT P1, PLAN R2):
  - coverage ≥ 98% per language;
  - reviewed sample: zero fabricated citations, hadith, Quran quotations or rulings, and ≥ 95% judged faithful.
  - On any fabrication in the sample, fix the prompt and regenerate; don't hand-patch.

**Model:** a strong Claude model pinned to a dated version (it's a one-off batch, so quality beats cost). A model or prompt change means regenerating, re-validating and producing a diff, then reviewing the changed rows.

**Rejected:**
- **Live generation per request:** cost, abuse surface, Apple 5.1.2(i) consent, and unreviewable output.
- **Vector RAG for Explain:** the ayah is already the key.
- **An on-device LLM.**

### 3.5 Theme feeds (P3, D-047)

- **Presets:** curated ID lists with titles in EN/AR, approved by the reviewer, validated to be in range at load. Free.
- **Free-text (premium, cuttable):**
  1. Offline, embed per ayah and language the concatenation of our explanation + the Al-Mukhtasar passage (both ours to use; not the ClearQuran text), using a multilingual embedding model available on Workers AI (bge-m3 or successor; availability **UNVERIFIED** until Slice 21). Store in Vectorize.
  2. At query time, embed the query with the same model and return the top 10 `ayah_id`s. **No LLM rerank.**
  3. The AI disclosure sheet is shown before the first query (Q3).
  - If the eval misses ≥ 80% top-10 relevance, cut free-text and ship presets only.

---

## 4. Audio (D-014, D-046)

- **Library:** `expo-audio`; one player; `replace()` the source on advance; prefetch the next ayah.
- **Conditional:** the reciter list comes from `/v1/audio/reciters`, which returns only reciters cleared in writing (E4). Each reciter can be disabled remotely via config.
  - With no cleared reciter, the Listen button isn't rendered.
- **Foreground only:** no `audio` background mode. Locking the phone stops recitation.
- **Keep-awake:** while **auto-advance** is playing, `expo-keep-awake` holds the screen on; it's released on pause, end or leaving the feed.
- **Swiping away** stops playback (D-057).
- **Files:** streamed from QF's CDN (QF sees the user's IP; disclosed in Q3). URL templates are cached ≤ 7 days.
- **Auto-cache:** LRU ~200 MB, 7-day TTL, indexed in the user DB.
- **No user downloads in v1.**

**Rejected:** `@rntp/player` v5 (commercial licence, features deferred); `expo-av` (superseded); proxying audio bytes (cost).

---

## 5. App structure

### 5.1 Navigation (D-016)

Expo Router; every screen is a deep link (`app://ayah/2/255`) for notifications, the widget and Maestro `openLink`.

**Routes:**
- feed (home);
- `ayah/[surah]/[ayah]`;
- `theme/[id]` and `theme/search`;
- jump-to sheet (Surah, Juz, Saved, Themes);
- Explain;
- report;
- paywall;
- onboarding;
- settings;
- about & licences;
- privacy.

### 5.2 The feed (D-028)

Custom 3-slot pager on `react-native-gesture-handler` + Reanimated.
- **Windowing:** only the previous, current and next cards are mounted.
- **Long ayahs:** the pan waits for a long card's inner scroll view to reach its edge (DESIGN §4.7).
- **Bounds:** the feed stops at 1:1 and at the end-of-Quran card after 114:6.
- **Snap:** velocity-aware spring. Accepted on measured proxies (settle time, overshoot vs a native-paging test screen) plus a human feel check.
- **Views:** ≥ 2 s from settle writes `ayah_views` and the day log in one transaction. Streak, goal and progress are pure functions with an injected clock and time zone.
- **Theme feeds:** a second pager instance over an ID list. It never changes the mushaf position; its views still count.
- **Accessibility:** adjustable element with next/previous actions.
- **Fallback** if the frame budget fails on low-end Android: FlashList paging + full-screen view for long ayahs. That needs a DESIGN decision first.

### 5.3 State and persistence (D-018)

| Kind of state | Where | Library |
|---|---|---|
| User data | User DB | Drizzle with live queries |
| Content | Content DB + translation DB | Thin raw-SQL repositories |
| Ephemeral UI | Memory | Zustand |
| Network (explain, config, quota, presets, search) | Memory | TanStack Query; nothing explanation-related persisted |
| Entitlement | RevenueCat `CustomerInfo` (UI only) | RevenueCat |

### 5.4 Internationalisation and RTL (D-019, D-049, D-050)

- **i18next + react-i18next,** English and Arabic. Plurals via `Intl.PluralRules`: Arabic needs six categories, so polyfill if Hermes lacks it (checked in Slice 0a).
- **Direction:** `I18nManager` + `reloadAsync()` on an LTR↔RTL switch, keeping the current ayah.
- **Lint:** `start`/`end` only. Allowed exceptions: `QuranText`, `TranslationText`, `TafsirPassage`, the components that render content in its own direction.
- **Bidi:** `<AyahRef>` isolates references with FSI…PDI.
- **Digits:**
  - `<AyahRef>` follows the interface: Arabic-Indic in the Arabic interface, Western in English.
  - `<AyahMarker>` follows the script: Arabic-Indic for Uthmani.
- **Arabic UI strings:** AI-drafted, reviewed by a native speaker (E6), and written without harakat (Slice 0b guard).
- **Pseudo-locale:** long strings + RTL, from Slice 0a.

### 5.5 Other features

| Feature | Decision | Rejected alternative |
|---|---|---|
| F10 verse of the day + reminder | `verse_of_day[day_of_year(local_date)]` (366 entries). `expo-notifications` schedules local notifications ~30 days ahead, refreshed on each open (iOS 64-pending limit). Each holds the reference + translation (if on), in the interface language, and is **rescheduled when the language or translation setting changes**. Deep-links to the ayah | Server push (tokens, a server scheduler, a privacy cost) |
| F11 iOS widget | `expo-widgets` with an app-pushed 30-day timeline. Arabic only in the Quran font if the Slice 2 probe succeeds; otherwise translation + reference | `@bacons/apple-targets` SwiftUI (fallback) |
| F12 share as image | Off-screen template → `react-native-view-shot` → `expo-sharing`. Same `<QuranText>`; light theme; footer "Text: Tanzil.net · Translation: Talal Itani, ClearQuran.com"; long-ayah rule DESIGN §10.3 | Server rendering; Skia |
| F16 reports | `POST /v1/report`; D1; daily digest; admin script `block <ayah> <lang> --from-report <id>` adds to the blocklist and bumps the blocklist epoch | Email-only reports (no structure, no link to the blocklist) |
| Remote config | `GET /v1/config`, cached with bundled offline defaults; refetched on launch and on foreground when older than 5 minutes | Firebase Remote Config |
| Crash reporting | Sentry (EU), no PII | Crashlytics |
| Analytics | PostHog EU, no advertising ID, autocapture off, explicit events (§5.7) | Firebase or Meta SDKs |

### 5.6 Privacy (Q3)

- **What leaves the device:**
  - Explain sends only `ayah_id`, language, the attestation token and the RevenueCat ID;
  - **no user-typed text reaches any language model;**
  - free-text theme search sends the typed query to our Worker and Workers AI, after the disclosure sheet.
- **Processor inventory** (CI-checked against dependencies): Cloudflare, RevenueCat, PostHog (EU), Sentry (EU), Quran Foundation CDN (IP, only if audio ships), Apple, Google.
- **Anthropic** processes only the offline tafsir corpus, never user data.
- The privacy policy and store labels list exactly this inventory.

### 5.7 Measurement (PRODUCT §7, D-045)

- **iOS attribution:** RevenueCat collects Apple's AdServices token. The Apple Ads Advanced integration resolves campaign, ad group and keyword. No ATT prompt; no advertising SDK.
- **Funnel events (PostHog):**
  - `onboarding_complete`, `first_card_view`, `day_complete`, `explain_open`, `explain_shown`, `paywall_view`, `report_sent`, `theme_open`, `theme_search`;
  - joined to RevenueCat trial and purchase events by the RevenueCat app-user ID.
- **Metric:** 30-day net revenue per attributed install (RevenueCat charts by attribution source) ÷ CPI (Apple Ads). Runtime cost per install ≈ 0; the one-off corpus generation cost is reported separately.

---

## 6. Development builds (D-002)

Development builds from Slice 0a; Expo Go isn't used. Widgets, purchases, embedded fonts, RTL config, attestation and native crash reporting all need them.

**Build profiles:**
- `development`;
- `e2e` (test clock, mock network, settings seeder, diagnostics route);
- `preview`;
- `production` (CI verifies it contains no test hooks).

---

## 7. Testing

| Layer | Tool | Covers |
|---|---|---|
| Unit (data) | Jest | Import: checksum gate, licence-header check, counts, byte round-trip, translation substring mapping, canonical dump, manifest. Verse-of-day mapping; attribution present |
| Unit (logic) | Jest | Streak, goal and progress with an injected clock (DST, travel); reference parsing; search spec; audio cache eviction; i18n completeness (EN/AR, plurals) |
| Unit (backend) | Vitest, Workers pool | Explain flow (reserve/commit/release, paused, source-only); entitlement; quota exactness under concurrency; premium isolation from free-tier limits; reports; presets; attestation monitor/enforce; "no LLM in bundle" |
| Pipeline | pytest | Validator (citations, 4-gram Quran detector, annotation marks, hadith/ruling flags); coverage report; sheet export/import round-trip; corpus diff |
| Contract | zod | App and backend schemas; a change without a version bump fails CI |
| Component | Jest + RNTL | `<QuranText>` pass-through; card with and without translation; Explain states; AI label present in every explanation state; paywall one-tap close; report sheet; RTL under the pseudo-locale |
| E2E | Maestro on iOS simulator + Android emulator (`e2e` build) | The core loop and every slice's flows. Screenshots feed the human rendering sign-off |
| Manual gates | Native readers, reviewer | Rendering sign-off; Arabic string review; explanation sample review; translation spot-check |
| Release drills | Scripts + devices | OTA content hotfix (R7); abuse test (R4) |

---

## 8. Top technical risks

Licensing is no longer the top project risk: every shipping source has a confirmed licence (DATA §1). What remains is audio clearance (E4), and that only removes a feature.

| # | Risk | De-risk early |
|---|---|---|
| 1 | **Arabic renders incorrectly** (Amiri Quran + Tanzil pairing, clipped marks, widget/share paths) | Slice 2 spike on real devices with native-reader sign-off; widget and share probes in the same slice |
| 2 | **Explanation quality in two languages** (faithfulness, Arabic phrasing, flagged rows) | Slice 5a runs the full corpus on the real licensed tafsir early and measures coverage. The reviewer sample (E5) gates release |
| 3 | **Feed feel and performance** of the custom pager and the long-ayah handoff | Slices 3a and 4 on a real low-end Android in a release build; measured proxies; fallback needs a DESIGN decision |
| 4 | **Arabic interface and RTL everywhere** | Pseudo-RTL from 0a; Slice 7 audit; lint rule with an explicit allowlist |
| 5 | **Abuse without accounts** (fake installs draining the free taste) | No runtime model cost; per-install limits; reserve/commit; premium isolation; attestation monitor → enforce (R3); abuse test (R4) |

---

## 9. Sources

- Expo SDK 58: https://expo.dev/changelog/sdk-58
- `expo-sqlite`: https://docs.expo.dev/versions/latest/sdk/sqlite/
- `expo-audio`: https://docs.expo.dev/versions/latest/sdk/audio/
- `expo-widgets`: https://docs.expo.dev/versions/latest/sdk/widgets/
- `@expo/app-integrity`: https://docs.expo.dev/versions/latest/sdk/app-integrity/
- RevenueCat Apple Search Ads (AdServices): https://www.revenuecat.com/docs/integrations/attribution/apple-search-ads
- Quran Foundation Developer Terms: https://api-docs.quran.foundation/legal/developer-terms/
- Tafsir Center dataset: https://huggingface.co/datasets/tafsircenter/tafsir-mcp-data
- ClearQuran licence: https://clearquran.com/download/
- Tanzil text licence: https://tanzil.net/docs/text_license
