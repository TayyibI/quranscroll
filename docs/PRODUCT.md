# PRODUCT.md — Quran Scroll App v1

*Status: **v2**, 2026-12-13, replaces the v1 draft of 2026-12-08 after the independent review (REVIEW.md) · Owner: Tayyib · Platform: iOS + Android (Expo), solo build with Claude Code*

**What changed from v1:**
- **Languages:** English and Arabic interface only (was 7). Other languages wait until the success metric clears.
- **Content:** every content source now has a confirmed, published licence (DATA.md §1):
  - Quran text: Tanzil;
  - English translation: ClearQuran by Talal Itani, CC BY-ND 4.0;
  - tafsir: Al-Mukhtasar in Arabic and English, CC BY 4.0, from the Tafsir Center for Quranic Studies.
- **Explain is pre-written.** Every explanation is generated offline, checked, sampled by a reviewer and served as stored text. No language model runs while a user is using the app.
- **Cut from v1:** follow-up questions; IndoPak script (moved to v1.1: no confirmed licence); translation downloads.
- **Added:** in-app reporting (F16), store and legal compliance (Q5), and a defined launch storefront list.
- **Ads test:** Apple Search Ads in the UK, measured without an advertising SDK.

---

## 1. Problem

People scroll short-form feeds for hours a day. Many Muslims would rather spend some of that time with the Quran, but Quran apps are built like reference books (surah lists, long pages, settings), not like the feed their thumb already knows.

Christian apps have shown the format works. Scroll The Bible puts Scripture in a full-screen, one-verse-at-a-time vertical feed, with AI study tools sold through a soft subscription.

The Muslim equivalents (Aylen, Scroll the Quran, DeenUp, Daily Quran) are either free side projects or bundle the feed into an all-in-one Islamic app. None, as far as we've checked, combines:

1. **A polished ayah feed** in modern English, or in Arabic alone, with an interface in either language.
2. **Trustworthy explanations.**
   - Every explanation is a summary of a named, licensed tafsir.
   - The source passage is one tap away.
   - Every explanation is labelled as AI-generated, was checked before release, and never gives rulings.
3. **Theme feeds.** "Ayahs about patience" opens a feed of real verses, never generated text.

**v1 bet:** a free ayah feed plus streaks drives daily use, and a minority of users pay for explanations and theme search. A paid Apple Search Ads test in the UK shows whether each install earns back what it costs.

## 2. Users and markets

**Primary users:** Muslims aged 18–40 who use TikTok and Instagram daily and read English or Arabic. Many English readers can read Arabic script without understanding it.

**Interface languages:** English, Arabic (full right-to-left).

**Launch storefronts:**
- **At launch:** United Kingdom, Ireland, United States, Canada, Australia, New Zealand, the EU/EEA, and Switzerland.
- **Excluded:** Indonesia, Malaysia and Pakistan. Each requires government certification of digital Quran text (DATA §7).
- **Later:** Gulf states, after a per-country legal check. Every other storefront stays off until checked.

**Paying users:** expected mainly in the UK, US and EU, on iOS first.

**Not designed for in v1:** scholars, hifz students, non-Muslims, children.

**Main use case:** "When I reach for my phone to scroll, I open this instead, swipe through a few ayahs, understand one of them properly, and keep my streak."

## 3. Core loop

**Daily**
1. **Trigger:** an opt-in daily reminder with the verse of the day, the iOS widget, or the urge to scroll.
2. **Feed:** the app opens straight into the ayah feed at the user's last position. Each full-screen card shows the Arabic text, the English translation (if switched on) and the reference. The user swipes up for the next ayah.
3. **Go deeper (optional):**
   - tap to play the recitation, where audio ships (F5);
   - tap **Explain** (premium) for the pre-written explanation and its source;
   - bookmark the ayah, share it as an image, or report a problem.
4. **Reward:** viewing the daily goal number of ayahs completes the day and adds one to the streak, with a small celebration.
5. **Discovery:** preset theme feeds (free) and free-text theme search (premium).

**Over weeks:** the feed runs in mushaf order, so steady swiping works through the whole Quran. A progress bar shows how far the user has come. At 114:6 the feed ends with a card offering to start again from 1:1.

## 4. v1 features

Each feature has acceptance criteria (AC).
- **"Verified source"** means the exact files listed in DATA.md §1, imported unmodified, with recorded SHA-256s.
- **"AI"** means text written by a language model during the offline pipeline. AI never writes or alters Quranic text, which is always shown from the content database.

### 4.1 Free tier

| # | Feature | Acceptance criteria |
|---|---|---|
| F1 | **Ayah feed:** one ayah per full-screen card (Arabic, translation line if on, surah:ayah reference), vertical swipe, mushaf order, resumes at the last card; the feed stops at 114:6 with an end card | All 6,236 ayahs are reachable by swiping. The Arabic is byte-identical to the Tanzil Uthmani file. Each translation row is an exact substring of the ClearQuran source file. Reopening resumes on the last card shown. Swiping past 114:6 shows the end card, never 1:1 directly. |
| F2 | **Jump to:** surah, juz or ayah | From the feed, any ayah from 1:1 to 114:6, and the start of each of the 30 juz, is reachable in ≤ 3 taps; the feed continues in order from there. |
| F3 | *Script choice: retired from v1.* Uthmani only. IndoPak moves to v1.1 (no confirmed licence) | — |
| F4 | **Translation line:** the English translation (ClearQuran, Talal Itani) under the Arabic. On by default in the English interface, off by default in the Arabic one. One switch in Settings and onboarding | Switching hides or shows the line on every card and share image without losing position, and works offline. |
| F5 | **Recitation (conditional):** tap to play the current ayah (1–2 reciters), optional auto-advance. Ships only for reciters with written clearance (DATA §5) | Tapping play recites the current ayah. With auto-advance on, the feed moves on when the recitation ends, and the screen doesn't auto-lock while auto-advance plays. With no cleared reciter, the Listen button isn't shown. |
| F6 | **Daily goal + streak:** user-set goal (default 5 ayahs), streak counter, completion moment. No streak freeze in v1 | Viewing the goal number of distinct ayahs (each settled on screen ≥ 2 s) on one local day completes the day and adds 1 to the streak. A missed day resets it to 0 with no guilt copy. |
| F7 | **Quran progress:** % of the Quran covered | Equals distinct ayahs viewed ÷ 6,236, updates as soon as a card counts, and never decreases. |
| F8 | **Bookmarks** | A bookmarked ayah appears at the top of Saved; tapping it opens the feed at that ayah. |
| F9 | **Search:** reference (`2:255`, `٢:٢٥٥`), surah name (English, Arabic, transliteration), English keyword, Arabic keyword | `2:255` and `٢:٢٥٥` open Ayat al-Kursi. Keyword results equal the result set defined by the search spec (ARCHITECTURE §2.5) for fixed test queries. Search works offline with p95 < 1 s on a mid-range 2021 Android phone. |
| F10 | **Verse of the day + daily reminder:** curated 366-verse list; opt-in local notification at a chosen time | Every user sees the same verse on a given local date. The notification fires at the set time and opens that verse. |
| F11 | **iOS home-screen widget:** verse of the day | Shows the current day's verse and reference, refreshes daily, and opens the app on that verse. |
| F12 | **Share as image:** 3+ templates | The OS share sheet receives an image with the Arabic, the translation (if on), the reference, the app name and the footer "Text: Tanzil.net · Translation: Talal Itani, ClearQuran.com". |
| F13 | **Interface in English and Arabic** with full right-to-left layout | Every string exists in both languages; the Arabic strings are reviewed by a native speaker; an Arabic screen audit finds no element stuck left-to-right. |
| F14 | **Display & accessibility:** light/dark, separate Arabic and translation sizes, screen-reader labels | Arabic size changes independently of translation size. The core loop (open → swipe → save, plus play where audio ships) works with VoiceOver and TalkBack. |
| F15 | **Onboarding:** language, translation line, daily goal, reminder; ends with the soft paywall | With default choices, a new user reaches the first card in ≤ 6 screens and ≤ 8 taps, with a median ≤ 60 s in a five-person test. The paywall closes in one tap. |
| F16 | **Report a problem:** from any card (header menu) and any explanation | A report reaches the server with the ayah, category, app, content and explanation-corpus versions, without leaving the app. Reports arrive in a daily digest. A report on an explanation can block that explanation in one step. |

### 4.2 Premium (subscription, soft paywall)

| # | Feature | Acceptance criteria |
|---|---|---|
| P1 | **Explain this ayah:** a pre-written explanation in the interface language. It summarises Al-Mukhtasar (Tafsir Center for Quranic Studies, CC BY 4.0) for that ayah, is labelled AI-generated, shows the verbatim source passage one tap away, and lists related ayahs as references | (a) Every explanation served passed the validator: citations come only from that ayah's source passages; no Quranic word sequence of ≥ 4 tokens; no Quranic annotation marks.<br>(b) Coverage ≥ 98% of ayahs in each language; ayahs without a validated explanation show the source passage only.<br>(c) In a reviewed sample of 200 ayahs per language: zero fabricated citations, hadith or Quran quotations, zero rulings, and ≥ 95% judged faithful to the source.<br>(d) Every explanation shows the AI label and the source attribution. |
| P2 | **Guardrails:** no rulings, fatwas or sectarian verdicts in any explanation, and no free-text input to a language model in v1 | Every explanation flagged by the ruling or hadith detectors is reviewed by a person before release. The reviewed sample contains zero rulings. No screen sends user-typed text to a language model. |
| P3 | **Theme feeds:**<br>(a) curated preset themes, free;<br>(b) free-text theme search, premium, ranked by embeddings over our explanations and the tafsir, returning real ayah IDs only | Every preset ID is valid and the list is reviewer-approved. On the theme eval set (30 English, 20 Arabic), ≥ 80% of top-10 results are judged relevant; if not, only presets ship. |
| P4 | **Extra card themes & share templates** | Premium users can choose from ≥ 5 extra themes; free users see locked previews. |
| P5 | **Paywall & subscription:** monthly and yearly, free trial, store regional pricing, restore; no account | Purchase, trial, cancellation and restore work on iOS and Android test accounts. Premium unlocks immediately and survives reinstall via restore. |
| P6 | **Free taste:** 3 free explanations per calendar month (server-configured) | A free user can open exactly the configured number of explanations per month. Only explanations actually shown count. After that, Explain opens the paywall. |

### 4.3 Platform qualities

| # | Feature | Acceptance criteria |
|---|---|---|
| Q1 | **Offline core:** feed, translation, bookmarks, streaks, search, verse of the day work offline; explanations, theme search and audio need a connection | With the network off, the free loop works end to end, and online features show a clear "needs connection" state. |
| Q2 | **Minimal backend:** serves pre-written explanations; checks entitlement; counts the free taste; receives reports; serves config and the kill switch, theme presets and search, and audio URLs. No language model runs on any request | No API secret is in the app bundle. A non-premium install can't get explanations beyond its free taste. No runtime code path calls a language model. |
| Q3 | **Privacy:** no accounts, contacts or location; anonymous analytics and crash reports | Explain sends only an ayah ID and a language. Free-text theme search is disclosed and accepted before first use. The privacy policy and store labels list exactly the processors in the inventory. |
| Q4 | **About & attributions** | Every source in DATA.md §1 shows its exact required attribution: the Tanzil notice verbatim, the ClearQuran credit and licence, the Tafsir Center credit with the CC BY 4.0 link and a "changes made" note, the metadata licence, the font licences, and the audio credit. |
| Q5 | **Store and legal compliance** | Every explanation carries an AI-generated label (EU AI Act Art. 50). In-app reporting exists (F16; Google Play AI-content policy). Availability matches the launch storefront list. The Google Play closed test (12 testers, 14 days) is done, or an organisation account is used. EU trader status is declared. |

### 4.4 Cut order if the schedule slips

Defer in this order: **P4 card themes → F11 widget → F5 auto-advance → P3 free-text search (presets stay) → P3 presets.**

If written reciter clearance (DATA §5) hasn't arrived by release, F5 is cut entirely and the Listen button is hidden.

Never cut: F1, F6, F13, F16, P1, P2, P5, Q2, Q5.

## 5. Out of scope for v1

| Item | Earliest | Why not now |
|---|---|---|
| Follow-up AI questions, AI chat | v1.1+ (re-evaluate with data) | Free text is where ruling requests and prompt injection live; it needs a classifier, reviewed refusals and moderation. |
| Other interface languages (Urdu, Indonesian, Turkish, Bengali, French) | After the success metric clears | Each needs licensed translations, native reviewers and, in some markets, government certification. |
| IndoPak script | v1.1 | No confirmed licence for an IndoPak text and font (DATA §8; KFGQPC email pending). |
| More translations, switching translations | v1.1 | Saheeh International and The Clear Quran (Khattab) need permission; v1 ships one licensed translation. |
| Audio downloads, background/lock-screen audio, highlighting | Later | v1 audio is tap-to-play, conditional on clearance. |
| Accounts and cross-device sync | v1.1 | The subscription restores through the store account. |
| Hadith, prophets' stories | v1.1+ | Separate licensing and vetting. |
| Social features | v1.1+ | Needs accounts and moderation. |
| Mushaf page view, word-by-word | Later | Heavy rendering and data work. |
| Android home-screen widget | v1.1 | iOS first. |
| Prayer times, qibla | Not planned | A different product. |
| Hard paywall, in-app ads | Not planned | Reading the Quran stays free. |
| Advertising SDKs (Meta, TikTok) | Not planned for v1 | Measurement uses Apple Search Ads via RevenueCat. |
| Storefronts outside the launch list | Per country, after a legal check | DATA §7. |

## 6. Decisions on the former open questions

| # | Question | Decision | Ref |
|---|---|---|---|
| 1 | Commercial licensing | Every shipping source has a confirmed published licence (DATA §1). Audio ships only with written reciter clearance. | D-037–D-039, D-046 |
| 2 | Which tafsir, which languages | Al-Mukhtasar, Arabic and English editions (CC BY 4.0). Explanations are written in the interface language from the same-language edition. Fallback: Tafsir al-Jalalayn (public domain). | D-039 |
| 3 | AI evaluation owner | Role defined: one qualified reviewer who reads Arabic and English and is trained in tafsir. **The name is needed before release** (gate E5); building isn't blocked. | PLAN §3 |
| 4 | Translation inclusion policy | Sunni mainstream; no Ahmadiyya-derived texts; no translations with sectarian bracketed commentary. One translation in v1. Owner: Tayyib with the reviewer. | D-038 |
| 5 | Ads vs privacy | No advertising SDK. Apple Search Ads, attributed through RevenueCat's AdServices integration. | D-045 |
| 6 | Where the ads test runs | United Kingdom, iOS. | D-045 |
| 7 | Pricing | Default £3.99/month, £24.99/year, 7-day trial, store regional tiers. Confirm before Slice 8. | — |
| 8 | Free taste size | 3 explanations per calendar month. | D-048 |
| 9 | Streak details | Default goal 5; no freeze; the day is the device's local date at the moment of viewing. | D-052 |
| 10 | Reciters | Mishary Alafasy and Mahmoud Khalil Al-Husary (murattal), subject to written clearance. | D-046 |
| 11 | Verse-of-day curation | The reviewer (E5) curates the 366 IDs; a marked development list until then. | — |
| 12 | Screen readers and Arabic | The Quran text's accessible label is the reference plus translation. Recitation is offered; Quranic Arabic is never synthesised. | DESIGN §9 |
| 13 | End of the Quran | The feed stops at 114:6 and shows an end card with "Start again from Al-Fatihah". | D-057 |
| 14 | Swiping away during recitation | Stops the recitation. | D-057 |

**Still open (non-blocking, owner Tayyib):**
- the store name (must not collide with existing feed apps or use "Clear Quran", a registered mark);
- the reviewer's name (E5);
- the Arabic interface-string reviewer (E6).

## 7. Success metric

**Primary (go/no-go for scaling):** in the UK Apple Search Ads test (iOS), **30-day net revenue per paid install ≥ cost per install**.
- **Pilot:** a £200 pilot week measures the cost per install. The budget is then set for ≥ 500 attributed installs, with 1,000 as the target.
- **Net revenue:** RevenueCat revenue after store fees and refunds. Runtime AI cost is close to zero, because explanations are pre-written; the one-off generation cost is reported separately.
- **Attribution:** Apple's AdServices framework via RevenueCat. No advertising SDK.
- **Confidence that it can be hit:** low. Faith subscription benchmarks are mostly US Christian apps.

**Guardrails** (tracked, not targets):
- Day-7 retention of free users.
- Install → trial and trial → paid conversion rates.
- **Zero confirmed Quran text errors and zero confirmed fabricated content in explanations.** Either one triggers a hotfix or a block within a day (kill switch, blocklist, content hotfix drill).
- Store rating ≥ 4.5; crash-free sessions ≥ 99.5%, measured over ≥ 1,000 sessions.
