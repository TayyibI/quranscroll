/**
 * Design tokens from DESIGN.md v1.1. The only source of colour and size values in app code
 * (PLAN standing AC: "no colour or size values outside the DESIGN tokens").
 */

export const colorTokenNames = [
  'bg',
  'surface',
  'surface2',
  'raised',
  'line',
  'ink',
  'ink2',
  'muted',
  'dim',
  'primary',
  'onPrimary',
  'primarySoft',
  'gold',
  'goldText',
  'goldSoft',
  'halo',
  'switchOff',
] as const;

export type ColorTokenName = (typeof colorTokenNames)[number];
export type ColorScheme = 'light' | 'dark';
export type Palette = Readonly<Record<ColorTokenName, string>>;

/** DESIGN §2. `gold` is never text in light mode (3.3:1): use `goldText`. */
export const colors: Readonly<Record<ColorScheme, Palette>> = {
  light: {
    bg: '#F7F3EA',
    surface: '#EFE8D8',
    surface2: '#EFE8D8',
    raised: '#FCFAF5',
    line: '#E4DDCC',
    ink: '#1C2B26',
    ink2: '#2E3B35',
    muted: '#5B6660',
    dim: '#5B6660',
    primary: '#1F5546',
    onPrimary: '#F7F3EA',
    primarySoft: '#1F5546',
    gold: '#A8803A',
    goldText: '#7A5A1E',
    goldSoft: '#EFE4C8',
    halo: 'rgba(168,128,58,.22)',
    switchOff: '#7F8781',
  },
  dark: {
    bg: '#111915',
    surface: '#1A241F',
    surface2: '#26302B',
    raised: '#1A241F',
    line: '#26302B',
    ink: '#ECE5D3',
    ink2: '#D9D2C0',
    muted: '#A9AFA6',
    dim: '#8A9088',
    primary: '#8CC7AE',
    onPrimary: '#111915',
    primarySoft: '#1F3A30',
    gold: '#CDA75A',
    goldText: '#CDA75A',
    goldSoft: '#2C2B1F',
    halo: 'rgba(205,167,90,.25)',
    switchOff: '#6E7871',
  },
};

export type TypeStep = Readonly<{
  fontSize: number;
  lineHeight: number;
  fontWeight: '400' | '500' | '600' | '700';
}>;

/** DESIGN §3.2 (Figtree; Noto Sans Arabic uses the same steps). Nothing below 12 except `badge`. */
export const typeScale = {
  display: { fontSize: 30, lineHeight: 33, fontWeight: '700' },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  translation: { fontSize: 18, lineHeight: 27, fontWeight: '500' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  badge: { fontSize: 11, lineHeight: 14, fontWeight: '700' },
} as const satisfies Record<string, TypeStep>;

export type TypeStepName = keyof typeof typeScale;

/** UI and translation text follow the OS font scale up to ×1.6 (DESIGN §3.2). */
export const maxFontSizeMultiplier = 1.6;

/** DESIGN §5: 4pt grid. */
export const spacing = {
  s2: 2,
  s4: 4,
  s8: 8,
  s12: 12,
  s16: 16,
  s20: 20,
  s24: 24,
  s32: 32,
  s40: 40,
  s48: 48,
} as const;

/** DESIGN §5 named gutters. */
export const layout = {
  sheetGutter: 16,
  feedTextGutter: 22,
  arabicToTranslationGap: 22,
  minTouchTarget: 44,
  railButton: 48,
  railButtonListen: 54,
} as const;

/** DESIGN §5. */
export const radius = {
  bar: 2,
  field: 14,
  strip: 16,
  tile: 18,
  card: 20,
  pill: 999,
} as const;
