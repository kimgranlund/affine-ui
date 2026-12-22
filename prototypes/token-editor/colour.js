// One colour in, a whole scale out: twelve steps, twelve alpha steps and the text on step 9, for light and dark.
// A family is copied as tokens.palettes.css has it. Any other colour takes the nearest family's shape (its lightness and
// its chroma, step by step) turned to the colour's hue, and the colour itself is step 9.
const RAD = Math.PI / 180;
const SCHEMES = ['light', 'dark'];
/** What the source's alpha steps lie on, worked back from them: every family gives these two greys. */
const GROUND = { light: 235 / 255, dark: 29.5 / 255 };
/** The families made to be a page's greys. */
export const GREYS = ['gray', 'mauve', 'slate', 'sage', 'olive', 'sand'];
/** The most chroma a neutral takes, twice slate's: past it, text and grounds read as coloured. */
const NEUTRAL_CHROMA = 0.033;

const clamp = (x) => Math.min(1, Math.max(0, x));
const encode = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const decode = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const lab = ([L, C, h]) => [L, C * Math.cos(h * RAD), C * Math.sin(h * RAD)];

/** OKLCH to linear sRGB, not clipped. */
function linear(lch) {
  const [L, a, b] = lab(lch);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const srgb = (lch) => linear(lch).map((x) => encode(clamp(x)));
export const hexOf = (lch) => `#${srgb(lch).map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;

/** #rrggbb to OKLCH. */
export function lchOf(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => decode(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) / RAD + 360) % 360];
}

/** The same lightness and hue with the most chroma, up to its own, that Display P3 can show: a browser that clips it would turn the hue. */
function fit([L, C, h]) {
  const inside = (c) => {
    const [r, g, b] = linear([L, c, h]);
    return [0.8224621 * r + 0.177538 * g, 0.0331941 * r + 0.9668058 * g, 0.0170827 * r + 0.0723974 * g + 0.9105199 * b].every((x) => x > -0.0005 && x < 1.0005);
  };
  if (inside(C)) return [L, C, h];
  let low = 0, high = C;
  for (let i = 0; i < 16; i++) { const mid = (low + high) / 2; if (inside(mid)) low = mid; else high = mid; }
  return [L, low, h];
}

/** The least alpha, and its colour, that lies on the scheme's ground as the step does. */
function alphaOf(lch, scheme) {
  const g = GROUND[scheme], t = srgb(lch);
  const a = Math.min(1, Math.ceil(Math.max(0.001, ...t.map((x) => (x > g ? (x - g) / (1 - g) : (g - x) / g))) * 1000) / 1000);
  return `color(srgb ${t.map((x) => fig(clamp((x - (1 - a) * g) / a))).join(' ')} / ${a})`;
}
const fig = (x) => Number(x.toFixed(4));
const css = ([L, C, h]) => `oklch(${fig(L)} ${fig(C)} ${fig(h)})`;

/** Every family of tokens.palettes.css: its declarations by step, and steps 1 to 12 as numbers. */
export function readFamilies(sheet) {
  const families = new Map();
  for (const [, id, step, value] of sheet.matchAll(/^\s*--([a-z]+)-(a?\d{1,2}):\s*(light-dark\([^;]+);/gm)) {
    if (!families.has(id)) families.set(id, { css: {}, light: [], dark: [] });
    const f = families.get(id);
    f.css[step] = value;
    if (step[0] !== 'a') readPair(value).forEach((lch, i) => { f[SCHEMES[i]][step - 1] = lch; });
  }
  return families;
}
/** The two colours of a light-dark() of oklch(). */
export const readPair = (value) => [...value.matchAll(/oklch\(([^)]+)\)/g)].map((m) => m[1].split(' ').map(Number));

/** White or black on a solid of this lightness. The system's own scales put white on up to 0.69. */
const textOn = (L) => (L > 0.7 ? 'black' : 'white');

/** A scale's declarations, by step, from a family's name or #rrggbb. */
export function scaleOf(value, families, neutral) {
  const family = families.get(value);
  if (family) return { ...family.css, contrast: `light-dark(${textOn(family.light[8][0])}, ${textOn(family.dark[8][0])})` };
  const seed = lchOf(value), [, a, b] = lab(seed);
  const away = (f) => { const [L, x, y] = lab(f.light[8]); return Math.hypot((L - seed[0]) / 2, x - a, y - b); };
  // slate for every neutral: the greys share its lightness, and gray has no chroma to scale
  const shape = neutral ? families.get('slate') : [...families.values()].reduce((best, f) => (away(f) < away(best) ? f : best));
  const steps = { light: [], dark: [] };
  for (const scheme of SCHEMES) {
    const from = shape[scheme], nine = from[8];
    const rate = neutral ? Math.min(seed[1], NEUTRAL_CHROMA) / nine[1] : nine[1] > 0.002 ? seed[1] / nine[1] : 1;
    const turned = from.map(([L, C, h]) => [L, C * rate, seed[1] < 0.002 ? h : (h - nine[2] + seed[2] + 360) % 360]);
    if (!neutral) {
      // a colour that would vanish into the page keeps its hue and takes the family's lightness
      const lost = scheme === 'light' ? seed[0] > from[0][0] - 0.02 : seed[0] < from[0][0] + 0.25;
      const solid = [lost ? nine[0] : seed[0], seed[1], seed[2]];
      const hover = solid[0] + from[9][0] - nine[0];
      turned[8] = solid;
      turned[9] = [hover < 0.12 ? solid[0] + 0.1 : Math.min(hover, 0.97), turned[9][1], seed[2]];
    }
    steps[scheme] = turned.map(fit);
  }
  const out = {};
  for (let i = 0; i < 12; i++) {
    out[i + 1] = `light-dark(${css(steps.light[i])}, ${css(steps.dark[i])})`;
    out[`a${i + 1}`] = `light-dark(${alphaOf(steps.light[i], 'light')}, ${alphaOf(steps.dark[i], 'dark')})`;
  }
  out.contrast = `light-dark(${textOn(steps.light[8][0])}, ${textOn(steps.dark[8][0])})`;
  return out;
}
