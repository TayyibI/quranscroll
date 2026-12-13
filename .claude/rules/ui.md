---
paths: ["app/**", "src/components/**"]
---

# UI rules (DESIGN.md §2–§9; PLAN §1 standing ACs)

## Design tokens
- Every colour, font size, line height, spacing, radius and touch-target value comes from
  `src/theme` (the DESIGN §2/§3/§5 tokens). If a value you need has no token, add it to
  `src/theme` for light **and** dark with its contrast checked — don't inline it.
- No hard-coded colours: no hex, `rgb()`, `rgba()`, `hsl()` or named colours (`'white'`,
  `'black'`) in `app/` or `src/components/`. Read colours from the active theme so light/dark work.
- `gold` is never text in light mode (3.3:1); use `goldText`. No shadows, gradients or glass.
- Text pairs ≥ 4.5:1, non-text UI ≥ 3:1 (enforced by `theme.contrast.test.ts`).
- Spacing is on the 4pt grid; touch targets ≥ 44 × 44 (rail buttons 48, Listen 54).
- Fonts: Amiri Quran only inside `<QuranText>`; Figtree for Latin UI; Noto Sans Arabic for the
  Arabic interface and tafsir; Amiri for surah names.

## Accessibility (required, not optional)
- Every interactive element has `accessibilityRole` and a localised `accessibilityLabel`;
  toggles also set `accessibilityState` (e.g. Save → `selected`/pressed).
- Icon-only buttons are never unlabelled. Decorative elements are hidden from screen readers.
- `<QuranText>`'s label is the reference plus the translation (if on), or the reference alone;
  no synthesised speech of Quranic Arabic. Ayah markers read "Ayah 153" (localised).
- The pager is an adjustable element with next/previous actions announcing the reference.
- UI text follows the OS font scale up to ×1.6 without clipping.

## Text and direction
- Quran text only through `<QuranText>` from the content DB; never hand-typed Arabic.
  Placeholder Arabic is sample text that says so (DESIGN §4.6).
- All user-visible strings go through i18next (English + Arabic + pseudo-locale). Arabic UI
  copy has no harakat (the diacritics guard rejects it).
- `start`/`end` only; `left`/`right` only in `QuranText`, `TranslationText`, `TafsirPassage`.
  References go through `<AyahRef>` (bidi-isolated, digits follow the interface language).

## Before calling UI work done
- Light and dark, RTL under the pseudo-locale (real Arabic from Slice 7), offline behaviour.
- Arabic rendering checked on **both** iOS and Android.
- `smoke.yaml` and `smoke-rtl.yaml` pass on sim and emu.
