/**
 * theme.js: a design as a theme's stylesheet, from JavaScript: the file the command `affine-ui-theme` writes from the same JSON. It reads no page and no file, so it runs in a build, on a server or in a page.
 *
 *   themeCss(design, { id = 'mine' } = {}) → string           the stylesheet, for after the token files
 *   themeAttributes(design, { id = 'mine' } = {}) → object     what the page's root carries for it: its name, and a material or a scheme where the design has one
 *
 *   const design = newDesign({ F: '16px', accent: '#0f766e', neutral: 'sage', curvature: 0.5 });
 *   document.head.append(Object.assign(document.createElement('style'), { textContent: themeCss(design) }));
 *   for (const [name, value] of Object.entries(themeAttributes(design))) document.documentElement.setAttribute(name, value);
 *
 * What a design holds is in design.js and the package's README. Both functions take a design whole or throw an Error that names every fault, one a line.
 * It reads theme.data.js, which the build writes: the constants, the color families and the themes.
 */
import { designSystem } from './design.js';
import { CONSTANTS, FAMILIES, THEMES, VERSION } from './theme.data.js';

let made; // on the first call, since it reads every family
const system = () => (made ??= designSystem({ constants: CONSTANTS, palettes: FAMILIES, themes: THEMES }));

/** Start a new design. Saved designs are read directly so that a missing profile keeps its old meaning.
 * @param {Record<string, string | number>} [values] */
export function newDesign(values = {}) {
  return { profile: 'linked', ...values };
}

/** @param {Record<string, string | number>} design @param {{ id?: string }} [options] @returns {string} */
export function themeCss(design, { id = 'mine' } = {}) {
  const sys = system();
  return sys.css(sys.whole(design, id), id, `written by themeCss (@affine-ui/tokens ${VERSION})`);
}

/** @param {Record<string, string | number>} design @param {{ id?: string }} [options] @returns {Record<string, string>} */
export function themeAttributes(design, { id = 'mine' } = {}) {
  const sys = system();
  return sys.attributes(sys.whole(design, id), id);
}
