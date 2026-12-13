# Slice 2 pre-flight: Amiri Quran font-level rendering check

*2026-12-13. **This is not the Slice 2 spike.** It contains no device screenshots and no Quranic text. It does not satisfy Slice 2 AC 7 or AC 8. See D-060 and D-061.*

## Why this exists

The requested spike needed four things this cloud session didn't have:
- a content DB, because Slices 1a and 1b aren't built and the Tanzil files haven't been downloaded;
- macOS for the iOS Simulator;
- KVM and dl.google.com for the Android emulator;
- a usable attached computer.

Details and options are in D-060. Two things could be checked without a device:
- the font's own metrics;
- HarfBuzz shaping of mark stacks. Android also shapes with HarfBuzz.

## Inputs

- **Font:** `AmiriQuran-Regular.ttf` v1.003, from google/fonts `ofl/amiriquran`. Upstream is aliftype/amiri release 1.003.
  - SHA-256 `e2a47644762d16bdfb6d33e0d8db8c6ff30beae84150ef5a705316bbd829455c`.
  - Not committed. Slice 2 embeds it and records the checksum in `CHECKSUMS`.
- **Test strings:** built from code points in `scripts/spike/*`.
  - They are base letters (isolated, initial, medial and final forms) combined with vowels, shadda, sukun, dagger alef, maddah, hamza, small high and low marks, and the waqf marks U+06D6–U+06DC.
  - 24,800 shaped combinations in total. **They are synthetic and not Quranic text.**

## Font metrics (units per em = 1000)

| Metric | Value |
|---|---|
| hhea ascent / descent / lineGap | 1815 / −634 / 0 |
| OS/2 typo, `USE_TYPO_METRICS` set | 1815 / −634 / 0 |
| OS/2 win ascent / descent | 1864 / 910 |
| head yMax / yMin | 1864 / −835 |
| **Natural line height** | **2.449 em** |

## Ink extents of shaped stacks (em, relative to the baseline)

| Case | Highest ink | Lowest ink |
|---|---|---|
| One vowel | 1.319 (max) | −0.856 (kasratan under isolated or final jeem) |
| Shadda + vowel | 1.446 (alef wasla + shadda + dammatan) | — |
| Any waqf mark | **1.737 (median), 1.814 (max)**. Amiri draws waqf marks at a fixed high position, level with its own ascent of 1.815 | — |
| Kasra under common final letters (meem, noon, lam, qaf, seen, ain, hah, ra, waw) | — | −0.47 to −0.55 |
| Kasra under final yeh | — | −0.635 |
| Kasra + small low meem (iqlab) | — | −0.915 |

## Line box at DESIGN v1.1's 2.1×

Since RN 0.78, Android centres glyphs in the line box (DESIGN §4.2). CSS half-leading uses the same model. On a 2.1 em line, the box spans **1.640 em above and 0.460 em below the baseline**. The font wants 1.815 above and 0.634 below.

| Problem | Ink | Box | Padding (0.15) | Uncovered |
|---|---|---|---|---|
| Waqf mark on the first line (top) | 1.814 | 1.640 | 0.15 | **0.024 em clipped** |
| Kasra under final yeh on the last line (bottom) | 0.635 | 0.460 | 0.15 | 0.025 em clipped |
| Kasratan under jeem on the last line (bottom) | 0.856 | 0.460 | 0.15 | **0.246 em clipped** (≈ 8 px at 32, 12 px at 48) |

**Between lines:** at 2.1 em pitch, a waqf mark rises 1.74–1.81 em and a kasra under a final letter of the line above hangs 0.49–0.64 em. Together that is 2.23–2.45 em. The two can collide wherever they line up horizontally. At 2.45 em this can happen only with the deepest descender + kasratan cases.

## Pixel check

The proxy render is `scripts/spike/proxy_render.js`: Chromium, card width 346 px, deviceScaleFactor 2.

For each cell, the script counts ink pixels that differ between `overflow: visible` and `overflow: hidden` on the text box:

| Config | 24 L/D | 32 L/D | 48 L/D |
|---|---|---|---|
| A: DESIGN v1.1 (LH 2.1×, padding 0.15× top and bottom) | 200 / 214 | 151 / 154 | 245 / 252 |
| B: LH 2.1×, padding 0.20× top / 0.40× bottom | 3 / 3 | 0 / 0 | 40 / 41 |
| C: LH 2.45×, padding 0.10× top / 0.25× bottom | 0 / 0 | 0 / 0 | 40 / 41 |

**The 40 px left at 48 in B and C is horizontal, not vertical.** Beh + final jeem starts the line on the right edge, and its tail reaches 0.105 em (≈ 5 px at 48) past the box.

Measured over 4,356 two-letter pairs × 4 mark options:
- 10.8% overhang the right edge, max 0.105 em;
- 13.2% overhang the left edge, max 0.129 em.

## Marks: broken, overlapping, misplaced?

**None found at font level.** These checks found no defects:
- vowels, shadda + vowel, and dagger alef / maddah / hamza / small marks alone: 0 mark-to-mark overlaps of their bounding boxes;
- waqf combinations: 0.2–1.3% of cases had overlapping bounding boxes. I rendered them at 64 px and the ink doesn't touch (`flagged` combos in the session record);
- dagger alef + maddah overlap by design;
- kasra + small low meem sit side by side, the Madani iqlab form.

**This says nothing about iOS.** iOS shapes with CoreText, not HarfBuzz. It also says nothing about real ayahs: only the Tanzil text can show which combinations actually occur.

## Files

- `A-design.png`, `B-2.1-asym.png`, `C-natural.png`: each shows 24, 32 and 48 px in light and dark. The dashed box marks the text bounds.
- `side-by-side.png`: A | B | C.
