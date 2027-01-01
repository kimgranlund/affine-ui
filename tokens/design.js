/**
 * design.js: a design as one flat JSON object, read, checked and written as a theme's stylesheet. A page that edits designs, theme.js and the command `affine-ui-theme` all use it, so they take the same JSON and write the same file.
 * It touches no page and no file. The package holds it for `theme.js` and `values.js`, and inside `bin/theme.mjs`.
 *
 *   { "F": "16px", "scheme": "dark", "theme": "glass", "accent": "#0f766e", "neutral": "sage", "spacing": 2, "curvature": 0.5, "--control-margin-offset": "-3px" }
 *
 *   designSystem({ constants, palettes, themes }) → { read(object), json(design), css(design, name, made), … }
 *     constants  [{ name, default }], the token groups' own, in order (`designConstants` picks those a design may set)
 *     palettes   the text of tokens.palettes.css      themes  [{ id, css }], each theme's built stylesheet
 *
 * What wins: a constant over `spacing` and `curvature`, those over the theme, the theme over the default. A color over the theme's.
 */
import { colorScale } from './scale.js';
import { elevationCasts } from './elevation/casts.js';

/** The font size: its limits and where a design starts, in px. */
export const SIZE = { min: 8, max: 40, start: 14 };
export const SCHEMES = ['light', 'dark'];
export const COLORS = ['neutral', 'accent', 'critical', 'warning', 'success', 'information'];
/** The families made to be a page's greys: all that `neutral` takes by name. */
export const GREYS = ['gray', 'mauve', 'slate', 'sage', 'olive', 'sand'];
/** A scale's steps in the order a file lists them. */
export const STEPS = [...Array.from({ length: 12 }, (_, i) => [`${i + 1}`, `a${i + 1}`]).flat(), 'contrast'];
/** The two keys that each set several constants. */
export const MASTERS = {
  // half of H is odd, so the gap between fields is whole only at whole steps
  spacing: { min: 0.5, max: 3, step: 0.5, set: (s) => ({ '--levels-group-gap-factor': 0.5 * Math.round(s), '--levels-surface-factor': s, '--levels-dialog-factor': s, '--levels-region-factor': s, '--page-factor': s }) },
  // at 2 the offset is dropped, so a control is a pill at every density
  curvature: { min: 0, max: 2, step: 0.25, set: (c) => ({ '--radius-slope': c, '--radius-offset': `${c === 2 || c === 0 ? 0 : -6 * c}px`, '--radius-surface-factor': 0.5 * Math.min(c, 1), '--radius-corner-factor': c }) },
};
/** The groups a design sets no constant of: color has keys of its own, and a material comes with a theme. */
export const NOT_SET = ['color', 'materials'];
/** The constants a design may set, from the token groups (`{ id, constants }`): the literals of every group but `NOT_SET`. */
export const designConstants = (groups) => groups.filter((g) => !NOT_SET.includes(g.id)).flatMap((g) => g.constants).filter((c) => !/var\(|calc\(|max\(|min\(|clamp\(/.test(c.default)).map((c) => ({ name: c.name, default: c.default }));

// Only new work opts in automatically. Reading a design without a profile is a legacy load.
export const HEIGHTS = [7, 8, 9, 10, 12];
export const LAYOUTS = [0.75, 1, 1.25];
const LINKED_KEYS = {
  heightSteps: '--control-height-steps', layoutFactor: '--layout-factor',
  sidePaddingUnits: '--control-side-padding-units', iconPaddingUnits: '--control-icon-padding-units',
  partGapUnits: '--control-part-gap-units', radiusUnits: '--control-radius-units',
};
const MODES = { corner: { linked: 1.5, square: 0, pill: 4 }, textPadding: { linked: 0, thirds: 1 } };
const CHOICES = { '--control-height-steps': HEIGHTS.map(String), '--layout-factor': LAYOUTS.map(String), '--control-thirds': ['0', '1'], '--radius-corner-style': ['round', 'squircle'], '--type-label-case': ['none', 'uppercase'] };
/** Bounds where the general rule in `kindOf` is too loose or too tight. */
const BOUNDS = { '--control-target-min': [24, 64], '--control-radius-units': [0, 6], '--control-slot-slope': [1, 4], '--radius-slope': [0, 4], '--layout-sidebar-offset': [-64, 64], '--type-label-tracking': [-0.1, 0.5] };
const NUM = '[+-]?(?:\\d+\\.?\\d*|\\.\\d+)';
const EASING = new RegExp(`^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end|cubic-bezier\\(\\s*(?:0?\\.\\d+|[01](?:\\.0*)?)\\s*,\\s*${NUM}\\s*,\\s*(?:0?\\.\\d+|[01](?:\\.0*)?)\\s*,\\s*${NUM}\\s*\\)|steps\\(\\s*[1-9]\\d*\\s*(?:,\\s*(?:jump-start|jump-end|jump-none|jump-both|start|end)\\s*)?\\)|linear\\(\\s*${NUM}(?:\\s+${NUM}%){0,2}(?:\\s*,\\s*${NUM}(?:\\s+${NUM}%){0,2})+\\s*\\))$`);
const WORD = '-?[A-Za-z_\\u0080-\\uffff][\\w\\u0080-\\uffff-]*', FACE = `(?:"[^"\\\\\\n]*"|'[^'\\\\\\n]*'|${WORD}(?: +${WORD})*)`;
const FACES = new RegExp(`^${FACE}(?:\\s*,\\s*${FACE})*$`);
const minus = (s) => String(s).replace('-', '\u2212');

/** What a constant accepts, from the kind of its default: a number with or without a unit, a choice, or text. `test` returns why a value does not fit, or ''. */
export function kindOf(name, value) {
  if (CHOICES[name]) return { choices: CHOICES[name], test: (v) => (CHOICES[name].includes(v) ? '' : `Use ${CHOICES[name].join(' or ')}.`) };
  const m = value.match(/^(-?[\d.]+)(px|s|em)?$/);
  if (m) {
    const n = Number(m[1]), unit = m[2] ?? '';
    const whole = /-(keys|columns|count|parts)$/.test(name), part = /(opacity|blend|budget|contact|decay)$/.test(name);
    const [min, max] = BOUNDS[name] ?? (unit === 'px' ? (/(offset|step)$/.test(name) ? [-24, 24] : [0, 24])
      : unit === 's' ? [0, 10] : whole ? [1, Math.max(8, n * 2)] : part ? [0, /decay$/.test(name) ? 0.99 : 1] : [0, Math.max(4, n * 3)]);
    const step = unit === 'px' || whole || n >= 12 ? 1 : unit === 's' ? 0.02 : n < 0.3 ? 0.01 : 0.05;
    return { number: true, unit, min, max, step, whole, test: (v) => {
      const t = v.match(/^(-?(?:\d+\.?\d*|\.\d+))(px|s|em)?$/);
      if (!t || (t[2] ?? '') !== unit) return unit ? `Use a number in ${unit}.` : 'Use a number.';
      if (whole && !Number.isInteger(Number(t[1]))) return 'Use a whole number.';
      return Number(t[1]) < min || Number(t[1]) > max ? `Use ${minus(min)} to ${minus(max)}${unit}.` : '';
    } };
  }
  if (/-shade$/.test(name)) return { test: (v) => (/^rgb\((\d{1,3}) (\d{1,3}) (\d{1,3})\)$/.exec(v)?.slice(1).every((x) => x <= 255) ? '' : 'Use rgb(r g b), 0 to 255 each.') };
  if (/easing$/.test(name)) return { test: (v) => (EASING.test(v) ? '' : 'Use an easing, such as ease-out.') };
  return { test: (v) => (FACES.test(v) && !/[;{}]/.test(v) ? '' : 'Use a list of font names.') };
}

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
/** The two colors of a light-dark() of oklch(). */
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
export const isHex = (v) => /^#[0-9a-f]{6}$/.test(v);

/** An @import and its address, which may hold a semicolon itself (Google Fonts' wght@500;700). */
export const IMPORT = /@import\s+(?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"[^"]*"|'[^']*')[^;]*;/g;

/** A design with nothing set. `colors`: scale → a family or #rrggbb; `masters`: spacing and curvature, where set; `values`: constant → its value. */
export const emptyDesign = (profile = '') => ({ profile, linked: new Map(), F: SIZE.start, scheme: '', theme: '', colors: new Map(), masters: new Map(), values: new Map() });

export function designSystem({ constants, palettes, themes }) {
  const defaults = new Map(constants.map((c) => [c.name, c.default]));
  const kinds = new Map(constants.map((c) => [c.name, kindOf(c.name, c.default)]));
  const families = readFamilies(palettes);
  const themeList = themes.map(({ id, css }) => ({ id, css, values: new Map([...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((m) => [m[1], m[2].trim()])), material: css.match(/data-material="([\w-]+)"/)?.[1] ?? '' }));
  const themeOf = (d) => themeList.find((t) => t.id === d.theme);
  /** The theme's value of a constant, else the system's. */
  const themed = (d, name) => themeOf(d)?.values.get(name) ?? defaults.get(name);
  /** The master that sets a constant in this design, if one does. */
  const masterOf = (d, name) => {
    if (d.profile === 'linked') {
      if (name === '--layout-factor' && d.masters.has('spacing')) return 'spacing';
      if (name === '--control-radius-units' && d.masters.has('curvature') && !d.linked.has('corner')) return 'curvature';
      return;
    }
    return [...d.masters.keys()].find((id) => name in MASTERS[id].set(1));
  };
  /** A constant before the design's own value: a master's, else the theme's, else the system's. */
  const linkedBase = (d, name) => {
    if (d.profile !== 'linked') return;
    if (name === '--layout-factor' && d.masters.has('spacing')) return d.masters.get('spacing');
    if (name === '--control-thirds' && d.linked.has('textPadding')) return MODES.textPadding[d.linked.get('textPadding')];
    if (name === '--control-radius-units') {
      if (d.linked.has('corner')) return MODES.corner[d.linked.get('corner')];
      if (d.masters.has('curvature')) {
        const c = d.masters.get('curvature');
        return c === 2 ? 4 : 1.5 * c;
      }
    }
  };
  const base = (d, name) => {
    const linked = linkedBase(d, name);
    if (linked !== undefined) return String(linked);
    const id = masterOf(d, name);
    return id ? String(MASTERS[id].set(d.masters.get(id))[name]) : themed(d, name);
  };
  const effective = (d, name) => d.values.get(name) ?? base(d, name);
  /** Keeps a value only where it differs from what is under it, so a master or a theme moved later still reaches the rest. */
  const keep = (d, name, value) => { if (value === base(d, name)) d.values.delete(name); else d.values.set(name, value); };
  const familiesFor = (scale) => (scale === 'neutral' ? GREYS : [...families.keys()]);
  const worked = new Map(); // scale → [value, its declarations], so a design that moves something else works no color out again
  const stepsOf = (d, scale) => {
    const v = d.colors.get(scale);
    if (worked.get(scale)?.[0] !== v) worked.set(scale, [v, scaleOf(v, families, scale === 'neutral')]);
    return worked.get(scale)[1];
  };
  const elevation = [...defaults.keys()].filter((k) => k.startsWith('--elevation-'));
  const castsMoved = (d) => elevation.some((k) => effective(d, k) !== defaults.get(k));
  /** The shadows of a design, as declarations. */
  const casts = (d) => elevationCasts(elevation.map((name) => ({ name, default: effective(d, name) }))).filter((c) => c.layers).map((c) => [c.name, c.formula]);

  /** An object as a design, and what of it did not fit, each a phrase that names the key: `{ design, faults }`. */
  function read(object) {
    if (!object || typeof object !== 'object' || Array.isArray(object)) throw new Error('expected an object of names and values');
    const d = emptyDesign(object.profile === 'linked' ? 'linked' : ''), faults = [];
    const set = (k, v, label = k) => {
      const wrong = kinds.get(k).test(v);
      if (wrong) faults.push(`${label} (${wrong.replace(/^U/, 'u').replace(/\.$/, '')})`);
      else d.values.set(k, v);
    };
    for (const [k, raw] of Object.entries(object)) {
      const v = String(raw).trim();
      if (k === 'profile') {
        if (raw === 'classic') d.profile = 'classic';
        else if (raw !== 'linked') faults.push('profile (use classic or linked)');
      }
      else if (d.profile === 'linked' && k === 'toolbarGapUnits') {
        if (typeof raw === 'number' && raw >= 0 && raw <= 6) d.linked.set(k, raw);
        else faults.push('toolbarGapUnits (use a number from 0 to 6)');
      }
      else if (d.profile === 'linked' && Object.hasOwn(MODES, k)) {
        if (typeof raw === 'string' && Object.hasOwn(MODES[k], v)) d.linked.set(k, v);
        else faults.push(`${k} (use ${Object.keys(MODES[k]).join(' or ')})`);
      }
      else if (d.profile === 'linked' && Object.hasOwn(LINKED_KEYS, k)) {
        const name = LINKED_KEYS[k];
        if (Object.hasOwn(object, name)) faults.push(`${k} (already specified as ${name})`);
        else if (typeof raw !== 'number' && typeof raw !== 'string') faults.push(`${k} (use a number)`);
        else set(name, v, k);
      }
      else if (k === 'spacing' && d.profile === 'linked') {
        if ((typeof raw === 'number' || typeof raw === 'string') && LAYOUTS.includes(Number(v))) d.masters.set(k, Number(v));
        else faults.push('spacing (use 0.75, 1 or 1.25 in linked mode)');
      }
      else if (k === 'F') { if (/^\d+(\.\d+)?(px)?$/.test(v) && parseFloat(v) >= SIZE.min && parseFloat(v) <= SIZE.max) d.F = parseFloat(v); else faults.push(`F (use ${SIZE.min} to ${SIZE.max}px)`); }
      else if (k === 'scheme') { if (SCHEMES.includes(v)) d.scheme = v; else faults.push(`scheme ${v} (use light or dark)`); }
      else if (k === 'theme') { if (themeList.some((t) => t.id === v)) d.theme = v; else faults.push(`theme ${v} (use one of ${themeList.map((t) => t.id).join(', ')})`); }
      else if (COLORS.includes(k)) {
        const c = v.toLowerCase().replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3');
        if (isHex(c) || familiesFor(k).includes(c)) d.colors.set(k, c);
        else faults.push(`${k} (use #rrggbb or ${k === 'neutral' ? `one of ${GREYS.join(', ')}` : 'the name of a family'})`);
      }
      else if (Object.hasOwn(MASTERS, k)) { const n = Number(v), m = MASTERS[k]; if (v && n >= m.min && n <= m.max && Number.isInteger(n / m.step)) d.masters.set(k, n); else faults.push(`${k} (use ${m.min} to ${m.max} in steps of ${m.step})`); }
      else if (!kinds.has(k)) faults.push(`${k} (no such constant)`);
      else set(k, v);
    }
    for (const [k, v] of [...d.values]) keep(d, k, v); // once the theme and the masters are known, whatever their order
    return { design: d, faults };
  }

  /** A design as the object `read` takes. A scale is said by its one color; every constant that moved is said, a master's too. */
  function json(d) {
    const out = { F: `${d.F}px` };
    if (d.profile) out.profile = d.profile;
    if (d.profile === 'linked') {
      for (const [k, v] of d.linked) out[k] = v;
      for (const [key, name] of Object.entries(LINKED_KEYS)) if (d.values.has(name)) out[key] = Number(d.values.get(name));
    }
    if (d.scheme) out.scheme = d.scheme;
    if (d.theme) out.theme = d.theme;
    for (const scale of COLORS) if (d.colors.has(scale)) out[scale] = d.colors.get(scale);
    for (const [id, v] of d.masters) out[id] = v;
    for (const k of defaults.keys()) {
      if (d.profile === 'linked' && (Object.values(LINKED_KEYS).includes(k) || !d.values.has(k))) continue;
      if (effective(d, k) !== themed(d, k) || d.values.has(k)) out[k] = effective(d, k);
    }
    return out;
  }

  /** What the page's root carries for a design: the theme's name, the base theme's material and a scheme, where one is forced. */
  const attributes = (d, name) => Object.fromEntries(Object.entries({ 'data-affine-theme': name, 'data-profile': d.profile, 'data-material': themeOf(d)?.material, 'data-theme': d.scheme }).filter(([, v]) => v));
  const rootAttributes = (d, name) => Object.entries(attributes(d, name)).map(([k, v]) => `${k}="${v}"`).join(' ');
  /** Why a theme of one's own cannot have this name, or ''. */
  const nameFault = (name) => (!/^[a-z][a-z0-9-]*$/.test(name) ? 'Use small letters, digits and hyphens, starting with a letter.' : themeList.some((t) => t.id === name) ? 'A theme of the system has this name.' : '');

  /** An object as a design to write under a name, or an Error that names every fault: a page skips what does not fit and says so, a file for a project is whole or refused. */
  function whole(object, name) {
    const { design, faults } = read(object), wrong = nameFault(name);
    if (!Object.keys(object).length) throw new Error('the design is empty: it names nothing to set');
    if (wrong) throw new Error(`the id ${JSON.stringify(name)}: ${wrong}`);
    if (faults.length) throw new Error(`the design holds what the tokens do not take:\n${faults.map((f) => `  ${f}`).join('\n')}`);
    return design;
  }

  /** A design as one stylesheet for a project: everything that differs from the defaults, the base theme's values too, so it needs the token files before it and nothing else. `made` says who wrote it. */
  function css(d, name, made) {
    const root = `:root[data-affine-theme="${name}"]`, t = themeOf(d);
    const own = new Map(); // every declaration but the shadows, which are worked out again
    for (const [k, v] of t?.values ?? []) if (!defaults.has(k) && !/^--elevation-(h\d|inset-\d)$/.test(k)) own.set(k, v);
    for (const scale of COLORS) if (d.colors.has(scale)) for (const step of STEPS) own.set(`--color-${scale}-${step}`, stepsOf(d, scale)[step]);
    for (const k of defaults.keys()) if (effective(d, k) !== defaults.get(k)) own.set(k, effective(d, k));
    const block = (selector, list) => (list.length ? `${selector} {\n${list.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}\n` : '');
    // the base theme's faces: its imports, and its rules that set no token
    const bare = (t?.css ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
    const faces = [...bare.replace(IMPORT, '').matchAll(/[^{}]+\{[^{}]*\}/g)].map((m) => m[0].trim()).filter((rule) => !/\{\s*--/.test(rule)).map((rule) => rule.replaceAll(`"${t.id}"`, `"${name}"`));
    const toolbar = d.profile === 'linked' && d.linked.has('toolbarGapUnits')
      ? block(`${root} .scope[data-affine-spacing="toolbar"]`, [['--control-part-gap-units', d.linked.get('toolbarGapUnits')]]) : '';
    return `/* ${name}: a theme for Affine UI, ${made}.
   Link it after the token files and put this on the page's root: <html ${rootAttributes(d, name)}>
   To change it, paste this into the token editor:
   ${JSON.stringify(json(d)).replaceAll('*/', '*\\/')} */
${(bare.match(IMPORT) ?? []).map((i) => `${i}\n`).join('')}${block(root, [['font-size', `${d.F}px`], ...own])}${toolbar}${faces.map((f) => `${f}\n`).join('')}${castsMoved(d) ? block(`${root}, ${root} .scope, ${root} ui-tier`, casts(d)) : ''}`;
  }
  return { defaults, kinds, families, familiesFor, themes: themeList, themeOf, themed, masterOf, base, effective, keep, stepsOf, castsMoved, casts, read, whole, json, css, attributes, rootAttributes, nameFault };
}
