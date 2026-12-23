/**
 * scale.js: a whole color scale from one color. It imports scale.data.js, which the build writes from the source families; it reads no page and needs no browser.
 *
 *   colorScale(color, { neutral = false } = {}) → { light, dark }   each { 1 to 12, a1 to a12, contrast }, every value a CSS color
 *   scaleCss(name, scale) → string                                  a rule that sets `--color-<name>-1` … on `:root`, for after the token files
 *   hexOf([L, C, h]) → string                                       an OKLCH color as #rrggbb, clipped to sRGB
 *
 *   document.head.append(Object.assign(document.createElement('style'), { textContent: scaleCss('accent', colorScale('#0f766e')) }));
 *
 * The color takes the shape of the nearest source family (its lightness and chroma, step by step), turned to the color's own hue.
 * Step 9 is the color itself, except in a scheme whose page it would sink into (a deep color in the dark scheme, a pale one in the light), which takes the family's lightness with the color's hue.
 * With `neutral`, the color is only a tint: the scale keeps the neutral scale's lightness, and its chroma is held low enough to read as grey.
 * Steps 1 to 12 stay inside Display P3; an alpha step is the least alpha that lies on the scheme's ground as its step does.
 * `contrast` is white or black, by the lightness of step 9. Nothing here measures contrast (D74): check a text pair you depend on.
 * `color` is #rgb or #rrggbb; anything else throws a TypeError.
 */
import { FAMILIES } from './scale.data.js';
const RAD = Math.PI / 180;
const SCHEMES = ['light', 'dark'];
/** What the source's alpha steps lie on, worked back from them: every family gives these two greys. */
const GROUND = { light: 235 / 255, dark: 29.5 / 255 };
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
/** @param {number[]} lch @returns {string} */
export const hexOf = (lch) => `#${srgb(lch).map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;

/** #rrggbb to OKLCH. */
function lchOf(hex) {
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

/** @param {string} color @param {{ neutral?: boolean }} [options] @returns {{ light: Record<string, string>, dark: Record<string, string> }} */
export function colorScale(color, { neutral = false } = {}) {
  const short = /^#([\da-f])([\da-f])([\da-f])$/i.exec(color);
  const hex = short ? `#${short.slice(1).map((x) => x + x).join('')}` : color;
  if (typeof hex !== 'string' || !/^#[\da-f]{6}$/i.test(hex)) throw new TypeError(`colorScale takes a color as #rgb or #rrggbb, not ${JSON.stringify(color)}`);
  const seed = lchOf(hex), [, a, b] = lab(seed);
  const away = (f) => { const [L, x, y] = lab(f.light[8]); return Math.hypot((L - seed[0]) / 2, x - a, y - b); };
  // slate for every neutral: the greys share its lightness, and gray has no chroma to scale
  const shape = neutral ? FAMILIES.slate : Object.values(FAMILIES).reduce((best, f) => (away(f) < away(best) ? f : best));
  const out = { light: {}, dark: {} };
  for (const scheme of SCHEMES) {
    const from = shape[scheme], nine = from[8];
    const rate = neutral ? Math.min(seed[1], NEUTRAL_CHROMA) / nine[1] : nine[1] > 0.002 ? seed[1] / nine[1] : 1;
    const turned = from.map(([L, C, h]) => [L, C * rate, seed[1] < 0.002 ? h : (h - nine[2] + seed[2] + 360) % 360]);
    if (!neutral) {
      const lost = scheme === 'light' ? seed[0] > from[0][0] - 0.02 : seed[0] < from[0][0] + 0.25;
      const solid = [lost ? nine[0] : seed[0], seed[1], seed[2]];
      const hover = solid[0] + from[9][0] - nine[0];
      turned[8] = solid;
      turned[9] = [hover < 0.12 ? solid[0] + 0.1 : Math.min(hover, 0.97), turned[9][1], seed[2]];
    }
    const steps = turned.map(fit);
    steps.forEach((lch, i) => { out[scheme][i + 1] = css(lch); out[scheme][`a${i + 1}`] = alphaOf(lch, scheme); });
    out[scheme].contrast = steps[8][0] > 0.7 ? 'black' : 'white'; // the system's own scales put white on up to 0.69
  }
  return out;
}

/** @param {string} name @param {ReturnType<typeof colorScale>} scale @returns {string} */
export function scaleCss(name, scale) {
  if (!/^[a-z][a-z\d-]*$/.test(name)) throw new TypeError(`scaleCss takes a scale's name in lower case, such as accent, not ${JSON.stringify(name)}`);
  return `:root {\n${Object.keys(scale.light).map((step) => `  --color-${name}-${step}: light-dark(${scale.light[step]}, ${scale.dark[step]});\n`).join('')}}\n`;
}
