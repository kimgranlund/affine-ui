// The token editor: reads every constant from the token groups' own stylesheets and lets a reader change them on main,
// the kit's own scope, where every example of the catalog is drawn. The sidebar, the editor itself, keeps the system's defaults.
// Nothing is written back to the repo.
import { GREYS, hexOf, readFamilies, readPair, scaleOf } from './colour.js';
const ROOT = '../../';
const F = { min: 8, max: 40, start: 14 };
const $ = (id) => document.getElementById(id);
const kit = $('kit');
const items = $('kit-items');
const text = (url) => fetch(url).then((r) => (r.ok ? r.text() : ''));
const minus = (s) => String(s).replace('-', '\u2212');

/** Items not drawn, with the reason. */
const SKIP = { 'block-jig': 'the jig is a tuning panel for a whole page, and its example throws outside one' };
/** Examples that open in the top layer as soon as they are in the page: each is put in when asked for. */
const onDemand = (tag, markup) => tag === 'block-trigger' || (tag === 'block-nav-menu' && /<ui-disclosure[^>]* open/.test(markup));

const TITLES = { small: 'Small controls', levels: 'Container spacing', tiers: 'Page kinds', page: 'Page grid' };
const NAMES = { '--control-mg': 'Margin factor', '--control-icon-md-blend': 'Medium icon', '--radius-slope': 'Corner slope', '--radius-offset': 'Corner offset', '--type-step': 'Size step', '--type-floor': 'Smallest text', '--tiers-base': 'Product', '--page-factor': 'Margin factor', '--elevation-unit-share': 'Unit' };
const CHOICES = { '--radius-corner-style': ['round', 'squircle'], '--type-label-case': ['none', 'uppercase'] };
/** Bounds where the general rule in `kindOf` is too loose or too tight. */
const BOUNDS = { '--control-slot-slope': [1, 4], '--radius-slope': [0, 4], '--layout-sidebar-offset': [-64, 64], '--type-label-tracking': [-0.1, 0.5] };

const sentence = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const nameOf = (id, token) => NAMES[token] ?? sentence(token.slice(id.length + 3).replaceAll('-', ' ').replace(/^h(\d)/, 'height $1').replace(/^(light|dark) (.*)/, '$2, $1'));
/** A constant's note without what only the repo's records need: decision ids, dates and who confirmed it. */
const plain = (why) => sentence(why.replace(/ the user's input of [\d-]+ \((.*)\)$/, ' $1').replace(/\s*\([^()]*(?:rule N|\b[DL]-?\d{2,}|the user|\d{4}-\d\d)[^()]*\)/g, '').replace(/,? ?\b[DL]-?\d{2,3}\b/g, '').replace(/\s+([.,;:])/g, '$1').replace(/^x /, '\u00d7 ').trim());

/** What a constant accepts, from the kind of its default: a number with or without a unit, a choice, or text the browser must read. */
function kindOf(name, value) {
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
  const property = /easing$/.test(name) ? 'transition-timing-function' : 'font-family';
  return { test: (v) => (v && !/var\(|[;{}]/.test(v) && CSS.supports(property, v) ? '' : property === 'font-family' ? 'Use a list of font names.' : 'Use an easing, such as ease-out.') };
}

/** The group ids, in load order, read from tokens/registry.ts. Colour has inputs of its own (COLOURS) and materials come from the theme. */
async function groupIds() {
  const src = await text(`${ROOT}tokens/registry.ts`);
  return [...src.matchAll(/[f]rom '\.\/([\w-]+)\/\1\.manifest\.ts'/g)].map((m) => m[1]).filter((id) => id !== 'color' && id !== 'materials');
}

/** A group's constants: each declaration of its first `:root {` rule whose value is a literal, with the manifest's note as the reason. */
async function constantsOf(id) {
  const [css, manifest] = await Promise.all([text(`${ROOT}tokens/${id}/${id}.css`), text(`${ROOT}tokens/${id}/${id}.manifest.ts`)]);
  const notes = new Map([...manifest.matchAll(/name: "(--[\w-]+)", default: .*?note: ("(?:[^"\\]|\\.)*")/g)].map((m) => [m[1], JSON.parse(m[2])]));
  const block = css.match(/^:root \{\n([\s\S]*?)^\}/m)?.[1] ?? '';
  const out = [];
  for (const line of block.split('\n')) {
    const m = line.match(/^\s*(--[\w-]+):\s*([^;]+);/);
    if (!m || /var\(|calc\(|max\(|min\(|clamp\(/.test(m[2])) continue;
    out.push({ name: m[1], value: m[2].trim(), why: plain(notes.get(m[1]) ?? '') });
  }
  return out;
}

/** An @import and its address, which may hold a semicolon itself (Google Fonts' wght@500;700). */
const IMPORT = /@import\s+(?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"[^"]*"|'[^']*')[^;]*;/g;
/** A stylesheet whose root rules are moved onto main, so its tokens resolve there and not on the page. @imports go first. */
function scopedSheet(css) {
  const imports = [...css.matchAll(IMPORT)].map((m) => m[0]);
  const style = document.createElement('style');
  style.textContent = `${imports.join('\n')}\n${css.replace(IMPORT, '').replaceAll(':root', '#kit')}`;
  return style;
}

/** The themes, read from tokens/themes/registry.ts: each one's built stylesheet, its material and the declarations it makes. */
async function themes() {
  const src = await text(`${ROOT}tokens/themes/registry.ts`);
  const ids = [...src.matchAll(/[f]rom '\.\/([\w-]+)\.theme\.ts'/g)].map((m) => m[1]);
  return Promise.all(ids.map(async (id) => {
    const [css, manifest] = await Promise.all([text(`${ROOT}tokens/tokens.theme-${id}.css`), text(`${ROOT}tokens/themes/${id}.theme.ts`)]);
    const about = plain((manifest.match(/sentence: (['"])((?:\\.|(?!\1).)*)\1/)?.[2] ?? '').replace(/\\(.)/g, '$1'));
    const values = new Map([...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((m) => [m[1], m[2].trim()]));
    return { id, css, values, about, material: css.match(/data-material="([\w-]+)"/)?.[1] ?? '' };
  }));
}

/** The controls that move a whole set at once. Density and depth are one constant each, so they are that constant under another scale.
    Spacing and curvature have none: each works out several, which sit over the theme's values and under the reader's own. */
const MASTERS = {
  density: { title: 'Density', min: -4, max: 4, step: 1, token: '--control-margin-offset', to: (d) => `${-1 - d}px`, from: (v) => -1 - parseFloat(v),
    show: (d) => (d > 0 ? `+${d}` : minus(d)), why: 'Pixels taken off the margin. It moves control heights, gutters, the gaps between controls and the shadows. Right is tighter' },
  spacing: { title: 'Spacing', min: 0.5, max: 3, step: 0.5, lead: '--levels-surface-factor', from: Number, show: (s) => `${s}\u00d7`,
    why: 'Multiplies the room between fields and inside cards, dialogs, sidebars and the page. The gap between fields takes whole steps, so it stays on whole pixels',
    // half of H is odd, so the gap between fields is whole only at whole steps
    set: (s) => ({ '--levels-group-gap-factor': 0.5 * Math.round(s), '--levels-surface-factor': s, '--levels-dialog-factor': s, '--levels-region-factor': s, '--page-factor': s }) },
  curvature: { title: 'Curvature', min: 0, max: 2, step: 0.25, lead: '--radius-slope', from: Number, show: (c) => (c === 0 ? 'Square' : c === 2 ? 'Pill' : `${c}\u00d7`),
    why: 'Multiplies the corners of controls, cards and dialogs. A card stops growing at 1, and 2 makes every control a pill',
    // at 2 the offset is dropped, so a control is a pill at every density
    set: (c) => ({ '--radius-slope': c, '--radius-offset': `${c === 2 || c === 0 ? 0 : -6 * c}px`, '--radius-surface-factor': 0.5 * Math.min(c, 1), '--radius-corner-factor': c }) },
  depth: { title: 'Depth', min: 0, max: 3, step: 0.25, token: '--elevation-unit-share', to: (d) => String(0.75 * d), from: (v) => Number(v) / 0.75,
    show: (d) => (d === 0 ? 'Flat' : `${round(d)}\u00d7`), why: 'Multiplies the length of every shadow' },
};
/** The six colour scales. Each takes one value, a family's name or #rrggbb, and colour.js works out its steps, which sit over the theme's. */
const COLOURS = {
  neutral: ['Neutral', 'Grounds, lines and text. Keeps its lightness and takes a tint of the colour'],
  accent: ['Accent', 'Primary buttons, links, what is chosen and the focus ring'],
  critical: ['Critical', 'Errors and what cannot be undone'],
  warning: ['Warning', 'A risk that has not failed'],
  success: ['Success', 'Something finished as asked'],
  information: ['Information', 'A neutral fact worth notice'],
};
const COLOUR_NAMES = Object.keys(COLOURS);
const STEPS = [...Array.from({ length: 12 }, (_, i) => [`${i + 1}`, `a${i + 1}`]).flat(), 'contrast'];
const colourRows = new Map(); // scale -> { row, select, swatch, own }
let families = new Map(), colourDefaults = new Map(); // tokens.palettes.css's families; tokens.color.css's own declarations
const isHex = (v) => /^#[0-9a-f]{6}$/.test(v);
const familiesFor = (scale) => (scale === 'neutral' ? GREYS : [...families.keys()]);
/** Why a scale cannot take a value, or ''. */
const colourFault = (scale, v) => (isHex(v) || familiesFor(scale).includes(v) ? '' : `use #rrggbb or ${scale === 'neutral' ? `one of ${GREYS.join(', ')}` : 'the name of a family'}`);
const worked = new Map(); // scale -> [value, its declarations], so a frame that moves something else works nothing out
function stepsOf(scale) {
  const v = state.colours.get(scale);
  if (worked.get(scale)?.[0] !== v) worked.set(scale, [v, scaleOf(v, families, scale === 'neutral')]);
  return worked.get(scale)[1];
}
/** The colour a scale stands at, as #rrggbb: the reader's own, else its step 9 in light. */
function colourAt(scale) {
  const v = state.colours.get(scale), nine = `--color-${scale}-9`;
  if (v && isHex(v)) return v;
  return hexOf(readPair(v ? families.get(v).css[9] : themeNow()?.values.get(nine) ?? colourDefaults.get(nine))[0]);
}
const masterRows = new Map(); // id -> { row, slider, out }

const defaults = new Map(); // name -> the system's value
const state = { F: F.start, scheme: '', theme: '', colours: new Map(), masters: new Map(), values: new Map() }; // colours: scale -> a family or #rrggbb; masters: spacing and curvature, where moved; values: name -> the reader's value
let themeList = [];
const grids = []; // the three grids of cards
const fields = new Map(); // name -> { row, field, input, kind, title, why, group }
const themeNow = () => themeList.find((t) => t.id === state.theme);
/** The theme's value of a constant, else the system's. */
const themed = (name) => themeNow()?.values.get(name) ?? defaults.get(name);
/** The master that sets a constant now, if one does. */
const masterOf = (name) => [...state.masters.keys()].find((id) => name in MASTERS[id].set(1));
/** A constant before the reader's own change: a moved master's value, else the theme's, else the system's. */
const base = (name) => { const id = masterOf(name); return id ? String(MASTERS[id].set(state.masters.get(id))[name]) : themed(name); };
/** Keeps a reader's value only where it differs from what is under it, so a master or a theme moved later still reaches the rest. */
const keep = (name, value) => { if (value === base(name)) state.values.delete(name); else state.values.set(name, value); };
/** Where a master stands: where it was put, else where its constant is. */
const standing = (id) => { const m = MASTERS[id]; return m.token ? m.from(effective(m.token)) : state.masters.get(id) ?? m.from(themed(m.lead)); };
const masterMoved = (id) => (MASTERS[id].token ? isChanged(MASTERS[id].token) : state.masters.has(id));
const isChanged = (name) => state.values.has(name) && state.values.get(name) !== base(name);
const effective = (name) => state.values.get(name) ?? base(name);
const changedNames = () => [...defaults.keys()].filter(isChanged);

/** The shadows, worked out from the elevation constants as the build does (scripts/theme.mjs, elevationCasts), which no page can load. */
function casts() {
  const s = (key) => effective(`--elevation-${key}`), n = (key) => Number(s(key)), fig = (x) => Number(x.toPrecision(7));
  const rgb = (scheme) => s(`${scheme}-shade`).slice(4, -1);
  const len = (k) => (k === 0 ? '0' : `calc(${fig(k)} * var(--control-margin))`);
  const layer = (inset, y, blur, spread, light, dark) => `${inset}0 ${len(y)} ${len(blur)} ${len(spread)} light-dark(rgb(${rgb('light')} / ${fig(light)}), rgb(${rgb('dark')} / ${fig(dark)}))`;
  const alpha = (scheme, inset, i, keys) => { const d = n(`${scheme}-${inset}decay`); return (n(`${scheme}-${inset}budget`) * (1 - d) * d ** i) / (1 - d ** keys); };
  const q = n('unit-share'), out = {};
  for (const h of ['h1', 'h2', 'h3', 'h4', 'h5', 'inset-1', 'inset-2']) {
    const scale = n(`${h}-scale`), keys = n(`${h}-keys`), inset = h.startsWith('inset');
    const layers = inset ? [] : [layer('', q * n('contact-drop'), q * n('contact-blur'), 0, n('light-contact') / (1 + scale), n('dark-contact') / (1 + scale))];
    for (let i = 0; i < keys; i++) {
      const y = q * (inset ? 1 : 2) * scale * n('ratio') ** (i + 1 - keys), kind = inset ? 'inset-' : '';
      layers.push(layer(inset ? 'inset ' : '', y, n('blur') * y, inset ? 0 : -n('spread') * y, alpha('light', kind, i, keys), alpha('dark', kind, i, keys)));
    }
    out[`--elevation-${h}`] = layers.join(', ');
  }
  return out;
}
const castSheet = document.createElement('style'); // its id is doubled: a theme's casts sit under #kit[data-affine-theme], which outranks #kit
const castsMoved = () => [...defaults.keys()].some((k) => k.startsWith('--elevation-') && effective(k) !== defaults.get(k));
function applyCasts() {
  castSheet.textContent = castsMoved() ? `#kit#kit, #kit#kit .scope, #kit#kit ui-tier { ${Object.entries(casts()).map(([k, v]) => `${k}: ${v};`).join(' ')} }` : '';
}

/** The sizes shown above the kit, each measured at F, F + 1 and F + 2, since a line such as 4F - 26 holds only at the default constants. */
const SIZES = [['Height H', '--control-height'], ['Slot S', '--control-slot'], ['Margin M', '--control-margin'], ['Corner', '--radius-control'], ['Field gap', '--levels-group-gap'], ['Card padding', '--levels-surface-padding'], ['Heading', '--type-heading']];
const round = (n) => Math.round(n * 100) / 100;
function buildSizes() {
  for (let i = 0; i < 3; i++) $('kit-probes').append(el('div', { class: 'scope' }, ...SIZES.map(([, token]) => el('div', { style: `width: var(${token})` }))));
  for (const [title] of SIZES) $('kit-sizes').append(el('div', {}, el('dt', {}, title), el('dd', {}, el('span', {}), el('span', { 'data-line': '' }))));
}
function showSizes() {
  const probes = [...$('kit-probes').children];
  probes.forEach((p, i) => { p.style.fontSize = `${state.F + i}px`; });
  SIZES.forEach((_, i) => {
    const [a, b, c] = probes.map((p) => p.children[i].getBoundingClientRect().width);
    const slope = round(b - a), offset = round(a - slope * state.F), dd = $('kit-sizes').children[i].lastElementChild;
    const line = `${slope === 1 ? '' : slope}F${offset ? ` ${offset < 0 ? '\u2212' : '+'} ${Math.abs(offset)}` : ''}`;
    dd.firstElementChild.textContent = `${round(a)}px`;
    dd.lastElementChild.textContent = Math.abs(c - b - (b - a)) > 0.05 ? 'at its limit' : slope === 0 ? 'fixed' : line;
  });
}

function fault(name, message) {
  const f = fields.get(name);
  f.bad = !!message;
  if (message) f.field.setAttribute('error', message); else f.field.removeAttribute('error');
}
const shown = (kind, value) => (kind.number ? String(parseFloat(value)) : value);

function applyAll() {
  kit.style.fontSize = `${state.F}px`;
  for (const name of defaults.keys()) if (effective(name) !== themed(name)) kit.style.setProperty(name, effective(name)); else kit.style.removeProperty(name);
  for (const scale of COLOUR_NAMES) {
    const steps = state.colours.has(scale) ? stepsOf(scale) : null;
    for (const step of STEPS) if (steps) kit.style.setProperty(`--color-${scale}-${step}`, steps[step]); else kit.style.removeProperty(`--color-${scale}-${step}`);
  }
  if (state.scheme) kit.dataset.theme = state.scheme; else delete kit.dataset.theme;
  const t = themeNow();
  if (t) kit.dataset.affineTheme = t.id; else delete kit.dataset.affineTheme;
  if (t?.material) kit.dataset.material = t.material; else delete kit.dataset.material;
  applyCasts();

  const changed = new Set(changedNames()), only = $('ed-changed').checked;
  for (const [name, f] of fields) {
    f.row.toggleAttribute('data-changed', changed.has(name) || !!f.bad);
    f.row.hidden = only && !changed.has(name) && !f.bad;
    const want = shown(f.kind, effective(name));
    if (!f.bad && !f.input.matches(':focus-within') && f.input.value !== want) f.input.value = want;
  }
  for (const [scale, r] of colourRows) {
    const v = state.colours.get(scale) ?? '', at = colourAt(scale);
    r.row.toggleAttribute('data-changed', !!v);
    r.row.hidden = only && !v;
    if (r.swatch.value !== at) r.swatch.value = at;
    // a colour that is no family is an option of its own, so the select can say it
    if (isHex(v)) { if (r.own.value !== v) { r.own.value = v; r.own.textContent = v; } if (!r.own.isConnected) r.list.append(r.own); }
    else r.own.remove();
    if (r.select.value !== v) r.select.value = v;
  }
  $('ed-colours').hidden = only && !state.colours.size;
  $('ed-colours').querySelector('.count').textContent = state.colours.size ? `${state.colours.size} of ${colourRows.size}` : `${colourRows.size}`;
  for (const [id, r] of masterRows) {
    const at = standing(id);
    r.row.toggleAttribute('data-changed', masterMoved(id));
    r.out.textContent = MASTERS[id].show(at);
    if (Number(r.slider.value) !== at) r.slider.value = String(at);
  }
  for (const d of $('ed-groups').children) {
    const rows = [...d.querySelectorAll('.ed-row')], c = rows.filter((r) => changed.has(r.dataset.name)).length;
    d.querySelector('.count').textContent = c ? `${c} of ${rows.length}` : `${rows.length}`;
    d.hidden = rows.every((r) => r.hidden);
  }
  $('ed-none').hidden = !only || state.masters.size > 0 || state.colours.size > 0 || [...$('ed-groups').children].some((d) => !d.hidden);
  $('ed-reset').disabled = !changed.size && !state.masters.size && !state.colours.size && !state.scheme && !state.theme && state.F === F.start && ![...fields.values()].some((f) => f.bad);
  if (!$('ed-json').matches(':focus-within')) $('ed-json').value = JSON.stringify(toJson(), null, 2);
  if (!$('ed-f').matches(':focus-within')) $('ed-f').value = String(state.F);
  if ($('ed-f-slider').value !== String(state.F)) $('ed-f-slider').value = String(state.F);
  if ($('ed-scheme').value !== (state.scheme || 'system')) $('ed-scheme').value = state.scheme || 'system';
  if ($('ed-theme').value !== state.theme) $('ed-theme').value = state.theme;
  showSizes();
  grids.forEach(repack);
}
let frame = 0;
const applySoon = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(applyAll); };

function toJson() {
  const out = { F: `${state.F}px` };
  if (state.scheme) out.scheme = state.scheme;
  if (state.theme) out.theme = state.theme;
  for (const scale of COLOUR_NAMES) if (state.colours.has(scale)) out[scale] = state.colours.get(scale);
  for (const [id, v] of state.masters) out[id] = v;
  // a scale is said by its one colour: colour.js works out its steps. Every constant that moved, a master's too, so the JSON says all of it without this page
  for (const k of defaults.keys()) if (effective(k) !== themed(k)) out[k] = effective(k);
  return out;
}

function fromJson(src) {
  const obj = JSON.parse(src.match(/\{[\s\S]*\}/)?.[0] ?? src); // an agent's reply often has a fence or a sentence around the object
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('expected an object of names and values');
  const skipped = [];
  resetState();
  for (const [k, raw] of Object.entries(obj)) {
    const v = String(raw).trim();
    if (k === 'F') { if (/^[\d.]+(px)?$/.test(v) && parseFloat(v) >= F.min && parseFloat(v) <= F.max) state.F = parseFloat(v); else skipped.push(`F (use ${F.min} to ${F.max}px)`); }
    else if (k === 'scheme') { if (['light', 'dark'].includes(v)) state.scheme = v; else skipped.push(`scheme ${v}`); }
    else if (k === 'theme') { if (themeList.some((t) => t.id === v)) state.theme = v; else skipped.push(`theme ${v}`); }
    else if (Object.hasOwn(COLOURS, k)) {
      const c = v.toLowerCase().replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3'), wrong = colourFault(k, c);
      if (wrong) skipped.push(`${k} (${wrong})`); else state.colours.set(k, c);
    }
    else if (MASTERS[k]?.set) { const n = Number(v), m = MASTERS[k]; if (v && n >= m.min && n <= m.max && Number.isInteger(n / m.step)) state.masters.set(k, n); else skipped.push(`${k} (use ${m.min} to ${m.max} in steps of ${m.step})`); }
    else if (!fields.has(k)) skipped.push(`${k} (no such constant)`);
    else { const wrong = fields.get(k).kind.test(v); if (wrong) skipped.push(`${k} (${wrong.replace(/^U/, 'u').replace(/\.$/, '')})`); else state.values.set(k, v); }
  }
  for (const [k, v] of [...state.values]) keep(k, v); // once the theme and the masters are known, whatever their order
  return skipped;
}

/** What the page's root carries for this design: the theme's name, the base theme's material and a scheme, where one is forced. */
const rootAttributes = (name) => Object.entries({ 'data-affine-theme': name, 'data-material': themeNow()?.material, 'data-theme': state.scheme }).filter(([, v]) => v).map(([k, v]) => `${k}="${v}"`).join(' ');

/** The design as one stylesheet for a project, in the shape of the system's own theme files (scripts/theme.mjs, themeCss): everything that differs from
    the defaults, the base theme's values too, so it needs the token files before it and nothing else. */
function toCss(name) {
  const root = `:root[data-affine-theme="${name}"]`, t = themeNow();
  const own = new Map(); // every declaration but the shadows, which are worked out again
  for (const [k, v] of t?.values ?? []) if (!defaults.has(k) && !/^--elevation-(h\d|inset-\d)$/.test(k)) own.set(k, v);
  for (const scale of COLOUR_NAMES) if (state.colours.has(scale)) for (const step of STEPS) own.set(`--color-${scale}-${step}`, stepsOf(scale)[step]);
  for (const k of defaults.keys()) if (effective(k) !== defaults.get(k)) own.set(k, effective(k));
  const block = (selector, list) => (list.length ? `${selector} {\n${list.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}\n` : '');
  // the base theme's faces: its imports, and its rules that set no token
  const bare = (t?.css ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
  const faces = [...bare.replace(IMPORT, '').matchAll(/[^{}]+\{[^{}]*\}/g)].map((m) => m[0].trim()).filter((rule) => !/\{\s*--/.test(rule)).map((rule) => rule.replaceAll(`"${t.id}"`, `"${name}"`));
  return `/* ${name}: a theme for Affine UI, made in the token editor.
   Link it after the token files and put this on the page's root: <html ${rootAttributes(name)}>
   To change it, paste this into the editor:
   ${JSON.stringify(toJson())} */
${(bare.match(IMPORT) ?? []).map((i) => `${i}\n`).join('')}${block(root, [['font-size', `${state.F}px`], ...own])}${faces.map((f) => `${f}\n`).join('')}${castsMoved() ? block(`${root}, ${root} .scope, ${root} ui-tier`, Object.entries(casts())) : ''}`;
}

/** What a constant takes, in words an agent can follow; the same limits `kindOf` tests. */
function takes(name, kind) {
  if (kind.choices) return kind.choices.map((c) => `"${c}"`).join(' or ');
  if (kind.number) return `${kind.whole ? 'whole number, ' : ''}${kind.min}${kind.unit} to ${kind.max}${kind.unit}`;
  return /-shade$/.test(name) ? 'rgb(r g b), 0 to 255 each' : /easing$/.test(name) ? 'a CSS easing' : 'a CSS font-family list; no font is loaded for you, so end with a generic family';
}

/** The instructions another agent needs to write JSON that Apply takes: made from the page's own constants, limits and themes, so they cannot fall behind. */
function agentBrief() {
  const master = (id) => { const m = MASTERS[id]; return `${m.min} to ${m.max} in steps of ${m.step}`; };
  const sets = (id) => Object.keys(MASTERS[id].set(1)).join(', ');
  const themeLine = (t) => {
    const own = [...defaults.keys()].filter((k) => t.values.has(k) && t.values.get(k) !== defaults.get(k)).map((k) => `${k}: ${t.values.get(k)}`);
    return `- "${t.id}": ${t.about}${own.length ? ` Sets ${own.join('; ')}.` : ''}`;
  };
  const groups = [...$('ed-groups').children].map((d) => {
    const rows = [...d.querySelectorAll('.ed-row')].map(({ dataset: { name } }) => {
      const f = fields.get(name);
      return `- ${name} (default ${defaults.get(name)}; ${takes(name, f.kind)})${f.why ? `: ${f.why}` : ''}`;
    });
    return `### ${d.querySelector('[data-part="summary"]').firstChild.textContent.trim()}\n${rows.join('\n')}`;
  });
  return `# Write a design for the Affine UI token editor

Turn the design I describe (a brand, a mood, a screenshot, another design system) into one JSON object that I will paste into the token editor. If I have not described one, ask me for it first.

## What to return

Return one JSON object, and after it at most three short sentences on what you chose or left out. It is flat: every key is one listed below, and every value is a string or a number. No comments, no nesting, no other keys. Leave out whatever stays at its default.

The object replaces everything in the editor; it is not merged with what is there. A key or a value that does not fit is skipped and listed on the page; if I send you that list, return the whole object again, corrected.

## Keys that are not constants

- "F": the font size every length derives from, ${F.min}px to ${F.max}px. Default "${F.start}px".
- "scheme": "light" or "dark". Leave it out to follow the reader's system.
- "theme": one of the themes below. Leave it out for the default look.
- "spacing": ${master('spacing')}, default 1. Multiplies the room between fields and inside cards, dialogs, sidebars and the page. It sets ${sets('spacing')}.
- "curvature": ${master('curvature')}, default 1. 0 is square, 2 makes every control a pill. It sets ${sets('curvature')}.

## Colours

Each key sets one scale of twelve steps for light and dark, and takes a colour as "#rrggbb" or the name of a family. Leave one out to keep the theme's.

${COLOUR_NAMES.map((c) => `- "${c}": ${COLOURS[c][1]}. Now ${colourAt(c)}${state.colours.has(c) ? '' : ', from the theme or the default'}.`).join('\n')}

Families: ${[...families].map(([id, f]) => `${id} ${hexOf(f.light[8])}`).join(', ')}.

- A brand colour goes in "accent" as it is: it becomes the ground of a primary button, unchanged, with white or black text chosen for it. The other steps, for tints, hovers and text, are worked out from it. Only a colour too near the page's ground (almost white in light, very dark in dark) is moved in that scheme, so that a button still shows.
- The accent also draws thin things straight on the page: a slider's track, a progress bar, a spinner, a chosen checkbox or switch. In a light scheme a light colour (amber, lime, mint, sky, yellow, or anything as light) all but vanishes there. If the brand has a darker colour as well, put that one in "accent"; if the light colour is the only one, or has to be on the buttons, use "scheme": "dark". Say which you did.
- There is one accent and no key for a second brand colour. Leave the second one out, or let it tint "neutral" if its hue suits the page, and say so; do not put it in "information" or another status, where it would mean something it does not.
- "neutral" takes only a tint: its lightness stays, and a strong colour is toned down. The families that fit it are ${GREYS.join(', ')}, and all of them are close to grey. For grounds that read as warm, or as leaning toward any hue, give a colour of that hue instead: "#a16207" gives cream, "#b45309" peach. A light brand colour that is not the accent can go here, as a tint of the whole page.
- Leave critical red, warning amber or orange and success green unless I ask, and keep the accent clear of them.
- Do not write a single step such as "--color-accent-9": it is skipped.

## Which value wins

A constant you write wins over "spacing" and "curvature", which win over the theme, which wins over the default. A colour you write wins over the theme's. So do not write a constant that "spacing" or "curvature" already sets, unless you mean to depart from it.

## How the sizes work

At the defaults, in pixels: icon slot S = 2F - 8, margin M = F - 9, control height H = S + 2M = 4F - 26, control corner = F - 6 (never more than H / 2). At F = 14 that is S 20, M 5, H 30, corner 8.

- Set the look in this order: F, theme, colours, spacing, curvature, density, depth. Reach for a single constant only for what is still wrong.
- Density is --control-margin-offset: "-1px" is the default, and each pixel less takes 2px off every control's height. Stay between "-5px" (tight) and "3px" (roomy).
- Font size and density add up: H = 4F - 24 + 2 x (--control-margin-offset in px). Work it out before you answer and keep H at 24 or more, the smallest comfortable target for a pointer. At F = 12 that means no less than "0px"; at F = 13, "-2px"; at F = 14, "-4px".
- Depth is --elevation-unit-share: 0.75 is the default, 0 is flat, 2.25 is three times as deep.
- Nothing is rounded. Prefer values that give whole pixels at your F. A whole step of curvature always does; a step between may leave a corner on part of a pixel.

## Themes

${themeList.map(themeLine).join('\n')}

## Constants

Write each value with the unit its default has. "\u00d7" in a note means "times".

${groups.join('\n\n')}

## Example

\`\`\`json
${JSON.stringify({ F: '16px', scheme: 'light', accent: '#0f766e', neutral: 'sage', spacing: 2, curvature: 0.5, '--control-margin-offset': '-3px' }, null, 2)}
\`\`\`

## What the editor holds now

Start from this if I ask for a change to it.

\`\`\`json
${JSON.stringify(toJson(), null, 2)}
\`\`\`
`;
}

function resetState() {
  Object.assign(state, { F: F.start, scheme: '', theme: '' });
  state.values.clear();
  state.colours.clear();
  state.masters.clear();
  for (const name of fields.keys()) fault(name, '');
}

function say(message, tone, box = $('ed-msg')) {
  box.querySelector('[data-part="description"]').textContent = message;
  box.dataset.tone = tone;
  box.hidden = false;
}

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  e.append(...children);
  return e;
}

function rowOf(id, c) {
  const kind = kindOf(c.name, c.value), title = nameOf(id, c.name), value = shown(kind, c.value);
  const input = kind.choices ? el('ui-select', { value }, el('div', { 'data-part': 'list' }, ...kind.choices.map((v) => el('ui-option', { value: v }, sentence(v)))))
    : kind.number ? el('ui-number', { value, min: kind.min, max: kind.max, step: kind.step, unit: kind.unit || false })
      : el('ui-input', { value, spellcheck: 'false' });
  const reset = el('ui-button', { variant: 'quiet', 'aria-label': `Reset ${title}` }, el('ui-icon', { name: 'arrow-counter-clockwise' }));
  const field = el('ui-field', { label: title, layout: 'inline', help: `${c.why} (${c.name})` }, input);
  const row = el('div', { class: 'ed-row', 'data-name': c.name }, field, reset);
  const read = () => {
    const typed = String(input.value ?? '').trim(), v = kind.number && typed ? typed + kind.unit : typed, wrong = kind.test(v);
    fault(c.name, wrong);
    if (!wrong) keep(c.name, v);
    applySoon();
  };
  input.addEventListener('input', read);
  reset.addEventListener('click', () => { state.values.delete(c.name); fault(c.name, ''); input.value = shown(kind, base(c.name)); applyAll(); input.focus(); });
  fields.set(c.name, { row, field, input, kind, why: c.why });
  return row;
}

function buildColours() {
  for (const scale of COLOUR_NAMES) {
    const [title, why] = COLOURS[scale], own = el('ui-option', { value: '' });
    const list = el('div', { 'data-part': 'list' }, el('ui-option', { value: '' }, 'Default'), ...familiesFor(scale).map((id) =>
      el('ui-option', { value: id }, sentence(id), el('span', { 'data-part': 'end' }, el('span', { class: 'ed-dot', style: `background: ${hexOf(families.get(id).light[8])}` })))));
    const select = el('ui-select', { value: '' }, list);
    const swatch = el('input', { type: 'color', class: 'ed-swatch', 'aria-label': `${title}, any colour` });
    const reset = el('ui-button', { variant: 'quiet', 'aria-label': `Reset ${title}` }, el('ui-icon', { name: 'arrow-counter-clockwise' }));
    const row = el('div', { class: 'ed-row ed-colour', 'data-colour': scale }, el('ui-field', { label: title, layout: 'inline', help: why }, select), swatch, reset);
    const put = (v) => { if (v) state.colours.set(scale, v); else state.colours.delete(scale); };
    select.addEventListener('input', () => { put(select.value ?? ''); applyAll(); });
    swatch.addEventListener('input', () => { put(swatch.value); applySoon(); });
    reset.addEventListener('click', () => { put(''); applyAll(); swatch.focus(); });
    colourRows.set(scale, { row, select, swatch, own, list });
    $('ed-colour-rows').append(row);
  }
}

function buildMasters() {
  for (const [id, m] of Object.entries(MASTERS)) {
    const slider = el('ui-slider', { min: m.min, max: m.max, step: m.step, value: standing(id) }), out = el('span', { class: 'ed-out' });
    const reset = el('ui-button', { variant: 'quiet', 'aria-label': `Reset ${m.title}` }, el('ui-icon', { name: 'arrow-counter-clockwise' }));
    const row = el('div', { class: 'ed-row ed-master', 'data-master': id }, el('ui-field', { label: m.title, layout: 'inline', help: m.why }, slider), out, reset);
    slider.addEventListener('input', () => {
      const n = Number(slider.value);
      if (m.token) { fault(m.token, ''); keep(m.token, m.to(n)); } else state.masters.set(id, n);
      applySoon();
    });
    reset.addEventListener('click', () => { if (m.token) { fault(m.token, ''); state.values.delete(m.token); } else state.masters.delete(id); applyAll(); slider.focus(); });
    masterRows.set(id, { row, slider, out });
    $('ed-masters').append(row);
  }
}

function help(event) {
  const scale = event.target.closest?.('.ed-colour')?.dataset.colour;
  if (scale) {
    $('help-name').textContent = `--color-${scale}-1 to 12`;
    $('help-why').textContent = `${COLOURS[scale][1]}. ${state.colours.has(scale) ? 'You set' : themeNow()?.values.has(`--color-${scale}-9`) ? 'The theme sets' : 'Default'} ${colourAt(scale)}.`;
    return;
  }
  const master = MASTERS[event.target.closest?.('.ed-master')?.dataset.master];
  if (master) {
    $('help-name').textContent = master.token ?? Object.keys(master.set(1)).join(', ');
    $('help-why').textContent = `${master.why}.`;
    return;
  }
  const name = event.target.closest?.('.ed-row')?.dataset.name;
  if (!name) return;
  $('help-name').textContent = name;
  $('help-why').textContent = `${fields.get(name).why}. ${masterOf(name) ? `${MASTERS[masterOf(name)].title} sets` : themeNow()?.values.has(name) ? 'The theme sets' : 'Default'} ${minus(base(name))}.`.replace('..', '.');
}

async function buildEditor() {
  const ids = await groupIds();
  const groups = await Promise.all(ids.map(async (id) => ({ id, constants: await constantsOf(id) })));
  for (const g of groups) {
    if (!g.constants.length) continue;
    for (const c of g.constants) defaults.set(c.name, c.value);
    $('ed-groups').append(el('ui-disclosure', { open: g.id === 'control' },
      el('h3', {}, el('span', { 'data-part': 'summary' }, `${TITLES[g.id] ?? sentence(g.id)} `, el('span', { class: 'count' }, String(g.constants.length)))),
      el('div', { 'data-part': 'panel' }, el('ui-stack', { gap: 'group' }, ...g.constants.map((c) => rowOf(g.id, c))))));
  }
}

async function buildThemes() {
  // the colour tokens again, moved onto main, so a theme or a scheme set there resolves there alone
  const [colour, palettes] = await Promise.all([text(`${ROOT}tokens/tokens.color.css`), text(`${ROOT}tokens/tokens.palettes.css`)]);
  document.head.append(scopedSheet(colour));
  colourDefaults = new Map([...colour.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((m) => [m[1], m[2].trim()]));
  families = readFamilies(palettes);
  themeList = await themes();
  const list = $('ed-theme').querySelector('[data-part="list"]');
  for (const t of themeList) {
    document.head.append(scopedSheet(t.css));
    list.append(el('ui-option', { value: t.id }, sentence(t.id.replace('-', ' '))));
  }
  document.head.append(castSheet); // after the themes, which set casts of their own
}

/** Every item of the catalog, with the files each one loads: its private parts' stylesheets first, then its own. */
async function buildKit() {
  const catalog = JSON.parse(await text(`${ROOT}kit/catalog.json`));
  const layers = [['Components', catalog.components, (x) => x.tag], ['Patterns', catalog.patterns, (x) => x.selector ?? x.id], ['Blocks', catalog.blocks, (x) => x.tag]];
  const css = new Set(), js = new Set();
  // the shells' files load too: the page is one
  for (const it of [...layers.flatMap(([, list]) => list), ...(catalog.shells ?? [])]) {
    for (const f of [...(it.private ?? []).flatMap((p) => p.load?.css ?? []), ...(it.load?.css ?? [])]) css.add(f);
    for (const f of [it.load?.define, it.load?.script]) if (f) js.add(f);
  }
  const before = document.querySelector('link[href="editor.css"]');
  for (const f of css) document.head.insertBefore(el('link', { rel: 'stylesheet', href: ROOT + f }), before);
  const failed = [];
  await Promise.all([...js].map((f) => import(ROOT + f).catch(() => failed.push(f))));
  return { layers, failed };
}

/** One example. Its markup is the catalog's own, from this repo; autofocus goes, so no example takes the page's focus and scroll. */
function exampleOf(tag, ex) {
  const specimen = el('div', { 'data-part': 'specimen' });
  const fill = () => {
    specimen.innerHTML = ex.markup.replace(/ autofocus(="[^"]*")?(?=[\s>])/g, '');
  };
  const head = el('header', {}, el('ui-text', { variant: 'caption' }, ex.title));
  if (!onDemand(tag, ex.markup)) fill();
  else {
    const button = el('ui-button', { size: 'sm' }, 'Show');
    button.addEventListener('click', () => {
      if (specimen.childElementCount) specimen.textContent = ''; else fill();
      button.textContent = specimen.childElementCount ? 'Hide' : 'Show';
    });
    head.append(button);
  }
  return el('div', { class: 'kit-ex' }, head, specimen);
}

/** The columns that fit, by the stylesheet's own rule (22em each): the computed list also counts a column a card was given before. */
const columnsOf = (grid) => { const s = getComputedStyle(grid), gap = parseFloat(s.columnGap) || 0; return Math.max(1, Math.floor((grid.clientWidth + gap) / (22 * parseFloat(s.fontSize) + gap))); };
/** Gives each shown card the column that is shortest so far. */
function pack(grid) {
  const columns = columnsOf(grid), tall = Array(columns).fill(0);
  for (const card of grid.children) {
    if (card.hidden) continue;
    const c = tall.indexOf(Math.min(...tall));
    card.style.gridColumn = String(c + 1);
    tall[c] += card.offsetHeight;
  }
}
const sizes = new ResizeObserver((entries) => {
  const gap = parseFloat(getComputedStyle(grids[0]).columnGap) || 0;
  for (const { target } of entries) target.style.gridRowEnd = `span ${Math.ceil((target.offsetHeight + gap) / 4)}`;
});
/** Packs a grid again when the number of columns that fit has changed: the window's width, F or a gap moved. */
function repack(grid) {
  const n = String(columnsOf(grid));
  if (grid.dataset.columns !== n) { grid.dataset.columns = n; pack(grid); }
}
const widths = new ResizeObserver((entries) => entries.forEach((e) => repack(e.target)));

function drawKit({ layers, failed }) {
  items.textContent = '';
  for (const [title, list, name] of layers) {
    const drawn = list.filter((it) => !SKIP[name(it)]);
    const grid = el('div', { class: 'kit-grid' });
    for (const it of drawn) grid.append(el('ui-card', { heading: name(it), 'data-find': `${name(it)} ${it.id ?? ''}`.toLowerCase() }, ...(it.examples ?? []).map((ex) => exampleOf(name(it), ex))));
    const count = el('span', { class: 'count' }, String(drawn.length));
    const section = el('section', { class: 'kit-layer', 'aria-label': title }, el('header', {}, el('ui-text', { variant: 'heading' }, title), count), grid);
    const jump = el('ui-button', { variant: 'quiet' }, title);
    jump.addEventListener('click', () => section.scrollIntoView({ block: 'start' }));
    $('kit-jump').append(jump);
    items.append(section);
    grids.push(grid);
    Object.assign(grid, { section, count, jump });
    for (const card of grid.children) sizes.observe(card);
    widths.observe(grid);
  }
  items.append(el('ui-text', { id: 'kit-none', variant: 'caption', hidden: true }, 'No item has that name.'));
  if (failed.length) { say(`Could not load: ${failed.join(', ')}`, 'critical'); document.querySelector('.ed-json').open = true; }
}

function filterKit() {
  const want = String($('kit-filter').value ?? '').trim().toLowerCase();
  let total = 0;
  for (const grid of grids) {
    let n = 0;
    for (const card of grid.children) { card.hidden = !card.dataset.find.includes(want); n += card.hidden ? 0 : 1; }
    grid.count.textContent = String(n);
    grid.section.hidden = !n;
    grid.jump.disabled = !n;
    total += n;
    pack(grid);
  }
  $('kit-none').hidden = total > 0;
  kit.scrollTop = 0;
}

const kitFiles = buildKit();
await Promise.all([buildEditor(), buildThemes()]);
buildSizes();
buildColours();
buildMasters();
applyAll();

const setF = (value) => { const n = parseFloat(value); if (n >= F.min && n <= F.max) { state.F = n; applySoon(); } };
$('ed-f').addEventListener('input', (e) => setF(e.currentTarget.value));
$('ed-f').addEventListener('focusout', () => requestAnimationFrame(applyAll)); // a size out of range goes back to the last good one
$('ed-f-slider').addEventListener('input', (e) => setF(e.currentTarget.value));
$('ed-scheme').addEventListener('beforechange', (e) => { if (!e.detail?.value) e.preventDefault(); }); // one scheme is always chosen
$('ed-scheme').addEventListener('input', (e) => { const v = e.currentTarget.value; state.scheme = v === 'system' ? '' : v; applyAll(); });
$('ed-theme').addEventListener('input', (e) => { state.theme = e.currentTarget.value ?? ''; applyAll(); });
$('ed-changed').addEventListener('input', () => { if ($('ed-changed').checked) for (const d of $('ed-groups').children) if (d.querySelector('[data-changed]')) d.open = true; applyAll(); });
$('ed-reset').addEventListener('click', () => { resetState(); applyAll(); });
$('ed-body').addEventListener('focusin', help);
$('ed-body').addEventListener('pointerover', help);
$('ed-open').addEventListener('click', () => { const side = document.querySelector('shell-app-sidebar'); $('ed-open').setAttribute('aria-expanded', String(side.toggleAttribute('data-open'))); });
$('ed-apply').addEventListener('click', () => {
  try {
    const skipped = fromJson($('ed-json').value);
    applyAll();
    $('ed-json').value = JSON.stringify(toJson(), null, 2);
    say(skipped.length ? `Applied, but skipped ${skipped.join(', ')}.` : 'Applied.', skipped.length ? 'warning' : 'success');
  } catch (err) { say(`Not applied: ${err.message}`, 'critical'); }
});
$('ed-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('ed-json').value); say('Copied.', 'success'); }
  catch { say('The clipboard was refused: select the text and copy it by hand.', 'warning'); }
});
$('ed-agent').addEventListener('click', async () => {
  const brief = $('ed-brief');
  brief.value = agentBrief();
  try { await navigator.clipboard.writeText(brief.value); brief.hidden = true; say('Instructions copied. Give them to an agent with the look you want, then paste its JSON above and apply it.', 'success'); }
  catch { brief.hidden = false; say('The clipboard was refused: select the instructions below and copy them by hand.', 'warning'); }
});
$('ed-css').addEventListener('click', async () => {
  const name = String($('ed-name').value ?? '').trim(), out = $('ed-css-text'), box = $('ed-css-msg');
  const wrong = !/^[a-z][a-z0-9-]*$/.test(name) ? 'Use small letters, digits and hyphens, starting with a letter.' : themeList.some((t) => t.id === name) ? 'A theme of the system has this name.' : '';
  if (wrong) { $('ed-name-field').setAttribute('error', wrong); return; }
  $('ed-name-field').removeAttribute('error');
  out.value = toCss(name);
  try { await navigator.clipboard.writeText(out.value); out.hidden = true; say(`Copied. Save it as ${name}.css, link it after the token files, and write <html ${rootAttributes(name)}>.`, 'success', box); }
  catch { out.hidden = false; say(`The clipboard was refused: copy the text below by hand into ${name}.css, link it after the token files, and write <html ${rootAttributes(name)}>.`, 'warning', box); }
});
$('kit-filter').addEventListener('input', filterKit);
// an example's links and forms go nowhere, and a dialog closed by its own button is drawn open again
kit.addEventListener('click', (e) => { if (e.target.closest?.('a[href^="#"]')) e.preventDefault(); });
kit.addEventListener('submit', (e) => { if (e.target.getAttribute('method') !== 'dialog') e.preventDefault(); });
kit.addEventListener('close', (e) => { const d = e.target; if (d.parentElement?.dataset.part === 'specimen' && d.matches('dialog')) setTimeout(() => d.setAttribute('open', ''), 400); }, true);

drawKit(await kitFiles);
