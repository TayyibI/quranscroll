# DESIGN.md — Quran Scroll App v1

*Status: **v1.1**, 2026-12-13 (v1 was 2026-12-08) · Owner: Tayyib · Inputs: PRODUCT.md v2, DATA.md v2, ARCHITECTURE.md v2, DECISIONS.md*
*Mockups: [Quran Scroll — design canvas](https://claude.ai/artifact/B3Vz2PRVirrNrcqbRMe8WD), page "Screens · B layout, A colour" (light and dark). Page "Directions A vs B" keeps the rejected exploration.*

**v1.1 changes:**
- **Quran font:** Amiri Quran is the v1 Quran font (Tanzil text). KFGQPC is an optional upgrade.
- **Removed:** IndoPak, Urdu, Bengali and stored audio.
- **Interface:** English and Arabic only.
- **New rules:** translation-line toggle (§6.1); header menu with Report (§6.1); Themes tab (§6.2); tafsir passage display rule (§4.8).
- **Snap:** "native-feeling snap" (§8, D-028).
- **Specs for every screen not yet mocked:** §11.
- **Long-ayah share rule:** decided (§10, D-059).

**Hard rule carried from DATA.md:** design never touches Quranic text.
- No recolouring of letters, no tajweed colours, no letter-spacing, no transforms, no truncation in the feed, no inserted characters.
- Every rule below styles the *container* or *adjacent* elements.
- All Arabic in the mockups is non-Quranic sample text, labelled as such.

Confidence labels: **High / Moderate / Low**. **SPIKE** marks a value that the rendering spike (PLAN Slice 2) must confirm on real iOS and Android devices with the verified text file.

---

## 1. Direction

**Chosen:** Direction B's layout (full-bleed feed card, right-hand action rail, story-style goal segments, right-aligned Arabic) with Direction A's palette (ivory, deep green, gold).

Principles:
1. **The feed is the app.** It opens on the card; everything else is a sheet over it (Jump to, Saved, Themes, Settings, Explain).
2. **Arabic leads, translation follows, chrome recedes.** The Arabic block is the largest and highest-contrast thing on screen; controls use the muted and surface tokens.
3. **Gold means "the Quran's own furniture":** ayah markers, the reciting state, the streak. **Green means "act":** primary buttons, progress, switches.
4. **Flat.** No shadows, no gradients, no glass. Depth comes from the surface tokens only.

## 2. Colour tokens

Contrast is WCAG 2.x, computed against `bg` unless stated. Text pairs must be ≥ 4.5:1; non-text UI (switch tracks, ornaments) ≥ 3:1.

| Token | Light | Dark | Use | Contrast L / D |
|---|---|---|---|---|
| `bg` | `#F7F3EA` | `#111915` | Screen background | — |
| `surface` | `#EFE8D8` | `#1A241F` | Fields, chips, tiles, rail buttons, player strip | — |
| `surface2` | `#EFE8D8` | `#26302B` | Segmented-control and stepper wells on `raised` | — |
| `raised` | `#FCFAF5` | `#1A241F` | Settings groups, saved cards, Explain sections | — |
| `line` | `#E4DDCC` | `#26302B` | Hairlines, inactive goal segments, progress tracks | decorative |
| `ink` | `#1C2B26` | `#ECE5D3` | **Quran text**, titles, primary text | 13.3 / 14.2 |
| `ink2` | `#2E3B35` | `#D9D2C0` | Translation text, secondary body, explanation body | 10.6 / 11.9 |
| `muted` | `#5B6660` | `#A9AFA6` | Sub-labels, attribution, times | 5.4 / 8.0 (4.9 on `surface` L) |
| `dim` | `#5B6660` | `#8A9088` | Translation while reciting | 5.4 / 5.5 |
| `primary` | `#1F5546` | `#8CC7AE` | Primary buttons, goal progress, switch on, links | 7.8 / 9.3 |
| `onPrimary` | `#F7F3EA` | `#111915` | Text/icons on `primary` | 7.8 / 9.3 |
| `primarySoft` | `#1F5546` (filled) | `#1F3A30` | Continue card | ink on it: 7.8 / 9.8 |
| `gold` | `#A8803A` | `#CDA75A` | **Ornament only** in light (marker outline, progress fill in player) | 3.3 / 7.9 |
| `goldText` | `#7A5A1E` | `#CDA75A` | Marker numerals, streak, Saved state, active-marker fill | 5.7 / 7.9 |
| `goldSoft` | `#EFE4C8` | `#2C2B1F` | Streak chip, current surah tile, premium card, completion banner | goldText on it: 5.0 / 6.3 |
| `halo` | `rgba(168,128,58,.22)` | `rgba(205,167,90,.25)` | Ring around the active marker | decorative |
| `switchOff` | `#7F8781` | `#6E7871` | Switch track, off | 3.5 / 3.5 vs `raised` |

Rules:
- **`gold` is never text in light mode** (3.3:1). Use `goldText`.
- The active marker fill is `goldText` with `bg`-coloured numerals (5.7:1 light, 7.9:1 dark).
- Dark mode is the same palette at night, not inverted: green and gold lift in lightness, and the ground is green-black, never pure black.
- Theme options: System (default), Light, Dark. Share images always render in light; premium themes (P4) add more.

## 3. Typography

### 3.1 Families

| Role | Font | Licence | Status |
|---|---|---|---|
| Quran text (Uthmani, Tanzil text) | **Amiri Quran** | OFL-1.1 (DATA §1 #6) | Moderate, pending the SPIKE sign-off. Fallback: Scheherazade New (OFL). Optional upgrade: KFGQPC Uthmanic Hafs, only if KFGQPC confirms terms |
| UI and the English translation | **Figtree** 400/500/600/700 | OFL-1.1 | High |
| UI in the Arabic interface; Arabic explanation and tafsir passages | **Noto Sans Arabic** | OFL-1.1 | High |
| Surah-name labels in Arabic script | **Amiri** (regular) | OFL-1.1 | High |

Implementation rules:
- Fonts are embedded at build time with the `expo-font` config plugin (dev builds, D-002). Quran font files ship byte-identical, with their SHA-256 recorded with the text checksums.
- OFL fonts ship with their licence text on the Licences screen (Q4).
- Never let the OS fall back silently for Quran text. If the Quran font fails to load, show an error state, not system Arabic (D-029).

### 3.2 Type scale (UI, Figtree; Noto Sans Arabic uses the same steps)

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 30 / 33 | 700 | Sheet titles (Jump to, Settings, Explain) |
| `title` | 18 / 24 | 700 | Continue card reference, Explain section titles |
| `headline` | 17 / 22 | 700 (number 500 `muted`) | Feed header: surah name + ayah number |
| `body` | 16 / 22 | 600 labels, 400 text | Settings rows, search input (16 stops iOS zoom), explanation body |
| `translation` | **18** / 27 (×1.5), range 15–24 | 500 | Translation on the card |
| `callout` | 15 / 20 | 500–700 | Tile names, saved-card reference |
| `caption` | 13 / 18 | 400–600 | Sub-labels, section headers, chip text, AI label |
| `label` | 12 / 16 | 600 | Rail labels, attribution. **Floor: nothing below 12** |
| `badge` | 11 / 14 | 700 | Count badges only, always on a filled pill |

Scaling:
- UI and translation text respect the OS font scale up to ×1.6 (`maxFontSizeMultiplier`).
- **Quran text ignores OS scaling** (`allowFontScaling={false}`) and follows the in-app Arabic size only.
- Onboarding seeds the Arabic size from the OS scale (×1.3 or more → 36).
- Line height for Noto Sans Arabic: ×1.7.

## 4. Arabic text rules

### 4.1 Sizes

- Steps: **24, 28, 32 (default), 36, 40, 44, 48**. A separate control from translation size (F14).
- Settings shows a live preview with both sliders. The preview uses **labelled non-Quranic sample text**, so nobody mistakes it for an ayah.
- Never auto-shrink Arabic to fit. Long content uses §4.7.

### 4.2 Line height for full diacritics

| Script | Line height | Why |
|---|---|---|
| Uthmani (Amiri Quran) | **2.1 × size**, rounded to whole px (32 → 67) | Stacked marks above (shadda + fatha, small high letters, waqf signs) and below. Quran Foundation's font guide uses 2.0 at 28px for its Hafs font; 2.1 adds margin. **SPIKE** |
| Floor | never below 2.0 | Since RN 0.78, Android centres glyphs in the line box, so too little line height clips **both** top and bottom marks |

Extra rules:
- Add `paddingVertical: 0.15 × size` to the `<QuranText>` container.
- On Android set `includeFontPadding: false` only if the spike shows it is needed, and re-check clipping afterwards.
- No `letterSpacing`, no `textTransform`, no `fontVariant` overrides, no justification.

**Spike test set** (chosen with the native reviewer): 1:1, the longest ayah (2:282), one ayah with a sajdah mark, and 15–20 others picked for dense mark stacks. Render each at 24, 32 and 48 in both themes on one iOS and one low-end Android device. A human signs off (D-025).

### 4.3 Direction, alignment and digits

- **Quran text:** `<QuranText>` always renders right-to-left and **right-aligned in both interface directions**.
- **Translation:** English, rendered by `<TranslationText>`, runs left-to-right and left-aligned in both interface directions.
- **Tafsir passages:** `<TafsirPassage>` takes the passage's own direction (§4.8).
- **Lint:** these three components are the only allowed exceptions to the `start`/`end`-only rule (D-049). Each suppression carries a comment.
- **Layout:** the Arabic block spans the card width minus the gutter (22px each side). It sits above the action rail and never runs under it (§6).
- **References:** references such as `2:153` always go through `<AyahRef>` with Unicode isolation (FSI…PDI). **Isolation marks go around references in UI strings, never inside Quran text.**
- **Digits (D-050):**
  - `<AyahRef>` follows the interface: Arabic-Indic digits (٠–٩) in the Arabic interface, Western digits in the English one.
  - `<AyahMarker>` follows the script: Uthmani markers always use Arabic-Indic digits.

### 4.4 Verse-number markers

- The import records whether the text includes its own end-of-ayah numbers (D-030). **Tanzil's Uthmani text doesn't**, so `<AyahMarker>` is appended after the text as a separate inline element, never concatenated into the string.
- If a future source includes its own numbers (for example KFGQPC), render them as supplied and draw no second marker.

`<AyahMarker>` spec:
- A pill, min 30 × 30, `border: 1.5px gold`, radius 999, horizontal padding 6, `margin-inline-start: 10`, vertically centred on the line.
- Numerals in Amiri 14, `goldText`, Arabic-Indic digits.
- Accessible name "Ayah 153" (localised). The digits are not read out separately.
- The eight-point star from Direction A stays available as a premium card theme (P4) and in share templates.

### 4.5 Active-ayah highlight during audio (where audio ships)

One ayah per card and no timing data (D-015), so the highlight is **card-level**.

| Element | Idle | Reciting |
|---|---|---|
| Arabic text | `ink` | **`ink`, unchanged.** Quran text is never recoloured: colour on letters reads as tajweed |
| Marker | outline `gold`, numerals `goldText` | filled `goldText`, numerals `bg`, 6px `halo` ring |
| Translation | `ink2` | `dim` |
| Footer | attribution + "Swipe up" | reciter strip: name, elapsed / total, progress bar (`gold` on `line`), auto-next switch with the next reference |
| Listen button | play icon, "Listen" | pause icon, "Pause" |

- **Motion:** the halo fades in over 200ms. An optional slow pulse (opacity 0.6↔1, 1.6s) is off when Reduce Motion is on, and never scales the text.
- **Auto-next:** the next card snaps in already in the reciting state, and the screen is kept awake only while auto-next is playing (D-046).
- **Swiping away** stops recitation (D-057).
- **Screen readers:** announce "Reciting Al-Baqarah 153, Mishary Alafasy" on start, and the next reference on auto-advance.
- **No connection:** the strip shows "Recitation needs a connection" with Retry; the card returns to idle.
- **No cleared reciter** (DATA §5): the Listen button isn't rendered, and the rail has three buttons.

### 4.6 Text that is never Quran

The size preview, onboarding examples, empty states and store screenshots use **written sample Arabic that says it is sample text**, never a hand-typed ayah. Real ayahs appear only through `<QuranText>` from the content DB.

### 4.7 Long ayahs

**Pattern: the card scrolls inside itself, and paging hands off at the edges.**
1. Measure the rendered content (Arabic + translation at the current sizes) with `onLayout`; never count characters.
2. If it overflows:
   - the rail collapses to a bottom row (§6.1);
   - the content sits in an inner scroll view, with a 32px fade at the bottom edge;
   - a one-time hint reads "Scroll to finish this ayah".
3. A swipe up at the inner scroll's end pages to the next card, and a swipe down at its top goes back. The custom pager's pan waits for the inner scroll to reach its boundary (D-028).
4. The 2-second view rule (F6) counts from when the card settles.

**Rejected:** splitting an ayah across cards; shrinking the text; clamping with "Read more". **Confidence: moderate.** The gesture handoff in the custom pager is the risk, so test it on low-end Android (PLAN Slice 4).

### 4.8 Tafsir passages (Explain "Source" block)

- **What:** passages from Al-Mukhtasar are shown **verbatim** from the licensed source, in `<TafsirPassage>`, inside a block labelled "Source: Al-Mukhtasar (Tafsir Center)".
- **Fonts:** Noto Sans Arabic for Arabic passages, Figtree for English. **Never** Amiri Quran, never `<QuranText>` styling, never ayah markers.
- **Quranic words inside the tafsir:** the Arabic passages quote Quranic words. They're shown exactly as the source has them, as part of the tafsir text. No highlighting, no recolouring and no extraction into a separate element.
- **Truncation:** none. The block scrolls with the sheet.

## 5. Spacing, radius, elevation

- **Spacing (4pt grid):** 2, 4, 8, 12, 16, 20, 24, 32, 40, 48.
  - Sheet gutter 16; feed text gutter 22.
  - Between the Arabic, hairline and translation: 22.
  - Between settings groups: 22 above each section label.
- **Radius:** 2 (bars), 14 (fields, size preview), 16 (reciter strip), 18 (tiles, saved cards, settings groups, Explain sections), 20 (continue card), 999 (pills, chips, rail buttons, markers, switches).
- **Elevation:** none. Sheets are full-screen routes, not floating cards.
- **Touch targets:** ≥ 44 × 44 everywhere. Rail buttons are 48 (Listen 54). Stepper buttons are 44.

## 6. Layouts

### 6.1 Feed card (home, reader, reciting)

From top to bottom:
1. **Goal segments:** one per goal ayah, max 10 drawn; past 10, segments show tenths. 4px high, 4px gaps, 16px side insets, 12px from the safe-area top. Filled `primary`, empty `line`.
2. **Header:**
   - at start: surah name (`headline`) + ayah number (`muted`);
   - at end: streak chip (`goldSoft`/`goldText`), search button, and a **⋯ menu** (Jump to, Report a problem, Settings).
   - Tapping the surah name also opens Jump to.
3. **Resume note:** first card after launch only. "Welcome back · picking up at 2:153", `caption`, `muted`. It goes away on the first interaction.
4. **Content:** vertically centred in the remaining space.
   - The Arabic block uses the full width.
   - The hairline and translation carry a 66px end inset that keeps them clear of the rail.
   - **When the translation line is off** (F4), the hairline and translation are removed and the Arabic block centres alone; no empty space is reserved.
5. **Footer** (start side, 84px end inset): attribution ("Translation: Talal Itani, ClearQuran.com", hidden when the translation is off) and "Swipe up". While reciting, the reciter strip replaces it.
6. **Action rail:** end side, 10px from the edge, 26px above the safe-area bottom, 12px between buttons.
   - Listen (54, `primary`; only where audio ships).
   - Explain (48, badge = free uses left, P6).
   - Save (toggles to filled `goldText` "Saved").
   - Share.

**Rail collapse rule:** when the Arabic size is ≥ 40, or the content overflows (§4.7), the rail becomes a bottom row (same buttons, 48px, labels under) and the text gets the full width. Set the threshold from the spike.

**Arabic interface:** the rail, footer and header mirror via `start`/`end`. The Arabic block stays right-aligned; the English translation stays left-aligned (§4.3).

**End of the Quran:** after 114:6, one more card says "You've reached the end of the Quran" and offers "Start again from Al-Fatihah" (primary). Swiping further does nothing.

### 6.2 Jump to (Surah · Juz · Saved · Themes)

One sheet with four tabs: Surah, Juz, Saved, Themes.
- **Header:** `display` title, Settings button, Close button.
- **Search:** a pill field accepting a surah name, a reference (`2:255`) or a word (F9).
- **Continue card:** on the Surah and Juz tabs only. Shows the reference and Quran progress (F7).
- **Surah tiles:**
  - 2 columns, 92px tall;
  - number in `primary`, Arabic name in Amiri, English name and transliteration, ayah count, Meccan or Medinan;
  - the current surah's tile uses `goldSoft`;
  - tapping a surah opens the ayah grid (§11.5).
- **Juz tiles:** reuse `SurahTile` (juz number, first reference).
- **Saved cards:**
  - newest first (F8);
  - reference, date saved, the first line of the Arabic, and the first line of the translation (if on);
  - the Arabic preview is **clipped by a fade mask, never an ellipsis**, and that's the only place Quran text may be visually clipped;
  - removing shows an Undo snackbar for 5s.
- **Themes:** see §11.6.
- **Empty states:** "Nothing saved yet" with one line on how to save.

### 6.3 Settings

Groups, in order:
- **Reading:** translation line (switch), text size (preview + 2 sliders).
- **Daily habit:** goal stepper (1–10 by 1, then by 5 up to 50), reminder switch + time.
- **Recitation** (only where audio ships): reciter, auto-next.
- **Appearance and language:** theme; app language, English or العربية (switching direction restarts the app once, D-019).
- **Premium:** free explanations left this month + See plans.
- **About:** sources and attributions (Q4), licences, privacy policy, report a problem.

## 7. Components

| Component | States / variants | Notes |
|---|---|---|
| `QuranText` | size step; theme; font error | The only renderer of Quranic text (D-005). Owns §4.2–4.3 |
| `AyahMarker` | idle / reciting | Arabic-Indic digits (D-050) |
| `AyahRef` | locale digits; inline / standalone | Bidi isolation |
| `TranslationText` | visible / hidden; idle / dimmed | LTR in both interfaces |
| `TafsirPassage` | Arabic / English | §4.8 |
| `AttributionLine` | — | Data from the `sources` table |
| `AILabel` | — | "AI-generated summary" chip, `caption`, `muted` on `surface`, info icon opens the disclosure text |
| `FeedCard` | idle, reciting, long-ayah, audio error, font error, loading, end-of-Quran | Fixed full-viewport height |
| `GoalSegments` | 1–10 drawn, complete | Complete → `CompletionMoment` |
| `StreakChip` | count; 0 hidden | No guilt copy on reset |
| `ActionRail` | vertical / collapsed row; 3 or 4 buttons | §6.1 |
| `RailButton` | Listen/Pause; Explain (free count, locked → paywall, needs connection); Save/Saved; Share | — |
| `HeaderMenu` | — | Jump to, Report a problem, Settings |
| `ReciterStrip` | playing, buffering, error | Progress + auto-next switch |
| `ResumeNote`, `CompletionMoment` | — | §11.7 |
| `SheetHeader`, `SearchField`, `ChipTabs`, `ContinueCard`, `SurahTile`, `AyahGrid` | — | §6.2, §11.5 |
| `SavedCard` + `Snackbar` | default, removing, undo | — |
| `EmptyState` | — | — |
| `SettingsGroup`, `SettingsRow`, `Segmented`, `Switch`, `Stepper`, `SizeSlider` | — | Switch track off = `switchOff` |
| `PremiumCard` | trial available, free uses left, subscribed | — |
| `ExplainSheet` | loading, answer, source-only, paused, needs connection, quota reached | §11.1 |
| `Paywall` | soft, offline | §11.2 |
| `ReportSheet` | form, sending, sent, needs connection | §11.3 |
| `AIDisclosureSheet` | — | §11.4 |
| `ThemeList`, `ThemeFeed` | — | §11.6 |
| `Onboarding` steps | — | §11.8 |

## 8. Motion

- **Card paging:** a **native-feeling snap**: a velocity-aware spring in the custom pager, tuned side by side against native paging (D-028).
- **State changes** (halo, dim, save fill): 200ms ease-out.
- **Sheets:** platform default presentation.
- **Reduce Motion:** turns off the halo pulse and the completion animation, and keeps every state change.

## 9. Accessibility (F14)

- The core loop (open → swipe → save, plus play where audio ships) gets VoiceOver and TalkBack labels. Rail buttons have names and states (pressed state for Save).
- The pager is an adjustable element with "next ayah" / "previous ayah" actions that announce the reference.
- The Quran text's accessible label is the reference plus the translation, if the translation is on, or the reference alone. Synthesised speech for Quranic Arabic is off; the Listen button offers recitation instead.
- Every text pair in §2 is ≥ 4.5:1; switch tracks and ornaments ≥ 3:1.
- Arabic and translation sizes are independent; UI text follows the OS scale up to ×1.6.

## 10. Open items and decided rules

1. **SPIKE:** line heights (§4.2), rail-collapse threshold (§6.1), long-ayah gesture handoff (§4.7), the Amiri Quran + Tanzil pairing sign-off.
2. **Widget (F11):** if the Quran font can't load in the widget extension (D-020), the widget shows the translation + reference in Figtree on `bg`, with no Arabic and no fake Arabic.
3. **Share images for long ayahs — decided (D-059):**
   - Use the fixed 1080 × 1350 template.
   - If the ayah doesn't fit at Arabic 28, use 1080 × 1920.
   - Past that, share the translation + reference only, with "Open in the app to read the full ayah".
   - Arabic is never drawn below 28 and never truncated.
4. **Mockups still to draw from the specs in §11:** Explain sheet, paywall, report sheet, AI disclosure, themes, ayah grid, completion moment, onboarding. The specs are enough to build against; mockups are optional polish.

## 11. Specs for screens not yet mocked

### 11.1 Explain sheet (P1)

Full-screen route over the feed.
- **Header:** `display` "Explain"; the reference (`AyahRef`) and surah name under it; Close.
- **AI label:** directly under the header, `AILabel` "AI-generated summary of Al-Mukhtasar". Tapping the info icon explains what that means and that the source is one tap below.
- **Body** (`raised` section, radius 18):
  - the summary paragraph (`body`, `ink2`);
  - 2–4 key points as a list;
  - "Related ayahs" as `AyahRef` chips that open the feed at that ayah.
- **Read the source:** a disclosure row. When opened, it shows `<TafsirPassage>` verbatim (§4.8), in the interface language's edition.
- **Footer:** the attribution text from DATA §10 (`label`, `muted`), plus a text button "Report a problem with this explanation" (opens §11.3, pre-filled).
- **States:**

| State | Shows |
|---|---|
| Loading | Skeleton of the body; no spinner on the card |
| Answer | As above |
| Source only | No validated explanation for this ayah, or it's blocked: "No summary for this ayah — here is the source", with the source open by default |
| Paused | Kill switch on: "Explanations are paused while we review them." The source is still readable |
| Needs connection | Icon + "Explanations need a connection" + Retry |
| Quota reached | Free user with no explanations left: the paywall opens instead of this sheet |

### 11.2 Paywall (P5, F15)

Full-screen modal.
- **Close:** an X at the top start, one tap, always visible, never delayed.
- **Content, top to bottom:**
  - a title, "Understand every ayah";
  - three benefit rows (Explain every ayah · Theme search · Card themes), icon + `body`;
  - a plan picker: yearly (selected by default, with the per-month equivalent) and monthly. Prices and trial text come from the store only;
  - the primary CTA ("Start free trial" or "Subscribe");
  - Restore purchases;
  - Terms and Privacy links (`label`).
- **Offline:** "Plans need a connection" replaces the picker; Close still works.

### 11.3 Report sheet (F16)

- **Title:** "Report a problem" + the reference.
- **Categories** (radio):
  - The Arabic text looks wrong
  - The translation looks wrong
  - The explanation is wrong or misleading
  - The explanation gives a ruling
  - Display problem
  - Something else
- **Optional note:** max 500 characters, with the helper "Please don't include personal information".
- **Send** (primary). Sending → sent toast "Thanks — we review every report".
- **Offline:** "Needs a connection". The draft is kept until sent or dismissed.

### 11.4 AI disclosure sheet (P3 free-text search, Q3)

- **When:** shown once, before the first free-text theme search.
- **Text:**
  - what is sent ("the words you type");
  - to whom ("our server and Cloudflare's AI service, to find matching ayahs");
  - what isn't ("no account, contacts or location; not used to train AI").
- **Buttons:** Continue (primary) and Not now. Nothing is sent before Continue.

### 11.5 Ayah grid (F2, third tap)

- Grid of ayah numbers, 5 columns, 48px cells, `surface` cells with `ink` numbers (interface digits).
- The current ayah's cell is `goldSoft`.
- For surahs over 100 ayahs, a number field sits at the top.
- Tapping a cell opens the feed at that ayah.

### 11.6 Themes (P3)

- **Themes tab:** a free-text field at the top. For free users it shows a lock icon, and tapping it opens the paywall.
- **Preset list below:** cards with title, short description and ayah count (free).
- **Opening a preset or a search result:** opens `ThemeFeed`, the normal feed showing exactly those ayah IDs in list order. Its header shows the theme title and "1 of 24".
- **Themes don't move mushaf position:** closing returns to the main feed at the user's mushaf position. Views in theme feeds count toward the goal, streak and progress.

### 11.7 Completion moment (F6)

- **When:** the goal segments fill.
- **Banner:** slides from the top, `goldSoft` with `goldText`: "Today's goal done · Streak N", with a light haptic. It auto-dismisses after 2.5s.
- **Style:** no confetti.
- **Reduce Motion:** a fade instead of a slide.

### 11.8 Onboarding (F15)

Five steps, progress dots, Back on every step after the first:
1. **Language:** English / العربية. Choosing the other direction restarts once and resumes at step 2.
2. **Translation line:** preview card with **sample** text and a switch. Default on for English, off for Arabic.
3. **Daily goal:** stepper, default 5.
4. **Reminder:** time picker, with Skip as a text button.
5. **Soft paywall:** §11.2, with the Close X.

With defaults, that's ≤ 6 screens and ≤ 8 taps to the first card.

## Sources

- Fonts and licences: DATA.md §1 and §6.
- Quran Foundation, [Integrating Quran font rendering](https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering/) (Hafs at 28px, line-height 2).
- React Native ≥ 0.78 Android line-box centring and clipping: [facebook/react-native#49886](https://github.com/facebook/react-native/issues/49886).
