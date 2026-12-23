// The editor's colours: the families of tokens.palettes.css, and a scale from a family's name or one colour. The scale itself is the tokens' own (tokens/scale.js).
import { colorScale, hexOf } from '../../tokens/scale.js';
export { hexOf };
/** The families made to be a page's greys. */
export const GREYS = ['gray', 'mauve', 'slate', 'sage', 'olive', 'sand'];
const SCHEMES = ['light', 'dark'];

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
  const { light, dark } = colorScale(value, { neutral });
  return Object.fromEntries(Object.keys(light).map((step) => [step, `light-dark(${light[step]}, ${dark[step]})`]));
}
