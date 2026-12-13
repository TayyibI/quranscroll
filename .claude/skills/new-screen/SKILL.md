---
name: new-screen
description: Conventions for adding a screen or full-screen sheet to the Quran Scroll app — file locations, DESIGN theme tokens, loading/empty/error/offline states, accessibility and RTL, a component test, and a Maestro flow stub. Use whenever you create a new route, screen or sheet, or add a state to an existing one.
argument-hint: <ScreenName> <route> [slice-id]
---

# New screen

Creating: `$ARGUMENTS`

Before writing code, read:
- the slice in `docs/PLAN.md` that needs the screen (its ACs and Verification table), and PLAN §1's standing ACs for UI slices;
- the screen's spec in `docs/DESIGN.md` (§6 layouts, §7 components and their states, §11 specs) and DESIGN §2 (colour), §3.2 (type scale), §5 (spacing, radius, touch targets), §8 (motion), §9 (accessibility).

If DESIGN has no spec for the screen, stop and ask: a screen without a spec needs a DESIGN entry first.

If the Slice 0a scaffold placed any of the paths below elsewhere, follow the scaffold and update this skill in the same commit. Don't let the two drift.

## 1. Files

| What | Where |
|---|---|
| Route (Expo Router) | `src/app/<route>.tsx`. Thin: reads params, renders the screen. Every screen is reachable by deep link (ARCHITECTURE §5.1) |
| Screen | `src/features/<feature>/<Name>Screen.tsx` |
| Screen-only components | `src/features/<feature>/components/` |
| Data access | content: the raw-SQL repositories; user data: Drizzle live queries; network: TanStack Query hooks; ephemeral UI: Zustand (ARCHITECTURE §5.3). Not inside the screen file |
| Component test | `src/features/<feature>/<Name>Screen.test.tsx` |
| Strings | `src/i18n/locales/en.json` and `ar.json`, keys `<feature>.<name>.*` |
| Maestro flow | `.maestro/<flow>.yaml`, named as in the slice's Verification table; otherwise `<feature>-<name>.yaml` |

Sheets (Explain, Report, Paywall, Jump to, AI disclosure) are full-screen routes, not floating cards (DESIGN §5).

## 2. Theme tokens — no raw values

- Colours **only** from `useTheme().colors` with DESIGN §2 names: `bg`, `surface`, `surface2`, `raised`, `line`, `ink`, `ink2`, `muted`, `dim`, `primary`, `onPrimary`, `primarySoft`, `gold`, `goldText`, `goldSoft`, `halo`, `switchOff`. No hex, `rgb()`, or named colours in feature code.
- Type **only** from the §3.2 scale: `display`, `title`, `headline`, `body`, `translation`, `callout`, `caption`, `label`, `badge`. Nothing below `label` (12).
- Spacing from the 4-pt grid (2, 4, 8, 12, 16, 20, 24, 32, 40, 48); radius from §5 (2, 14, 16, 18, 20, 999). No elevation.
- `gold` is never text in light mode: use `goldText`.
- Both light and dark come from the same tokens. Never branch on the colour scheme in feature code.

## 3. Content and text rules

- **Quran text only through `<QuranText>`**, from the content DB. Never type, paste, slice, trim or concatenate it. References through `<AyahRef>`, markers through `<AyahMarker>`, translation through `<TranslationText>`, tafsir through `<TafsirPassage>`, attributions through `<AttributionLine>` (data from `sources`).
- Every user-visible string through `t()`. No literals in JSX.
- Arabic interface copy is written **without harakat** (the diacritics guard enforces this). If you can't write the Arabic string confidently, add it marked unreviewed for E6; don't guess.
- Any explanation surface carries `<AILabel>`.

## 4. States

Model the screen's data as a discriminated union and render every member. Each state your screen can reach needs a test and, where the slice lists it, a flow.

```ts
type ScreenState<T> =
  | { kind: 'loading' }            // async data only (network, first live-query result)
  | { kind: 'ready'; data: T }
  | { kind: 'empty' }              // valid, nothing to show
  | { kind: 'offline' }            // network feature without a connection
  | { kind: 'error'; retry?: () => void };
```

| State | Rule |
|---|---|
| Loading | **No spinner for content-DB reads**: they're synchronous for the first frame. For network data, a skeleton in the final layout; no layout jump when it resolves |
| Empty | `<EmptyState>` with a one-line explanation and the next action. No guilt copy |
| Offline | The "needs connection" state from DESIGN §11 for that sheet. Anything offline-capable must work offline (Q1); say which in the test |
| Error | Plain message + Retry where retrying can help. Never a raw error string; report to Sentry without PII. Content-DB mismatch is the global content-error screen, not a per-screen state. Quran-font failure is `<QuranText>`'s error state, never a system-font fallback |

## 5. Accessibility and RTL (standing ACs)

- Every control: `accessibilityRole`, `accessibilityLabel` from `t()`, and `accessibilityState` where it toggles (Save → `selected`). Touch targets ≥ 44 × 44 (`hitSlop` if the visual is smaller).
- Headings: `accessibilityRole="header"` on the screen title.
- UI text: `maxFontSizeMultiplier={1.6}`. Quran text ignores OS scaling (owned by `<QuranText>`).
- Quran text's accessible label: reference + translation if on, else reference. Never let a screen reader synthesise Quranic Arabic.
- Respect Reduce Motion (DESIGN §8): no halo pulse or completion animation; keep the state change.
- Layout with `start`/`end` only (`marginStart`, `paddingEnd`, `textAlign: 'auto'`); lint fails `left`/`right` outside `QuranText`, `TranslationText`, `TafsirPassage`. Icons that imply direction (back, chevrons) flip under RTL.
- `testID` on the root and on every element a flow touches: `<screen>.<element>` in kebab case, e.g. `about.root`, `about.licence-row.tanzil`. Flows select by `id`, never by text, so they run in both locales.

## 6. Component test (Jest + RNTL)

Use the shared render helper (theme + i18n + safe area). Cover: every state; light and dark; pseudo-locale RTL; labels and roles on every control; the slice's ACs that can be proved without a device.

```tsx
// src/features/<feature>/<Name>Screen.test.tsx
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '@/test/render';
import { <Name>Screen } from './<Name>Screen';

const states = {
  ready: { kind: 'ready', data: /* fixture; Quranic text only via \u escapes or the test content DB */ },
  empty: { kind: 'empty' },
  offline: { kind: 'offline' },
  error: { kind: 'error', retry: jest.fn() },
} as const;

describe('<Name>Screen', () => {
  describe.each(['light', 'dark'] as const)('%s', (scheme) => {
    it.each(Object.keys(states))('renders %s', (k) => {
      renderWithProviders(<<Name>Screen state={states[k as keyof typeof states]} />, { scheme });
      expect(screen.getByTestId('<screen>.root')).toBeOnTheScreen();
    });
  });

  it('labels every control', () => {
    renderWithProviders(<<Name>Screen state={states.ready} />);
    for (const el of screen.getAllByRole('button')) {
      expect(el).toHaveAccessibleName();
    }
  });

  it('error state retries', () => { /* press retry, assert states.error.retry called */ });

  it('lays out under the pseudo-locale (RTL)', () => {
    renderWithProviders(<<Name>Screen state={states.ready} />, { locale: 'pseudo' });
    // assert direction-sensitive elements and no untranslated keys
  });

  // One test per slice AC this screen proves, named "AC<n>: ...".
});
```

Delete template cases that don't apply rather than leaving them empty; don't leave `it.todo` or skipped tests.

## 7. Maestro flow stub

Runs against the `e2e` build. `APP_ID` and `APP_SCHEME` come from the runner's env. Tag with the slice so the qa agent can run the slice's flows by tag.

```yaml
# .maestro/<flow>.yaml
appId: ${APP_ID}
name: <Name> — Slice <id>, AC <n>
tags:
  - slice-<id>
  - <feature>
---
- launchApp:
    clearState: true
- openLink: ${APP_SCHEME}://<route>
- assertVisible:
    id: "<screen>.root"
# Steps that prove the AC, selecting by id:
# - tapOn:
#     id: "<screen>.<element>"
# - assertVisible:
#     id: "<screen>.<expected-element>"
- takeScreenshot: <flow>-ready
```

One flow per AC (or per tight group of ACs). Add the screen to `smoke-rtl.yaml`, and from Slice 7 on to `rtl-audit.yaml`. A flow you can't run here still gets written; the qa agent runs it.

## 8. Before you call it done

- [ ] Route, screen, test, strings (en + ar), flow all exist at the paths above.
- [ ] No raw colour/size values; no Quran text outside `<QuranText>`; no harakat in locale files.
- [ ] Every state renders and is tested, in light and dark, and under RTL.
- [ ] Every control has a role and label; targets ≥ 44.
- [ ] `typecheck`, `lint` and the component test pass.
