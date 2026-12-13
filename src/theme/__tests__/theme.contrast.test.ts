import { contrastRatio } from '@/theme/contrast';
import { colors, type ColorScheme, type ColorTokenName } from '@/theme/tokens';

type Pair = { fg: ColorTokenName; bg: ColorTokenName; min: number; why: string };

const TEXT = 4.5;
const NON_TEXT = 3;

// Every pair DESIGN §2 uses for text or meaningful non-text UI. `line` and `halo` are decorative.
const shared: Pair[] = [
  { fg: 'ink', bg: 'bg', min: TEXT, why: 'Quran text, titles' },
  { fg: 'ink', bg: 'surface', min: TEXT, why: 'text in fields and tiles' },
  { fg: 'ink', bg: 'raised', min: TEXT, why: 'settings groups, Explain sections' },
  { fg: 'ink2', bg: 'bg', min: TEXT, why: 'translation' },
  { fg: 'ink2', bg: 'raised', min: TEXT, why: 'explanation body' },
  { fg: 'muted', bg: 'bg', min: TEXT, why: 'sub-labels, attribution' },
  { fg: 'muted', bg: 'surface', min: TEXT, why: 'AI label chip' },
  { fg: 'muted', bg: 'raised', min: TEXT, why: 'settings sub-labels' },
  { fg: 'muted', bg: 'surface2', min: TEXT, why: 'segmented control labels' },
  { fg: 'dim', bg: 'bg', min: TEXT, why: 'translation while reciting' },
  { fg: 'primary', bg: 'bg', min: TEXT, why: 'links' },
  { fg: 'primary', bg: 'raised', min: TEXT, why: 'links in groups' },
  { fg: 'onPrimary', bg: 'primary', min: TEXT, why: 'primary buttons' },
  { fg: 'goldText', bg: 'bg', min: TEXT, why: 'marker numerals, streak' },
  { fg: 'goldText', bg: 'goldSoft', min: TEXT, why: 'streak chip, banners' },
  { fg: 'bg', bg: 'goldText', min: TEXT, why: 'active marker numerals' },
  { fg: 'gold', bg: 'bg', min: NON_TEXT, why: 'marker outline (ornament)' },
  { fg: 'switchOff', bg: 'raised', min: NON_TEXT, why: 'switch track off' },
];

// The Continue card is filled `primary` in light (so `onPrimary` text) and `primarySoft` with `ink` in dark.
const perScheme: Record<ColorScheme, Pair[]> = {
  light: [{ fg: 'onPrimary', bg: 'primarySoft', min: TEXT, why: 'Continue card' }],
  dark: [
    { fg: 'ink', bg: 'primarySoft', min: TEXT, why: 'Continue card' },
    { fg: 'gold', bg: 'bg', min: TEXT, why: 'gold doubles as text in dark' },
  ],
};

describe.each(['light', 'dark'] as const)('%s theme contrast (WCAG 2.x)', (scheme) => {
  const palette = colors[scheme];
  const pairs = [...shared, ...perScheme[scheme]];

  it.each(pairs.map((p) => [`${p.fg} on ${p.bg}`, p] as const))('%s', (_label, p) => {
    expect(contrastRatio(palette[p.fg], palette[p.bg])).toBeGreaterThanOrEqual(p.min);
  });
});

describe('contrastRatio', () => {
  it('matches known WCAG values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('rejects colours it cannot compute (alpha)', () => {
    expect(() => contrastRatio('rgba(0,0,0,.5)', '#FFFFFF')).toThrow();
  });
});
