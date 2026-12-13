# DECISIONS.md — Quran Scroll App

*One entry per decision, newest at the bottom. Each entry: what was decided, the alternative rejected, why, confidence, and what would make us revisit it. Details live in ARCHITECTURE.md (section in brackets). Never edit a past entry's decision; supersede it with a new entry that references the old ID. Headers of superseded entries carry a pointer to the new entry.*

---

### D-001 · 2026-12-08 · Platform: Expo SDK 58, New Architecture, TypeScript strict  [§1]
- **Decision:** Build on Expo SDK 58 (React Native 0.88), the current stable SDK. New Architecture only. TypeScript strict. Upgrade SDKs only between slices.
- **Rejected:** Pinning SDK 54 for Legacy Architecture compatibility. No needed library requires it, SDK 54 is near the end of fixes, and FlashList v2 needs the New Architecture.
- **Confidence:** High.
- **Revisit if:** a must-have library breaks on SDK 58.

### D-002 · 2026-12-08 · Development builds from day one; no Expo Go  [§6]
- **Decision:** Use dev builds from Slice 0, with build profiles `development`, `e2e`, `preview`, `production`.
- **Rejected:** Starting in Expo Go and switching later. The widget, real purchases, embedded fonts, RTL config, attestation and native crash reporting all need a dev build. Developing in a different runtime from the shipped one hides bugs.
- **Confidence:** High.
- **Revisit if:** never for v1.

### D-003 · 2026-12-08 · Two SQLite databases: read-only content, read-write user  [§2.2]
- **Decision:** A bundled content DB (Quran text, search index, surah metadata, verse-of-day IDs, sources and attributions) and a separate user DB (settings, bookmarks, views, streaks, downloads, Explain cache), both on `expo-sqlite`.
- **Rejected:** One shared DB (content updates would become migrations over user data); JSON in memory (no FTS, heavy heap); MMKV or AsyncStorage (no queries); WatermelonDB (sync-oriented, unnecessary).
- **Confidence:** High.
- **Revisit if:** accounts and sync arrive (v1.1); the user DB may then need a sync layer.

### D-004 · 2026-12-08 · Build-time import pipeline with SHA-256 gate; generated DBs committed  [§2.3]
- **Decision:** A Node import script reads human-downloaded source files from `data-sources/`, aborts on any checksum mismatch, writes text bytes unmodified, byte-compares every row back against the source, and emits the content DB, per-translation DBs and a hash manifest. Generated DBs are committed; CI regenerates and fails on any difference.
- **Rejected:** Generating the DBs inside EAS builds (slower builds; the most important failure hidden in a build log). Any runtime download of Quran text (breaks offline and the verified-source rule).
- **Confidence:** High.
- **Revisit if:** the generated files get large enough to bloat the repo, in which case move them to Git LFS while keeping the same gate.

### D-005 · 2026-12-08 · Canonical ayah key and opaque Quran text type  [§2.1]
- **Decision:** Every system keys ayahs by integer `ayah_id` 1–6,236 (mushaf order), with `(surah, ayah)` for display and links. Quranic text travels through app code as an opaque `QuranText` type, unwrapped only by the `<QuranText>` render component.
- **Rejected:** Keying anything by text; treating Quran text as a plain `string` (any `.trim()` or `.slice()` would compile).
- **Confidence:** High.
- **Revisit if:** never.

### D-006 · 2026-12-08 · Translations: one SQLite file each; six bundled, the rest from our CDN  [§2.4]  — SUPERSEDED for v1 by D-038
- **Decision:** One default translation per UI language bundled. Others served from Cloudflare R2 with a manifest listing version and SHA-256; the app verifies the hash before installing. A weekly job alerts a human to new QuranEnc versions; nothing auto-publishes.
- **Rejected:** Live Quran Foundation API (1-week cache cap, no prepackaged DB, fails offline); runtime downloads straight from QuranEnc (third-party server in the critical path, unhashed content); one shared translations table (non-atomic installs and deletes).
- **Confidence:** High on the approach. The specific default translations remain pending native-reader review and licence replies (DATA.md).
- **Revisit if:** QuranEnc refuses commercial use.

### D-007 · 2026-12-08 · On-device search with SQLite FTS5  [§2.5]
- **Decision:** Reference parsing in JS. Keyword search via FTS5 on the active translation. Arabic search via the Tanzil Simple Clean FTS index, never rendered. Only the user's query may be normalised, never the Quran text.
- **Rejected:** In-memory JS search libraries (heap, speed on low-end devices); server-side search (breaks offline).
- **Confidence:** High for translations. Moderate for Arabic, since hamza and alif matching needs testing.
- **Revisit if:** Arabic search recall is poor in testing.

### D-008 · 2026-12-08 · Tafsir lives only on the server  [§2.6]
- **Decision:** The tafsir corpus is stored in the backend DB, keyed by `ayah_id`. Devices receive only answers and the passages those answers cite.
- **Rejected:** Bundling tafsir for offline Explain (Explain needs the AI online anyway; the licence request covers server use; adds MBs per language).
- **Confidence:** High.
- **Revisit if:** a "read tafsir" (non-AI) feature is ever added.

### D-009 · 2026-12-08 · A backend is required: Cloudflare Workers  [§3.1–3.2]
- **Decision:** One Worker (TypeScript) for the AI proxy, entitlement and quota checks, the QF audio resolver, remote config and webhooks. D1 for the corpus and caches, Durable Objects for exact counters, R2 for the CDN, Vectorize for P3. Secrets via `wrangler secret`, separate staging and production keys, and a CI scan that fails if a key pattern appears in the app bundle.
- **Why a backend at all:** AI keys, the licensed tafsir corpus, server-side enforcement of entitlements and the free taste, the QF `client_secret`, the translation CDN, and the AI kill switch.
- **Rejected:** FastAPI on Fly or Railway (a server to operate alone, no shared types; Python adds nothing for key-lookup retrieval); Supabase (auth and Postgres not needed); Firebase (its SDK in the app conflicts with the privacy stance); no backend (fails Q2).
- **Confidence:** High that a backend is needed; moderate on the vendor.
- **Revisit if:** Workers' limits block streaming or the eval workflow. FastAPI is the fallback.

### D-010 · 2026-12-08 · Payments: RevenueCat; the server checks entitlements  [§3.3]
- **Decision:** RevenueCat SDK for purchase, trial, restore and regional pricing. The app uses `CustomerInfo` only to choose UI. The backend decides access from a webhook-fed cache, with a REST fallback on a miss.
- **Rejected:** `expo-iap` / `react-native-iap` plus our own receipt validation (weeks of billing edge cases with no product upside).
- **Confidence:** High.
- **Revisit if:** RevenueCat fees become material at scale.

### D-011 · 2026-12-08 · Request integrity: `@expo/app-integrity`, monitor first, then enforce  [§3.2]  — amended by D-048
- **Decision:** App Attest (iOS) and Play Integrity (Android) tokens bound to the request hash. Log-only at first, then enforced once real-device failure rates are known. Reinstall-based free-taste abuse is accepted for v1, bounded by the global spend cap.
- **Rejected:** Firebase App Check (Firebase SDK); no attestation (scripts get free AI).
- **Confidence:** Moderate. The library is alpha.
- **Revisit if:** the attestation failure rate on genuine devices is above ~1%, or abuse shows up in spend data (then add iOS DeviceCheck bits).

### D-012 · 2026-12-08 · Explain: key-lookup retrieval, validated structured output, cache-first, kill switch  [§3.4]  — SUPERSEDED in part by D-040, D-041, D-042
- **Decision:** Retrieve tafsir passages by `ayah_id`. The model returns JSON with passage-ID citations and related-ayah IDs. The server validates that citations come from the retrieved passages, that the output contains no Quranic-mark Arabic text, and flags hadith markers; it retries once, then fails closed. Refusals are pre-written, reviewed strings. Answers are cached by (ayah, language, tafsir version, prompt version). Remote `ai_enabled` flag plus per-answer invalidation. Model pinned to a dated version, behind a provider interface.
- **Rejected:** Vector RAG for Explain (the ayah is already the key); free-text citations (can't be checked mechanically); generated refusals (drift); live-only generation (cost, latency, unreviewable); on-device LLM (size, quality in 7 languages, no guardrail updates).
- **Confidence:** Moderate. The design is sound; quality is unknown until the evals run on a licensed corpus.
- **Revisit if:** the eval misses targets, or the tafsir permission changes what may be cached.

### D-013 · 2026-12-08 · Theme search: server-side multilingual embeddings + LLM rerank to IDs; curated preset themes  [§3.4]  — SUPERSEDED in part by D-047
- **Decision:** Vectors over the Arabic text plus the licensed tafsir per ayah; query embedded with the same model; top ~50 reranked by the LLM, returning only IDs that the server validates. Preset themes precomputed, human-reviewed and served as ID lists. The embedding model will be chosen by the 50-theme eval.
- **Rejected:** On-device vectors (the query still needs a server or a large on-device model); generated verse text (violates the hard rule).
- **Confidence:** Low–moderate on hitting ≥ 80% top-10 relevance.
- **Revisit if:** the eval fails, in which case ship preset themes only (consistent with the PRODUCT cut order).

### D-014 · 2026-12-08 · Audio: `expo-audio`, foreground-only in v1, licence-aware caching  [§4]  — SUPERSEDED in part by D-046
- **Decision:** `expo-audio`; one player; prefetch the next ayah for auto-advance; no background mode in v1. Per-reciter URL templates come from the backend (≤ 7-day cache); streaming is straight from QF's CDN. Auto-cache is LRU, about 200 MB, with a 7-day TTL; user downloads are kept until deleted, with credit shown.
- **Rejected:** `@rntp/player` v5 (commercial licence, a native service, features v1 defers); `expo-av` (superseded); proxying audio through our backend (cost, latency).
- **Confidence:** Moderate. Audio licensing is still open (DATA §9 #4).
- **Revisit if:** v2 adds full-surah background listening (look at `expo-media-session` or RNTP then).

### D-015 · 2026-12-08 · No verse-timing data in v1  [§4.5]
- **Decision:** Per-ayah files make the file boundary the ayah boundary. Word-level timing is deferred with highlighting.
- **Rejected:** Our own forced alignment (a speech pipeline plus QA per reciter).
- **Confidence:** High.
- **Revisit if:** highlighting enters scope. Candidate source then: QF timing data (UNVERIFIED).

### D-016 · 2026-12-08 · Navigation: Expo Router  [§5.1]
- **Decision:** File-based routes; every screen is a deep link (notification, widget, Maestro `openLink`).
- **Rejected:** Hand-configured React Navigation (same engine, manual linking, no typed routes).
- **Confidence:** High.
- **Revisit if:** never for v1.

### D-017 · 2026-12-08 · Feed: FlashList v2 vertical paging, pending a spike  [§5.2]  — SUPERSEDED by D-028
- **Decision:** FlashList v2 with `pagingEnabled` and full-viewport items. The 2 s view rule via viewability callbacks. No auto-shrinking of Arabic and no splitting an ayah across cards. The long-ayah pattern is to be decided with DESIGN.
- **Rejected:** `react-native-pager-view` (no windowing for 6,236 pages). Held in reserve: a custom 3-slot Reanimated pager if Android paging feels wrong.
- **Confidence:** Moderate.
- **Revisit if:** the feed spike on a low-end Android device shows jank or poor snapping.

### D-018 · 2026-12-08 · State: SQLite as the source of truth; Drizzle, Zustand, TanStack Query  [§5.3]
- **Decision:** User data in the user DB via Drizzle with live queries. Content via thin raw-SQL repositories. Ephemeral UI state in Zustand. Network data in TanStack Query.
- **Rejected:** Redux Toolkit (boilerplate); Zustand `persist` for user data (a single blob and two sources of truth); sync engines (no sync in v1).
- **Confidence:** High.
- **Revisit if:** v1.1 adds sync.

### D-019 · 2026-12-08 · i18n and RTL: i18next, reload on direction change, `start`/`end`-only styles  [§5.4]  — amended by D-049
- **Decision:** i18next with `Intl.PluralRules` (polyfilled if Hermes lacks it). `I18nManager` with `reloadAsync()` on an LTR↔RTL switch. A lint rule banning `left`/`right`. A shared `<AyahRef>` component with bidi isolation and locale digits. A pseudo-locale from Slice 0.
- **Rejected:** Lingui and FormatJS (fine, but no advantage here).
- **Confidence:** High on the approach; moderate on Nastaliq UI font metrics.
- **Revisit if:** the reload-on-switch experience fails onboarding usability.

### D-020 · 2026-12-08 · iOS widget: `expo-widgets` with an app-pushed timeline  [§5.5]
- **Decision:** The app writes ~30 days of verse-of-day entries on each open. Fallback content is translation + reference only if the Quran font can't be used in the widget extension.
- **Rejected:** A hand-written SwiftUI widget via `@bacons/apple-targets` (kept as the fallback if `expo-widgets` can't render the font).
- **Confidence:** Moderate. Font support in the widget is UNVERIFIED.
- **Revisit if:** the rendering spike fails in the widget.

### D-021 · 2026-12-08 · Reminders: local notifications on a rolling schedule  [§5.5]
- **Decision:** `expo-notifications`, about 30 days scheduled ahead, refreshed on app open; each one deep-links to its ayah.
- **Rejected:** Server push (tokens, server time-zone logic, privacy cost for content computable on the device).
- **Confidence:** High.
- **Revisit if:** social features (v1.1+) need push anyway.

### D-022 · 2026-12-08 · Share images rendered on device  [§5.5]
- **Decision:** An off-screen template using the same `<QuranText>` and fonts → `react-native-view-shot` → `expo-sharing`. The attribution footer is pulled from the `sources` table.
- **Rejected:** Server rendering (needs a connection; a second font copy); Skia (a second Arabic shaping path to verify).
- **Confidence:** High.
- **Revisit if:** image quality at share sizes is poor.

### D-023 · 2026-12-08 · Telemetry: crashes + anonymous analytics, no ad SDK  [§5.5]
- **Decision:** Sentry (EU), with Expo's SDK 58 observability evaluated as a replacement. Anonymous analytics with no advertising ID and autocapture off (PostHog EU as the default candidate). No advertising SDK in v1.
- **Rejected:** The Firebase and Meta SDKs by default (privacy stance, Q3).
- **Confidence:** Moderate.
- **Revisit if:** the paid-ads test can't be measured without an SDK (PRODUCT Open Q5), as a separate decision.

### D-024 · 2026-12-08 · Remote config and AI kill switch from our own backend  [§3.2, §5.5]
- **Decision:** `GET /v1/config` with bundled offline defaults; it controls `ai_enabled`, the free-taste size and the paywall variant.
- **Rejected:** Firebase Remote Config / LaunchDarkly (an SDK for ~5 flags).
- **Confidence:** High.
- **Revisit if:** experimentation needs grow past a handful of flags.

### D-025 · 2026-12-08 · Testing layers, plus a separate AI eval harness  [§7]
- **Decision:** Jest unit tests (data, logic), Vitest for the backend, shared zod contracts, RNTL component tests, Maestro E2E on iOS and Android against an `e2e` build profile with a test clock and mock-network switch (never present in production). The AI evals (200 / 100 / 50 sets) are a separate harness that runs before any prompt, model or corpus change. Native-reader sign-off is a manual gate.
- **Rejected:** Treating Maestro screenshots as proof that diacritics are correct (a human must judge); testing AI quality in E2E flows (non-deterministic, slow).
- **Confidence:** High.
- **Revisit if:** never; extend as slices land.

### D-026 · 2026-12-08 · One repository for app, backend, import scripts, evals and shared contracts  [§3.2, §7]
- **Decision:** A single repo, so request/response schemas are shared and one CI run checks the app, the backend and the data together. The folder layout is decided in Slice 0.
- **Rejected:** Separate app and backend repos (schema drift; two CI setups for a solo developer).
- **Confidence:** High.
- **Revisit if:** a second developer owns the backend.

### D-027 · 2026-12-08 · OTA updates via EAS Update, including content hotfixes  [§1]
- **Decision:** EAS Update for JS and assets, with fingerprint runtime versions. A confirmed Quran text error can be fixed by shipping a corrected content DB over the air, after the import pipeline and its tests pass.
- **Rejected:** Store-release-only fixes (days of review while a text error is live).
- **Confidence:** Moderate. Measure update size with the content DB in the first preview build.
- **Revisit if:** update size or EAS limits make content OTA impractical.

### D-028 · 2026-12-08 · Feed pager: custom 3-slot gesture pager (supersedes D-017)  [ARCH §5.2]
- **Decision:** The feed is a custom pager on `react-native-gesture-handler` + Reanimated. It mounts only the previous, current and next cards, and its pan waits for a long card's inner scroll view to reach its edge before paging (DESIGN §4.7). FlashList v2 stays for every other list.
- **Why it changed:** DESIGN §4.7 chose inner scrolling with edge handoff for long ayahs. Native scroll-view paging (FlashList `pagingEnabled`, pager-view) doesn't hand a gesture from an inner vertical scroll to an outer vertical pager cleanly. That's a gesture-arbitration problem, and only a pager that owns the gesture solves it.
- **Rejected:** FlashList paging (can't do the handoff); `react-native-pager-view` (same problem, no windowing); clamping long ayahs behind "Read more" (rejected in DESIGN §4.7).
- **Consequence:** this conflicts with DESIGN §8 ("native snap"). The snap is a tuned spring checked side by side against native paging, and DESIGN §8 should be updated.
- **Confidence:** Moderate.
- **Revisit if:** PLAN Slice 3 or 4 can't hold the frame budget on a 2021 mid-range Android device. The fallback (FlashList paging + full-screen view for long ayahs) needs a DESIGN decision.

### D-029 · 2026-12-08 · Quran font is a hard dependency; Quran text ignores OS font scaling  [ARCH §2.7]
- **Decision:** At startup the app checks that the active script's Quran font is registered. If it isn't, `<QuranText>` shows an error state and never uses a system Arabic font. Quran text uses `allowFontScaling={false}` and follows only the in-app Arabic size.
- **Rejected:** Silent OS fallback (system fonts render Uthmani marks wrongly, so a text that looks broken is worse than an error); OS scaling for Quran text (line heights tuned per size in DESIGN §4.2 would break).
- **Confidence:** High.
- **Revisit if:** never.

### D-030 · 2026-12-08 · End-of-ayah numbers detected at import, stored as a flag  [ARCH §2.3]
- **Decision:** The import script detects whether each script's text already contains end-of-ayah numbers (e.g. digits in U+FD3E/U+FD3F), stores a per-script flag and prints it in the import report. `<AyahMarker>` is drawn only when the flag is false, as a separate element, never joined to the text.
- **Rejected:** Hard-coding marker behaviour per source (breaks silently if the source changes); always adding a marker (double numbers with KFGQPC text if it includes them).
- **Confidence:** High.
- **Revisit if:** never.

### D-031 · 2026-12-08 · Surah and juz metadata in the content DB  [ARCH §2.2]
- **Decision:** Import Arabic names, transliterations, Meccan/Medinan classification and juz start ayahs from a verified metadata file (candidate: Tanzil's Quran metadata; licence terms for the metadata file **UNVERIFIED**) through the same checksum gate. This powers DESIGN §6.2 (surah tiles, Juz tab).
- **Rejected:** Typing the metadata into code (the same verified-source rule as the text; the classifications are scholarly data, not UI copy).
- **Confidence:** Moderate (on the licence).
- **Note:** the Juz tab is a scope addition to PRODUCT F2. PRODUCT.md should record it.

### D-032 · 2026-12-08 · Translation direction follows the translation's language  [ARCH §2.4]
- **Decision:** Every translation file and manifest entry carries `language` and `direction`. `<TranslationText>` uses the translation's direction, not the UI's: Urdu is right-to-left even in an English UI (DESIGN §4.3).
- **Rejected:** Inferring direction from the UI language (wrong for any cross-language pairing).
- **Confidence:** High.

### D-033 · 2026-12-08 · Digits per locale  [ARCH §5.4]  — amended by D-050
- **Decision:** Arabic → Arabic-Indic; Urdu → Extended Arabic-Indic (Urdu forms); Bengali → Bengali digits; English, Indonesian, Turkish, French → Western. One formatter, used by `<AyahRef>` and `<AyahMarker>`.
- **Rejected:** Western digits everywhere (unnatural in Arabic and Urdu UIs).
- **Confidence:** Moderate (from DESIGN §4.3).
- **Revisit if:** Maghrebi markets become a target (they use Western digits).

### D-034 · 2026-12-08 · `/v1/quota` endpoint for the Explain badge  [ARCH §3.2]
- **Decision:** The app reads free Explain uses left from the backend (and from every Explain response) to show the rail badge (DESIGN §6.1). The server count is the only truth; the app never decrements a local counter.
- **Rejected:** A client-side counter (drifts from the server, can be edited).
- **Confidence:** High.

### D-035 · 2026-12-08 · Share images: light theme, fixed sizes, long-ayah rule pending  [ARCH §5.5]  — long-ayah rule closed by D-059
- **Decision:** Share images render at 1080 × 1350 in the light theme with the same `<QuranText>` and the attribution footer. The long-ayah rule in DESIGN §10.3 (1080 × 1920, then translation + reference only) is the working default and needs sign-off before PLAN Slice 17.
- **Rejected:** Shrinking the Arabic below 28 to fit (DESIGN §4.1 rejects auto-shrinking).
- **Confidence:** Moderate.

---

## 2026-12-13 — decisions from the independent review (REVIEW.md)

### D-036 · 2026-12-13 · v1 scope: English + Arabic interface; launch storefront list  [PRODUCT §2, DATA §7]
- **Decision:**
  - **Interface:** English and Arabic only.
  - **Launch storefronts:** UK, Ireland, US, Canada, Australia, New Zealand, the EU/EEA and Switzerland.
  - **Excluded:** Indonesia, Malaysia and Pakistan, which require government certification of digital Quran text.
  - **Every other storefront** (including the Gulf) stays off until a per-country legal check is logged here.
- **Rejected:**
  - Seven languages at launch: the only success test runs in English, while the cost lands in licences, reviewers, sectarian exposure and certification laws.
  - A global launch.
- **Confidence:** Moderate–high.
- **Revisit if:** the success metric clears (add languages), or a legal check clears a new market.

### D-037 · 2026-12-13 · Quran text: Tanzil Uthmani; font: Amiri Quran; metadata: Tanzil (CC BY 3.0)  [DATA §1–2, §6]
- **Decision:**
  - **Text:** Tanzil Uthmani for display and Tanzil Simple Clean for search. The licence allows use in any application with attribution, verbatim only; the notice is stored verbatim in the content DB.
  - **Font:** Amiri Quran (OFL).
  - **Metadata:** Tanzil `quran-data.xml`, CC BY 3.0 per its header (checked by the import). This closes D-031's UNVERIFIED item.
  - **KFGQPC** text and font become an optional upgrade.
- **Rejected:** KFGQPC as primary (its text-file terms couldn't be read on a primary page).
- **Confidence:** High (licences); moderate (the rendering pairing, until the Slice 2 sign-off).
- **Revisit if:** the native reader rejects the Amiri Quran rendering (try Scheherazade New), or KFGQPC confirms its terms.

### D-038 · 2026-12-13 · English translation: ClearQuran (Talal Itani), Allah Edition, CC BY-ND 4.0; one bundled translation (supersedes D-006 for v1)  [DATA §1 #4, §3]
- **Decision:**
  - **Translation:** ClearQuran's own download, which is licensed CC BY-ND 4.0 explicitly including commercial use, with reformatting permitted as long as the wording is unchanged. The licence page is archived at download.
  - **One bundled translation;** a translation-line switch (default on in English, off in Arabic).
  - **No downloads, switching or CDN in v1.** The per-translation-file design is kept for v1.1.
  - **The AI never receives the translation;** embeddings don't use it.
  - **"Clear Quran"** is never used in the app name or marketing (a registered mark of Al-Furqaan for a different translation).
  - **Inclusion policy:** Sunni mainstream; no Ahmadiyya-derived texts; no translations with sectarian bracketed commentary.
- **Rejected:**
  - Saheeh International and The Clear Quran (Khattab): permission needed; v1.1 upgrades.
  - Pickthall: public domain but archaic; kept as the emergency fallback.
  - Tanzil translation files: non-commercial.
  - QuranEnc: commercial use unaddressed, footnotes, update duty.
- **Confidence:** High (licence); moderate (user acceptance; the translator isn't a classical scholar, so the reviewer spot-checks 50 ayahs).
- **Revisit if:** user testing rejects the translation, or a Saheeh/Khattab licence arrives.

### D-039 · 2026-12-13 · Tafsir: Al-Mukhtasar (Arabic + English), CC BY 4.0 from the Tafsir Center's dataset; closes E3  [DATA §1 #5, §4]
- **Decision:**
  - **Source:** Al-Mukhtasar fi Tafsir al-Qur'an al-Karim, from `tafsircenter/tafsir-mcp-data` at a pinned revision. The dataset is published by the Tafsir Center for Quranic Studies and served from mcp.tafsir.net.
  - **Licence:** CC BY 4.0: commercial use and adaptation are allowed with attribution and a changes notice.
  - **Scope:** use only Al-Mukhtasar from that dataset.
  - **Explanations** are written in the interface language from the same-language edition.
  - **Fallback for future material:** Tafsir al-Jalalayn (public domain).
  - A courtesy email asks the Center to confirm (non-blocking).
- **Rejected:**
  - Waiting for a bespoke permission (the public licence already grants it).
  - Jalalayn as primary (terse, and no human English edition we can use).
  - Quran Foundation tafsir via RAG (ownership per item unstated).
- **Confidence:** Moderate–high. The licence is published on the Center's Hugging Face account rather than on tafsir.net itself.
- **Revisit if:** the Center objects (our archived copy stays licensed under CC; future versions would move to the fallback).

### D-040 · 2026-12-13 · Explanations are pre-written offline; no language model at runtime (supersedes D-012 in part)  [ARCH §3.4]
- **Decision:**
  - **Generation:** an offline Python pipeline generates every explanation (6,236 ayahs × English, Arabic) with the Anthropic Message Batches API, using a dated model and a versioned prompt.
  - **Checks:** each explanation is validated (D-042), and reviewed by sample plus every flagged row (D-055).
  - **Serving:** loaded into D1 with a `corpus_version` and served as stored text.
  - **Enforcement:** CI fails if an LLM SDK or key enters the Worker bundle.
  - **Kept from D-012:** the kill switch (`ai_enabled`) and the per-answer blocklist.
- **Rejected:**
  - Live per-request generation: per-request cost; an abuse surface; Apple 5.1.2(i) consent for user data sent to a third-party AI; outputs nobody can review in advance.
  - An on-device LLM.
- **Confidence:** High (mechanics); moderate (quality until the review).
- **Revisit if:** a feature needs live generation (it would get its own decision, consent flow and limits).

### D-041 · 2026-12-13 · No follow-up questions in v1 (supersedes D-012's refusal strings and the P2 classifier)
- **Decision:** No free-text input to a language model anywhere in v1. P2 becomes "no explanation contains a ruling", enforced by the detectors and the review.
- **Rejected:** Follow-ups limited to the ayah. They're the free-text path to ruling requests and prompt injection, need a classifier and reviewed refusals, and make the app a chatbot under the EU AI Act.
- **Confidence:** Moderate (the product value of follow-ups is unknown).
- **Revisit if:** post-launch data shows demand. That would get a new decision covering consent, classifier, refusals and moderation.

### D-042 · 2026-12-13 · Quranic-text detector: 4-gram match against Tanzil Simple Clean (supersedes D-012's "Arabic run" rule)  [ARCH §3.4]
- **Decision:**
  - **Reject** any output with ≥ 4 consecutive Arabic tokens matching a 4-gram of Tanzil Simple Clean. Model output is normalised **in memory, for detection only**; no source file is ever transformed (DATA §0).
  - **Also reject** U+06D6–U+06ED characters.
  - **Flag (not reject)** hadith and ruling markers for human review.
- **Rejected:** Rejecting long Arabic-script runs. It would reject every Arabic explanation, since Arabic is the interface language for those users.
- **Confidence:** Moderate (a threshold of 4 tokens; measured by false-reject review in Slice 5a).
- **Revisit if:** the review finds Quranic phrases slipping through at 4, or too many false rejects.

### D-043 · 2026-12-13 · Tafsir passages display verbatim in `<TafsirPassage>`  [DESIGN §4.8]
- **Decision:**
  - **What:** licensed tafsir passages (which may quote Quranic words) are shown verbatim in a labelled "Source" block.
  - **How:** Noto Sans Arabic or Figtree; never `<QuranText>`, never ayah styling, never extracted or recoloured.
  - **Status:** the only Quran-adjacent text displayed from outside the content DB.
- **Rejected:** Hiding source passages (loses the trust feature); rendering embedded quotations as ayahs (they aren't verified-source text).
- **Confidence:** High.

### D-044 · 2026-12-13 · In-app reporting (F16)  [ARCH §5.5]
- **Decision:**
  - **Entry points:** the card header menu and the Explain sheet.
  - **Backend:** `POST /v1/report` → D1; a daily digest; an admin script that blocks an explanation directly from a report.
  - **Limit:** 10 reports/day per install.
- **Why:** Google Play requires in-app flagging for apps with AI-generated content. It's also how the PRODUCT §7 guardrails get triggered after launch.
- **Rejected:** Email-only feedback (no structure, no link to the blocklist).
- **Confidence:** High.

### D-045 · 2026-12-13 · Measurement: Apple Search Ads in the UK via RevenueCat AdServices; no advertising SDK  [ARCH §5.7]
- **Decision:**
  - **Channel:** the paid test runs on Apple Search Ads in the UK (iOS).
  - **Attribution:** RevenueCat collects the AdServices token, and the Apple Ads Advanced integration resolves campaigns. No ATT prompt.
  - **Funnel:** PostHog events joined by the RevenueCat ID.
  - **Budget:** a £200 pilot week measures CPI; the budget is then set for ≥ 500 installs (target 1,000).
- **Rejected:** Meta ads (RevenueCat's Meta integration requires the Meta SDK in the app, contradicting Q3); an MMP SDK.
- **Confidence:** Moderate (CPI unknown).
- **Revisit if:** Apple Ads volume is too low to reach 500 installs. That becomes a separate decision on Meta or an MMP, with a privacy review.

### D-046 · 2026-12-13 · Audio is conditional on written reciter clearance; no downloads; keep-awake during auto-advance (supersedes D-014 in part)  [ARCH §4]
- **Decision:**
  - **Clearance:** F5 ships only for reciters Quran Foundation confirms in writing for a subscription app (E4). Otherwise the Listen button is hidden and Slices 12 and 22 are cut.
  - **Remote switch:** each reciter can be disabled remotely via config.
  - **No user downloads in v1.**
  - **Keep-awake:** `expo-keep-awake` holds the screen only while auto-advance plays.
  - **Privacy:** streaming discloses the user's IP to QF (privacy policy).
- **Rejected:** Shipping on QF's general terms alone (QF itself says rights vary per recitation); EveryAyah (no terms).
- **Confidence:** Moderate.
- **Revisit if:** QF replies with conditions, or a reciter publishes an open licence.

### D-047 · 2026-12-13 · Theme search: presets + embeddings-only free text; no LLM rerank (supersedes D-013 in part)  [ARCH §3.5]
- **Decision:**
  - **Presets:** reviewer-approved ID lists, free.
  - **Free-text (premium):**
    - embeddings over our explanation + the Al-Mukhtasar passage per ayah and language (never the translation);
    - the query is embedded with the same model on Workers AI, top 10 IDs;
    - a disclosure sheet before the first search.
  - Ship presets only if the eval misses ≥ 80%.
- **Rejected:** LLM rerank (it reintroduces runtime LLM cost and abuse surface).
- **Confidence:** Low–moderate on hitting 80% without a rerank.
- **Revisit if:** the eval fails narrowly. Then consider an offline-generated theme index rather than a runtime rerank.

### D-048 · 2026-12-13 · Quota counts only served explanations; premium is never affected by free-tier limits (amends D-011)  [ARCH §3.2]
- **Decision:**
  - **Free taste:** 3 explanations per calendar month, reserved on request and committed only when an explanation is served (released on paused, source-only or error).
  - **Limits:** per-install rate limits on every endpoint. Free-tier limits and any query-embedding budget are tracked separately from premium.
  - **No global spend cap:** there's no runtime model cost.
  - **Reinstall resets** the free taste: accepted for v1.
- **Rejected:** A shared global spend cap (abuse could take paying users offline); counting failures against the free taste.
- **Confidence:** High.
- **Revisit if:** abuse shows in the logs (then add DeviceCheck bits).

### D-049 · 2026-12-13 · Lint: an allowlist of direction-owning components (amends D-019)  [ARCH §5.4]
- **Decision:** `QuranText`, `TranslationText` and `TafsirPassage` may use physical alignment (with a comment); everything else is `start`/`end` only.
- **Rejected:** A single exception for `QuranText`. English text inside the Arabic interface and Arabic tafsir inside the English interface both need their own direction.
- **Confidence:** High.

### D-050 · 2026-12-13 · Digits: per interface locale for `AyahRef`, per script for `AyahMarker` (amends D-033)  [DESIGN §4.3]
- **Decision:** `<AyahRef>`: Arabic-Indic in the Arabic interface, Western in English. `<AyahMarker>`: Arabic-Indic for Uthmani in both.
- **Rejected:** One formatter for both. The marker belongs to the script, not the interface.
- **Confidence:** High.

### D-051 · 2026-12-13 · No on-device cache of explanations in v1  [ARCH §2.2, §5.3]
- **Decision:** Explanations are fetched per view; nothing is persisted on the device.
- **Rejected:** A premium offline cache. No requirement asks for it (Q1 says explanations need a connection). It needs purge logic, and an offline device would keep showing a blocked answer.
- **Confidence:** High.
- **Revisit if:** users ask for offline explanations. Then cache with a short TTL tied to a recent config refresh.

### D-052 · 2026-12-13 · Streak: default goal 5, no freeze, the day = the device's local date at view time  [PRODUCT F6]
- **Decision:** As titled. A missed day resets to 0 with no guilt copy.
- **Rejected:** A streak freeze in v1 (contradicted F6; adds rules before there's retention data).
- **Confidence:** Low that this choice matters much; high on simplicity.
- **Revisit if:** D7/D30 retention data suggests streak loss drives churn.

### D-053 · 2026-12-13 · Store and legal compliance in the release gate  [PRODUCT Q5, PLAN §5]
- **Decision:**
  - an AI-generated label on every explanation surface (EU AI Act Art. 50);
  - in-app reporting (D-044);
  - availability matching D-036 exactly;
  - Google Play production access via a 12-tester, 14-day closed test, or an organisation account;
  - EU trader status declared;
  - processor inventory = privacy policy = store labels.
  All checked in R8–R12.
- **Rejected:** Treating these as launch-week chores (each can block or pull a release).
- **Confidence:** High.

### D-054 · 2026-12-13 · IndoPak script deferred to v1.1
- **Decision:** v1 ships Uthmani only. IndoPak needs either KFGQPC's confirmed terms or a confirmed licence for another IndoPak text and font.
- **Rejected:** Shipping IndoPak on unconfirmed licences.
- **Confidence:** High.
- **Note:** many UK Muslims of South Asian heritage read IndoPak, so it's the first v1.1 candidate.

### D-055 · 2026-12-13 · Reviewer workflow: Google Sheet round-trip with an `approved` status  [ARCH §3.4]
- **Decision:**
  - **Export:** the pipeline exports a stratified 200-ayah sample per language plus every flagged row to a Google Sheet: reference, translation line for context, explanation, source passage, flags, a verdict column.
  - **Import:** verdicts are imported back as `approved` / `blocked`.
  - **Also reviewed:** preset theme lists and the verse-of-day list.
- **Rejected:** Developer scripts and D1 consoles for a non-technical scholar.
- **Confidence:** High.

### D-056 · 2026-12-13 · Content hotfix drill and the Tanzil notice in the content DB  [ARCH §1, §2.3]
- **Decision:**
  - **Drill:** before release, rehearse an EAS Update that ships a changed content DB. It must replace the on-device copy and leave the user DB intact (PLAN R7).
  - **Notice:** the Tanzil notice is stored verbatim in `meta`, since the content DB is a file derived from Tanzil's text.
- **Rejected:** Measuring update size only (proves nothing about the replacement path).
- **Confidence:** High.

### D-057 · 2026-12-13 · Plan-level defaults (logged from PLAN v2 §8, now decided)
- **Decision:**
  1. No placeholder rail buttons; each action appears in the slice that makes it work.
  2. The feed stops at 1:1; after 114:6 an end card offers "Start again from Al-Fatihah". No wrap-around.
  3. Search results never show clipped Quran text.
  4. Swiping away during recitation stops it.
  5. Arabic interface copy is written without harakat; the diacritics guard covers locale files, with a human-only allowlist.
- **Confidence:** High.

### D-058 · 2026-12-13 · Offline pipelines may be Python; runtime stays TypeScript (clarifies D-009)
- **Decision:** `pipelines/` (explanations, embeddings, review exports) is Python, Tayyib's strongest stack, tested with pytest. The Worker and the app stay TypeScript with shared zod schemas.
- **Rejected:** Forcing the batch pipeline into TypeScript (no gain); a Python server (D-009's reasons stand).
- **Confidence:** High.

### D-059 · 2026-12-13 · Share images for long ayahs: rule adopted (closes D-035)  [DESIGN §10.3]
- **Decision:**
  - Use the 1080 × 1350 template.
  - If the ayah doesn't fit at Arabic 28, use 1080 × 1920.
  - Past that, share the translation + reference only, with "Open in the app to read the full ayah".
  - Arabic is never below 28 and never truncated.
- **Rejected:** Shrinking the Arabic; splitting into multiple images (partial ayahs out of context).
- **Confidence:** Moderate.
- **Revisit if:** the Slice 2 share probe shows 1080 × 1920 is unreadable at 28.

---

## 2026-12-13 — Slice 0a (scaffold and tooling)

### D-060 · 2026-12-13 · Repository layout (closes the open part of D-026)  [§3.2, §7]
- **Decision:** The Expo app sits at the repository root (`src/`, `app.json`, `eas.json`). npm workspaces hold `packages/contracts` (zod schemas shared by the app and the Worker) and `worker/` (Cloudflare Worker). Next to them: `scripts/` (Node, local and CI), `pipelines/` (Python, offline, D-058), `data-sources/` (human-downloaded inputs + `CHECKSUMS`, format in its README), `docs/licences/`, `evals/`, `.maestro/` and `eslint-rules/` (project lint rules).
- **Rejected:** `apps/mobile` + `apps/worker` (more Metro and EAS monorepo configuration for one developer, no gain); separate lockfiles for the Worker (contracts drift).
- **Confidence:** High.
- **Revisit if:** a second app target (web, watch) arrives.

### D-061 · 2026-12-13 · Intl.PluralRules on Hermes: UNVERIFIED on device; conditional polyfill (PLAN 0a AC7)  [§5.4]
- **Decision:** Hermes' `Intl.PluralRules` support on iOS and Android for SDK 58 / RN 0.88 is **not confirmed**: it can only be checked on a simulator or emulator, and none was available when Slice 0a was built (Linux container, no virtualisation). So `src/i18n/intl-polyfills.ts` installs `@formatjs/intl-pluralrules` (with `en` and `ar` data) **whenever** the native implementation is missing, doesn't list `ar`, or resolves any of 0/1/2/3/11/100 to the wrong Arabic category. Where native support is correct it is a no-op. Tests prove the polyfill resolves all six Arabic categories and that i18next selects the right `_zero…_other` key.
- **Rejected:** Always forcing the polyfill (larger bundle, and it would hide a working native implementation); trusting native support unverified (Arabic plurals would silently collapse to `other`).
- **Confidence:** High that Arabic plurals resolve either way; **unknown** whether the polyfill is active on device.
- **Revisit if:** the first sim/emu run (Slice 0c). Record there what `needsPluralRulesPolyfill()` returns on each platform.

### D-062 · 2026-12-13 · Tool versions for Slice 0a
- **Decision:**
  - Expo SDK 58.1.3, RN 0.88.2, TypeScript 6.0, Expo Router (from the SDK 58 default template, example screens removed).
  - ESLint **9** with `eslint-config-expo` + Prettier 3. ESLint 10 is out, but `eslint-plugin-import` and `eslint-plugin-react` in Expo's config don't declare support for it.
  - Jest 30 + `jest-expo` + React Native Testing Library 14 (`render` is async).
  - Vitest 4 + **`@cloudflare/vitest-plugin`** for the Worker; `@cloudflare/vitest-pool-workers` is deprecated in its favour.
  - The lockfile was first generated with npm 11, because npm 10.9 crashes (`Cannot read properties of null (reading 'edgesOut')`) when it resolves `vitest` in this workspace from scratch. npm 10 `ci` and `install` work against the existing lockfile.
- **Rejected:** ESLint 10 (unsupported peers); the deprecated Workers pool package.
- **Confidence:** High.
- **Revisit if:** `eslint-config-expo` supports ESLint 10; npm 10 fixes the crash.

### D-063 · 2026-12-13 · Build profiles, e2e-only code and bundle scans (PLAN 0a AC5, AC6)  [§3.2, §6]
- **Decision:**
  - `eas.json` has the four D-002 profiles. Each sets `EXPO_PUBLIC_APP_PROFILE`, which Metro inlines at build time.
  - e2e-only code lives in `src/e2e/` and is reachable only through `src/e2e-hooks.ts`, behind `process.env.EXPO_PUBLIC_APP_PROFILE === 'e2e'`. Metro constant-folds the branch away, so the module is not in other bundles. A lint rule blocks any other import of `src/e2e`.
  - `scripts/check-production-bundle.js` fails if the e2e marker string appears in an exported bundle. CI also exports an e2e bundle and requires the check to **fail** on it.
  - `scripts/check-bundle-secrets.js` scans exported bundles (Hermes bytecode included) for key shapes. Patterns carry **no word-boundary anchors**, because Hermes packs its string table without separators. A loose OpenAI pattern produced a real false positive (`…createRenderMask-SK_SERVICE_UNAVAILABLE…`), so OpenAI matching is limited to the documented key formats.
- **Rejected:** A runtime flag (the code would still ship); scanning only plain-JS exports (the shipped artefact is `.hbc`).
- **Confidence:** High for the JS bundle. The native-binary scan is Slice 0c.
- **Revisit if:** a secret has no stable prefix (then it must never be an `EXPO_PUBLIC_` variable, which the scan can't prove).

### D-064 · 2026-12-13 · Sentry set-up: EU enforced in code, off until configured  [§5.5, D-023]
- **Decision:** `@sentry/react-native` 8.28 with the Expo plugin pointed at `https://de.sentry.io/`. `initSentry()` does nothing unless `EXPO_PUBLIC_SENTRY_DSN` is set. It refuses any DSN whose host isn't `*.ingest.de.sentry.io`, and it is off in the `e2e` profile. Options: `sendDefaultPii: false`; no screenshots, view hierarchy or failed-request capture; tracing off. `beforeSend` drops `user`, `request`, `server_name` and the device name. Source-map upload is disabled (`SENTRY_DISABLE_AUTO_UPLOAD`) until the Sentry org and project exist.
- **Rejected:** Expo's own observability as the replacement D-023 mentions (not evaluated yet; Sentry is the documented default).
- **Confidence:** Moderate. PII scrubbing has unit tests; real events can't be checked until a project exists.
- **Revisit if:** the Sentry project is created (set `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` as EAS secrets, then remove `SENTRY_DISABLE_AUTO_UPLOAD`); Slice 19 adds search/report-text scrubbing.

## 2026-12-13 — Slice 1a (import pipeline)

### D-065 · 2026-12-13 · Build-time SQLite pinned: better-sqlite3 13.0.1 = SQLite 3.53.3  [ARCH §2.3]
- **Decision:** `better-sqlite3` is pinned to exactly **13.0.1**, which bundles SQLite **3.53.3**, the same version `expo-sqlite` 58.0.19 (SDK 58) vendors. Both were read from the published npm tarballs' `sqlite3.h` on 2026-12-13.
- **Rejected:** `better-sqlite3` 13.1.x–13.2.0 (SQLite 3.54.1, newer than the device: breaks ARCH §2.3's "no newer than expo-sqlite" rule); 13.0.2–13.0.3 (3.53.4, also newer).
- **Confidence:** High.
- **Revisit if:** the Expo SDK is upgraded. Re-read `expo-sqlite`'s `SQLITE_VERSION` and re-pin to the newest `better-sqlite3` that doesn't exceed it.

### D-066 · 2026-12-13 · No build time in the content DB; content_version derived from the inputs  [ARCH §2.2, §2.3]
- **Decision:** ARCH §2.2 lists "build time" in `meta`, but it would make the canonical dump differ on every run and AC6 could never pass. Build time goes in `import-report.json` only. `meta.content_version` = first 16 hex characters of SHA-256 over {importer version, schema version, every input's path and SHA-256}. So it changes exactly when the content can change.
- **Rejected:** a timestamp or counter as the version (non-deterministic; a counter needs state); excluding `meta` from the dump (would hide changes to the Tanzil notice).
- **Confidence:** High.

### D-067 · 2026-12-13 · Licence-header check via `data-sources/NOTICES`  [PLAN 1a AC2, DATA §0]
- **Decision:** A second manifest, `NOTICES` (`sha256<TAB>path`), records the SHA-256 of the licence notice **extracted** from each Tanzil file: the `#` block of each text file and the leading `<!-- -->` comment of `quran-data.xml`. The import fails if a notice's hash differs, even when `CHECKSUMS` was updated for a new download. Accepting new terms takes a separate, deliberate edit after reading them.
- **Rejected:** relying on the file hash alone (a routine re-download would silently accept changed terms); storing the expected notice text in the repo (that would mean typing it, and the file's own copy is the evidence).
- **Confidence:** High.

### D-068 · 2026-12-13 · Tanzil input format and verbatim storage rules  [DATA §2, ARCH §2.3]
- **Decision:**
  - Inputs are Tanzil's **"Text (with aya numbers)"** downloads (`surah|ayah|text`), because explicit keys can be verified and plain line order can't.
  - The parser works on bytes. Each stored value is exactly the bytes between `surah|ayah|` and the line terminator. A UTF-8 BOM and LF/CRLF terminators are recorded in the report and are not part of any value. It rejects mixed line endings, invalid UTF-8 (strict decoder, no U+FFFD substitution), out-of-order or duplicate keys, empty text, stray lines and a second `#` block.
  - The notices are stored **raw**, `#` prefixes included, so `meta` equals the file byte for byte (AC7). The About screen shows them as stored.
  - `quran-data.xml` is read narrowly (self-closing `<sura>`/`<juz>` only). An attribute containing an XML entity stops the import instead of being decoded, so no name is rewritten.
- **Rejected:** the plain one-ayah-per-line format (keys implied by order); stripping `#` from the notice (a change to licence text, however cosmetic); a general XML parser (decodes entities, i.e. rewrites values).
- **Confidence:** High.
- **Revisit if:** the human-downloaded files turn out to use a different format. The import then fails loudly and the parser is adapted to the real file, never the file to the parser.

### D-069 · 2026-12-13 · Basmala at the start of first ayahs: reported, not changed; display decision OPEN  [DATA §0, DESIGN]
- **Decision:** The import reports which surahs' first Uthmani ayah begins with the exact bytes of 1:1 followed by a space (`import-report.json` → `basmalaPrefix`). It never strips or splits text. The check is byte-based and contains no Arabic.
- **Why:** from memory (confidence **moderate**, unverified until the real file is imported), Tanzil's text prefixes the basmala to ayah 1 of every surah except 1 and 9. If so, cards would show it as part of ayah 1.
- **Open:** how cards display this is a DESIGN decision for Slice 2. Any approach must keep the stored text verbatim. For example, a byte-offset rendering rule backed by its own test; no edited copy of the text.
- **Confidence:** High on the mechanism; moderate on the premise.

### D-070 · 2026-12-13 · About & Licences stub and where attribution text lives  [DATA §10, PRODUCT Q4]
- **Decision:**
  - The attribution wording for bundled sources (DATA §10) is in `scripts/import/sources.ts` and written into the content DB's `sources` table. The Tanzil notices come only from the files.
  - `src/data/about.ts` builds the About model from `sources` + `meta`. It refuses to build if a row or notice is missing.
  - The tafsir credit is a constant there, because tafsir is server-side and has no `sources` row.
  - `AboutScreen` is props-driven. Loading from the bundled DB and the route are Slice 1b.
  - Headings are translated; legal text never is.
  - Still to come: font OFL texts (Slice 2, with the fonts) and the audio credit (Slice 12, E4).
- **Rejected:** typing attributions in the screen (two copies to drift); translating attribution text (the licence wording is the licensor's).
- **Confidence:** High.
