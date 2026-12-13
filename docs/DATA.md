# DATA.md — Content sources and licensing (Quran Scroll App v1)

*Status: **v2**, 2026-12-13, supersedes v1 (2026-12-08) · Owner: Tayyib · Input: PRODUCT.md v2. The v1 research on sources not chosen is summarised in §8.*

---

## 0. Rules

- **Hard rule (whole project):** Quran text is only ever loaded from a verified source file, imported unmodified, with a recorded SHA-256. Nobody, including any AI, types, normalises, "fixes" or re-encodes Quranic text.
  - Where a normalised form is needed (search), it comes from a second verified source file (Tanzil Simple Clean), never from code that transforms the first.
  - **One narrow exception:** the explanation pipeline may normalise *model output* in memory to detect Quranic phrases (ARCHITECTURE §3.4). That output is never displayed in normalised form, and no source file is ever transformed.
- **"Confirmed licence" means:**
  - the rights holder's own published licence, or public-domain status, read on a primary page;
  - saved into `docs/licences/` (page PDF + date + SHA-256 of the downloaded file) at the moment of download.
  - Creative Commons licences can't be revoked for a copy already received under them, so that archive is the evidence.
- **Copyright, not trademark.** The Quran's Arabic text is not copyrighted. Digital *editions* (Tanzil) carry terms of use, and modern *translations and tafsirs* are copyrighted works of living people and institutions. "Many apps do it" is not a licence: most apps copy Tanzil translation files that are marked non-commercial.

## 1. v1 content stack — every source has a confirmed licence

| # | Content | Source (exact file) | Licence | Evidence (primary page, read 2026-12-13) | Commercial | Modification | Attribution | Delivery |
|---|---|---|---|---|---|---|---|---|
| 1 | Arabic display text | **Tanzil Uthmani** (Hafs), tanzil.net/download; options chosen recorded in `CHECKSUMS` | Tanzil terms: "Creative Commons Attribution 3.0" header plus a verbatim-only condition | tanzil.net/docs/text_license | Allowed: "can be used in any website or application"; commercial use isn't restricted | **Forbidden** (verbatim only) | Indicate the source, link to tanzil.net, and keep the notice in all copies and in files derived from the text | Bundled (content DB) |
| 2 | Arabic search text | **Tanzil Simple Clean** | Same as #1 | Same | Same | Forbidden | Same | Bundled (search table, never displayed) |
| 3 | Surah and juz metadata (names in Arabic, English and transliteration; ayah counts; juz starts; Meccan/Medinan) | **Tanzil `quran-data.xml`** | CC BY 3.0, per the file's own header (confirm at download; the import records the header) | File header. These are also facts, which aren't copyrightable | Yes | Allowed (CC BY) | Credit Tanzil | Bundled |
| 4 | English translation | **ClearQuran by Talal Itani, "Allah Edition"**, plain-text download from clearquran.com/download | **CC BY-ND 4.0** | clearquran.com/download: the page applies the licence to commercial use too, says to disregard older readmes that mention CC BY-NC-ND, and separately permits reformatting and conversion as long as the wording is unchanged | **Yes** | **No changes to wording.** Reformatting into per-ayah rows is explicitly allowed | "Translation by Talal Itani, ClearQuran.com", with ClearQuran.com linked to https://clearquran.com; one mention in a sensible place is enough. We also show it on the card footer and share images | Bundled (translation DB) |
| 5 | Tafsir (source for Explain) | **Al-Mukhtasar fi Tafsir al-Qur'an al-Karim**, Arabic and English editions, from the dataset `tafsircenter/tafsir-mcp-data` (Hugging Face), published by the Tafsir Center for Quranic Studies (tafsir.net); pinned dataset revision | **CC BY 4.0** | Dataset card. The Center serves the same data from its own domain (mcp.tafsir.net). The card says content is "sourced from and reviewed by" the Center | **Yes** | **Allowed** ("adapt"); changes must be indicated | "Tafsir Center for Quranic Studies (https://tafsir.net)", a link to the licence, and a note that the explanation is an AI-generated summary (changes made). Never imply endorsement | Server only (D1) |
| 6 | Quran font | **Amiri Quran** | OFL-1.1 | github.com/alif-type/amiri (licence verified in DATA v1 via Adobe's copy) | Yes | Allowed under Reserved Font Name rules | OFL text on the Licences screen | Bundled |
| 7 | UI fonts | Figtree, Noto Sans Arabic, Amiri (surah names) | OFL-1.1 | Fontsource / Google Fonts | Yes | Allowed | OFL text | Bundled |
| 8 | Recitation audio | **Quran Foundation API**, per-ayah files, 1–2 reciters | QF Developer Terms: paid apps and subscriptions explicitly allowed; QF notes that rights vary per recitation | api-docs.quran.foundation/legal/developer-terms | Yes, for QF content | n/a | "Recitation: <reciter>. Audio via Quran Foundation." | Streamed from QF's CDN. **Conditional:** ships only for reciters QF confirms in writing (gate E4) |
| 9 | Verse-of-day list, theme presets | Our own curation (ayah IDs only) | Ours | — | — | — | — | Bundled / backend |
| 10 | Explanations | Generated by us from #5 | Ours (adapted material from a CC BY 4.0 source) | — | Yes | — | Must carry #5's attribution and the changes notice | Server only |

**From the Al-Mukhtasar dataset we use only Al-Mukhtasar**, the Center's own work. The same dataset also lists al-Tafsir al-Muyassar (a King Fahd Complex work) and classical tafsirs. We don't rely on the Center's grant for works it didn't author.

**Residual risk, stated:**
- The Al-Mukhtasar licence is published on the Center's Hugging Face account and served from its domain, but not on a tafsir.net licence page. A courtesy email to cloud@tafsir.net (§9) asks for confirmation. It's not blocking: a CC licence is a public grant, and our archived copy is the evidence.
- ClearQuran's older files said NC-ND. We use only files downloaded under the current CC BY-ND 4.0 page, archived at download.

## 2. Arabic text

- **Files:** Tanzil Uthmani and Tanzil Simple Clean, downloaded by a human from tanzil.net/download. Record the options (pause marks, sajdah sign, rub-el-hizb sign, tatweel) next to each checksum, because they change the bytes.
- **The notice:** Tanzil's notice must be kept in all copies and reproduced in derived files.
  - The import stores the notice **verbatim, copied from the downloaded file**, in the content DB's `meta` table.
  - The About screen shows it with a link to tanzil.net.
  - Share images carry "Text: Tanzil.net".
- **Ayah numbers:** Tanzil's text contains no ayah numbers. The import still detects and records the flag (D-030), and `<AyahMarker>` is drawn as a separate element.
- **Search:** Tanzil Simple Clean is stored in a search-only table that is never rendered. Hits resolve to ayah IDs.
- **Import tests:** 114 surahs; 6,236 ayahs; per-surah counts match the metadata; every row byte-compared with its source line.

## 3. English translation (ClearQuran)

- **Edition:** "Allah Edition" (uses "Allah"; the "God Edition" is otherwise identical).
- **Download:** the plain-text zip from clearquran.com/download. Archive the download page (PDF) and the zip's SHA-256 in `docs/licences/clearquran/`.
- **Mapping:** the import parses the text into 6,236 per-ayah rows.
  - Each row must be an **exact substring** of the source file.
  - The import fails if any ayah is missing, duplicated or unmapped.
  - Reformatting is permitted by the licensor; changing wording is not.
- **Footnotes:** the translator states the translation has none. The import asserts there are no footnote markers.
- **No-derivatives consequences:**
  - The AI never receives the translation text (the pipeline asserts this).
  - Nothing paraphrases or re-translates it.
  - Theme-search embeddings use our explanations and the tafsir, not the translation.
- **Name collision:** "THE CLEAR QURAN®" is a registered mark of Al-Furqaan Foundation, for Dr Mustafa Khattab's translation. Never use "Clear Quran" in the app name, store listing or marketing; use the credit line only.
- **Quality and acceptance:**
  - Modern, plain English with no sectarian commentary.
  - The translator is an engineer, not a classical scholar (confidence moderate that this matters to users). The reviewer (E5) spot-checks 50 ayahs before release.
  - **Upgrades for v1.1, by permission:** Saheeh International (Al-Muntada Al-Islami, London office) and The Clear Quran (Al-Furqaan Foundation).
  - **Emergency fallback:** Pickthall (1930), public domain in the US, UK and EU, but archaic English.

## 4. Tafsir (Al-Mukhtasar) for Explain

- **Download:** the dataset at a pinned revision (the commit hash is recorded in `CHECKSUMS`). Archive the dataset card and licence in `docs/licences/tafsircenter/`.
- **Import:** extract only the Al-Mukhtasar Arabic and English tables into the backend corpus as `(edition_language, passage_id, ayah_from, ayah_to, text, dataset_revision)`.
  - Al-Mukhtasar sometimes explains a group of ayahs in one passage; a passage maps to every ayah in its range.
  - Every ayah 1–6,236 must map to ≥ 1 passage in each language; exceptions are listed in the import report.
- **Display rule** (DESIGN §4.8, D-043):
  - Passages appear **verbatim** in a labelled "Source" block via `<TafsirPassage>`, never through `<QuranText>`, and never styled as an ayah.
  - Arabic passages quote Quranic words inside the tafsir. They're shown as part of the tafsir text exactly as the licensed source has them. This is the only Quran-adjacent text displayed from outside the content DB.
- **Attribution on every explanation:** "Source: Al-Mukhtasar fi Tafsir al-Qur'an al-Karim — Tafsir Center for Quranic Studies (tafsir.net), CC BY 4.0. This explanation is an AI-generated summary of the source; changes were made."
- **Sectarian position:** mainstream Sunni, written by a committee in Riyadh. Acceptable for the English- and Arabic-reading Sunni majority in the launch markets (confidence moderate); stated on the About screen.
- **Fallback if the licence is ever withdrawn for future versions:** our archived copy stays licensed. For new material, use **Tafsir al-Jalalayn** (al-Mahalli and al-Suyuti, 1459/1505; the work is in the public domain). Take the base text only, without modern editors' notes, from a plain digital transcription.

## 5. Recitation audio

- **Route:** Quran Foundation API via our backend (the OAuth2 `client_secret` stays on the server). The app streams from QF's CDN.
- **QF terms that apply:**
  - paid apps are allowed;
  - QF content mustn't be cached for more than a week, and audio URLs count as content;
  - end-user downloads are allowed only if user-initiated, but v1 has no downloads;
  - QF credit plus the reciter's name is required;
  - QF may revoke credentials immediately.
- **Clearance:** QF notes that rights vary per recitation. **Audio ships only for reciters QF confirms in writing for a subscription app (gate E4).** Without clearance, F5 is cut and the Listen button is hidden.
- **Controls:**
  - a per-reciter remote switch in `/v1/config` can disable any reciter without an app release;
  - the audio service is provider-agnostic, so a second source can be added later.
- **Privacy:** streaming from QF's CDN exposes the user's IP address to Quran Foundation. It's listed in the processor inventory and the privacy policy.
- **Reciters (default):** Mishary Alafasy and Mahmoud Khalil Al-Husary (murattal), pending E4.
- **Size:** per-ayah audio for one reciter is about 0.5–1.3 GB (estimate), so it's never bundled. Auto-cache is LRU, ~200 MB, with each file evicted after 7 days.

## 6. Fonts

- **Quran:** Amiri Quran with the Tanzil Uthmani text. The rendering spike (PLAN Slice 2) and a native-reader sign-off confirm the pairing.
  - If sign-off fails, try Scheherazade New (OFL).
  - KFGQPC Uthmanic Hafs remains an optional upgrade only if KFGQPC confirms its terms (§9).
- **UI:** Figtree (Latin), Noto Sans Arabic (Arabic interface), Amiri (surah names in Arabic script). All OFL-1.1. The licence texts go on the Licences screen.

## 7. Where the app may be distributed

Several countries regulate digital Quran text:
- **Indonesia:** a ministry regulation (PMA 44/2016) covers digital mushaf. Anything circulated needs an LPMQ tashih certificate; sanctions include withdrawal and a circulation ban.
- **Malaysia:** the Home Ministry requires its certification for Quran publishing, apps included.
- **Pakistan:** a Lahore High Court order conditions showing the Quran online on Quran Board certification.

**Launch storefronts:** United Kingdom, Ireland, United States, Canada, Australia, New Zealand, the EU/EEA, Switzerland.

**Rules:**
- Indonesia, Malaysia and Pakistan are excluded until certified.
- Gulf states and every other storefront stay off until a per-country legal check is done and logged in DECISIONS.md.
- Availability is set in App Store Connect and Play Console. Release gate R10 checks it against this list.

## 8. Sources researched and not chosen (from DATA v1)

| Source | Why not in v1 |
|---|---|
| QuranEnc translations (Saheeh/Noor, Junagarhi, etc.) | Commercial use not addressed; footnote "deletion" question; a duty to follow each new version; a Saudi-leaning editorial selection |
| KFGQPC Hafs text + font, Hafs Nastaleeq | Terms for the text files couldn't be read on a primary page. Optional upgrade; needed for IndoPak in v1.1 |
| Saheeh International | All rights reserved (Abul-Qasim Publishing House / Al-Muntada Al-Islami); permission required. v1.1 upgrade |
| The Clear Quran (Mustafa Khattab) | Exclusive licence held by Al-Furqaan Foundation; licence by negotiation. v1.1 upgrade |
| Pickthall (1930), Yusuf Ali (1934) | Public domain (Pickthall: US, UK and EU; Yusuf Ali: UK and EU). Archaic English. Pickthall is the emergency fallback |
| Tanzil translations | Non-commercial only |
| Quran Foundation text and translations | One-week cache cap; no prepackaged database (fails offline) |
| IndoPak texts (Digital Khatt / QUL, marwan/indopak) | Text licence "not yet confirmed" or "do not sell" |
| EveryAyah audio | No terms at all |
| Islamic Network audio | Personal and educational use only |

## 9. Emails

| # | To | Ask | Blocks |
|---|---|---|---|
| 1 | **Quran Foundation** (Developer Console) | Written confirmation that the per-ayah audio of Mishary Alafasy and Mahmoud Khalil Al-Husary is cleared for a subscription app. Also: that caching per-reciter URL templates for ≤ 7 days is within the terms | **Release of F5 only** (E4) |
| 2 | Tafsir Center (cloud@tafsir.net) | Courtesy confirmation that the CC BY 4.0 grant on `tafsir-mcp-data` covers Al-Mukhtasar (Arabic and English) in a paid app with AI summaries; preferred attribution wording | Nothing (the public licence already applies) |
| 3 | KFGQPC | Usage rights for the Hafs and Hafs Nastaleeq text and fonts in a paid app | Nothing in v1; IndoPak in v1.1 |
| 4 | Al-Muntada Al-Islami (Saheeh International) | Licence for the Saheeh International translation in a paid app | Nothing in v1; v1.1 translation upgrade |

Keep every reply in `docs/licences/`.

## 10. Attribution text (About screen and Licences screen; final)

- **Quran text:** the Tanzil notice, verbatim from the downloaded file, plus a link to tanzil.net.
- **Metadata:** "Quran metadata: Tanzil Project (tanzil.net), CC BY 3.0."
- **Translation:** "Translation by Talal Itani, ClearQuran.com" (linked), "CC BY-ND 4.0" (linked). Card footer and share images: "Translation: Talal Itani, ClearQuran.com".
- **Tafsir and explanations:** "Source: Al-Mukhtasar fi Tafsir al-Qur'an al-Karim — Tafsir Center for Quranic Studies (tafsir.net), CC BY 4.0 (linked). Explanations in this app are AI-generated summaries of this source; changes were made. The Tafsir Center does not endorse this app."
- **Audio:** "Recitation: <reciter>. Audio via Quran Foundation."
- **Fonts:** the full OFL-1.1 text for each font family.

## 11. Sizes (estimates; the import report measures them)

| Item | Raw |
|---|---|
| Uthmani text | ~1.3 MB |
| Simple Clean search text + FTS | ~1.5 MB |
| ClearQuran + FTS | ~1.8 MB |
| Metadata | < 0.1 MB |
| Quran font (Amiri Quran) | ~0.5 MB |
| **Bundled content total** | **~5–6 MB** |

The tafsir corpus and explanations (~10–20 MB in two languages) live only on the server.
