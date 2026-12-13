/**
 * Pseudo-locale (ARCHITECTURE §5.4): accented, ~40% longer, bracketed strings shown right to left.
 * It catches hard-coded strings (no accents), clipping (longer text) and direction bugs (RTL)
 * before real Arabic arrives in Slice 7. It is generated from English, never edited by hand.
 */

const ACCENTS: Record<string, string> = {
  a: 'á',
  b: 'ƀ',
  c: 'ç',
  d: 'ð',
  e: 'é',
  f: 'ƒ',
  g: 'ĝ',
  h: 'ĥ',
  i: 'í',
  j: 'ĵ',
  k: 'ķ',
  l: 'ľ',
  m: 'ṁ',
  n: 'ñ',
  o: 'ó',
  p: 'þ',
  q: 'ǫ',
  r: 'ŕ',
  s: 'š',
  t: 'ţ',
  u: 'ú',
  v: 'ṽ',
  w: 'ŵ',
  x: 'ẋ',
  y: 'ý',
  z: 'ž',
  A: 'Á',
  B: 'Ɓ',
  C: 'Ç',
  D: 'Ð',
  E: 'É',
  F: 'Ƒ',
  G: 'Ĝ',
  H: 'Ĥ',
  I: 'Í',
  J: 'Ĵ',
  K: 'Ķ',
  L: 'Ľ',
  M: 'Ṁ',
  N: 'Ñ',
  O: 'Ó',
  P: 'Þ',
  Q: 'Ǫ',
  R: 'Ŕ',
  S: 'Š',
  T: 'Ţ',
  U: 'Ú',
  V: 'Ṽ',
  W: 'Ŵ',
  X: 'Ẋ',
  Y: 'Ý',
  Z: 'Ž',
};

/** Expansion factor for padding. English → German/Arabic UI copy commonly grows 30–40%. */
export const PSEUDO_EXPANSION = 0.4;

const PLACEHOLDER_SOURCE = String.raw`\{\{[^}]+\}\}|\$t\([^)]*\)|<\d+>|<\/\d+>`;
const PLACEHOLDER_SPLIT = new RegExp(`(${PLACEHOLDER_SOURCE})`, 'g');
const IS_PLACEHOLDER = new RegExp(`^(?:${PLACEHOLDER_SOURCE})$`);

export function pseudoLocalizeString(input: string): string {
  const accented = input
    .split(PLACEHOLDER_SPLIT)
    .map((part) =>
      IS_PLACEHOLDER.test(part) ? part : [...part].map((ch) => ACCENTS[ch] ?? ch).join(''),
    )
    .join('');
  const visible = input.replace(PLACEHOLDER_SPLIT, '').length;
  const pad = '~'.repeat(Math.max(1, Math.ceil(visible * PSEUDO_EXPANSION)));
  return `[${accented} ${pad}]`;
}

type Tree = { [key: string]: string | Tree };

export function pseudoLocalizeTree<T extends Tree>(tree: T): T {
  const out: Tree = {};
  for (const [key, value] of Object.entries(tree)) {
    out[key] = typeof value === 'string' ? pseudoLocalizeString(value) : pseudoLocalizeTree(value);
  }
  return out as T;
}
