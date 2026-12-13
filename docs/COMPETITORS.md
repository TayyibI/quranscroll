# COMPETITORS.md — Competitive check on PRODUCT.md v1

*Researched 2026-12-08 from store listings, vendor pages and review aggregators. US App Store prices unless noted. Store listings show a list of in-app products without labelling every one, so where the period is unclear it says so.*

## Verdict

**v1 as specced is a clone.** Every free-tier feature (F1–F15) already ships in at least one app, and the feed format itself has 5+ direct copies launched in 2025–26. The three differentiators claimed in PRODUCT.md §1 are each already shipped by someone, just not all in one app:

| §1 claim | Already shipped by |
|---|---|
| Polished ayah feed in the user's language, multi-language UI | Wird: Scroll The Quran (9 UI languages, RTL for Arabic and Urdu, offline, free reading) |
| Trustworthy, cited, tafsir-grounded AI | quran.ai (Quran Foundation): cited answers from al-Tabari, Ibn Kathir, Ibn Ashur; Tadabi (per-verse AI tafsir); Ayah: Quran Scroll ("Understand this ayah") |
| Theme search returning real verses | Quran Foundation's quran-mcp (semantic search over verified text); Quran.com "AI-powered search" |

Confidence: **high** that the free tier is undifferentiated; **moderate** that the premium tier is only weakly differentiated. The one slice I found nobody occupying: a short, cited, single-tafsir explanation **inside the feed, in a non-English language**. That slice is exactly what DATA.md says is blocked on tafsir permission.

The feed apps are all tiny (Wird: 10+ Android installs; Ayah: Quran Scroll: 10 ratings). Nobody has won the format yet. So the contest is acquisition cost and execution, not features.

## The five named incumbents

| App | Does well | Users complain about | Price |
|---|---|---|---|
| **Quran.com** (Quran Foundation, non-profit) | Free, no ads. Web has streaks/goals, notifications, Media Maker (share images/videos), Study Mode, AI-powered search. iOS mushaf app 4.86★ / 33.7K reviews | Mobile apps lag the website (Android "feels outdated" on the feedback board); iOS users asking for streaks and reminders in the app | Free (donations) |
| **Ayah** (Abdullah Bajaber; Apple platforms) | Fast, clean, no ads; verse-by-verse highlighting; many tafsirs (Sa'di etc.), The Clear Quran, i'rab. 4.8★ / ~111K ratings | Mostly feature requests: more tafsirs, word-by-word, other riwayat, Apple Watch, offline reciters | Free + "Ayah Membership" $1.99 and $12.99 (periods not labelled) |
| **Muslim Pro** (Bitsmedia) | Scale (claims 160M+ users), 16 UI languages, daily verse, khatam tracker, AiDeen AI bot | Ads beside verses and around adhan; 2020 location-data-broker scandal still cited; constant upsell; bloat. Trustpilot 2.2/5 | US list shows $3.99 and $12.99/mo, $29.99–$49.99/yr; reported $12.99/mo or $34.99/yr |
| **Tarteel** | AI recitation follow-along and mistake detection; free tier has 152 translations, 45 tafsirs, streaks | Price; trial converting to paid; recognition errors with accents/noise; battery/mic issues | $12.99/mo or $99/yr (older tier); $19.99/mo or $239.99/yr |
| **Quran Majeed** (Pakdata) | Complete all-in-one; IndoPak 17-line view; Apple Watch; responsive support; lifetime option. Play 4.7★ / 1.09M reviews | Aggressive non-skippable ads; reciters/tafsir sold as packs; offline audio failures; no sync | Free with ads; $0.99–$1.99/mo, $29.99/yr, $49.99 lifetime |

Cross-category complaint pattern: ads in a religious app, privacy, paywalled basics, aggressive upsell, surprise renewals. Streak apps (Quranly) get complaints that one sick day resets the streak.

## The real competitive set (feed format + AI)

| App | What it is | Price |
|---|---|---|
| Wird: Scroll The Quran Daily (Android, Nov 2026) | Full-screen one-ayah vertical feed, 9 UI languages, offline, widget; Plus adds English Ibn Kathir tafsir, Alafasy audio, search, notes | $39.99/yr or $1.99/wk, 3-day trial |
| Ayah: Quran Scroll (iOS, Nov 2026) | Swipe feed with recitation highlighting, daily ayah goal, streaks, "Understand this ayah", Screen Time app-pausing until goal done; English only | $4.99/mo, $29.99/yr |
| Aylen | "QLoop" ayah feed + "Zikra AI" answers; English only | $9.99/mo, $2.99/wk |
| Ayah Scroll | 100+ curated verses, AI Sheikh chat, streaks, widgets | IAP |
| Tadabi | Ask AI about any verse; answers guided by classical tafsir | IAP |
| quran.ai (Quran Foundation) | Cited multi-tafsir explanations inside ChatGPT/Claude or a web reader | Not stated |

**Name collision:** "Ayah", "Ayah: Quran Scroll", "Ayah Scroll", "Scroll the Quran", "QuranScroll", "Wird: Scroll The Quran". The working title "Quran Scroll" is unusable for store search.

**Price band** for a non-specialist Quran app: ~$30–40/yr. Only Tarteel charges more, because it does something nobody else does, and it still draws price complaints.

## Smallest v1 worth installing

**"The ayah feed that explains itself"**, English + French.

- Free: F1 (Uthmani only), F2 (absorbs `2:255` reference jump), F4 (one bundled translation per language, no download manager), F6+F7 merged with excused days, F8, F10, F12, F14 basics, F15, Q1–Q4.
- Premium: P1+P2 Explain (small daily free allowance), P3 recast as preset theme feeds (a few free, free-text premium), P5.
- Conditional: F5 tap-to-play with one reciter only if Quran Foundation confirms the licence in writing before build; otherwise first item of v1.1.
- Deferred: F3 IndoPak, F9 keyword search, F11 widget, P4, 5 of 7 languages.
- Why French: Al-Mukhtasar has a native French edition (no cross-language AI needed), France/Belgium are high-spending EU markets, and the English-only feed apps don't serve it. Urdu waits because it needs cross-language AI and has the translation-acceptability problem (DATA.md §3.2).

## Sources

- Tarteel: https://apps.apple.com/us/app/-/id1391009396 · https://support.tarteel.ai/en/articles/12414387-what-s-tarteel-premium
- Muslim Pro: https://apps.apple.com/us/app/muslim-pro-quran-prayer-times/id388389451 · https://islamtics.com/?p=21176 · https://www.middleeasteye.net/news/us-military-data-muslim-pro-app-denounced
- Quran Majeed: https://apps.apple.com/app/apple-store/id365557665 · https://unitq.com/unitq-scorecards/quranmajeedramadan · https://chrome-stats.com/d/id365557665
- Ayah: https://apps.apple.com/us/app/ayah-quran-app/id706037876
- Quran.com: https://quran.com/product-updates · https://bitrise.io/resources/tools/app-navigator/apps/ios/com.quran.ios · https://feedback.quran.com/mobile-app/p/bring-the-web-interface-and-features-of-qurancom-to-the-mobile-app · https://feedback.quran.com/mobile-app/p/tracking-a-series-of-days-for-an-ios-app
- quran.ai / quran-mcp: https://quran.ai · https://github.com/quran/quran-mcp
- Complaint patterns: https://unstar.app/blog/muslim-pro-quran-majeed-athan-pillars-tarteel-quran-prayer-apps-ranked-2026
- Feed apps: https://play.google.com/store/apps/details?id=com.getstq.app · https://apps.apple.com/app/id6827782255 · https://apps.apple.com/vu/app/id6771066334 · https://apps.apple.com/us/app/-/id6745151266 · https://apps.apple.com/app/id6770156328
- Streak complaint: https://apps.apple.com/cz/app/quranly/id1559233786
