import { colorTokenNames, colors, radius, spacing, typeScale } from '@/theme/tokens';

// Oracle: DESIGN.md v1.1 §2, copied by hand. A change to either side must be deliberate.
const DESIGN_COLOURS: Record<string, [light: string, dark: string]> = {
  bg: ['#F7F3EA', '#111915'],
  surface: ['#EFE8D8', '#1A241F'],
  surface2: ['#EFE8D8', '#26302B'],
  raised: ['#FCFAF5', '#1A241F'],
  line: ['#E4DDCC', '#26302B'],
  ink: ['#1C2B26', '#ECE5D3'],
  ink2: ['#2E3B35', '#D9D2C0'],
  muted: ['#5B6660', '#A9AFA6'],
  dim: ['#5B6660', '#8A9088'],
  primary: ['#1F5546', '#8CC7AE'],
  onPrimary: ['#F7F3EA', '#111915'],
  primarySoft: ['#1F5546', '#1F3A30'],
  gold: ['#A8803A', '#CDA75A'],
  goldText: ['#7A5A1E', '#CDA75A'],
  goldSoft: ['#EFE4C8', '#2C2B1F'],
  halo: ['rgba(168,128,58,.22)', 'rgba(205,167,90,.25)'],
  switchOff: ['#7F8781', '#6E7871'],
};

describe('DESIGN §2 colour tokens', () => {
  it('defines exactly the DESIGN token set', () => {
    expect([...colorTokenNames].sort()).toEqual(Object.keys(DESIGN_COLOURS).sort());
  });

  it.each(Object.entries(DESIGN_COLOURS))(
    '%s matches DESIGN in light and dark',
    (name, [light, dark]) => {
      expect(colors.light[name as keyof typeof colors.light]).toBe(light);
      expect(colors.dark[name as keyof typeof colors.dark]).toBe(dark);
    },
  );

  it('has no extra keys in either theme', () => {
    expect(Object.keys(colors.light).sort()).toEqual([...colorTokenNames].sort());
    expect(Object.keys(colors.dark).sort()).toEqual([...colorTokenNames].sort());
  });
});

describe('DESIGN §3.2 type scale and §5 spacing/radius', () => {
  it('matches the type scale', () => {
    const sizes = Object.fromEntries(
      Object.entries(typeScale).map(([k, v]) => [k, [v.fontSize, v.lineHeight]]),
    );
    expect(sizes).toEqual({
      display: [30, 33],
      title: [18, 24],
      headline: [17, 22],
      body: [16, 22],
      translation: [18, 27],
      callout: [15, 20],
      caption: [13, 18],
      label: [12, 16],
      badge: [11, 14],
    });
  });

  it('keeps every text step at 12 or above except the badge', () => {
    for (const [name, step] of Object.entries(typeScale)) {
      if (name !== 'badge') expect(step.fontSize).toBeGreaterThanOrEqual(12);
    }
  });

  it('matches the spacing grid and radii', () => {
    expect(Object.values(spacing)).toEqual([2, 4, 8, 12, 16, 20, 24, 32, 40, 48]);
    expect(Object.values(radius).sort((a, b) => a - b)).toEqual([2, 14, 16, 18, 20, 999]);
  });
});
