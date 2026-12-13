---
paths: ["src/data/**", "scripts/**"]
---

# Quran data rules (DATA.md §0–§3, §10; ARCHITECTURE §2)

## Verbatim rule
- Quran text is only ever loaded from a verified source file, imported unmodified, with a
  recorded SHA-256. Nobody, including any AI, types, normalises, "fixes" or re-encodes it.
- The import parses **without transforming Arabic bytes**: no Unicode normalisation (NFC/NFKC),
  no trimming inside lines, no tatweel/hamza/alif folding, no mark reordering, no re-encoding.
- Normalised Arabic for search comes from the second verified file (Tanzil Simple Clean),
  never from code that transforms Uthmani. Only the **user's query** is normalised at runtime.
- After writing, read every Arabic row back and byte-compare with its source line; abort on
  any difference. The independent round-trip test re-reads ≥ 3 ayahs per surah from the
  source files, not from the DB.
- ClearQuran (CC BY-ND 4.0): split into exactly 6,236 rows, each an **exact substring** of the
  source. Reformatting into rows is allowed; changing wording is not. Fail on any missing,
  duplicated or unmapped ayah, or any footnote marker. The translation never goes to a model.
- Data access returns Quran text as the opaque `QuranText` type. Key everything by `ayah_id`.
- Fixtures and tests use `\u` escapes for Quranic code points (U+064B–U+065F, U+0670,
  U+06D6–U+06ED); never paste Arabic Quran text into a test.
- Source files in `data-sources/` are downloaded by a human, never by an agent. If one is
  missing or fails its checksum, stop and say so; do not fetch, recreate or patch it.

## Checksum check
- `data-sources/CHECKSUMS` holds, per input: SHA-256, URL, download date, download options
  (Tanzil: pause marks, sajdah sign, rub-el-hizb sign, tatweel), licence-archive path.
- Step 1 of the import hashes every input and compares with `CHECKSUMS`. Any mismatch exits
  non-zero and names the file. Never "fix" a mismatch by editing `CHECKSUMS` — a human
  re-downloads and re-archives the licence.
- Step 2 checks the licence header of every Tanzil file (text and `quran-data.xml`) against the
  recorded one; a change exits non-zero.
- The Quran font (Amiri Quran) SHA-256 is also in `CHECKSUMS`.
- Generated DBs are committed. CI regenerates them with the pinned `better-sqlite3` and compares
  the **canonical logical dump** (schema + rows sorted by key), not file bytes.
- Runtime: on launch compare `meta.content_version` and the ayah count (6,236) with compiled
  constants; on mismatch show the content-error screen.

## Attribution (DATA §10 — final wording; do not paraphrase)
- `meta.tanzil_notice` = the Tanzil notice **verbatim, copied from the downloaded file**, byte
  for byte. About screen shows it with a link to tanzil.net. Share images: "Text: Tanzil.net".
- Every `sources` row needs attribution, licence URL and archived-licence path, or the import
  fails.
- Metadata: "Quran metadata: Tanzil Project (tanzil.net), CC BY 3.0."
- Translation: "Translation by Talal Itani, ClearQuran.com" (linked to https://clearquran.com),
  "CC BY-ND 4.0" (linked). Card footer and share images: "Translation: Talal Itani, ClearQuran.com".
  Never use "Clear Quran" as a product name (registered mark of another translation).
- Tafsir/explanations: "Source: Al-Mukhtasar fi Tafsir al-Qur'an al-Karim — Tafsir Center for
  Quranic Studies (tafsir.net), CC BY 4.0 (linked). Explanations in this app are AI-generated
  summaries of this source; changes were made. The Tafsir Center does not endorse this app."
  Use only Al-Mukhtasar from the dataset, never the other tafsirs it lists.
- Audio: "Recitation: <reciter>. Audio via Quran Foundation."
- Fonts: full OFL-1.1 text per family on the Licences screen.
