/**
 * values.js: every length of the system as a number at a font size, with no browser: for a test, a native app or a drawing tool. It reads no page and no file.
 *
 *   tokenValues(size, constants = {}) → { '--control-height': 30, … }     each token that is a length, in px, by its CSS name
 *
 *   tokenValues(14)['--control-height']                          30
 *   tokenValues(16, { '--control-mg': 1.2 })                      as under a page that sets that constant
 *   tokenValues(16, { theme: 'glass', spacing: 2 })               a whole design is taken too: a theme, `spacing` and `curvature` set constants
 *   tokenValues(16, { '--tiers-base': 1.5 })                      the content tier's spacing (1 is product, 2 brand); a tier also makes the text larger, so add that to `size`
 *
 * `size` is the scope's font size F in px, any number above 0. A design's own `F` is not read, and its colors move no length.
 * The numbers are the formulas' own, not rounded (docs/model.md): a radius of 4.25 stays 4.25. A color, a shadow, a time, a face and a plain factor are no lengths, so none is here.
 * What the constants cannot take throws an Error that names every fault; a size that is no number above 0 throws a TypeError.
 */
import { Unsupported, cssNumber } from './calc.js';
import { SIZE, designSystem } from './design.js';
import { CONSTANTS, FAMILIES, FORMULAS, LINKED, THEMES } from './theme.data.js';

let made; // on the first call, since it reads every theme
const system = () => (made ??= designSystem({ constants: CONSTANTS, palettes: FAMILIES, themes: THEMES }));

/** @param {number} size @param {Record<string, string | number>} [constants] @returns {Record<string, number>} */
export function tokenValues(size, constants = {}) {
  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) throw new TypeError(`tokenValues takes a font size in px, a number above 0, not ${JSON.stringify(size) ?? String(size)}`);
  const sys = system();
  if (!constants || typeof constants !== 'object' || Array.isArray(constants)) throw new TypeError('tokenValues takes its constants as an object of names and values');
  const { design, faults } = sys.read({ ...constants, F: SIZE.start });
  if (faults.length) throw new Error(`the constants hold what the tokens do not take:\n${faults.map((f) => `  ${f}`).join('\n')}`);
  const formulas = design.profile === 'linked' ? { ...FORMULAS, ...LINKED } : FORMULAS;
  const text = (name) => (name === '--F' ? `${size}px` : sys.defaults.has(name) ? sys.effective(design, name) : formulas[name]);
  const out = {};
  for (const name of [...Object.keys(FORMULAS), ...sys.defaults.keys()]) {
    try {
      const { n, u } = cssNumber(text(name), text);
      if (u === 'px') out[name] = n;
    } catch (e) { if (!(e instanceof Unsupported)) throw e; } // a keyword, a face or a shade
  }
  return out;
}
