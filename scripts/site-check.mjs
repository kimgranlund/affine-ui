// The site's check lines (site/CONTEXT.md), called from check.mjs: `siteStatic` in the static sections, `siteBrowser` once per engine inside its own bound.
// The static lines read site/dist/site.html as built and hold it to the manifests by a second derivation written here, not by site/pages.mjs, so a fault in the generator cannot pass for its own expectation.
// Held to the manifests: each route and its tables; per page the title, the h1, the summary, a component's Use part, a pattern's, block's and shell's Notes, which example each specimen shows at which size, the Home and Components indexes' links and each row's preview, and every `#/` link. What no line derives (the markup around those, `site.css`, the order of the parts) rests on its generator alone (the build section holds it deterministic, D63).
// `siteProblems` is the rule set: check runs it on the real site and on fixtures (a missing route, a dropped row, a swapped cell, a stale cell, a duplicate id, an invalid example, and seven faults of the generator's own), each of which must fail with its own problem. `assetProblems` holds that every registered stylesheet and define file is in the file.
import { analyticsBrowser } from './analytics-check.mjs';
import { at, read } from './fs.mjs';
import { siteFormLine } from './gate.mjs'; // a stated skip (D195, D196)
/** The least page that shows the engine fault behind siteFormLine (L-403): a form-associated element, required while its contenteditable anchor is empty. In WebKit on Linux, after reportValidity() a click and typing write nothing. */
export const FORM_BUBBLE_REPRO = `<!doctype html><meta charset="utf-8">
<form><x-in><span contenteditable="plaintext-only" style="display:inline-block;min-width:200px;border:1px solid"></span></x-in><button>Send</button></form>
<script>
customElements.define('x-in', class extends HTMLElement {
  static formAssociated = true;
  constructor() { super(); this.i = this.attachInternals(); }
  connectedCallback() { const s = this.querySelector('span'); const up = () => this.i.setValidity(s.textContent ? {} : { valueMissing: true }, 'Fill this in', s); up(); s.addEventListener('input', up); }
});
<\/script>`;
import { sitePages, siteHtml } from './build/site-data.mjs';
import { catalogFrom } from './build/catalog.mjs';
import { elements, patternItems, PROTOTYPES } from './build/registries.mjs';
import { ICONS_REGISTERED } from './build/pages.mjs';
import { parse, validate } from './validate.mjs';
import { stripCss } from './strip.mjs';
import { LEDE, LAYERS, TABS, FRAMED, WIDTHS, COMPOSE_WAYS, MATERIAL_SETTINGS, RELIEF_SPECIMENS, CAST_USE, TEARDOWN, BENTO, THEME_META, operableSpecimens } from '../site/copy.mjs';
import { formatMarkup, isMarkup } from '../site/format.mjs';
import { PICKERS } from '../site/pickers.mjs';
import { htmlOf, startOf, waysOf, printed as printedWay } from '../site/ways.mjs';
import { a2uiBasicCatalog } from '../kit/a2ui.ts';
import { a2uiProblems, importProblems, namedIn, statesOf, wayBundle } from './check/way-rules.mjs';
import { tree } from './validate.mjs';

const kebab = (name) => name.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase());
const minus = (s) => String(s ?? '').replace(/ - /g, ' − ');
const squash = (s) => s.replace(/\s+/g, ' ').trim();

/** Each table's columns, written out here so a change in site/pages.mjs's COLUMNS is a change of the contract the pattern lanes read (docs/loops/pages/plan.md, L2). */
export const HEADS = {
  settings: ['Attribute', 'Type', 'Default', 'Note'], parts: ['Part', 'Who writes it', 'Accepts', 'Count', 'Order', 'What'], events: ['Name', 'When'], states: ['Name', 'Means', 'How it happens'],
  keys: ['Key', 'Does'], properties: ['Name', 'Default', 'Note'], exports: ['Name', 'Signature', 'What'], regions: ['Part', 'Required', 'What'], uses: ['Components', 'Patterns'],
  constants: ['Name', 'Default', 'Note'], layers: ['Layer', 'What it is', 'Count'], derived: ['Name', 'Line', '10', '14', '22', 'Formula'], lengths: ['Length', 'Property', 'Line', '10', '14', '22'], 'lengths-sm': ['Length', 'Property', 'Line', '10', '14', '22'], index: ['Name', 'What it does', 'Status'], 'index-lite': ['Name', 'What it does'],
  stories: ['Name', 'What it does'], prototypes: ['Name', 'What it tries', 'Status'], news: ['Version', 'What'], readout: ['Token', 'Line', 'Pixels'], readers: ['Token', 'Components', 'Patterns', 'Blocks and shells'], guidance: ['Token', 'Scales', 'What', 'Use'],
  roles: ['Role', 'Light', 'Dark', 'Use'], pairs: ['Pair', 'Drawn as'], 'rule-weights': ['Weight', 'Property', 'Role', 'Where'], tiers: ['Token', 'Product', 'Content', 'Brand'],
  unshown: ['Component', 'State', 'How it happens'], primitives: ['Token', 'Value', 'Feeds'], palettes: ['Scale', 'Steps'],
  // L-064: a shadow's summary, the Materials tab and the Themes tab
  casts: ['Token', '10', '14', '22', 'Layers', 'Used for'], materials: ['Material', 'Lighting', 'Transmission', 'Delineation', 'What it does'], reliefs: ['Relief', 'Shown by', 'Read by'],
  'cast-layers': ['Layer', 'Drop', 'Blur', 'Spread', 'Light', 'Dark'], paint: ['Token', 'Value', 'Note'], 'theme-sets': ['Input', 'What it sets'], 'theme-inputs': ['Theme', 'Input', 'Value', 'Reason'],
  // the Compose tab, from compose/registry.json
  'compose-edits': ['Command', 'Function', 'Line', 'What it does'], 'compose-reads': ['Command', 'Function', 'Line', 'What it does'], 'compose-history': ['Command', 'Function', 'Line', 'What it does'], 'compose-steps': ['Step', 'Undone by', 'Arguments', 'What it does'], 'compose-types': ['Type', 'Shape', 'What it is'],
  // the Functions page, from site/functions.mjs and the sources it names
  'commands': ['Command', 'Package', 'What it does'], 'fn-state': ['Function', 'Import from', 'What it does'], 'fn-markup': ['Function', 'Import from', 'What it does'], 'fn-page': ['Function', 'Import from', 'What it does'], 'fn-color': ['Function', 'Import from', 'What it does'], 'fn-agent': ['Function', 'Import from', 'What it does'], 'fn-compose': ['Function', 'Import from', 'What it does'], 'fn-check': ['Function', 'Import from', 'What it does'], 'fn-author': ['Function', 'Import from', 'What it does'], 'tools': ['Tool', 'Given by', 'Takes', 'What it does'], 'formats': ['Format', 'Where', 'What it holds', 'Read by'], 'fn-roadmap': ['Function', 'What it would do', 'Why'],
};

/** A line such as `4F - 26` or `F - 9` at a text size F, read by a pattern of its own (the page's evaluator reads the formulas). */
export const lineAt = (line, F) => { const m = /^\s*(\d*)\s*F\s*(?:([-+])\s*(\d+))?\s*$/.exec(String(line).replace(/ − /g, ' - ')); if (!m) return null; return (m[1] === '' ? 1 : Number(m[1])) * F + (m[2] ? (m[2] === '-' ? -1 : 1) * Number(m[3]) : 0); };
/** A function's name and parameters as the Functions page prints them, read from its header line by patterns of its own (site/pages.mjs walks the characters): a class or a constant is its name, null a name the text does not export. */
export const headerTwin = (src, name) => {
  const line = src.split('\n').find((l) => new RegExp(`^export (async )?(function|const|class) ${name}(?![\\w$])`).test(l));
  if (!line) return null;
  const bare = line.replace(/\/\*.*?\*\/ ?/g, '').replace(/([{,] \w+) = \(\w+\) => [^,}]+?(?=,| \})/g, '$1').replace(/([{,] \w+): (?:\[\w+\]|\w+)/g, '$1');
  const m = /^export (?:async )?(?:function \w+|const \w+ = (?:async )?)(\(.*?\))(?: \{$| \{ | =>)/.exec(bare);
  return m && !/^export class/.test(line) ? name + m[1].replace(/ = (?:\(\{\}\)|\{\}|new \w+\([^)]*\)|\w+\([^)]*\)|'[^']*'|[\w.]+)/g, '') : name;
};
/** What the Functions page's words (site/functions.mjs) get wrong of the source: a function its module does not export, an export of kit/core neither listed nor left out, one both, a left-out name that is gone, and a command flag no usage line names. */
export const functionProblems = (f) => {
  const out = [], listed = {};
  for (const m of f.groups.flatMap((g) => g.modules)) for (const n of Object.keys(m.list)) { (listed[m.src] ??= []).push(n); if (!headerTwin(f.sources[m.src] ?? '', n)) out.push(`${m.src} exports no ${n}`); }
  for (const [file, src] of Object.entries(f.sources)) {
    if (!file.startsWith('kit/core/')) continue;
    const names = [...src.matchAll(/^export (?:async )?(?:function\*?|const|class|let) ([\w$]+)/gm)].map((m) => m[1]), left = f.leftOut[file];
    for (const n of names) { const a = (listed[file] ?? []).includes(n), b = left === true || (left ?? []).includes(n); if (a === b) out.push(`${file}: ${n} is ${a ? 'listed and left out' : 'neither listed nor left out'}`); }
    if (Array.isArray(left)) for (const n of left) if (!names.includes(n)) out.push(`${file}: ${n} is left out and not exported`);
  }
  for (const file of Object.keys(f.leftOut)) if (!(file in f.sources)) out.push(`${file} is left out and not there`);
  for (const c of f.commands) for (const [flag] of c.run.matchAll(/--[a-z]+/g)) if (!f.usage.includes(flag)) out.push(`${c.run}: no command has ${flag}`);
  return out;
};
/** A length at a text size F, from the text a manifest gives it: written here a second time as arithmetic the engine reads, every name put in from the inside out (site/pages.mjs walks the tokens). `named` finds a name's own text. */
export const lengthTwin = (name, F, named) => {
  let text = named(name);
  for (let i = 0; /var\(/.test(text) && i < 200; i++) text = text.replace(/var\((--[\w-]+)(?:, ((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*))?\)/, (_, n, last) => `(${n === '--F' ? `${F}px` : named(n) ?? last})`);
  const sum = text.replace(/\bcalc\(/g, '(').replace(/\bclamp\(/g, 'clamp(').replace(/\b(max|min)\(/g, 'Math.$1(').replace(/([\d.]+)em\b/g, `($1 * ${F})`).replace(/([\d.]+)px\b/g, '$1');
  if (!/^[\d\s.,()+*/a-zA-Z-]+$/.test(sum) || sum.replace(/Math\.(max|min)|clamp/g, '').match(/[a-zA-Z]/)) throw new Error(`${name} is no length: ${sum.slice(0, 80)}`);
  return new Function('clamp', `return ${sum}`)((a, b, c) => Math.max(a, Math.min(b, c)));
};
/** A printed line at a text size: `4F − 26`, a bare figure, or the greater or the less of two, each with a sign before it or none. NaN for anything else, which no reader may take as near (`offLine`). */
export const printedLineAt = (line, F) => {
  const m = /^(max|min)\((.+), (.+)\)$/.exec(line), figure = (t) => Number(t.replace('−', '-'));
  const one = (t) => { if (/^[−-]?\d+(\.\d+)?$/.test(t)) return figure(t); const x = /^([−-]?)(\d+(?:\.\d+)?)?F(?: ([−+]) (\d+(?:\.\d+)?))?$/.exec(t); return x ? (x[1] ? -1 : 1) * Number(x[2] ?? 1) * F + (x[4] ? (x[3] === '−' ? -1 : 1) * Number(x[4]) : 0) : NaN; };
  return m ? Math[m[1]](one(m[2]), one(m[3])) : one(line);
};
/** The first whole size from 10 where a printed line does not give the value it should, as an index, or -1. A line that cannot be read is off at the first. */
export const offLine = (line, values) => values.findIndex((v, i) => !(Math.abs(printedLineAt(line, i + 10) - v) <= 1e-6));
/** The first sentence of a summary, cut by its own rule. */
const sentence = (text) => String(text ?? '').split(/(?<=[.!?])\s/)[0];
const strip = (text) => String(text ?? '').replace(/`/g, '');
/** The tables that leave out a column no row fills (written here a second time, from HEADS, not from site/pages.mjs). */
const DROP = ['settings', 'parts', 'states', 'properties', 'regions', 'exports', 'constants', 'readers'];
/** A sentence is printed once on a sheet, in the part that comes first (L-011), compared trimmed and lower-cased; one of fewer than four words may repeat, and a part never loses a sentence to itself. Written here a second time from site/pages.mjs's `once`: `say(part, text)` is the text as the sheet prints it. */
export const printOnce = () => {
  const home = new Map();
  return (part, text) => {
    const given = String(text ?? ''), all = given.split(/(?<=[.!?])\s+/).filter((x) => x.trim());
    const kept = all.reduce((out, sentence) => {
      const key = sentence.trim().toLowerCase(), long = key.split(/\s+/).length >= 4;
      if (long && home.has(key) && home.get(key) !== part) return out;
      if (long && !home.has(key)) home.set(key, part);
      return [...out, sentence];
    }, []);
    return kept.length === all.length ? given : kept.join(' ');
  };
};
/** A key as the prose writes it, from the name a test presses (written here a second time, as replacements, from site/pages.mjs's table). */
export const said = (key) => { const chord = key.includes('+'); return key.split('+').map((k) => k.replace(/^Arrow(?=[A-Z])/, '').replace(/^Page(?=Up$|Down$)/, 'Page ').replace(/^Control$/, 'Ctrl').replace(/^[A-Za-z]$/, chord ? 'letter' : 'a letter').replace(/^[0-9]$/, chord ? 'digit' : 'a digit')).join('+'); };
/** The first letter of a sentence after a prefix is lower case unless it starts a name in code or an acronym. */
const lower = (t) => (/^(`|ui-)/.test(t) || /^[A-Z][A-Z]/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));

/** The step a colour role names in a mode, read here a second time from the colour manifest: for a step of a scale (`var(--color-critical-11)`, `var(--color-accent-contrast)`, `var(--color-neutral-a3)`),
 *  that mode's family, from the note on the step itself or, for a contrast colour, on the scale's step 9, and the step ("red 11", "blue contrast"); else the value as written. */
/** A colour swatch's label (L-058), derived a second time from the scale's rule, never from site/pages.mjs: 1 to 8 read step 12, 9 to 12 step 1, but Radix's bright scales carry the
 *  dark end on their solids 9 and 10 (12 in light, 1 in dark); an alpha step reads as its number; a tonal step under 500 reads the ramp's 950, from 500 its 050. */
const labelTwin = (fam, f, kind, k) => {
  if (kind === 'tonal') return f.tonal[parseInt(k, 10) < 500 ? '950' : '050'].css;
  const n = parseInt(String(k).replace('a', ''), 10), both = (x) => `light-dark(${x.light.css}, ${x.dark.css})`;
  if (n > 8 && n < 11 && ['amber', 'lime', 'mint', 'sky', 'yellow'].includes(fam)) return `light-dark(${f.steps[12].light.css}, ${f.steps[1].dark.css})`;
  return both(f.steps[n < 9 ? 12 : 1]);
};
const stepIn = (group, name, mode) => {
  const c = group.constants.find((x) => x.name === name), v = String(c?.default ?? '');
  const pick = v.startsWith('light-dark(') ? (() => { const inner = v.slice('light-dark('.length, -1); let d = 0; for (let i = 0; i < inner.length; i++) { if (inner[i] === '(') d++; else if (inner[i] === ')') d--; else if (inner[i] === ',' && d === 0) return (mode === 'light' ? inner.slice(0, i) : inner.slice(i + 1)).trim(); } return inner; })() : v.trim();
  const to = pick.match(/^var\((--color-(?!(?:neutral|accent|critical|warning|success|information)-(?:a?\d+|contrast)\))[a-z0-9-]+)\)$/); // a role that names another (an alias kept until a bump, as paper was until 0.34.0) reads that role's step
  if (to && to[1] !== name) return stepIn(group, to[1], mode);
  const m = pick.match(/^var\(--color-([a-z]+)-(a?\d+|contrast)\)$/);
  if (!m) return pick;
  const own = group.constants.find((x) => x.name === `--color-${m[1]}-${m[2] === 'contrast' ? '9' : m[2]}`);
  const src = String(own?.note ?? '').match(/source: light ([a-z]+) [a\d]+ \| dark ([a-z]+) [a\d]+/);
  return src ? `${mode === 'light' ? src[1] : src[2]} ${m[2]}` : pick;
};
/** The size-by-state matrix (L-023), derived here a second time from the component manifests: each one whose status is stable and whose kinds hold form-control, and of its object states those that an attribute sets, which is the state's `drive.attrs`, or else the boolean setting whose attribute its `reach` names first as "the <name> attribute". The first rows are the first example with all those attributes taken off its root; then one row per such state, in manifest order, with that state's attributes on. A control with none of them is no part. `[{ tag, id, rows: [[state, markup]], unshown: [[state, reach]] }]`. */
export const matrixOf = (components) => {
  const root = (markup) => { const end = markup.indexOf('>'); return [markup.slice(0, end), markup.slice(end)]; };
  const off = (markup, name) => { const [head, rest] = root(markup); const words = [...head.matchAll(/\s([^\s=]+)(="[^"]*")?/g)]; return `${head.split(/\s/)[0]}${words.filter((w) => w[1] !== name).map((w) => w[0]).join('')}${rest}`; };
  const on = (markup, name, value) => { const [head, rest] = root(off(markup, name)); return `${head} ${name}${value === '' ? '' : `="${value}"`}${rest}`; };
  const out = [];
  for (const m of components) {
    if (m.status !== 'stable' || !(m.kinds || []).includes('form-control')) continue;
    const flags = m.props.filter((p) => p.type === 'boolean' && p.attribute !== false).map((p) => (typeof p.attribute === 'string' ? p.attribute : kebab(p.name)));
    const setBy = (s) => {
      if (s.drive?.attrs) return s.drive.attrs;
      const at = flags.map((f) => [f, String(s.reach || '').search(new RegExp(`\\bthe ${f} attribute\\b`))]).filter(([, i]) => i >= 0).sort((a, z) => a[1] - z[1]);
      return at.length ? { [at[0][0]]: '' } : null;
    };
    const objects = m.states.filter((s) => typeof s === 'object');
    const set = objects.filter((s) => setBy(s));
    if (!set.length) continue;
    let base = m.example;
    for (const s of set) for (const n of Object.keys(setBy(s))) base = off(base, n);
    // L-057: then a row per value of a variant setting other than the one the base shows (its default by removing the attribute), then hover, press and focus on the base, each to operate (the fourth field)
    const variant = m.props.find((p) => p.name === 'variant' && p.type === 'enum' && p.attribute !== false), vname = variant && (typeof variant.attribute === 'string' ? variant.attribute : 'variant');
    const has = variant && root(base)[0].match(new RegExp(`\\s${vname}="([^"]*)"`));
    const variants = variant ? variant.values.filter((v) => v !== (has ? has[1] : variant.default)).map((v) => [`variant ${v}`, v === variant.default ? off(base, vname) : on(base, vname, v)]) : [];
    out.push({ tag: m.tag, id: m.id, rows: [['', base], ...set.map((s) => [s.name, Object.entries(setBy(s)).reduce((x, [n, v]) => on(x, n, v), base)]), ...variants, ...['hover', 'press', 'focus'].map((o) => [o, base, o])], unshown: objects.filter((s) => !setBy(s)).map((s) => [s.name, s.reach]) });
  }
  return out;
};

/** A group's shadow tokens (L-061), read here a second time: those its guidance calls kind shadow. */
const shadowsIn = (g) => new Set((g.guidance ?? []).filter((e) => e.kind === 'shadow').flatMap((e) => e.tokens));
/** A shadow's layers, cut here a second time at each comma not inside parentheses; `none` is none. */
export const layersTwin = (formula) => { const v = String(formula).trim(); if (v === 'none') return []; const out = []; let depth = 0, from = 0; for (let i = 0; i < v.length; i++) { if (v[i] === '(') depth++; else if (v[i] === ')') depth--; else if (v[i] === ',' && depth === 0) { out.push(v.slice(from, i).trim()); from = i + 1; } } out.push(v.slice(from).trim()); return out; };
/** One layer's numbers: the multiples of M of its drop, blur and spread (a bare 0 is none), and its two alphas, by the order they are written. */
export const numbersTwin = (layer) => { const lens = [...layer.replace(/light-dark\([\s\S]*$/, '').matchAll(/calc\((-?[\d.e-]+) \* var\(--control-margin\)\)|(?<=\s|^)0(?=\s|$)/g)].map((m) => (m[1] === undefined ? 0 : Number(m[1]))).slice(1); const alphas = [...layer.matchAll(/\/ ([\d.e-]+)\)/g)].map((m) => Number(m[1])); return { drop: lens[0] ?? NaN, blur: lens[1] ?? NaN, spread: lens[2] ?? 0, light: alphas[0], dark: alphas[1] }; };
/** The Casts rows of a group (L-064): each shadow's name, its far drop at 10, 14 and 22px as a null cell the browser probes, its count of layers and its use (CAST_USE in site/copy.mjs). */
const castsTwin = (g) => g.derived.filter((d) => shadowsIn(g).has(d.name)).map((d) => [d.name, null, null, null, `${layersTwin(d.formula).length}`, CAST_USE[d.name.slice('--elevation-'.length)] ?? '']);
/** The markup with one attribute more on its root, after the others (`style` unless `name` says), escaped as an attribute is. */
const styled = (markup, value, name = 'style') => markup.replace(/^(<[^>]*?)>/, (all, head) => `${name === 'style' ? head : head.replace(new RegExp(`\\s${name}(?:="[^"]*")?(?=[\\s/]|$)`), '')} ${name}="${String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')}">`);

/** The routes and tables the manifests call for, derived here a second time: `{ path: { page, tables: { id: rows } } }`. A `null` cell is a figure the browser line probes against the live tokens.
 *  It never reads `data.index` (L-020): every index row's name, summary, status, layer and path, and each head's summary, come from the manifests and registries. It does read `data.catalog`, which is built from the index's `m`; `check` holds each item's `m` to the registry's own (L-022). */
export function expected({ catalog, components, patterns, blocks, shells, tokens, version, news = [], stories = [], prototypes = [], palettes = {}, materials = [], reliefs = [], themes = [], themeType = '', compose = null, functions = null }) {
  const out = {};
  const keep = (o) => Object.fromEntries(Object.entries(o).filter(([, rows]) => rows.length).map(([id, rows]) => {
    const from = DROP.includes(id) ? HEADS[id].map((_, j) => j).filter((j) => !rows.every((r) => r[j] === '')) : HEADS[id].map((_, j) => j);
    const used = from.length ? from : HEADS[id].map((_, j) => j);
    const out = rows.map((r) => used.map((j) => r[j]));
    out.heads = used.map((j) => HEADS[id][j]);
    return [id, out];
  }));
  let once = printOnce();
  const settings = (props, told = []) => props.map((p) => {
    const note = [p.required ? 'Required.' : '', once('settings', p.note ?? '')].filter(Boolean).join(' ');
    const values = p.type === 'enum' ? p.values.map((v) => (p.valueNotes && p.valueNotes[v] && !told.includes(p.name) ? `${v} ${p.valueNotes[v]}` : v)) : [];
    return [p.attribute === false ? `${p.name} (property only)` : (p.attribute ? p.attribute : kebab(p.name)), p.type, `${p.default ?? ''}`, [note, ...values].filter(Boolean).join(' ')];
  });
  const parts = (children) => children.map((c) => [c.part === '' ? 'Its children' : c.part, c.by, c.by === 'element' ? '' : !c.accepts ? 'anything' : c.accepts.length ? c.accepts.join(', ') : 'nothing', c.count || '', c.order || '', once('parts', c.what)]);
  const events = (list) => list.map((e) => [e.name, `${once('events', e.when)}${e.value ? ` Value: ${e.value}.` : ''}${e.detail ? ` ${e.detail}` : ''}`.trim()]);
  const states = (list) => list.map((s) => (typeof s === 'string' ? [s, '', ''] : [s.name, once('states', s.means), once('states', s.reach)]));
  /** Accessibility: the two lines, then the keys as a table if any sentence has keys, else the sentences. `a` the catalog's, `m` the manifest's (which holds the keymap). */
  const a11y = (a, m = a) => {
    if (!a) return { lines: null, rows: [], list: [] };
    const lines = [once('a11y', `Role: ${a.role === null || a.role === undefined ? 'none' : a.role}`), once('a11y', `Name: ${a.name}`)];
    // a press before a row's last one that the sentence does not name only sets the row up (the Down that opens a list before Enter): it is not the row's key. A row that names none of its presses shows all (typing)
    const own = (keys, sentence) => { const all = keys.map(said), words = sentence.split(/[^\w+-]+/), named = (i) => all[i].split(' ').every((w) => words.includes(w)); return all.some((_, i) => named(i)) ? all.filter((_, i) => i === all.length - 1 || named(i)) : all; };
    const rows = (m?.keys ?? []).map((k) => [[...new Set((m.keymap ?? []).filter((r) => r.says === k).flatMap((r) => own(r.keys, k)))].join(' / '), once('keys', k)]);
    const keyed = rows.some((r) => r[0] !== '');
    return { lines, rows: keyed ? rows : [], list: keyed ? [] : rows.map((r) => r[1]) };
  };
  const props = (list) => (list || []).map((p) => [p.name, p.default, once('properties', p.note || '')]);
  /** The rules no counter-example shows, each as its sentence then its id. */
  const rules = (list, covered) => (list || []).map((r, i) => (typeof r === 'string' ? { id: '', text: r } : r)).filter((r) => !covered.includes(r.id)).map((r) => ({ id: r.id, text: once('rules', r.text) })).filter((r) => r.text).map((r) => `${r.text}${r.id ? ` ${r.id}` : ''}`);
  const list = (items) => items.map((t) => once('notes', t)).filter((t) => t.trim());
  const index = [];
  const SIZES = [10, 14, 22];
  const atSizes = (markup) => SIZES.map((size) => ({ size, markup }));
  const others = (list) => list.map((e) => ({ size: 14, markup: e.markup }));
  const info = (title, name, summary, extra = {}) => ({ title: `${title} · Affine UI`, name, summary, specimens: [], frames: [], codes: [], ...extra });
  const keyed = (k) => (k.rows.length ? { keys: k.rows } : {});
  /** What an option of kit/choices.ts names, by an entry's name: `a native <dialog class="dialog">` is dialog.dialog. */
  const every = [...components.map((m) => [m.tag, 'components', m]), ...patterns.map((m) => [m.selector, 'patterns', m]), ...blocks.map((m) => [m.tag, 'blocks', m]), ...shells.map((m) => [m.tag, 'shells', m])];
  const named = (use) => { const n = use.match(/^a native <(\w+) class="([^"]+)">$/); return every.find(([name]) => name === (n ? `${n[1]}.${n[2]}` : use.split(/\s/)[0]))?.[0]; };
  /** One entry's page, the four kinds alike and in the page's order (D260): head, example, variants, use, settings, functions, states, events, keyboard, parts, notes, related, style. A sentence is kept by the first that prints it, so the calls below run in that order. */
  const entry = (folder, kind, m, x, { first, more = [], frames = [], codes, notes = [], preview }) => {
    const name = m.selector ?? m.tag, path = `/${folder}/${m.id}`;
    once = printOnce(); once('head', x.summary);
    const text = once('use', x.use ?? ''), avoid = (x.avoid ?? []).map((a) => once('use', `Not when ${lower(a.when)}: use ${a.instead}. ${a.why}`)).filter((t) => t.trim());
    const pairs = m.counterExamples ?? [], ruled = rules(x.rules, pairs.map((c) => c.breaks));
    const ledes = pairs.map((c) => { const rule = (x.rules ?? []).find((r) => typeof r !== 'string' && r.id === c.breaks); return `${c.title}.${rule ? ` ${once('counter', rule.text)}` : ''} ${c.breaks}`; });
    // the head of Variants (`compare` in site/pickers.mjs): each table's rows and cells by the state each stands for, then the values in each material; the notes it prints are not in Settings, and an example it can show is not drawn below
    const chosen = PICKERS[path], given = chosen?.compare, told = (given?.tables ?? []).flatMap((t) => (t.of ? chosen.picks.filter((p) => p.id === t.of).map((p) => p.of) : []));
    const plainState = (more) => Object.assign(Object.fromEntries((chosen?.picks ?? []).map((p) => [p.id, p.values[0][0]])), more), nameless = (html) => html.replace(/ aria-label="[^"]*"/, ''), wordsOf = (html) => squash(textOf(parse(html).nodes[0]));
    const compare = given && {
      says: [given.says, ...given.tables.flatMap((t) => t.says ?? []), ...(given.materials ? [given.materials.says] : [])], heads: [...given.tables.flatMap((t) => t.title ?? []), ...(given.materials ? [given.materials.title] : []), 'Text sizes'],
      tables: given.tables.map((t) => ({ id: t.id, rows: (t.of ? chosen.picks.find((p) => p.id === t.of).values.map(([v]) => v) : [null]).map((v) => ({
        value: v, what: v && (m.props.find((p) => p.name === chosen.picks.find((q) => q.id === t.of).of).valueNotes?.[v] ?? ''),
        cells: t.columns.map(([id, to]) => { const state = plainState({ ...t.at, ...(v && { [t.of]: v }), [id]: to }), html = htmlOf(chosen.node(state)), off = / disabled[ >]/.test(html); return { html: nameless(html), words: wordsOf(html), says: wordsOf(html) || / aria-label="([^"]*)"/.exec(html)[1], load: off ? null : Object.entries(state).map((x) => x.join('=')).join(' '), of: `${chosen.picks.find((p) => p.id === id).label} ${chosen.picks.find((p) => p.id === id).values.find((x) => x[0] === to)[1]}`.toLowerCase() }; }),
      })) })),
    };
    if (given) {
      const outline = (html) => JSON.stringify(elementsIn(parse(html).nodes).map((n) => [n.tag, n.attrs.map((a) => (['name', 'aria-label'].includes(a.name) ? a.name : `${a.name}=${a.value}`)).sort(), n.children.map((c) => (c.type === 'element' ? c.tag : 'words'))]));
      const known = statesOf(chosen.picks).map((s) => outline(htmlOf(chosen.node(s))));
      more = [...(given.materials ? materials.map((id) => ({ size: 14, caption: id, material: id, markup: given.materials.values.map((v) => { const html = htmlOf(chosen.node(plainState({ [given.materials.of]: v }))); return styled(html, `${wordsOf(html)}, ${id}`, 'aria-label'); }).join('') })) : []), ...more.filter((s) => s.size !== 14 || !known.includes(outline(s.markup)))];
    }
    const tables = { ...Object.fromEntries((compare?.tables ?? []).map((t) => [t.id, t.rows.map((r) => r.cells.map((c) => c.words))])), settings: settings(x.props ?? [], told), exports: (x.exports ?? []).map((e) => [e.name, e.signature, e.what || '']) };
    tables.states = states(x.states ?? []);
    tables.events = events(x.events ?? []);
    const k = a11y(x.a11y, m.a11y);
    Object.assign(tables, keyed(k));
    if (x.regions) tables.regions = x.regions.map((r) => [r.part === '' ? 'Its children' : r.part, r.required ? 'yes' : 'no', once('regions', r.what)]); else tables.parts = parts(x.children);
    const said = list(notes);
    if (x.regions && [...x.uses.components, ...x.uses.patterns].length) tables.uses = [[x.uses.components.join(', '), x.uses.patterns.join(', ')]];
    tables.properties = props(m.properties);
    // the entry's picker and its drawing (site/pickers.mjs), what the page shows of them derived here from the manifest: the forms of its first example, and each length's row but its line, which is held by its values (null: compared apart)
    const picker = PICKERS[path], drawing = picker?.drawing, formulas = Object.fromEntries([...tokens.flatMap((g) => [...g.constants.map((c) => [c.name, `${c.default}`]), ...g.derived.map((d) => [d.name, d.formula])]), ...(m.properties ?? []).flatMap((p) => [[p.name, p.default], [p.name.replace('--', '--_'), p.default]])]);
    for (const t of drawing?.tables ?? []) tables[t.id] = t.rows.map(([n, token]) => [n, token, null, ...[10, 14, 22].map((F) => String(Number(lengthTwin(token, F, (x) => formulas[x]).toFixed(4))))]);
    const wired = (how, empty = (x) => x) => empty(m.example.replace('>', ` ${how}>`)), short = (x) => x.replace(/<(ui-icon[^>]*)><\/ui-icon>/g, '<$1 />');
    if (picker) codes = [m.example, wired('onClick={run}', short), wired('@click="run"'), wired('onclick={run}'), wired('onClick={run}', short)];
    const kept = keep(tables), has = (...ids) => ids.filter((id) => id in kept);
    const related = (catalog.choices ?? []).filter((c) => c.options.some((o) => named(o.use) === name)).map((c) => ({ question: c.question, options: c.options.map((o) => { const to = named(o.use); return [`${o.when}: ${o.use}${to === name ? ', this page' : ''}`, to && to !== name ? `#/${every.find(([n]) => n === to)[1]}/${every.find(([n]) => n === to)[2].id}` : null]; }) }));
    const specimens = [...first, ...more];
    // each part: its word, its label, the tables in it, and whether the page has it
    const sections = [
      ['example', 'Example', [], true], ['variants', 'Variants and sizes', (compare?.tables ?? []).map((t) => t.id), more.length > 0], ['geometry', 'Geometry', (drawing?.tables ?? []).map((t) => t.id)], ['use', 'Use', [], !!(text || avoid.length || ruled.length || pairs.length)], ['settings', 'Settings', has('settings')], ['functions', 'Functions', has('exports')],
      ['states', 'States and events', has('states', 'events')], ['keyboard', 'Keyboard and accessibility', has('keys'), !!k.lines], ['parts', 'Parts', has('parts', 'regions')], ['notes', 'Notes', [], said.length > 0], ['related', 'Related', has('uses'), related.length > 0 || 'uses' in kept], ['style', 'Style properties', has('properties')],
    ].filter(([, , ids, shown]) => shown ?? ids.length > 0).map(([id, label, ids]) => ({ id, label, tables: ids }));
    out[path] = { page: info(name, name, m.summary, { entry: { status: m.status, sections, first: first.length, related, picker, compare }, use: { text, avoid, rules: ruled }, counter: ledes, a11y: { lines: k.lines, list: k.list }, specimens, frames, codes: [...codes, ...pairs.flatMap((c) => [c.markup, c.fix])], notes: said, lengths: Object.fromEntries((drawing?.tables ?? []).map((t) => [t.id, Object.fromEntries(t.rows.map(([, token]) => [token, Array.from({ length: 13 }, (_, i) => lengthTwin(token, i + 10, (x) => formulas[x]))]))])) }), tables: kept };
    index.push({ name, summary: m.summary, kind, status: m.status || '', path, layer: folder, preview });
  };
  /** The example at 14px, then the other examples at 14px, then the example at the two other sizes. */
  const drawn = (example, rest = []) => { const [small, mid, large] = atSizes(example); return { first: [mid], more: [...others(rest), small, large] }; };
  for (const m of components) { const c = catalog.components.find((x) => x.tag === m.tag); entry('components', 'component', m, c, { ...drawn(c.examples[0].markup, c.examples.slice(1)), codes: [c.examples[0].markup], notes: m.behaviour ?? [], preview: m.example }); } // the preview is the manifest's own, not the catalog's: the catalog is built through the index (L-018), which the pages' entries now come from (L-020)
  for (const r of patterns) {
    const dialog = r.element === 'dialog', op = operableSpecimens(r); // L-105: a dialog, a drawer and a toast are specimens of a trigger and the example (site/copy.mjs)
    const bare = (l) => l.map(({ size, markup, caption }) => ({ size, markup, caption }));
    const shown = op ? { first: bare(op.first.filter((x) => x.size === 14)), more: bare([...op.more, ...op.first.filter((x) => x.size !== 14)]) } : dialog ? { first: [] } : drawn(r.example, r.examples);
    entry('patterns', 'pattern', r, r, { ...shown, codes: dialog ? [r.example, ...(r.examples ?? []).map((e) => e.markup)] : [r.example], notes: r.notes ?? [], preview: dialog ? null : r.example });
  }
  for (const [kind, folder, items] of [['block', 'blocks', blocks], ['shell', 'shells', shells]]) for (const b of items) {
    const framed = kind === 'block' && FRAMED[b.id];
    entry(folder, kind, b, b, { ...(framed ? { first: [], frames: [b.id] } : drawn(b.example)), codes: [b.example], notes: b.notes ?? [], preview: kind === 'shell' ? b.example : null });
  }
  // Read by (L-013): each token of the group some kit stylesheet reads, from the catalog's generated readBy (held to the stylesheets by check.mjs), each reader by its page's name and link
  const pageOf = { components: (n) => { const m = components.find((x) => x.tag === n); return m && [m.tag, `/components/${m.id}`]; }, patterns: (n) => { const r = patterns.find((x) => x.id === n); return r && [r.selector, `/patterns/${r.id}`]; }, blocks: (n) => { const b = blocks.find((x) => x.tag === n); return b && [b.tag, `/blocks/${b.id}`]; }, shells: (n) => { const b = shells.find((x) => x.tag === n); return b && [b.tag, `/shells/${b.id}`]; } };
  const readerCols = [['components'], ['patterns'], ['blocks', 'shells']];
  tokens.forEach((g, n) => {
    once = printOnce(); once('head', g.summary);
    // L-064: a shadow is no row of Derived (its formula is the built token file's), but a row of Casts, its figures probed live, and a specimen on a card
    const shadowNames = shadowsIn(g);
    const derivedRows = g.derived.filter((d) => !shadowNames.has(d.name)).map((d) => [d.name, minus(d.line), null, null, null, d.formula]);
    for (const d of g.derived.filter((x) => !shadowNames.has(x.name))) once('derived', d.formula);
    const castRowsHere = castsTwin(g);
    // the guidance (L-052, L-067): a geometry, motion or materials group's every entry, in manifest order, printed before the constants' notes; the avoids follow the use, each "Not for <when>: <instead>; <why>."
    const SAID = { F: 'scales with F', viewport: 'scales with the viewport', fixed: 'fixed', none: 'not a length' };
    const guideRows = ['geometry', 'motion'].includes(g.system) || g.id === 'materials' ? (g.guidance ?? []).map((e) => { const what = once('guidance', e.what || ''); const use = [e.use || '', ...(e.avoid ?? []).map((a) => `Not for ${a.when}: ${a.instead}${a.why ? `; ${a.why}` : ''}.`)].map((x) => once('guidance', x)).filter((x) => x.trim()).join(' '); return [e.tokens.join(', '), SAID[e.scales] ?? '', what, use]; }) : [];
    const constantRows = g.constants.map((c) => [c.name, c.default, once('constants', c.note || '')]);
    const by = catalog.readBy ?? {}, read = [...g.derived, ...g.constants].map((d) => d.name).filter((t) => by[t] && Object.values(by[t]).some((l) => l.length));
    const cols = (t) => readerCols.map((ls) => ls.flatMap((l) => by[t][l].map((x) => pageOf[l](x) ?? [x, null])));
    const readerRows = read.map((t) => [t, ...cols(t).map((list) => list.map(([name]) => name).join(', '))]);
    const readLinks = read.flatMap((t) => cols(t).flat());
    // the primitive layer (L-057): a part after Read by, its lede the layer's what; a geometry or type group's primitive tokens with their raw values and every derived token whose formula reads one, the colour group's source families as swatches
    const layer = (g.layers ?? []).find((l) => l.id === 'primitive');
    let primRows = [], palRows = [], primitives = null;
    if (layer && g.id === 'color') {
      const ordered = (o) => Object.keys(o ?? {}).sort((a, z) => a.localeCompare(z, 'en', { numeric: true }));
      const rowsOf = Object.keys(palettes).flatMap((fam) => [['steps', true], ['alpha', true], ['tonal', false]].map(([kind, two]) => { const o = palettes[fam][kind], ks = ordered(o); return ks.length ? { cells: [`--${fam}-${ks[0]} to ${ks[ks.length - 1]}`, ks.join(' ')], swatches: ks.map((k) => [k, two ? `light-dark(${o[k].light.css}, ${o[k].dark.css})` : o[k].css, labelTwin(fam, palettes[fam], kind, k)]) } : null; }).filter(Boolean));
      palRows = rowsOf.map((r) => r.cells);
      if (palRows.length) primitives = { lede: once('primitives', layer.what || ''), swatches: rowsOf.flatMap((r) => r.swatches) };
    } else if (layer && g.system !== 'color') { // another colour-system group (materials): its primitives are its constants, printed once in Constants
      const prim = new Set((g.guidance ?? []).filter((e) => e.layer === 'primitive').flatMap((e) => e.tokens));
      const formulas = tokens.flatMap((x) => x.derived);
      const reads = (formula) => [...String(formula).matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
      primRows = [...g.derived.map((d) => [d.name, d.formula]), ...g.constants.map((c) => [c.name, `${c.default}`])].filter(([n]) => prim.has(n)).map(([n, v]) => [n, once('primitives', v), formulas.filter((d) => reads(d.formula).includes(n)).map((d) => d.name).join(', ')]);
      if (primRows.length) primitives = { lede: once('primitives', layer.what || ''), swatches: [] };
    }
    const cardEx = components.find((m) => m.id === 'card')?.example;
    const castSpec = shadowNames.size && cardEx ? g.derived.filter((d) => shadowNames.has(d.name)).map((d) => ({ size: 14, markup: styled(cardEx, `--card-shadow: var(${d.name})`), caption: d.name.slice('--elevation-'.length) })) : [];
    out[`/tokens/${g.id}`] = { page: info(g.title, g.title, g.summary, { rules: rules(g.rules, []), readLinks, primitives, specimens: castSpec }), tables: keep({ derived: derivedRows, casts: castRowsHere, guidance: guideRows, constants: constantRows, readers: readerRows, primitives: primRows, palettes: palRows }) };
    index.push({ name: g.title, summary: g.summary, kind: 'token group', status: '', path: `/tokens/${g.id}`, layer: 'tokens', preview: null });
  });
  const storyEntries = stories.map((st, n) => ({ name: st.title, summary: st.summary, kind: 'story', status: '', path: `/stories/${st.slug}`, layer: 'stories', preview: null }));
  // the index tables: the columns, and which of two tables
  const indexTable = (list) => { const lite = list.every((e) => !e.status); return { id: lite ? 'index-lite' : 'index', rows: list.map((e) => [e.name, sentence(e.summary), ...(lite ? [] : [e.status || ''])]) }; };
  const of = (...layers) => index.filter((e) => layers.includes(e.layer));
  const links = (list) => list.map((e) => [e.name, e.path]);
  const previews = (list) => list.map((e) => [`#${e.path}`, e.preview]);
  const withIndex = (list) => { const t = indexTable(list); return { tables: { [t.id]: t.rows }, links: links(list), previews: previews(list) }; };
  const layerPage = (path, name, summary, list) => { const w = withIndex(list); out[path] = { page: info(name, name, summary, { links: w.links, previews: w.previews }), tables: w.tables }; };
  layerPage('/components', 'Components', LAYERS.components, of('components'));
  layerPage('/patterns', 'Patterns', LAYERS.patterns, of('patterns'));
  layerPage('/blocks', 'Blocks and shells', LAYERS.blocks, of('blocks', 'shells'));
  layerPage('/tokens', 'Tokens', LAYERS.tokens, of('tokens'));
  // stories
  const color = tokens.find((g) => g.id === 'color');
  const tierIds = components.find((m) => m.id === 'tier')?.props.find((x) => x.name === 'tier')?.values ?? [];
  const matrix = matrixOf(components);
  stories.forEach((st, n) => {
    const blocks = st.parts.flatMap((p) => p.blocks);
    const inOrder = st.parts.flatMap((p) => (p.matrix ? matrix.map((c) => ({ matrix: c })) : p.blocks));
    const tbs = {};
    for (const b of blocks) {
      if (b.table) { const m = components.find((c) => c.id === b.table.component), c = catalog.components.find((x) => x.tag === m.tag); once = printOnce(); tbs[b.table.id] = settings(c.props); }
      if (b.live) tbs.readout = st.live.tokens.map((t) => { const d = tokens.flatMap((g) => g.derived).find((x) => x.name === t); return [t, minus(d.line), String(lineAt(d.line, 14))]; });
      if (b.roles) tbs.roles = color.guidance.filter((x) => x.kind === 'role').flatMap((x) => x.tokens.map((t) => [t.replace('--color-', ''), stepIn(color, t, 'light'), stepIn(color, t, 'dark'), x.use]));
      // the allowed pairs, with no figure (D62): what each foreground is drawn as, in the words written out here a second time
      if (b.pairs) tbs.pairs = color.contrast.map((pr) => {
        const bare = (x) => x.replace('--color-', '').replace(/^--/, '');
        const drawn = { body: 'Body text', text: 'Other text', large: 'Minor text', border: 'A line, a rail or a fill', focus: 'The focus ring' }[pr.kind];
        return [`${bare(pr.fg)} on ${bare(pr.ground)}`, drawn ?? `kind ${pr.kind}, which has no words`];
      });
      if (b.ruleWeights) tbs['rule-weights'] = patterns.flatMap((r) => r.properties ?? []).map((x) => [x, String(x.note ?? '').match(/^Rule weight (\d+), (.+?):/)]).filter(([, m]) => m).sort((a, z) => Number(a[1][1]) - Number(z[1][1])).map(([x, m]) => [m[1], x.name, (x.default.match(/--color-([a-z-]+)/) ?? [])[1] ?? '', m[2]]);
      // a tier's figures are probed in the browser against the token inside a ui-tier (null cells); the static line holds that none is blank
      if (b.tiers) tbs.tiers = b.tiers.tokens.map((t) => [t, ...tierIds.map(() => null)]);
      if (b.unshown) tbs.unshown = matrix.flatMap((c) => c.unshown.map(([state, reach]) => [c.tag, state, reach]));
    }
    const specimens = inOrder.flatMap((b) => [...(b.matrix ? b.matrix.rows.flatMap(([state, markup, operate]) => atSizes(markup).map((x) => ({ ...x, caption: state ? `${state}, ${x.size}px` : `${x.size}px`, operate: operate ?? null }))) : []), ...(b.specimens ?? []).map((x) => ({ size: x.size, markup: x.markup })), ...(b.tiers ? tierIds.map((id) => ({ size: b.tiers.size, markup: b.tiers.markup.split('{tier}').join(id) })) : [])]);
    out[`/stories/${st.slug}`] = { page: info(st.title, st.title, st.summary, { storyLinks: blocks.filter((b) => b.link).map((b) => [b.link.text, `#${b.link.to}`]), specimens, codes: blocks.flatMap((b) => (b.code ? [b.code.text] : b.pair ? [b.pair.dont.text, b.pair.do.text] : [])) }), tables: keep(tbs) };
  });
  out['/stories'] = { page: info('Stories', 'Stories', LAYERS.stories), tables: { stories: stories.map((st) => [st.title, sentence(st.summary)]) } };
  // prototypes (D60): the registry's entries, each name a link to its own page, the folder's address derived here a second time from PROTOTYPES (scripts/build/registries.mjs) and the id, never read from the generator's href
  out['/prototypes'] = { page: info('Prototypes', 'Prototypes', LAYERS.prototypes, { hrefs: prototypes.map((p) => [p.name, `${PROTOTYPES}/${p.id}/`]) }), tables: { prototypes: prototypes.map((p) => [p.name, sentence(p.summary), p.status]) } };
  // L-064: the Materials tab, derived here a second time from MATERIALS, RELIEFS, the manifests and the two groups, and site/copy.mjs's inputs
  const matG = tokens.find((g) => g.id === 'materials'), elevG = tokens.find((g) => g.id === 'elevation'), card = components.find((m) => m.id === 'card');
  if (matG && elevG && card && materials.length) {
    once = printOnce();
    const shown = (r) => { const x = RELIEF_SPECIMENS[r]; const m = components.find((c) => c.id === x?.component); return m ? { tag: [m.tag, ...Object.entries(x.attrs ?? {}).map(([n, v]) => `${n}="${v}"`)].join(' '), markup: Object.entries(x.attrs ?? {}).reduce((k, [n, v]) => styled(k, v, n), m.example) } : { tag: '', markup: '' }; };
    const shadowRead = (r) => { const n = `--materials-relief-${r}-shadow`, by = (list) => (list ?? []).some((p) => `${p.default}`.includes(n)); return [...components.filter((m) => (m.tokens ?? []).includes(n)).map((m) => m.tag), ...patterns.filter((x) => by(x.properties)).map((x) => x.selector), ...blocks.filter((x) => by(x.properties)).map((x) => x.tag), ...shells.filter((x) => by(x.properties)).map((x) => x.tag)]; };
    const matRows = materials.map((id) => { const x = MATERIAL_SETTINGS[id] ?? {}; return [id, x.lighting ?? '', x.transmission ?? '', x.delineation ?? '', once('materials', x.what ?? '')]; });
    const reliefRows = reliefs.map((r) => [r, shown(r).tag, shadowRead(r).join(', ')]);
    const M = lineAt(tokens.flatMap((g) => g.derived).find((d) => d.name === '--control-margin')?.line, 14);
    const fourPlaces = (v) => String(Number(v.toFixed(4)));
    const torn = elevG.derived.find((d) => d.name === `--elevation-${TEARDOWN}`);
    const tornLayers = torn ? layersTwin(torn.formula) : [];
    const tornRows = tornLayers.map((l, i) => { const n = numbersTwin(l); return [i === 0 && !l.startsWith('inset') ? 'contact' : `key ${i}`, fourPlaces(n.drop * M), fourPlaces(n.blur * M), fourPlaces(n.spread * M), `${n.light}`, `${n.dark}`]; });
    const paintRows = matG.constants.filter((c) => c.name.startsWith('--materials-paint-')).map((c) => [c.name, `${c.default}`, once('paint', c.note || '')]);
    const castNames = elevG.derived.filter((d) => shadowsIn(elevG).has(d.name));
    const spec = [
      ...materials.map((id) => ({ size: 14, markup: reliefs.map((r) => shown(r).markup).join(''), caption: id, material: id })),
      ...castNames.map((d) => ({ size: 14, markup: styled(card.example, `--card-shadow: var(${d.name})`), caption: d.name.slice('--elevation-'.length) })),
      ...tornLayers.map((l, i) => ({ size: 14, markup: styled(card.example, `--card-shadow: ${l}`), caption: tornRows[i][0] })),
      ...(torn ? [{ size: 14, markup: styled(card.example, `--card-shadow: var(${torn.name})`), caption: 'sum' }] : []),
    ];
    out['/materials'] = { page: info('Materials', 'Materials', LAYERS.materials, { specimens: spec }), tables: keep({ materials: matRows, reliefs: reliefRows, casts: castsTwin(elevG), 'cast-layers': tornRows, paint: paintRows }) };
  }
  // L-064: the Themes tab, from tokens/themes/registry.ts and the Theme type's own text, read line by line here (pages.mjs reads it by one pattern); each theme's frame is the one themes document
  if (themes.length) {
    once = printOnce();
    for (const t of themes) once('themes', t.sentence);
    const members = [];
    let note = null, inType = false;
    for (const lineText of String(themeType).split('\n')) {
      const l = lineText.trim();
      if (l.startsWith('export type Theme = {')) { inType = true; continue; }
      if (!inType) continue;
      if (l === '};') break;
      const c = /^\/\*\*\s*(.*?)\s*\*\/$/.exec(l);
      if (c) { note = c[1]; continue; }
      const m = /^([a-zA-Z]+)\??:/.exec(l);
      if (m) { members.push([m[1], note ?? '']); note = null; }
    }
    const setRows = members.filter(([n]) => !THEME_META.includes(n)).map(([n, w]) => [n, once('theme-sets', w)]);
    const inputRows = themes.flatMap((t) => [[t.name, 'material', t.material, t.materialReason ?? ''], ...Object.entries(t.colour ?? {}).map(([k, f]) => [t.name, k, `${f.light} | ${f.dark}`, f.reason]), ...Object.entries(t.elevation ?? {}).map(([k, o]) => [t.name, k, o.value, o.reason]), ...Object.entries(t.constants ?? {}).map(([k, o]) => [t.name, k, o.value, o.reason]), ...(t.faces ? [[t.name, 'faces', t.faces.stylesheet, t.faces.reason]] : [])]).map((r) => [r[0], r[1], r[2], once('theme-inputs', r[3])]);
    // the one specimen: the tabs, each carrying its theme's root attributes as data-root-*, a panel of its sentence each, then the frame under the first theme (written here a second time)
    const enc = (v) => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
    const rootOf = (t, prefix) => `${prefix}affine-theme="${enc(t.id)}"${t.material && t.material !== 'flat' ? ` ${prefix}material="${enc(t.material)}"` : ''}`;
    const textOfSentence = (x) => enc(x).replace(/`([^`]+)`/g, '<code>$1</code>');
    const bentoTwin = `<ui-tabs aria-label="Themes" value="${enc(themes[0].id)}" data-site="themes"><div data-part="list">${themes.map((t) => `<ui-tab value="${enc(t.id)}" ${rootOf(t, 'data-root-')}>${enc(t.name)}</ui-tab>`).join('')}</div>${themes.map((t) => `<ui-tab-panel value="${enc(t.id)}"><p>${textOfSentence(t.sentence)}</p></ui-tab-panel>`).join('')}</ui-tabs><iframe data-frame="themes" ${rootOf(themes[0], 'data-frame-')} title="The bento, live, in the theme of the chosen tab"></iframe>`;
    out['/themes'] = { page: info('Themes', 'Themes', LAYERS.themes, { specimens: [{ size: 14, markup: bentoTwin, caption: 'The bento, live in a frame' }], frames: ['themes'], themeFrames: [[themes[0].id, themes[0].material !== 'flat' ? themes[0].material : null]], themeTabs: themes.map((t) => [t.id, t.name, t.id, t.material !== 'flat' ? t.material : null]) }), tables: keep({ 'theme-sets': setRows, 'theme-inputs': inputRows }) };
  }
  // the Compose tab, from the registry, spelled here a second time: a param as <word>, @id or "text", a prep with its word, a key as key=…, the rest, every flag but --plan; a read's function under read
  if (compose?.commands?.length) {
    once = printOnce();
    once('head', LAYERS.compose);
    for (const t of COMPOSE_WAYS) once('ways', t);
    const shape = (p) => ({ id: '@' + p.name, text: `"${p.name}"` })[p.kind] ?? `<${p.name}>`;
    const spelled = (c) => {
      const out = [...c.words];
      for (const p of c.params ?? []) out.push(p.optional ? `[${shape(p)}]` : shape(p));
      for (const [w, p] of Object.entries(c.preps ?? {})) out.push(`[${w} ${shape(p)}]`);
      for (const k of Object.keys(c.keys ?? {})) out.push(`[${k}=…]`);
      if (c.rest === 'paths') out.push('[key=path …]'); else if (c.rest) out.push('[attr=value …]');
      for (const [f, k] of Object.entries(c.flags ?? {})) if (f !== 'plan') out.push(k === 'boolean' ? `[--${f}]` : k === 'handle' ? `[--${f}=$name]` : `[--${f}=…]`);
      return out.join(' ');
    };
    const fn = (c) => { const [w, ...more] = c.words; const n = w + more.map((x) => x[0].toUpperCase() + x.slice(1)).join(''); return c.effect === 'read' ? `read.${n}()` : `${n}()`; };
    const rowsOf = (id, keepIt) => compose.commands.filter(keepIt).map((c) => [c.name, fn(c), spelled(c), once(id, c.example ? `${c.summary} For example \`${c.example}\`.` : c.summary)]);
    // the document's types: each typedef line of compose/document.js and session.js (each one line there), read by its own pattern; an import alias is not a type; Doc and Result first
    const typeRows = (compose.types ?? []).flatMap((src) => src.split('\n').flatMap((l) => { const m = /@typedef \{(.*)\} (\w+)(.*)$/.exec(l); return m && !m[1].startsWith('import(') ? [[m[2], m[1].trim(), m[3].replace(/\*\/\s*$/, '').trim()]] : []; }));
    const typesOf = () => [...['Doc', 'Result'].flatMap((n) => typeRows.filter((r) => r[0] === n)), ...typeRows.filter((r) => r[0] !== 'Doc' && r[0] !== 'Result')].map(([n, t, w]) => [n, t, once('compose-types', w)]);
    const typesTable = typesOf();
    const ex = compose.example;
    const stepsOf = () => (compose.ops ?? []).map((op) => [op.name, op.inverse ?? '', Object.keys(op.args?.properties ?? {}).map((k) => ((op.args.required ?? []).includes(k) ? k : `${k}?`)).join(', '), once('compose-steps', op.summary ?? '')]);
    out['/compose'] = { page: info('Compose', 'Compose', LAYERS.compose, { codes: ex ? [ex.lines.join('\n'), JSON.stringify(ex.document, null, 2), ex.show.markup] : [] }), tables: keep({ 'compose-types': typesTable, 'compose-edits': rowsOf('compose-edits', (c) => c.effect === 'edit'), 'compose-reads': rowsOf('compose-reads', (c) => c.effect === 'read'), 'compose-history': rowsOf('compose-history', (c) => c.effect !== 'edit' && c.effect !== 'read'), 'compose-steps': stepsOf() }) };
  }
  if (functions) {
    once = printOnce();
    once('head', LAYERS.functions);
    for (const t of functions.ways) once('ways', t);
    const rows = { commands: functions.commands.map((c) => [c.run, c.from, once('commands', c.what)]) };
    for (const g of functions.groups) rows[g.id] = g.modules.flatMap((m) => Object.keys(m.list).map((n) => [headerTwin(functions.sources[m.src], n) ?? `(${n} is not exported by ${m.src})`, m.from, once(g.id, m.list[n])]));
    rows.tools = functions.tools.map((t) => { const need = t.inputSchema.required ?? []; return [t.name, t.by, Object.keys(t.inputSchema.properties ?? {}).map((k) => (need.includes(k) ? k : `${k}?`)).join(', '), once('tools', sentence(t.description))]; });
    rows.formats = functions.formats.map((f) => [f.name, f.at, once('formats', f.holds), f.read]);
    rows['fn-roadmap'] = functions.roadmap.map((r) => [r.name, once('fn-roadmap', r.does), once('fn-roadmap', r.why)]);
    out['/functions'] = { page: info('Functions', 'Functions', LAYERS.functions, { codes: functions.payloads.flatMap((p) => p.texts.map((t) => t.text)) }), tables: keep(rows) };
  }
  // home
  const height = tokens.find((g) => g.id === 'control')?.derived.find((d) => d.name === '--control-height');
  const button = catalog.components.find((c) => c.tag === 'ui-button');
  const homeGroups = [['Components', '/components', ['components']], ['Patterns', '/patterns', ['patterns']], ['Blocks and shells', '/blocks', ['blocks', 'shells']], ['Tokens', '/tokens', ['tokens']], ['Stories', '/stories', ['stories']]].map(([label, path, layers]) => ({ label, path, list: [...index, ...storyEntries].filter((e) => layers.includes(e.layer)) }));
  const homeList = homeGroups.flatMap((g) => g.list);
  const w = withIndex(homeList);
  w.links = homeGroups.flatMap((g) => [[g.label, g.path], ...g.list.map((e) => [e.name, e.path])]);
  const counts = [tokens.length, components.length, patterns.length, blocks.length + shells.length];
  const nouns = ['token groups', 'components', 'patterns', 'blocks and shells'];
  const layers = [['Tokens', LAYERS.tokens], ['Components', LAYERS.components], ['Patterns', LAYERS.patterns], ['Blocks and shells', LAYERS.blocks]].map(([l, t], i) => [l, t, `${counts[i]} ${nouns[i]}`]);
  out['/'] = { page: info('Home', 'Affine', LEDE, { specimens: height && button ? atSizes(button.examples[0].markup) : [], links: w.links, previews: w.previews, heights: height ? SIZES.map((F) => lineAt(height.line, F)) : [], codes: [...(stories.find((x) => x.slug === 'start')?.parts.flatMap((q) => q.blocks).filter((b) => b.code?.files).map((b) => b.code.text).slice(0, 1) ?? [])] }), tables: { layers, ...w.tables, ...(news.length ? { news: news.map((n) => [n.version, n.what]) } : {}) } };
  return out;
}

/** The text a page prints for a sample: markup formatted, anything else (a declaration, a list of files) as written. The check derives it from site/format.mjs, the one formatter the generator also calls. */
export const printed = (text) => (isMarkup(text) ? formatMarkup(text) : text);

/** A markup as a tree up to white space: elements with their attributes in order, text with its words single-spaced and trimmed, a text of white space alone gone. What the formatter may change; nothing else. */
const shape = (nodes) => tree(nodes).flatMap(function walk(n) {
  if (typeof n === 'string') { const t = n.replace(/\s+/g, ' ').trim(); return t ? [t] : []; }
  if (Array.isArray(n)) return [[n[0], n[1], n[2].flatMap(walk)]];
  return [n];
});
const merge = (list) => list.reduce((out, x) => { if (typeof x === 'string' && typeof out.at(-1) === 'string') out[out.length - 1] += ` ${x}`; else out.push(Array.isArray(x) ? [x[0], x[1], merge(x[2])] : x); return out; }, []);
const treeOf = (markup) => merge(shape(parse(markup).nodes));

/** The faults a formatter has on a list of samples: a different tree once parsed, a second pass that changes the text. `format` defaults to the site's. */
export function formatProblems(samples, format = formatMarkup) {
  const out = [];
  samples.forEach((src, i) => {
    const f = format(src), tag = `sample ${i + 1} (${String(src).slice(0, 40)})`;
    if (JSON.stringify(treeOf(f)) !== JSON.stringify(treeOf(src))) out.push(`${tag}: the formatted text parses to another tree`);
    else if (format(f) !== f) out.push(`${tag}: formatting its output changes it`);
  });
  return out;
}

/** Every markup sample the pages print, from the second derivation: each page's code and each specimen. */
export const markupSamples = (data) => [...new Set(Object.values(expected(data)).flatMap((w) => [...w.page.codes, ...w.page.specimens.map((s) => s.markup)]).filter((t) => isMarkup(t)))];

// ---- reading the built file ----
/** Each route's template, cut by the comment that ends it: `[{ path, title, html }]`. */
export const routesOf = (html) => [...html.matchAll(/<template data-route="([^"]*)" data-title="([^"]*)">([\s\S]*?)<\/template><!--\/route-->/g)].map((m) => ({ path: m[1], title: m[2], html: m[3] }));
// A <template> inside a page (a row's preview) is read as the browser reads it: its content is apart, in no table, text or id of the page.
const elementsIn = (nodes, out = []) => { for (const n of nodes) if (n.type === 'element') { out.push(n); if (n.tag !== 'template') elementsIn(n.children, out); } return out; };
const attr = (n, name) => n.attrs.find((a) => a.name === name)?.value;
/** A row's own text: no template's content, and not its Preview button's, as block-index filters it and as the browser walk reads a cell. */
const textOf = (n) => (n.type === 'text' ? n.text : n.type === 'element' && n.tag !== 'template' && attr(n, 'data-part') !== 'preview-button' ? n.children.map(textOf).join('') : '');
/** Each body row of a page's index, as written: its link and the markup of its preview template (null for none), and whether a Preview button follows it. */
export const PREVIEW = /<template data-part="preview"><div class="scope" data-specimen data-preview style="font-size: ([\d.]+)px">([\s\S]*?)<\/div><\/template>(<ui-button data-part="preview-button" tabindex="-1" size="sm">Preview<\/ui-button>)?/;
export function previewsIn(html) {
  // each template is cut out first and stood for by a mark, so a table inside a preview is not read as rows of the index
  const found = [];
  const flat = html.replace(new RegExp(PREVIEW.source, 'g'), (all, size, markup, button) => `\u0000${found.push({ size: Number(size), markup, button: !!button }) - 1}\u0000`);
  const indexes = (flat.match(/<table class="index"[^>]*data-table="(?:index|index-lite|stories)"[\s\S]*?<\/table>/g) ?? []).join('');
  return [...indexes.matchAll(/<tr><td><a href="([^"]*)">([\s\S]*?)<\/td>/g)].map((m) => { const k = /\u0000(\d+)\u0000/.exec(m[2]); const p = k ? found[Number(k[1])] : null; return { href: m[1], size: p ? p.size : null, markup: p ? p.markup : null, button: !!p?.button }; });
}
/** The tables of a route's markup: `{ id: { columns, rows } }`, each cell its text with white space collapsed. */
export function tablesIn(html) {
  const out = {};
  for (const t of elementsIn(parse(html).nodes).filter((n) => n.tag === 'table' && attr(n, 'data-table'))) {
    const rowsOf = (section) => elementsIn(t.children).filter((n) => n.tag === section).flatMap((s) => elementsIn(s.children).filter((n) => n.tag === 'tr')).filter((tr) => !tr.children.some((c) => c.type === 'element' && c.tag === 'th' && attr(c, 'scope') === 'rowgroup')).map((tr) => tr.children.filter((c) => c.type === 'element' && (c.tag === 'td' || c.tag === 'th')).flatMap((c) => [squash(textOf(c)), ...Array(Math.max(0, Number(attr(c, 'colspan') || 1) - 1)).fill('')]));
    out[attr(t, 'data-table')] = { columns: rowsOf('thead')[0] ?? [], rows: rowsOf('tbody') };
  }
  return out;
}
/** A route's specimens as written in the file: the markup inside each `div.scope[data-specimen]`, up to its end mark (an example may hold a figure of its own). */
export const specimensIn = (html) => [...html.matchAll(/<div class="scope(?: scroller)?" style="font-size: [\d.]+px"(?: role="region" aria-label="[^"]*" tabindex="0")? data-specimen>([\s\S]*?)<!--\/specimen--><\/div><\/figure>/g)].map((m) => m[1]);

const unesc = (s) => s.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const SUFFIX = /-(?:[sh](?:10|14|22)|e\d+|m\d+s(?:10|14|22))(?=["\s])/g;
/** The parts of one page held to the manifest by a derivation of its own: title, head, Use, Notes, specimens, links and the index rows' previews. */
function pageProblems(r, w, out, routePaths, version) {
  const nodes = parse(r.html).nodes;
  const els = elementsIn(nodes);
  const say = (m) => out.push(`${r.path}: ${m}`);
  if (unesc(r.title) !== w.title) say(`title "${r.title}", expected "${w.title}"`);
  const head = els.find((n) => n.tag === 'header' && attr(n, 'data-part') === 'head');
  const inHead = head ? elementsIn(head.children) : [];
  const text = (n) => (n ? squash(textOf(n)) : null);
  const h1 = inHead.find((n) => n.tag === 'h1'), summary = inHead.find((n) => n.tag === 'p' && attr(n, 'data-part') === 'summary');
  const stray = inHead.filter((n) => n.tag === 'p' && n !== summary);
  if (stray.length) say(`the head holds a paragraph besides the summary ("${text(stray[0])}"): a kicker, a label or a sheet number`);
  if (/\bSHEET [A-Z]-\d\d\b|\b[A-Z]-\d\d\b|AFFINE UI \d/.test(text(head) ?? '')) say(`the head prints a sheet number or a kicker: "${text(head)}"`);
  if (version) { // the version is the bar's alone; Home's News table lists versions as rows, which is what that table is; and a code sample pins a package's address to it (`@affine-ui/kit@0.47.4/`), which must be this version
    const inTable = new Set(els.filter((n) => n.tag === 'table').flatMap((t) => elementsIn(t.children)));
    const hit = els.find((n) => ['p', 'li', 'h1', 'h2', 'pre'].includes(n.tag) && !inTable.has(n) && (n.tag === 'pre' ? textOf(n).replaceAll(new RegExp(`(@affine-ui/[a-z]+)@${version.replaceAll('.', '\\.')}(?=[/"\\s])`, 'g'), '$1') : textOf(n)).includes(version));
    for (const n of els.filter((x) => x.tag === 'pre')) for (const m of textOf(n).matchAll(/@affine-ui\/[a-z]+@([\w.-]+)/g)) if (m[1] !== version) say(`a code sample pins ${m[0]}, not ${version}`);
    if (hit) say(`the version ${version} is printed outside the bar: "${squash(textOf(hit)).slice(0, 70)}"`);
  }
  if (text(h1) !== squash(w.name)) say(`h1 "${text(h1)}", expected "${w.name}"`);
  if (text(summary) !== squash(strip(w.summary))) say(`head summary "${(text(summary) ?? '').slice(0, 80)}", expected "${squash(strip(w.summary)).slice(0, 80)}"`);
  const partOf = (id) => els.find((n) => n.tag === 'section' && attr(n, 'data-part') === 'part' && attr(n, 'aria-labelledby') === `site-${id}`);
  // an entry's page: its status and its links under the summary, then its parts, each word, label and table in the order the page's contract gives (D260)
  const parts = els.filter((n) => n.tag === 'section' && attr(n, 'data-section') !== undefined);
  if (w.entry) {
    const PUBLIC_AT = 'https://affine.nonoun.io';
    const tag = inHead.find((n) => n.tag === 'span' && attr(n, 'class') === 'status'), links = inHead.filter((n) => n.tag === 'a').map((n) => `${attr(n, 'href')} ${text(n)}`);
    if (attr(tag ?? { attrs: [] }, 'data-status') !== w.entry.status || text(tag) !== w.entry.status) say(`the head's status is ${text(tag)}, expected ${w.entry.status}`);
    const wantLinks = [`${PUBLIC_AT}${r.path}.md This page as Markdown`, `${PUBLIC_AT}${r.path}.html A page of its own`];
    if (JSON.stringify(links) !== JSON.stringify(wantLinks)) say(`the head's links ${JSON.stringify(links)}, expected ${JSON.stringify(wantLinks)}`);
    const got = parts.map((n) => { const inside = elementsIn(n.children), label = inside.find((x) => x.tag === 'h2'); return { id: attr(n, 'data-section'), label: text(label), tables: inside.filter((x) => x.tag === 'table').map((x) => attr(x, 'data-table')).filter(Boolean) }; });
    if (JSON.stringify(got) !== JSON.stringify(w.entry.sections)) { const at = w.entry.sections.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(got[i])); say(`the parts are ${got.map((x) => x.id).join(', ')}, expected ${w.entry.sections.map((x) => x.id).join(', ')}${at >= 0 ? `; part ${at + 1} is ${JSON.stringify(got[at] ?? null)}, expected ${JSON.stringify(w.entry.sections[at])}` : ''}`); }
    if (els.some((n) => n.tag === 'section' && attr(n, 'data-part') === 'part' && attr(n, 'data-section') === undefined && (attr(n, 'aria-labelledby') ?? '').startsWith('site-'))) say('a part has no address (data-section)');
    for (const n of parts) if (attr(elementsIn(n.children).find((x) => x.tag === 'h2') ?? { attrs: [] }, 'tabindex') !== '-1') say(`the label of ${attr(n, 'data-section')} takes no focus from its link`);
    const toc = els.find((n) => attr(n, 'class') === 'site-sections'), rows = toc ? elementsIn(toc.children).filter((n) => n.tag === 'a').map((a) => `${attr(a, 'href')} ${text(a)}`) : [];
    const wantRows = w.entry.sections.map((x) => `#${r.path}/${x.id} ${x.label}`);
    if (JSON.stringify(rows) !== JSON.stringify(wantRows)) say(`the links to its parts ${JSON.stringify(rows).slice(0, 160)}, expected ${JSON.stringify(wantRows).slice(0, 160)}`);
    const example = parts.find((n) => attr(n, 'data-section') === 'example'), inFirst = example ? elementsIn(example.children).filter((n) => attr(n, 'data-specimen') !== undefined && attr(n, 'data-part') === undefined).length : 0;
    if (inFirst !== w.entry.first) say(`the example shows ${inFirst} specimens, expected ${w.entry.first}: the others are variants`);
    const style = parts.find((n) => attr(n, 'data-section') === 'style');
    if (style) { const inside = elementsIn(style.children), fold = inside.find((n) => n.tag === 'ui-disclosure'), panel = inside.find((n) => attr(n, 'data-part') === 'panel'); if (!fold || attr(fold, 'open') !== undefined || attr(panel ?? { attrs: [] }, 'hidden') !== 'until-found' || !elementsIn(panel.children).some((n) => n.tag === 'table')) say('the style properties are not folded where the browser\'s find reads them'); }
    const rel = partOf('related'), inside = rel ? elementsIn(rel.children) : [], asked = inside.filter((n) => n.tag === 'h3').map(text).filter((t) => t !== 'Made from'), opts = inside.filter((n) => n.tag === 'li').map((n) => [text(n), attr(elementsIn(n.children).find((c) => c.tag === 'a') ?? { attrs: [] }, 'href') ?? null]);
    if (JSON.stringify(asked) !== JSON.stringify(w.entry.related.map((c) => squash(strip(c.question))))) say(`Related asks ${JSON.stringify(asked).slice(0, 140)}, expected ${JSON.stringify(w.entry.related.map((c) => c.question)).slice(0, 140)}`);
    const wantOpts = w.entry.related.flatMap((c) => c.options.map(([t, to]) => [squash(strip(t)), to]));
    if (JSON.stringify(opts) !== JSON.stringify(wantOpts)) say(`Related answers ${JSON.stringify(opts).slice(0, 200)}, expected ${JSON.stringify(wantOpts).slice(0, 200)}`);
  } else if (parts.length || inHead.some((n) => n.tag === 'a')) say('a part or a link of an entry\'s page on a page that is none');
  // the picker, the ways and the drawing of an entry that has them, each in its first state, and of no other (site/pickers.mjs, D260)
  const groups = els.filter((n) => attr(n, 'class') === 'site-picks'), ways = els.find((n) => attr(n, 'class') === 'site-ways'), stage = els.find((n) => attr(n, 'class') === 'site-drawing');
  const picker = w.entry?.picker;
  if (!picker) { if (groups.length || ways || stage) say('a picker, ways or a drawing that site/pickers.mjs does not give it'); }
  else {
    const picksOf = (g) => (g ? elementsIn(g.children).filter((n) => n.tag === 'ui-field') : []).map((f) => { const c = elementsIn(f.children).find((n) => attr(n, 'data-pick') !== undefined); return [attr(c, 'data-pick'), attr(f, 'label'), attr(c, 'value'), ...(c.tag === 'ui-slider' ? [attr(c, 'min'), attr(c, 'max')] : elementsIn(c.children).filter((n) => n.tag === 'ui-option').map((o) => `${attr(o, 'value')}=${text(o)}`))]; });
    const wantPicks = (list) => list.map((p) => [p.id, p.label, p.start, ...(p.values ? p.values.map(([v, t]) => `${v}=${t}`) : [String(p.min), String(p.max)])]);
    const lists = [picker.picks, ...(picker.drawing ? [picker.drawing.picks] : [])];
    lists.forEach((list, i) => { const got = picksOf(groups[i]), want = wantPicks(list); if (JSON.stringify(got) !== JSON.stringify(want)) say(`the picks ${JSON.stringify(got).slice(0, 200)}, expected ${JSON.stringify(want).slice(0, 200)}`); });
    if (groups.length !== lists.length || groups.some((g) => attr(g, 'role') !== 'group' || !attr(g, 'aria-label'))) say(`${groups.length} named groups of picks, expected ${lists.length}`);
    const inWays = ways ? elementsIn(ways.children) : [], tabs = inWays.filter((n) => n.tag === 'ui-tab').map((n) => `${attr(n, 'value')}=${text(n)}`), panels = inWays.filter((n) => n.tag === 'ui-tab-panel');
    const WAYS = ['html=HTML', 'react=React', 'vue=Vue', 'svelte=Svelte', 'jsx=JSX', 'a2ui=A2UI'];
    if (tabs.join() !== WAYS.join() || panels.map((n) => attr(n, 'value')).join() !== WAYS.map((x) => x.split('=')[0]).join()) say(`the ways are ${tabs.join(', ')} over ${panels.map((n) => attr(n, 'value')).join(', ')}, expected ${WAYS.join(', ')}`);
    for (const n of panels) { const inside = elementsIn(n.children), code = inside.some((x) => x.tag === 'pre'), gap = inside.find((x) => attr(x, 'data-gap') !== undefined); if (code === !!gap || (gap && !/^A2UI has no form for this one\. Its \w+ has no .+\.$/.test(text(gap)))) say(`the ${attr(n, 'value')} way shows ${code ? 'code' : 'no code'} and ${gap ? `says "${text(gap)}"` : 'says nothing'}`); }
    if (!!stage !== !!picker.drawing) say(`${stage ? 'a' : 'no'} drawing, against site/pickers.mjs`);
    const button = stage && elementsIn(stage.children).find((n) => attr(n, 'data-drawn') !== undefined);
    if (stage && (attr(button ?? { attrs: [] }, 'inert') === undefined || !elementsIn(stage.children).some((n) => attr(n, 'data-drawing') !== undefined && attr(n, 'role') === 'region' && attr(n, 'aria-label') && attr(n, 'tabindex') === '0'))) say('the drawing has no inert button, or no named region a key can scroll');
  }
  // the comparison at the head of Variants (`compare` in site/pickers.mjs): its sentences and headings, a value's name and what it is for over each row, and in each cell the node of its state, named apart, with the state a press loads or, disabled, none
  const versus = w.entry?.compare, side = partOf('variants'), cellsIn = side ? elementsIn(side.children).filter((n) => attr(n, 'data-case') !== undefined) : [];
  if (!versus) { if (cellsIn.length || els.some((n) => attr(n, 'data-load') !== undefined)) say('a comparison that site/pickers.mjs does not give it'); }
  else {
    const inside = side ? elementsIn(side.children) : [], prose = inside.filter((n) => n.tag === 'p').map(text), subs = inside.filter((n) => n.tag === 'h3').map(text);
    if (JSON.stringify(prose) !== JSON.stringify(versus.says.map((x) => squash(strip(x))))) say(`Variants says ${JSON.stringify(prose).slice(0, 200)}, expected ${JSON.stringify(versus.says).slice(0, 200)}`);
    if (JSON.stringify(subs) !== JSON.stringify(versus.heads)) say(`Variants is headed ${JSON.stringify(subs)}, expected ${JSON.stringify(versus.heads)}`);
    if (attr(inside.find((n) => n.tag === 'p') ?? { attrs: [] }, 'data-press') === undefined) say('the sentence that says to press is not marked data-press: with scripts off it would still be shown');
    const names = new Set(), drawn = [...r.html.matchAll(/<td data-case data-label="([^"]*)">(.*?)<\/td>/g)].map((x) => ({ label: x[1], html: x[2] })), of = (html, name) => unesc(new RegExp(`^<[^>]* ${name}="([^"]*)"`).exec(html)?.[1] ?? '');
    if (drawn.length !== cellsIn.length || drawn.length !== versus.tables.flatMap((t) => t.rows.flatMap((x) => x.cells)).length) say(`${drawn.length} elements compared, expected ${versus.tables.flatMap((t) => t.rows.flatMap((x) => x.cells)).length}`);
    let nth = 0;
    for (const t of versus.tables) {
      const at = inside.find((n) => attr(n, 'data-table') === t.id), rows = at ? elementsIn(at.children).filter((n) => n.tag === 'tr') : [], over = rows.filter((n) => attr(n, 'data-value') !== undefined).map((n) => [attr(n, 'data-value'), ...elementsIn(n.children).filter((c) => c.tag === 'th' || c.tag === 'td').map(text)]);
      const wantOver = t.rows.filter((x) => x.value).map((x) => [x.value, x.value, squash(strip(x.what))]);
      if (JSON.stringify(over) !== JSON.stringify(wantOver)) say(`${t.id} explains ${JSON.stringify(over).slice(0, 160)}, expected ${JSON.stringify(wantOver).slice(0, 160)}`);
      t.rows.forEach((want) => want.cells.forEach((c, j) => {
        const { html = '', label } = drawn[nth++] ?? {}, where = `${t.id} ${want.value ?? ''} ${HEADS[t.id][j]}`, name = of(html, 'aria-label'), load = of(html, 'data-load') || null, bare = html.replace(/ (?:aria-label|data-load)="[^"]*"/g, '');
        if (bare !== c.html) say(`${where} draws ${bare.slice(0, 120)}, expected ${c.html.slice(0, 120)}`);
        if (load !== c.load) say(`${where} loads ${load}, expected ${c.load}`);
        if (name !== `${c.says}, ${c.of}` || names.has(name)) say(`${where} is named "${name}"${names.has(name) ? ', as another is' : ''}, expected "${c.says}, ${c.of}"`);
        if (label !== HEADS[t.id][j]) say(`${where}: its cell is labelled ${label}`);
        names.add(name);
      }));
    }
  }
  // Use: its sentence and its "Not when" list, the rules no pair shows, then a sentence over each pair of samples, each under its label
  const use = partOf('use');
  if (w.use && (w.use.text || w.use.avoid.length || w.use.rules.length || w.counter.length)) {
    if (!use) say('no Use part');
    else {
      const body = elementsIn(use.children), of = (part) => body.filter((n) => n.tag === 'p' && attr(n, 'data-part') === part).map(text);
      const lead = of(undefined).join(' '), avoid = body.filter((n) => n.tag === 'li').map(text), wantList = [...w.use.avoid, ...w.use.rules].map((x) => squash(strip(x)));
      if (lead !== squash(strip(w.use.text))) say(`Use text "${lead.slice(0, 80)}", expected "${squash(w.use.text).slice(0, 80)}"`);
      if (JSON.stringify(avoid) !== JSON.stringify(wantList)) say(`Use list ${JSON.stringify(avoid).slice(0, 120)}, expected ${JSON.stringify(wantList).slice(0, 120)}`);
      if (JSON.stringify(of('lede')) !== JSON.stringify(w.counter.map((x) => squash(strip(x))))) say(`Do and do not ledes ${JSON.stringify(of('lede')).slice(0, 140)}, expected ${JSON.stringify(w.counter.map((x) => squash(strip(x)))).slice(0, 140)}`);
      if (JSON.stringify(of('figure')) !== JSON.stringify(w.counter.flatMap(() => ['Do not', 'Do']))) say(`Do and do not labels ${JSON.stringify(of('figure')).slice(0, 100)}, expected one "Do not" and one "Do" for each pair`);
      const subs = body.filter((n) => n.tag === 'h3').map(text), wantSubs = [...(w.use.rules.length ? ['Rules'] : []), ...(w.counter.length ? ['Do and do not'] : [])];
      if (JSON.stringify(subs) !== JSON.stringify(wantSubs)) say(`Use is headed ${JSON.stringify(subs)}, expected ${JSON.stringify(wantSubs)}`);
    }
  } else if (use) say('a Use part no manifest calls for');
  const notes = partOf('notes');
  if (w.notes?.length) {
    const got = notes ? elementsIn(notes.children).filter((n) => n.tag === 'li').map(text) : null;
    if (!got) say('no Notes part');
    else if (JSON.stringify(got) !== JSON.stringify(w.notes.map((x) => squash(strip(x))))) say(`notes ${JSON.stringify(got).slice(0, 120)}, expected ${JSON.stringify(w.notes.map((x) => squash(strip(x)))).slice(0, 120)}`);
  } else if (notes) say('a Notes part no manifest calls for');
  const a11y = partOf('keyboard');
  if (w.a11y?.lines) {
    if (!a11y) say('no Accessibility part');
    else {
      const inside = elementsIn(a11y.children), got = inside.filter((n) => n.tag === 'p').map(text), want = w.a11y.lines.filter((l) => l.trim()).map((l) => squash(strip(l)));
      if (JSON.stringify(got) !== JSON.stringify(want)) say(`Accessibility lines ${JSON.stringify(got).slice(0, 140)}, expected ${JSON.stringify(want).slice(0, 140)}`);
      const items = inside.filter((n) => n.tag === 'li').map(text);
      if (JSON.stringify(items) !== JSON.stringify(w.a11y.list.map((l) => squash(strip(l))))) say(`Accessibility key sentences ${JSON.stringify(items).slice(0, 140)}, expected ${JSON.stringify(w.a11y.list.map((l) => squash(strip(l)))).slice(0, 140)}`);
    }
  } else if (a11y) say('an Accessibility part no manifest calls for');
  const rulesPart = partOf('rules');
  if (w.rules?.length) {
    const got = rulesPart ? elementsIn(rulesPart.children).filter((n) => n.tag === 'li').map(text) : null;
    if (!got) say('no Rules part');
    else if (JSON.stringify(got) !== JSON.stringify(w.rules.map((x) => squash(strip(x))))) say(`rules ${JSON.stringify(got).slice(0, 140)}, expected ${JSON.stringify(w.rules.map((x) => squash(strip(x)))).slice(0, 140)}`);
  } else if (rulesPart) say('a Rules part no manifest calls for (a rule a counter-example shows is not listed again)');
  const figures = [...r.html.matchAll(/(?:<figure data-part="specimen"([^>]*)>)?(?:<figcaption>([^<]*)<\/figcaption>)?<div class="scope(?: scroller)?" style="font-size: ([\d.]+)px"(?: role="region" aria-label="[^"]*" tabindex="0")? data-specimen>([\s\S]*?)<!--\/specimen--><\/div><\/figure>/g)].map((m) => ({ operate: /data-operate="([^"]*)"/.exec(m[1] ?? '')?.[1] ?? null, material: /data-material="([^"]*)"/.exec(m[1] ?? '')?.[1] ?? null, caption: m[2], size: Number(m[3]), markup: m[4].replace(SUFFIX, '') }));
  if (figures.length !== w.specimens.length) say(`${figures.length} specimens, expected ${w.specimens.length}`);
  // a block live in a frame (FRAMED, L-056): its one frame, named by its tag, inside a specimen; the document it shows is held by the file (frameDocProblems)
  const iframes = els.filter((n) => n.tag === 'iframe');
  const framed = iframes.map((n) => attr(n, 'data-frame'));
  if (JSON.stringify(framed) !== JSON.stringify(w.frames ?? [])) say(`frames ${JSON.stringify(framed)}, expected ${JSON.stringify(w.frames ?? [])} (FRAMED in site/copy.mjs)`);
  for (const n of iframes) if (!attr(n, 'title')) say('a frame has no title');
  // L-064: the Themes tab's one frame opens the themes document under the first theme's attributes, the id and a material that is not Flat
  // L-064: the Themes tab's tabs, one per theme in registry order, each named by the theme and carrying the attributes site/site.js writes on the frame's root when it is chosen
  if (w.themeTabs) { const got = els.filter((n) => n.tag === 'ui-tab').map((n) => [attr(n, 'value'), text(n), attr(n, 'data-root-affine-theme') ?? null, attr(n, 'data-root-material') ?? null]); if (JSON.stringify(got) !== JSON.stringify(w.themeTabs)) say(`the theme tabs are ${JSON.stringify(got)}, expected ${JSON.stringify(w.themeTabs)}`); }
  if (w.themeFrames) { const got = iframes.map((n) => [attr(n, 'data-frame-affine-theme') ?? null, attr(n, 'data-frame-material') ?? null]); if (JSON.stringify(got) !== JSON.stringify(w.themeFrames)) say(`the theme frames open as ${JSON.stringify(got)}, expected ${JSON.stringify(w.themeFrames)} (each theme's id, and its material where it is not flat)`); }
  // L-064: a specimen of the Materials tab's matrix stands in its row's material (data-material on the figure); no other specimen names one
  w.specimens.forEach((s, i) => { const g = figures[i]; if (g && (s.material ?? null) !== g.material) say(`specimen ${i + 1} (${g.caption ?? ''}) stands in the material ${g.material ?? 'of the page'}, expected ${s.material ?? 'that of the page'}`); });
  w.specimens.forEach((s, i) => { const g = figures[i]; if (g && (g.size !== s.size || g.markup !== s.markup)) say(`specimen ${i + 1} shows ${g.markup.slice(0, 70)} at ${g.size}px, expected ${s.markup.slice(0, 70)} at ${s.size}px`); });
  // a matrix specimen's caption names its row's state and its size (L-026); the other pages' captions are held by their generator only
  w.specimens.forEach((s, i) => { const g = figures[i]; if (g && s.caption !== undefined && g.caption !== s.caption) say(`specimen ${i + 1} captioned "${g.caption ?? ''}", expected "${s.caption}"`); });
  // an interaction row's specimen (L-057) is marked to operate, data-operate="hover", "press" or "focus", which the browser line drives; no other specimen is
  w.specimens.forEach((s, i) => { const g = figures[i]; if (g && s.operate !== undefined && g.operate !== s.operate) say(`specimen ${i + 1} (${g.caption ?? ''}) is marked to operate as ${g.operate ?? 'nothing'}, expected ${s.operate ?? 'nothing'}`); });
  // the code shown on the page is the markup the manifest or the story holds, character for character
  const bareNodes = parse(r.html.replace(/<div class="scope(?: scroller)?" style="font-size: [\d.]+px"(?: role="region" aria-label="[^"]*" tabindex="0")? data-specimen>[\s\S]*?<!--\/specimen--><\/div>/g, '')).nodes;
  const shown = elementsIn(bareNodes).filter((n) => n.tag === 'pre' && attr(n, 'data-part') === 'code').map((n) => textOf(n));
  const wantCodes = w.codes.map(printed);
  if (JSON.stringify(shown) !== JSON.stringify(wantCodes)) say(`${shown.length} code samples ${JSON.stringify(shown.map((c) => c.slice(0, 40)))}, expected ${wantCodes.length} ${JSON.stringify(wantCodes.map((c) => c.slice(0, 40)))}`);
  const copyEls = elementsIn(bareNodes).filter((n) => n.tag === 'ui-button' && attr(n, 'data-part') === 'copy'), copies = copyEls.length;
  if (copies !== shown.length) say(`${shown.length} code samples and ${copies} Copy buttons: each sample has one, after it`);
  // L-053: Copy is an icon button named "Copy" that copies the raw source, the markup as the manifest or the story holds it, not the formatted text the code part prints
  const sources = copyEls.map((n) => attr(n, 'data-source'));
  if (copies === w.codes.length && JSON.stringify(sources) !== JSON.stringify(w.codes)) say(`the Copy buttons copy ${JSON.stringify(sources.map((c) => (c ?? '(nothing)').slice(0, 40)))}, expected the raw sources ${JSON.stringify(w.codes.map((c) => c.slice(0, 40)))}`);
  for (const n of copyEls) if (attr(n, 'aria-label') !== 'Copy' || squash(textOf(n)) || !elementsIn(n.children).some((c) => c.tag === 'ui-icon' && attr(c, 'name') === 'copy')) { say(`a Copy button is not an icon button named "Copy" (aria-label "${attr(n, 'aria-label')}", text "${squash(textOf(n))}")`); break; }
  // L-053: a group heading's link in an index is in the Tab order (the user's word, D69): no tabindex
  if (/<th scope="rowgroup"[^>]*><a [^>]*tabindex=/.test(r.html)) say('a group heading\'s link has a tabindex: it leaves the Tab order');
  // L-011: nothing is printed that tells the reader nothing, and a fact appears once on a screen
  for (const td of elementsIn(bareNodes).filter((n) => n.tag === 'td')) if (/^[–—-]$/.test(squash(textOf(td)))) { say('a cell prints a lone dash: an empty cell is blank'); break; }
  for (const sec of elementsIn(bareNodes).filter((n) => n.tag === 'section' && attr(n, 'data-part') === 'part')) {
    const label = elementsIn(sec.children).find((n) => n.tag === 'h2' && attr(n, 'data-part') === 'label');
    const counted = label && elementsIn(label.children).some((n) => attr(n, 'data-count') !== undefined);
    if (counted && !(attr(sec, 'aria-labelledby') === 'site-index' && r.path !== '/')) say(`the label "${text(label)}" carries a count: only a layer page's index does (Home's groups carry theirs)`);
  }
  { // the same sentence in two parts of one sheet: print it once, in the part that comes first
    const first = new Map();
    for (const sec of [head, ...elementsIn(bareNodes).filter((n) => n.tag === 'section' && attr(n, 'data-part') === 'part')].filter(Boolean)) {
      const id = attr(sec, 'aria-labelledby') ?? 'head';
      const ownText = elementsIn(sec.children).filter((n) => ['p', 'li', 'td'].includes(n.tag) && !elementsIn(n.children).some((c) => ['p', 'li'].includes(c.tag))).map(text);
      for (const t of ownText) for (const sent of (t ?? '').split(/(?<=[.!?])\s+/)) {
        const k = sent.trim().toLowerCase();
        if (k.split(/\s+/).length < 4) continue;
        if (first.has(k) && first.get(k) !== id) say(`the sentence "${sent.trim().slice(0, 70)}" is printed in ${first.get(k)} and again in ${id}`);
        else if (!first.has(k)) first.set(k, id);
      }
    }
  }
  for (const tb of elementsIn(bareNodes).filter((n) => n.tag === 'table' && attr(n, 'data-table') === 'keys')) {
    const rows = elementsIn(tb.children).filter((n) => n.tag === 'tr');
    for (const tr of rows.slice(1)) { const keyCell = tr.children.find((c) => c.type === 'element' && c.tag === 'td'); for (const k of text(keyCell).split(' / ')) if (/^[a-z0-9]$/i.test(k)) say(`the Key column holds the single character "${k}", a sample a test presses; the sentence names "a letter"`); }
  }
  // no backtick and no schema word is printed in any text of the page
  const all = textOf({ type: 'element', tag: 'div', attrs: [], children: bareNodes });
  if (all.includes('`')) say('a backtick is printed: a pair of them is code in the manifest\'s prose and prints as <code>');
  if (all.includes('(unmarked)')) say('"(unmarked)" is printed: say what the part is');
  if (w.heights && w.heights.length) { const t = squash(textOf({ type: 'element', tag: 'div', attrs: [], children: nodes })); w.heights.forEach((h, i) => { if (!t.includes(`${[10, 14, 22][i]}px text, ${h}px control`)) say(`the rule's caption for ${[10, 14, 22][i]}px does not print ${h}px`); }); }
  if (w.links) {
    const rows = els.filter((n) => n.tag === 'table' && attr(n, 'data-part') === 'table').flatMap((t) => elementsIn(t.children).filter((n) => n.tag === 'tr')).map((tr) => elementsIn(tr.children).find((c) => c.tag === 'a')).filter(Boolean).map((a) => [text(a), attr(a, 'href')]);
    if (JSON.stringify(rows) !== JSON.stringify(w.links.map(([n, p]) => [n, `#${p}`]))) say(`index links ${JSON.stringify(rows).slice(0, 140)}, expected ${JSON.stringify(w.links.map(([n, p]) => [n, `#${p}`])).slice(0, 140)}`);
  }
  if (w.storyLinks) {
    // L-113: a story's link blocks are the page's only site links, each its words and its address in order
    const got = els.filter((n) => n.tag === 'a' && (attr(n, 'href') ?? '').startsWith('#/')).map((a) => [text(a), attr(a, 'href')]);
    if (JSON.stringify(got) !== JSON.stringify(w.storyLinks)) say(`story links ${JSON.stringify(got).slice(0, 140)}, expected ${JSON.stringify(w.storyLinks).slice(0, 140)}`);
  }
  if (w.hrefs) {
    // a list whose rows link outside the site (the prototypes): each row's first link, its name and its address as written
    const rows = els.filter((n) => n.tag === 'table' && attr(n, 'data-table') === 'prototypes').flatMap((t) => elementsIn(t.children).filter((n) => n.tag === 'tr')).map((tr) => elementsIn(tr.children).find((c) => c.tag === 'a')).filter(Boolean).map((a) => [text(a), attr(a, 'href')]);
    if (JSON.stringify(rows) !== JSON.stringify(w.hrefs)) say(`prototype links ${JSON.stringify(rows).slice(0, 140)}, expected ${JSON.stringify(w.hrefs).slice(0, 140)}`);
  }
  if (w.previews) {
    // each row's preview is its entry's first example at 14px with ids suffixed per row, and a Preview button follows it; a row with no example has neither
    const got = previewsIn(r.html);
    if (got.length !== w.previews.length) say(`${got.length} index rows with a link first, expected ${w.previews.length}`);
    w.previews.forEach(([href, markup], i) => {
      const g = got[i];
      if (!g) return;
      const bare = g.markup?.replace(/-p\d+(?=["\s])/g, '') ?? null;
      if (g.href !== href || bare !== markup || (markup !== null && (g.size !== 14 || !g.button))) say(`index row ${i + 1} (${g.href}): preview ${g.markup === null ? 'none' : `${(bare ?? '').slice(0, 60)} at ${g.size}px${g.button ? '' : ' with no Preview button'}`}, expected ${markup === null ? 'none' : `${markup.slice(0, 60)} at 14px with its button`}`);
    });
  }
  if (w.readLinks) {
    // each reader in the Read by table links to its own page: the name and the href, in order
    const got = els.filter((n) => n.tag === 'table' && attr(n, 'data-table') === 'readers').flatMap((t) => elementsIn(t.children).filter((n) => n.tag === 'a')).map((a) => [text(a), attr(a, 'href')]);
    const want = w.readLinks.map(([name, p]) => [name, p ? `#${p}` : undefined]);
    if (JSON.stringify(got) !== JSON.stringify(want)) say(`Read by links ${JSON.stringify(got).slice(0, 140)}, expected ${JSON.stringify(want).slice(0, 140)}`);
  }
  if (w.primitives) {
    // the primitive part (L-057): its lede is the layer's what, and each colour swatch is drawn by its source step's raw value, in order, its label in the colour the scale's rule gives it (L-058)
    const sec = partOf('primitives') ?? partOf('palettes');
    const lede = sec ? text(elementsIn(sec.children).find((n) => n.tag === 'p')) : null;
    if (!sec) say('no Primitives part');
    else if (lede !== squash(strip(w.primitives.lede))) say(`the Primitives lede "${(lede ?? '').slice(0, 80)}", expected "${squash(strip(w.primitives.lede)).slice(0, 80)}"`);
    const got = sec ? elementsIn(sec.children).filter((n) => n.tag === 'span' && attr(n, 'class') === 'badge').map((n) => [text(n), unesc(/--pattern-badge-bg: ([^;]*);/.exec(attr(n, 'style') ?? '')?.[1] ?? ''), unesc(/--pattern-badge-fg: ([^;]*);/.exec(attr(n, 'style') ?? '')?.[1] ?? '')]) : [];
    if (JSON.stringify(got) !== JSON.stringify(w.primitives.swatches)) { const at = got.findIndex((x, k) => JSON.stringify(x) !== JSON.stringify(w.primitives.swatches[k])), i = at < 0 ? got.length : at; say(`Primitives swatches: ${got.length}, expected ${w.primitives.swatches.length}; the first that differs, ${i + 1}, is ${JSON.stringify(got[i] ?? null).slice(0, 90)}, expected ${JSON.stringify(w.primitives.swatches[i] ?? null).slice(0, 90)}`); }
  } else if (partOf('primitives') || partOf('palettes')) say('a Primitives part no manifest calls for');
  for (const m of r.html.matchAll(/href="(#\/[^"]*)"/g)) if (!routePaths.includes(m[1].slice(1)) && !(w.entry && w.entry.sections.some((x) => m[1] === `#${r.path}/${x.id}`))) say(`a link to ${m[1]}, which no page answers`);
}

/** Every problem the rules find in a site file against the manifests: `{ routes, tables, specimens, parts }`, each a list of sentences. */
export function siteProblems(html, data) {
  const want = expected(data);
  const have = routesOf(html);
  const problems = { routes: [], tables: [], specimens: [], parts: [] };
  const paths = have.map((r) => r.path);
  for (const p of Object.keys(want)) if (!paths.includes(p)) problems.routes.push(`no page for ${p}`);
  for (const p of paths) if (!(p in want)) problems.routes.push(`a page for ${p}, which no registry entry calls for`);
  for (const p of paths.filter((p, i) => paths.indexOf(p) !== i)) problems.routes.push(`two pages for ${p}`);
  const chrome = [...(html.replace(/<template[\s\S]*<\/template><!--\/route-->/g, '').matchAll(/(?<=\s)id="([^"]*)"/g))].map((m) => m[1]);
  for (const r of have) {
    const w = want[r.path];
    if (!w) continue;
    pageProblems(r, w.page, problems.parts, Object.keys(want), data.version);
    const got = tablesIn(r.html);
    for (const id of Object.keys(got)) if (!(id in w.tables)) problems.tables.push(`${r.path}: a ${id} table no manifest calls for`);
    for (const [id, rows] of Object.entries(w.tables)) {
      const g = got[id];
      if (!g) { problems.tables.push(`${r.path}: no ${id} table (${rows.length} rows expected)`); continue; }
      if (JSON.stringify(g.columns) !== JSON.stringify(rows.heads ?? HEADS[id])) problems.tables.push(`${r.path} ${id}: columns ${g.columns.join(', ')}, expected ${(rows.heads ?? HEADS[id])?.join(', ')}`);
      if (g.rows.length !== rows.length) problems.tables.push(`${r.path} ${id}: ${g.rows.length} rows, expected ${rows.length}`);
      g.rows.forEach((cells, i) => { if (cells.length !== g.columns.length) problems.tables.push(`${r.path} ${id} row ${i + 1}: ${cells.length} cells under ${g.columns.length} columns`); });
      // a geometry group prints every derived figure; the browser line holds each to its token, so a blank one must not pass for unchecked
      if (id === 'tiers') g.rows.forEach((cells) => { if (cells.slice(1).some((c) => c === '' || !Number.isFinite(Number(c)))) problems.tables.push(`${r.path} tiers ${cells[0]}: a figure is blank or not a number (${cells.slice(1).join(' / ')}): tokenValues in site/pages.mjs cannot read its formula`); });
      if (id === 'casts') g.rows.forEach((cells) => { if (cells.slice(1, 4).some((c) => c === '' || !Number.isFinite(Number(c)))) problems.tables.push(`${r.path} casts ${cells[0]}: a far drop is blank or not a number (${cells.slice(1, 4).join(' / ')}): shadowDrop in site/pages.mjs cannot read the cast`); });
      if (id === 'derived' && !['/tokens/color', '/tokens/motion'].includes(r.path)) g.rows.forEach((cells) => { if (cells.slice(2, 5).some((c) => c === '')) problems.tables.push(`${r.path} derived ${cells[0]}: a figure is blank (${cells.slice(3).join(' / ')}): tokenValues in site/pages.mjs cannot read its formula`); });
      rows.forEach((row, i) => {
        const cells = (g.rows[i] ?? []).slice(0, row.length).map((c, j) => (row[j] === null ? null : c));
        if (JSON.stringify(cells) !== JSON.stringify(row.map((c) => (c === null ? null : squash(strip(String(c))))))) problems.tables.push(`${r.path} ${id} row ${i + 1}: ${JSON.stringify(cells).slice(0, 160)}, expected ${JSON.stringify(row).slice(0, 160)}`);
      });
    }
    // each length's printed line gives the manifest's value at every whole text size from 10 to 22, not at the three that are printed alone
    for (const [id, at] of Object.entries(want[r.path]?.page.lengths ?? {})) (got[id]?.rows ?? []).forEach((row) => { const f = at[row[1]], off = f && offLine(row[2], f); if (!f || off >= 0) problems.tables.push(`${r.path} ${id} ${row[1]}: the line "${row[2]}" ${f ? `gives ${printedLineAt(row[2], off + 10)} at ${off + 10}px, the manifest ${f[off]}` : 'is of no length the manifest has'}`); });
    specimensIn(r.html).forEach((markup, i) => {
      const { errors } = validate(markup, data.catalog, { fragment: true });
      if (errors.length) problems.specimens.push(`${r.path} specimen ${i + 1}: ${errors.map((e) => `${e.id} (${e.message})`).join('; ').slice(0, 200)}`);
    });
    const ids = [...chrome, ...elementsIn(parse(r.html).nodes).map((n) => attr(n, 'id')).filter((v) => v !== undefined)];
    for (const id of new Set(ids.filter((v, i) => ids.indexOf(v) !== i))) problems.specimens.push(`${r.path}: the id ${id} is held ${ids.filter((v) => v === id).length} times`);
  }
  for (const m of html.replace(/<template[\s\S]*<\/template><!--\/route-->/g, '').matchAll(/href="(#\/[^"]*)"/g)) if (!Object.keys(want).includes(m[1].slice(1))) problems.parts.push(`the shell: a link to ${m[1]}, which no page answers`);
  return problems;
}

/** Every registered stylesheet and define file, held against the built file: `items` is `[{ name, css: [text], tag? }]`; the entry is the file's last module script. */
export function assetProblems(html, items) {
  const entry = html.slice(html.lastIndexOf('<script type="module">'));
  const out = [];
  for (const it of items) {
    for (const css of it.css) if (!html.includes(css)) out.push(`${it.name}: its stylesheet is not in the file`);
    if (it.tag && !entry.includes(`"${it.tag}"`)) out.push(`${it.name}: its define file is not in the entry script (no "${it.tag}")`);
  }
  return out;
}

/** The static lines: the rules hold on the built file and bite on each fixture. */
/** The grid is gutterless (tokens/page, L-001): no stylesheet sets a gap from a gutter token on the sheet's grid, a specimens row, an index or the overlay, and each pattern that places elements on the sheet reads --page-inset. `files` maps a path to its text. */
export const gridProblems = (files) => {
  const out = [];
  for (const [path, css] of Object.entries(files)) {
    if (!/^(kit\/patterns\/(sheet|index|specimens)\/|site\/site\.css)/.test(path)) continue;
    for (const m of css.matchAll(/(?<![\w-])((?:column-|row-)?gap)\s*:\s*([^;}]*)/g)) if (/gutter/.test(m[2])) out.push(`${path} sets ${m[1]}: ${m[2].trim().slice(0, 50)}, a gutter on a grid that has none`);
  }
  for (const id of ['sheet', 'index', 'specimens']) { const css = files[`kit/patterns/${id}/${id}.css`]; if (css !== undefined && !css.includes('--page-inset')) out.push(`kit/patterns/${id}/${id}.css places elements on the sheet and does not read --page-inset`); }
  return out;
};

/** Each picker's states with its forms' texts: `[[path, entry, [{ state, html, react, vue, svelte, jsx, a2ui, gap }]]]`. */
const waysIn = () => Object.entries(PICKERS).map(([path, entry]) => [path, entry, statesOf(entry.picks).map((state) => { const ways = waysOf(entry, state); return { state, ...Object.fromEntries(ways.map((w) => [w.id, w.text])), gap: ways.find((w) => w.gap)?.gap ?? '', notes: Object.fromEntries(ways.map((w) => [w.id, w.note])) }; })]);
/** `derived` is what the check's build section made once: `{ idx, cat, data, assets }` (the index, the catalog, the site's data and its assets; scripts/check/build.mjs). */
export async function siteStatic({ check, derived }) {
  // site/dist/site.html is what check's build section wrote and held deterministic (D63); a site that does not build is a FAIL there.
  const data = derived.data;
  let built;
  built = await read('site/dist/site.html').catch(() => '');
  const p = siteProblems(built, data);
  const items = [];
  for (const e of await elements()) items.push({ name: e.key, tag: e.tag, css: await Promise.all(e.css.map(async (f) => (await read(f)).trimEnd())) });
  for (const r of await patternItems()) items.push({ name: r.key, css: await Promise.all(r.css.map(async (f) => (await read(f)).trimEnd())) });
  const assets = assetProblems(built, items);
  // the frames (L-056): each block of FRAMED has its document once in the file, under [data-frame-doc="<id>"]: the jig's the built jig Tune opens, any other its example with a module script
  {
    const esc = (t) => t.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const docOf = (id) => [...built.matchAll(new RegExp(`<[a-z]+ [^>]*?data-frame-doc="${id}"[^>]*?data-srcdoc="([^"]*)"`, 'g'))].map((m) => m[1]);
    const frameBad = Object.keys(FRAMED).flatMap((id) => {
      const b = data.blocks.find((x) => x.id === id), docs = docOf(id);
      if (!b) return [`FRAMED names ${id}, which is no block`];
      if (docs.length !== 1) return [`${id}: ${docs.length} documents under data-frame-doc="${id}", expected one`];
      if (id === 'jig') return /&lt;block-jig\b/.test(docs[0]) && /data-jig=&quot;system&quot;/.test(docs[0]) ? [] : ['jig: the document is not the built jig'];
      return docs[0].includes(esc(b.example)) && docs[0].includes('&lt;script type=&quot;module&quot;&gt;') && !/&lt;link\b|&lt;script [^&]*src=/.test(docs[0]) ? [] : [`${id}: the document does not hold its example and its module script, or links a file`];
    });
    check(!frameBad.length, `site: each block shown in a frame (${Object.keys(FRAMED).join(', ')}) has its document once in the file, one file with nothing linked`, `${frameBad.join('; ')}. siteFrames and siteHtml in scripts/build/site-data.mjs, <!--FRAMES--> in site/index.html`);
    // L-064: the Themes tab's document, once in the file: every theme's built file, each example of BENTO, a module script, nothing linked, and no attribute of a theme on its root (site/site.js gives each frame its own)
    const themeDocProblems = (html) => {
      const docs = [...html.matchAll(/<template data-frame-doc="themes" data-srcdoc="([^"]*)"/g)].map((m) => m[1]);
      if (docs.length !== 1) return [`${docs.length} documents under data-frame-doc="themes", expected one`];
      const d = docs[0], out = [];
      for (const t of data.themes) if (!d.includes(esc(themeTexts[t.id] ?? '\u0000'))) out.push(`it does not hold tokens/tokens.theme-${t.id}.css as built`);
      for (const [layer, id] of BENTO) { const m = (layer === 'components' ? data.components : data.patterns).find((x) => x.id === id); if (!m || !d.includes(esc(m.example))) out.push(`it does not hold the example of ${layer}/${id}`); }
      if (!d.includes('&lt;script type=&quot;module&quot;&gt;') || /&lt;link\b|&lt;script [^&]*src=/.test(d)) out.push('it has no module script, or links a file');
      if (/&lt;html[^&]*data-affine-theme/.test(d)) out.push('its root carries a theme of its own');
      return out;
    };
    const themeTexts = {};
    for (const t of data.themes) themeTexts[t.id] = (await read(`tokens/tokens.theme-${t.id}.css`).catch(() => '')).trimEnd();
    const tdReal = themeDocProblems(built);
    const tdCases = [
      ['a theme\'s file left out', themeDocProblems(built.replace(/(data-frame-doc="themes" data-srcdoc="[^"]*?)\/\* GENERATED by scripts\/build\.mjs from tokens\/themes\/sage-teal/, '$1/* gone')), 'tokens/tokens.theme-sage-teal.css'],
      ['the table left out of the bento', themeDocProblems(built.replace(/(data-frame-doc="themes" data-srcdoc="[^"]*?site-bento-cell&quot;&gt;)&lt;table class=&quot;table&quot;/, '$1&lt;table class=&quot;x&quot;')), 'patterns/table'],
      ['a stylesheet linked', themeDocProblems(built.replace(/(data-frame-doc="themes" data-srcdoc="[^"]*?)&lt;\/head&gt;/, '$1&lt;link rel=&quot;stylesheet&quot; href=&quot;x.css&quot;&gt;&lt;/head&gt;')), 'links a file'],
    ];
    const tdMissed = tdCases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what]) => what);
    check(!tdReal.length && !tdMissed.length, `site: the Themes tab's document is once in the file, with every theme's built file, the bento's ${BENTO.length} examples and its script, nothing linked, and the rule bites (${tdCases.length} fixtures)`, `${[...tdReal, ...tdMissed.map((w) => `the fixture "${w}" passed`)].join('; ')}. themesFrame and siteFrames in scripts/build/site-data.mjs`);
  }
  // icons where allowed (L-056, D71): the built file carries the registered-only line, the site as the dev server makes it (siteHtml with no option) does not
  const devSite = await siteHtml({ pages: await sitePages(data), assets: { entry: '', styles: '', jig: '' } });
  check(built.includes(ICONS_REGISTERED) && !devSite.includes(ICONS_REGISTERED), 'site: the built file keeps the online icon source off (its registered-only line) and the site the dev server makes at / does not', `built ${built.includes(ICONS_REGISTERED) ? 'has' : 'lacks'} it, the dev site ${devSite.includes(ICONS_REGISTERED) ? 'has' : 'lacks'} it: ${ICONS_REGISTERED}, written by siteHtml({ registered: true }) in outputs() (scripts/build/outputs.mjs)`);
  check(!p.routes.length, `site: every registry entry has a page (${routesOf(built).length} pages)`, `${p.routes.join('; ')}: the generator is site/pages.mjs; a registry entry it skips has no page. Run \`npm run build\``);
  check(!p.tables.length, "site: each page's tables equal their manifests", `${p.tables.slice(0, 6).join('; ')}${p.tables.length > 6 ? `; and ${p.tables.length - 6} more` : ''}. The rows come from the manifests (kit/catalog.json for components); look at tables() in site/pages.mjs, then run \`npm run build\``);
  check(!p.parts.length, "site: each page's title, h1, summary, Use, Notes, specimens, index links and row previews equal their manifests, and every # link names a page", `${p.parts.slice(0, 6).join('; ')}${p.parts.length > 6 ? `; and ${p.parts.length - 6} more` : ''}. Look at the page's own function in site/pages.mjs (sitePagesFrom), then run \`npm run build\``);
  // the column modes (L-057): every heading names its mode and carries its spans; the rule resolves every table, and refuses a table with no fill, a fill under the folded floor and a mode it does not know
  const spanBad = spanProblems(built), unresolved = Object.entries(SPAN_TWIN).filter(([, v]) => typeof v === 'string').map(([id, v]) => `${id}: ${v}`);
  check(!spanBad.length && !unresolved.length, `site: every table heading names its column's mode (data-size: ${Object.keys(MODE_TWIN).join(', ')} or fill) and carries that mode's spans, beside and folded, the spans summing to ten and twelve with no folded column under two`, `${[...unresolved, ...spanBad].slice(0, 6).join('; ')}${spanBad.length > 6 ? `; and ${spanBad.length - 6} more` : ''}. A table's modes are SIZES_OF in site/pages.mjs, twinned by SIZE_TWIN in scripts/site-check.mjs`);
  {
    const { spansOf } = await import('../site/pages.mjs');
    const refuses = (modes) => { try { spansOf(modes); return false; } catch { return true; } };
    const bad = [['hug', 'wide'], ['wide', 'hug', 'hug', 'hug', 'hug', 'hug', 'fill'], ['huge', 'fill']].filter((m) => !refuses(m) || typeof spansTwin(m) !== 'string').map((m) => m.join(' '));
    const wrong = [['name', 'fill', 'fill'], ['wider', 'fill', 'name']].filter((m) => { try { return JSON.stringify(spansOf(m)) !== JSON.stringify({ beside: spansTwin(m)[0], folded: spansTwin(m)[1] }); } catch { return true; } }).map((m) => m.join(' '));
    const fixed = spanProblems(built.replace(/(<th scope="col") data-size="[a-z]+"/, '$1 data-size="widest"')).length > 0 && spanProblems(built.replace(/(<th scope="col" data-size="[a-z]+" data-span=")\d+/, '$19')).length > 0;
    check(!bad.length && !wrong.length && fixed, 'site: the mode rule refuses, in pages.mjs and in its twin, a table with no fill, one whose fill folds under two columns and an unknown mode; the two agree on a split fill; and the heading line catches another mode and another span', `${bad.length ? `not refused by both: ${bad.join('; ')}. ` : ''}${wrong.length ? `the two disagree on: ${wrong.join('; ')}. ` : ''}${fixed ? '' : 'spanProblems no longer sees a changed data-size or data-span. '}spansOf in site/pages.mjs, spansTwin in scripts/site-check.mjs`);
  }
  check(!assets.length, `site: every registered stylesheet and define file is in the file (${items.length} items)`, `${assets.slice(0, 6).join('; ')}. siteAssets in scripts/build/site-data.mjs builds them from the registries; run \`npm run build\``);
  check(!p.specimens.length, 'site: every specimen passes validate and no id repeats on a page', `${p.specimens.slice(0, 6).join('; ')}: a specimen is a manifest example with its ids suffixed (suffixIds in site/pages.mjs); fix the example in its manifest, or the suffix`);
  const gridFiles = {};
  for (const f of ['kit/patterns/sheet/sheet.css', 'kit/patterns/index/index.css', 'kit/patterns/specimens/specimens.css', 'site/site.css']) gridFiles[f] = await read(f).catch(() => '');
  check(!gridProblems(gridFiles).length, 'site: the grid has no gap (no gutter in a gap on the sheet, a specimens row, an index or the overlay) and sheet, index and specimens read --page-inset', `${gridProblems(gridFiles).join('; ')}. The columns touch (tokens/page); what is placed on them pads itself by --page-inset.`);
  check(gridProblems({ ...gridFiles, 'kit/patterns/sheet/sheet.css': gridFiles['kit/patterns/sheet/sheet.css'] + '\narticle.sheet > [data-part="part"] { column-gap: var(--_pattern-sheet-gutter); }' }).length > 0 && gridProblems({ ...gridFiles, 'kit/patterns/index/index.css': gridFiles['kit/patterns/index/index.css'].replaceAll('--page-inset', '--x') }).length > 0, 'site: the grid line catches a gutter in a gap and a pattern that does not read --page-inset', 'gridProblems in scripts/site-check.mjs no longer sees one');
  const samples = markupSamples(data);
  const lost = formatProblems(samples);
  check(!lost.length, `site: the formatter is lossless on every markup the pages print (${samples.length} samples: each example, counter-example, block example and story code): the formatted text parses to the same tree up to white space, and formatting it again changes nothing`, `${lost.slice(0, 4).join('; ')}${lost.length > 4 ? `; and ${lost.length - 4} more` : ''}. The formatter is site/format.mjs`);
  const dropping = formatProblems(samples, (x) => formatMarkup(x).replace(/>([^<\n]+)</, '><'));
  check(dropping.length > 0 && formatProblems(['<p>a<b>x</b></p>'], (x) => x.replace('x', '')).length > 0, 'site: the formatter rule catches a formatter that drops a text node, and one that changes a tree', 'formatProblems in scripts/site-check.mjs no longer sees a formatter that loses text');

  // The bar: the shell's chrome holds the tabs, in order, as links to pages, in a navigation menu named "Site", and the version.
  const chromeHtml = built.replace(/<template[\s\S]*<\/template><!--\/route-->/g, '');
  // D260: the list beside an entry's page: every entry once, in the registries' order, a component under the heading of its first kind here, written out a second time (site/pages.mjs's COMPONENT_GROUPS is the first)
  const HEADINGS = { action: 'Actions', 'form-control': 'Form controls', field: 'Fields', option: 'Options and items', control: 'Menus, tabs and grids', surface: 'Cards and popovers', group: 'Groups and layout', part: 'Content and status', page: 'Page settings' };
  const listWanted = [...Object.entries(HEADINGS).map(([k, title], i, all) => [title, data.components.filter((m) => m.kinds.includes(k) && !all.slice(0, i).some(([before]) => m.kinds.includes(before))).map((m) => m.tag)]), ['Patterns', data.patterns.map((r) => r.selector)], ['Blocks', data.blocks.map((b) => b.tag)], ['Shells', data.shells.map((b) => b.tag)]];
  const listProblems = (html) => {
    const nav = /<nav class="site-list[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '', got = [...nav.matchAll(/<p [^>]*id="([^"]*)">([^<]*)<\/p><ul aria-labelledby="([^"]*)">([\s\S]*?)<\/ul>/g)].map(([, id, title, by, rows]) => [id === by ? title : `${title} (its list is named by ${by})`, [...rows.matchAll(/data-part="label">([^<]*)</g)].map((m) => m[1])]);
    return listWanted.flatMap(([title, names], i) => (JSON.stringify(got[i]) === JSON.stringify([title, names]) ? [] : [`group ${i + 1} is ${JSON.stringify(got[i] ?? null).slice(0, 160)}, expected ${title}: ${names.join(', ').slice(0, 120)}`])).concat(got.length > listWanted.length ? ['a group more'] : []);
  };
  const listNames = listWanted.flatMap(([, names]) => names), every = data.components.length + data.patterns.length + data.blocks.length + data.shells.length;
  check(!listProblems(chromeHtml).length && listNames.length === every && new Set(listNames).size === every, `site: the list beside an entry's page holds each of the ${every} entries once, the components in ${Object.keys(HEADINGS).length} groups by their kinds, in the registries' order`, `${listProblems(chromeHtml).slice(0, 3).join('; ') || `${listNames.length} names for ${every} entries: a component has none of the kinds, or more than one group`}. The list is entryListHtml in site/pages.mjs`);
  check([chromeHtml.replace('>Form controls<', '>Controls<'), chromeHtml.replace(/<li><a class="nav-item" href="#\/components\/select">[\s\S]*?<\/li>/, ''), chromeHtml.replace(/(<li><a class="nav-item" href="#\/components\/input">[\s\S]*?<\/li>)(<li>[\s\S]*?<\/li>)/, '$2$1')].every((h) => h !== chromeHtml && listProblems(h).length > 0), 'site: the list line catches a renamed group, an entry left out and two out of order', 'listProblems in scripts/site-check.mjs no longer sees one');
  // L-053: the tabs twice, from one list: the bar's own row, and a menu button's panel (block-nav-menu's disclosure item) that stands for them where they do not fit; Settings is an icon button, a gear, named "Settings"
  const linksIn = (s) => [...s.matchAll(/<li><a href="(#[^"]*)">([^<]*)<\/a><\/li>/g)].map((m) => [m[2], m[1]]);
  const bar = (html) => {
    const nav = /<block-nav-menu aria-label="Site">([\s\S]*?)<\/block-nav-menu>/.exec(html)?.[1] ?? '';
    const menu = /<li data-site="menu"><ui-disclosure><button data-part="summary" type="button">Menu<\/button><ul data-part="panel">([\s\S]*?)<\/ul><\/ui-disclosure><\/li>/.exec(nav);
    const settings = /<ui-button id="site-bar-settings"([^>]*)>([\s\S]*?)<\/ui-button>/.exec(html);
    return { tabs: linksIn(menu ? nav.replace(menu[0], '') : nav), menu: menu ? linksIn(menu[1]) : null, settings: settings ? { attrs: settings[1], inner: settings[2] } : null, version: />([\d.]+)<\/span>\s*<\/div>\s*<\/div>\s*<\/header>/.exec(html)?.[1] };
  };
  const barProblems = (html) => {
    const b = bar(html), out = [], want = TABS.map((t) => [t.label, `#${t.path}`]);
    if (JSON.stringify(b.tabs) !== JSON.stringify(want)) out.push(`tabs ${JSON.stringify(b.tabs)}, expected ${JSON.stringify(want)}`);
    if (!b.menu) out.push('no menu button: an li[data-site="menu"] holding a ui-disclosure with a native button "Menu" and a panel of the tabs');
    else if (JSON.stringify(b.menu) !== JSON.stringify(want)) out.push(`the menu's tabs ${JSON.stringify(b.menu)}, expected ${JSON.stringify(want)}`);
    if (!b.settings || !/\baria-label="Settings"/.test(b.settings.attrs) || b.settings.inner !== '<ui-icon data-site="gear"></ui-icon>') out.push(`Settings is ${b.settings ? `${b.settings.attrs} holding ${b.settings.inner}` : 'missing'}, not an icon button holding the gear (named by site.js once its icons are registered) and named "Settings"`);
    if (b.version !== data.version) out.push(`the bar's version is ${b.version}, package.json says ${data.version}`);
    return out;
  };
  check(!barProblems(chromeHtml).length, `site: the bar is a navigation menu of the ${TABS.length} tabs, with a menu button whose panel holds them, a gear named Settings and the version`, `${barProblems(chromeHtml).join('; ')}. The tabs are TABS in site/copy.mjs, written into site/index.html's <!--TABS--> by siteHtml`);
  // Settings' Width (L-029): Full, then one option per width of WIDTHS, each a width the grid walk visits
  const widthProblems = (html, widths = WIDTHS) => {
    const sel = /<ui-select\b[^>]*data-site="width"[^>]*>([\s\S]*?)<\/ui-select>/.exec(html)?.[1];
    if (sel == null) return ['no ui-select[data-site="width"] in the Settings popover'];
    const got = [...sel.matchAll(/<ui-option value="([^"]*)">([^<]*)<\/ui-option>/g)].map((m) => [m[1], m[2]]), want = [['full', 'Full'], ...widths.map((w) => [String(w), `${w}px`])], out = [];
    if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`its options are ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
    for (const w of widths) if (!GRID_WIDTHS.includes(w)) out.push(`${w}px is no width of GRID_WIDTHS, so the grid walk never holds the page to it`);
    return out;
  };
  check(!widthProblems(chromeHtml).length, `site: Settings' Width offers Full and ${WIDTHS.join(', ')}px (WIDTHS in site/copy.mjs), each a width the grid walk visits`, `${widthProblems(chromeHtml).join('; ')}. The options are written in site/index.html; the widths are WIDTHS in site/copy.mjs`);
  check(widthProblems(chromeHtml, [...WIDTHS, 1000]).length > 0 && widthProblems(chromeHtml.replace('data-site="width"', 'data-site="x"')).length > 0, 'site: the Width line catches a width with no option, a width the grid walk does not visit and a missing select', 'widthProblems in scripts/site-check.mjs no longer sees one');
  // Settings' Tier (L-194, D114): Product, Content, Brand, in the order of tokens/tiers' rules
  const tierProblems = (html) => {
    const sel = /<ui-select\b[^>]*data-site="tier"[^>]*>([\s\S]*?)<\/ui-select>/.exec(html)?.[1];
    if (sel == null) return ['no ui-select[data-site="tier"] in the Settings popover'];
    const got = [...sel.matchAll(/<ui-option value="([^"]*)">([^<]*)<\/ui-option>/g)].map((m) => [m[1], m[2]]), want = [['product', 'Product'], ['content', 'Content'], ['brand', 'Brand']];
    return JSON.stringify(got) === JSON.stringify(want) ? [] : [`its options are ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`];
  };
  check(!tierProblems(chromeHtml).length, "site: Settings' Tier offers Product, Content and Brand", `${tierProblems(chromeHtml).join('; ')}. The options are written in site/index.html`);
  check(tierProblems(chromeHtml.replace('data-site="tier"', 'data-site="x"')).length > 0 && tierProblems(chromeHtml.replace('<ui-option value="brand">Brand', '<ui-option value="brand">Big')).length > 0, "site: the Tier line catches a missing select and a renamed option", 'tierProblems in scripts/site-check.mjs no longer sees one');
  // D241: the palette (Mod+K) offers every route once under its title, every page published beside the site at its public address, and the scheme. The published pages are derived here a second time, from the folders and docs/registry.ts
  const { readdir: listDir } = await import('node:fs/promises');
  const { PUBLIC } = await import('./public-pages.mjs');
  const registryPages = (await import('../docs/registry.ts')).default.pages, folderOf = (p) => `${p.local.split('/').at(-2)}/`;
  const beside = ['design-system/', 'design-system/geometry.html', 'design-system/choosing.html', 'llms.txt', 'demo/', 'demo/chat.html', 'demo/shell.html', 'jig/', 'pages/', ...(await listDir(at('examples/pages'))).filter((f) => f.endsWith('.html')).map((f) => `examples/pages/${f}`),
    ...(await listDir(at(PROTOTYPES), { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => `${PROTOTYPES}/${e.name}/`), ...registryPages.filter((p) => p.kind === 'snapshot' || /roadmap|agent-system/.test(p.source ?? '')).map(folderOf)].map((p) => PUBLIC + p);
  const unescape = (t) => t.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&');
  const routeTitles = new Map([...built.matchAll(/<template data-route="([^"]*)" data-title="([^"]*)">/g)].map((m) => [`#${m[1]}`, unescape(m[2]).replace(/ · Affine UI$/, '')]));
  const paletteProblems = (html) => {
    const part = /<block-command data-site="palette" shortcut="Mod\+K">([\s\S]*?)<\/block-command>/.exec(html)?.[1];
    if (part == null) return ['no block-command[data-site="palette"] with shortcut="Mod+K" in the bar'];
    const got = [...part.matchAll(/<ui-option value="([^"]*)">([^<]*)<\/ui-option>/g)].map((m) => [unescape(m[1]), unescape(m[2])]), values = got.map(([v]) => v), out = [];
    for (const [v, t] of routeTitles) { const o = got.find(([x]) => x === v); if (!o) out.push(`no command for ${v}`); else if (o[1] !== t) out.push(`${v} is "${o[1]}", its page "${t}"`); }
    for (const v of beside) if (!values.includes(v)) out.push(`no command for ${v}`);
    const known = new Set([...routeTitles.keys(), ...beside, 'scheme:light', 'scheme:dark', 'scheme:system']);
    for (const [i, v] of values.entries()) { if (!known.has(v)) out.push(`${v} is no page`); if (values.indexOf(v) !== i) out.push(`${v} is offered twice`); }
    return out;
  };
  check(routeTitles.size > 50 && !paletteProblems(chromeHtml).length, `site: the palette offers each of the ${routeTitles.size} routes by its title and each of the ${beside.length} pages published beside the site, once`, `${paletteProblems(chromeHtml).slice(0, 6).join('; ')}. The commands are paletteHtml in site/pages.mjs, the published pages publicPages in scripts/public-pages.mjs`);
  check([chromeHtml.replace('shortcut="Mod+K"', ''), chromeHtml.replace('<ui-option value="#/stories">Stories</ui-option>', ''), chromeHtml.replace('<ui-option value="#/stories">Stories<', '<ui-option value="#/stories">Tales<'), chromeHtml.replace(`${PUBLIC}jig/`, `${PUBLIC}gig/`)].every((h) => h !== chromeHtml && paletteProblems(h).length > 0), 'site: the palette line catches a missing shortcut, a route with no command, another title and another address', 'paletteProblems in scripts/site-check.mjs no longer sees one, or its fixture changes nothing');
  // L-064: Settings' Theme and Material: an option per theme of tokens/themes/registry.ts, in order, its value the id, its text the name, carrying the theme's material; and one per material of MATERIALS, its text the id in words, first letter capital (written here a second time)
  const { MATERIALS: MATS, RELIEFS: RELS } = await import('../tokens/manifest.ts');
  const lookProblems = (html, themes = data.themes, mats = MATS) => {
    const out = [];
    const opts = (name) => { const sel = new RegExp(`<ui-select\\b[^>]*data-site="${name}"[^>]*>([\\s\\S]*?)<\\/ui-select>`).exec(html)?.[1]; return sel == null ? null : [...sel.matchAll(/<ui-option ([^>]*)>([^<]*)<\/ui-option>/g)].map((m) => [/value="([^"]*)"/.exec(m[1])?.[1] ?? '', m[2], /data-material="([^"]*)"/.exec(m[1])?.[1] ?? null]); };
    const look = opts('look'), mat = opts('material');
    if (!look) out.push('no ui-select[data-site="look"] (Theme) in the Settings popover');
    else { const want = themes.map((t) => [t.id, t.name, t.material]); if (JSON.stringify(look) !== JSON.stringify(want)) out.push(`Theme's options are ${JSON.stringify(look)}, expected ${JSON.stringify(want)}`); }
    if (!mat) out.push('no ui-select[data-site="material"] (Material) in the Settings popover');
    else { const want = mats.map((m) => [m, m.charAt(0).toUpperCase() + m.slice(1).split('-').join(' '), null]); if (JSON.stringify(mat) !== JSON.stringify(want)) out.push(`Material's options are ${JSON.stringify(mat)}, expected ${JSON.stringify(want)}`); }
    return out;
  };
  check(!lookProblems(chromeHtml).length, `site: Settings' Theme offers each of the ${data.themes.length} themes (tokens/themes/registry.ts) with the material it draws in, and Material each of the ${MATS.length} materials (MATERIALS)`, `${lookProblems(chromeHtml).join('; ')}. The options are written by siteHtml in scripts/build/site-data.mjs into site/index.html's <!--THEME-OPTIONS--> and <!--MATERIAL-OPTIONS-->`);
  {
    const lookCases = [
      ['a theme with no option', lookProblems(chromeHtml, [...data.themes, { id: 'x', name: 'X', material: 'flat' }]), "Theme's options"],
      ['a theme option with another material', lookProblems(chromeHtml.replace(/(data-site="look"[\s\S]*?data-material=")flat/, '$1outline')), "Theme's options"],
      ['a material with no option', lookProblems(chromeHtml.replace(/<ui-option value="outline">[^<]*<\/ui-option>/, '')), "Material's options"],
      ['no Theme select', lookProblems(chromeHtml.replace('data-site="look"', 'data-site="x"')), 'no ui-select[data-site="look"]'],
    ];
    const missed = lookCases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what]) => what);
    check(!missed.length, `site: the Theme and Material line catches each fault in its fixtures (${lookCases.map(([w]) => w).join(', ')})`, `not caught: ${missed.join('; ')}. lookProblems in scripts/site-check.mjs`);
  }
  // L-068: each material's three settings derived from what its scope in tokens/materials/materials.css sets, apart from site/copy.mjs: lighting is lit when a lifted or floating shadow holds a
  // bevel (--materials-paint-bevel-*) or a cast (--elevation-h<n>), else none; transmission is opaque with no backdrop filter, and with one its blur's strength (the --materials-*-blur constant it reads)
  // decides: the strongest blur of the five is frosted, a weaker one clear (no threshold is an input anywhere, so the cut is by rank); delineation is line when the lifted ground is
  // transparent (no ground), else fill. Returns { <id>: { lighting, transmission, delineation } } or a problem string per scope it cannot read.
  const materialSettingsFrom = (css) => {
    const plain = stripCss(css), out = {}, problems = [];
    const constants = Object.fromEntries([...(/(?:^|\n):root \{([^}]*)\}/.exec(plain)?.[1] ?? '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
    const blurs = {};
    for (const [, id, body] of plain.matchAll(/@scope \(\[data-material="([\w-]+)"\]\) to \(\[data-material\]\) \{\s*:scope, \.scope, ui-tier \{([^}]*)\}/g)) {
      const d = Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
      const shadows = ['lifted', 'floating'].map((r) => d[`--materials-relief-${r}-shadow`] ?? '').join(' ');
      const filters = ['lifted', 'floating'].map((r) => d[`--materials-relief-${r}-filter`] ?? 'initial').filter((f) => f !== 'initial');
      const blurName = filters.map((f) => /blur\(calc\(var\((--materials-[\w-]+-blur)\)/.exec(f)?.[1]).find(Boolean);
      if (filters.length && !blurName) { problems.push(`${id}: a backdrop filter with no --materials-*-blur constant: ${filters[0].slice(0, 60)}`); continue; }
      if (blurName) { blurs[id] = Number(constants[blurName]); if (!Number.isFinite(blurs[id])) problems.push(`${id}: ${blurName} is no number in :root`); }
      if (!d['--materials-relief-lifted-ground']) problems.push(`${id}: sets no --materials-relief-lifted-ground`);
      out[id] = { lighting: /var\(--materials-paint-bevel-|var\(--elevation-h\d/.test(shadows) ? 'lit' : 'none', transmission: 'opaque', delineation: d['--materials-relief-lifted-ground'] === 'transparent' ? 'line' : 'fill' };
    }
    const strongest = Math.max(...Object.values(blurs));
    for (const [id, b] of Object.entries(blurs)) out[id].transmission = b === strongest ? 'frosted' : 'clear';
    return { settings: out, problems };
  };
  const materialsCss = await read('tokens', 'materials', 'materials.css');
  // L-064: the inputs of the two tabs (site/copy.mjs) name what exists: a setting per material of MATERIALS, each of its own list, and since L-068 each equal to materialSettingsFrom(materials.css); a use per cast of tokens/elevation; a component per relief of RELIEFS that reads that relief's roles; a bento of entries that exist
  const tabInputProblems = ({ settings = MATERIAL_SETTINGS, uses = CAST_USE, specimensBy = RELIEF_SPECIMENS, bento = BENTO, css = materialsCss } = {}) => {
    const out = [], elev = data.tokens.find((g) => g.id === 'elevation');
    const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    if (!same(Object.keys(settings), MATS)) out.push(`MATERIAL_SETTINGS names ${Object.keys(settings).join(', ')}, MATERIALS ${MATS.join(', ')}`);
    const LISTS = { lighting: ['none', 'lit'], transmission: ['opaque', 'frosted', 'clear'], delineation: ['fill', 'line'] };
    for (const [id, x] of Object.entries(settings)) { for (const [k, list] of Object.entries(LISTS)) if (!list.includes(x[k])) out.push(`${id}'s ${k} is ${x[k]}, not one of ${list.join(', ')}`); if (!String(x.what ?? '').trim()) out.push(`${id} has no sentence`); }
    const derived = materialSettingsFrom(css);
    out.push(...derived.problems.map((p) => `tokens/materials/materials.css: ${p}`));
    if (!same(Object.keys(derived.settings), MATS)) out.push(`tokens/materials/materials.css scopes ${Object.keys(derived.settings).join(', ')}, MATERIALS ${MATS.join(', ')}`);
    for (const [id, x] of Object.entries(settings)) for (const k of Object.keys(LISTS)) { const want = derived.settings[id]?.[k]; if (want && x[k] !== want) out.push(`${id}'s ${k} is ${x[k]}, but its scope in tokens/materials/materials.css draws ${want}`); }
    const casts = (elev?.derived ?? []).filter((d) => shadowsIn(elev).has(d.name)).map((d) => d.name.slice('--elevation-'.length));
    if (!casts.length || !same(Object.keys(uses), casts)) out.push(`CAST_USE names ${Object.keys(uses).join(', ')}, the casts are ${casts.join(', ')}`);
    if (!same(Object.keys(specimensBy), RELS)) out.push(`RELIEF_SPECIMENS names ${Object.keys(specimensBy).join(', ')}, RELIEFS ${RELS.join(', ')}`);
    for (const [r, x] of Object.entries(specimensBy)) { const m = data.components.find((c) => c.id === x.component); if (!m) out.push(`RELIEF_SPECIMENS: ${r} is shown by ${x.component}, which is no component`); else if (!(m.tokens ?? []).includes(`--materials-relief-${r}-shadow`)) out.push(`RELIEF_SPECIMENS: ${m.tag} does not read the ${r} relief's roles (its manifest's tokens lack --materials-relief-${r}-shadow)`); }
    for (const [layer, id] of bento) if (!(layer === 'components' ? data.components : layer === 'patterns' ? data.patterns : []).some((m) => m.id === id)) out.push(`BENTO names ${layer}/${id}, which is no entry`);
    if (!String(TEARDOWN) || !casts.includes(TEARDOWN)) out.push(`TEARDOWN is ${TEARDOWN}, no cast`);
    return out;
  };
  check(!tabInputProblems().length, `site: the Materials and Themes tabs' inputs (site/copy.mjs) name what exists: three settings for each of the ${MATS.length} materials, each what its scope in tokens/materials/materials.css draws, a use for each cast, a part reading each relief's roles, a bento of entries`, `${tabInputProblems().join('; ')}. The inputs are MATERIAL_SETTINGS, CAST_USE, RELIEF_SPECIMENS, BENTO and TEARDOWN in site/copy.mjs`);
  {
    const drop = (o, k) => Object.fromEntries(Object.entries(o).filter(([x]) => x !== k));
    const inputCases = [
      ['a material with no settings', tabInputProblems({ settings: drop(MATERIAL_SETTINGS, 'outline') }), 'MATERIAL_SETTINGS names'],
      ['a setting off its list', tabInputProblems({ settings: { ...MATERIAL_SETTINGS, flat: { ...MATERIAL_SETTINGS.flat, lighting: 'dim' } } }), "flat's lighting is dim"],
      ['a cast with no use', tabInputProblems({ uses: drop(CAST_USE, 'h5') }), 'CAST_USE names'],
      ['a relief shown by a part that does not read it', tabInputProblems({ specimensBy: { ...RELIEF_SPECIMENS, floating: { component: 'button' } } }), 'does not read the floating relief'],
      ['a bento entry that does not exist', tabInputProblems({ bento: [...BENTO, ['patterns', 'nowhere']] }), 'BENTO names patterns/nowhere'],
      ['frosted glass written as clear (L-068)', tabInputProblems({ settings: { ...MATERIAL_SETTINGS, 'frosted-glass': { ...MATERIAL_SETTINGS['frosted-glass'], transmission: 'clear' } } }), "frosted-glass's transmission is clear, but its scope"],
      ['outline written as fill', tabInputProblems({ settings: { ...MATERIAL_SETTINGS, outline: { ...MATERIAL_SETTINGS.outline, delineation: 'fill' } } }), "outline's delineation is fill, but its scope"],
      ['physical written as unlit', tabInputProblems({ settings: { ...MATERIAL_SETTINGS, physical: { ...MATERIAL_SETTINGS.physical, lighting: 'none' } } }), "physical's lighting is none, but its scope"],
      ['frosted glass\'s blur made weaker than liquid glass\'s', tabInputProblems({ css: materialsCss.replace(/(--materials-frosted-blur:\s*)[\d.]+/, '$10.3') }), "liquid-glass's transmission is clear, but its scope in tokens/materials/materials.css draws frosted"],
      ['flat given a cast', tabInputProblems({ css: materialsCss.replace(/(@scope \(\[data-material="flat"\]\)[\s\S]*?--materials-relief-floating-shadow:\s*)initial/, '$1var(--elevation-h4)') }), "flat's lighting is none, but its scope"],
    ];
    const missed = inputCases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what]) => what);
    check(!missed.length, `site: the tabs' input line catches each fault in its fixtures (${inputCases.map(([w]) => w).join(', ')})`, `not caught: ${missed.join('; ')}. tabInputProblems in scripts/site-check.mjs`);
  }
  check(barProblems(chromeHtml.replace('<ui-icon data-site="gear"></ui-icon></ui-button>', 'Settings</ui-button>')).length > 0 && barProblems(chromeHtml.replace(/<li data-site="menu">[\s\S]*?<\/ui-disclosure><\/li>/, '')).length > 0 && barProblems(chromeHtml.replace('>Stories</a>', '>Story</a>')).length > 0 && barProblems(chromeHtml.replace(/>[\d.]+<\/span>(\s*<\/div>\s*<\/div>\s*<\/header>)/, '>9.9.9</span>$1')).length > 0, 'site: the bar rule names a tab that is renamed, a version that is not the package\'s, a missing menu button and Settings as a word', 'barProblems in scripts/site-check.mjs no longer sees a change of a tab or of the version');

  // The words: a news entry for the version in package.json first, the versions falling, each with a sentence; every constant of every token group says why it is what it is (D27).
  const newsBad = [];
  if (data.news[0]?.version !== data.version) newsBad.push(`the newest news entry is ${data.news[0]?.version}, package.json says ${data.version}`);
  const ver = (v) => v.split('.').map(Number);
  data.news.forEach((n, i) => { if (!n.what?.trim()) newsBad.push(`${n.version} has no sentence`); if (i && !(ver(data.news[i - 1].version).join('.') > ver(n.version).join('.') && ver(data.news[i - 1].version).some((x, k) => x > ver(n.version)[k]))) newsBad.push(`${n.version} does not come after ${data.news[i - 1].version}`); });
  check(!newsBad.length, `site: the news names the package's version first, newest to oldest, each with a sentence (${data.news.length} entries)`, `${newsBad.join('; ')}. site/news.mjs: add an entry when the version moves, one the record (git, docs/decisions.md) can show`);
  const bare = data.tokens.flatMap((g) => g.constants.filter((c) => !String(c.note ?? '').trim()).map((c) => `${g.id} ${c.name}`));
  check(!bare.length, 'site: every token constant says why it is what it is (a note on each)', `${bare.join(', ')} has no note: a value that is not derived is an input named once with its reason (D27); write it in the group's manifest`);

  // The stories: each is held to the validator and to the tree. A code sample of kind html with `validate` passes as a fragment; one with `files` names only files that exist; a live block's markup and every specimen pass too.
  // every name a css sample may read: each token group's constants and derived, and every component's, pattern's, block's and shell's properties
  const declared = new Set([...data.tokens.flatMap((g) => [...g.constants, ...g.derived].map((x) => x.name)), ...[...data.components, ...data.patterns, ...data.blocks, ...data.shells].flatMap((m) => (m.properties ?? []).map((x) => x.name))]);
  const routes = new Set(Object.keys(expected(data)));
  const storyProblems = async (list) => {
    const out = [];
    const slugs = list.map((st) => st.slug);
    for (const d of slugs.filter((x, i) => slugs.indexOf(x) !== i)) out.push(`two stories named ${d}`);
    for (const st of list) {
      const blocks = st.parts.flatMap((pt) => pt.blocks);
      const checkMarkup = (markup, what) => { const { errors } = validate(markup, data.catalog, { fragment: true }); if (errors.length) out.push(`${st.slug} ${what}: ${errors.map((e) => `${e.id} (${e.message})`).join('; ').slice(0, 160)}`); };
      for (const b of blocks) {
        if (b.code?.validate === 'fragment') checkMarkup(b.code.text, `code "${b.code.title}"`);
        if (b.code?.files) for (const m of b.code.text.matchAll(/(?:href|src)="([^"]+)"/g)) { try { await read(m[1]); } catch { out.push(`${st.slug} code "${b.code.title}" names ${m[1]}, which is not in the tree`); } }
        for (const x of b.specimens ?? []) checkMarkup(x.markup, 'a specimen');
        if (b.link && !routes.has(b.link.to)) out.push(`${st.slug} links to ${b.link.to}, which is no page of the site`);
        if (b.link && !b.link.text) out.push(`${st.slug} has a link to ${b.link.to} with no words`);
        if (b.live) checkMarkup(st.live.markup, 'the live block');
        if (b.table && !data.components.some((c) => c.id === b.table.component)) out.push(`${st.slug} prints the table of ${b.table.component}, which is no component`);
        if (b.tiers) for (const id of data.components.find((c) => c.id === 'tier')?.props.find((x) => x.name === 'tier')?.values ?? []) checkMarkup(b.tiers.markup.split('{tier}').join(id), `the ${id} tier's specimen`);
        // a css sample: each name it reads is declared somewhere (a token, a manifest's property, or a private name in the file it or its pair's Do quotes), and a sample with `from` is that file's text, character for character
        for (const c of [b.code, b.pair?.dont, b.pair?.do].filter((x) => x?.kind === 'css')) {
          // a Do not names the private names of the file its Do quotes
          const own = c.from ? await read(c.from).catch(() => null) : null, beside = !c.from && b.pair?.do?.from ? await read(b.pair.do.from).catch(() => '') : '';
          if (c.from && own === null) out.push(`${st.slug} code "${c.title}" quotes ${c.from}, which is not in the tree`);
          else if (c.from && !own.includes(c.text)) out.push(`${st.slug} code "${c.title}" is not in ${c.from}: quote the line as the file has it`);
          for (const m of c.text.matchAll(/(--[\w-]+)/g)) if (!declared.has(m[1]) && !`${own ?? ''}${beside}`.includes(`${m[1]}:`)) out.push(`${st.slug} code "${c.title}" names ${m[1]}, which no token group or manifest declares`);
        }
      }
      if (!st.title || !st.summary || !st.parts.length) out.push(`${st.slug} lacks a title, a summary or a part`);
    }
    return out;
  };
  const sp = await storyProblems(data.stories);
  check(!sp.length, `site: every story's code, specimens and live markup pass the validator and name files that exist (${data.stories.length} stories)`, `${sp.slice(0, 4).join('; ')}. The stories are site/stories/*.mjs`);
  const fnBad = functionProblems(data.functions), fnWith = (o) => functionProblems({ ...data.functions, ...o });
  check(!fnBad.length, 'site: the Functions page names only functions and flags the source has, and every export of kit/core is listed or left out on purpose', `${fnBad.slice(0, 5).join('; ')}. The words are site/functions.mjs`);
  const fnCases = [['a function that is gone', fnWith({ sources: { ...data.functions.sources, 'kit/core/toast.js': '' } }), 'exports no toast'], ['a new export', fnWith({ sources: { ...data.functions.sources, 'kit/core/toast.js': `${data.functions.sources['kit/core/toast.js']}\nexport const brandNew = 1;` } }), 'brandNew is neither'],
    ['a left-out name that is gone', fnWith({ leftOut: { ...data.functions.leftOut, 'kit/core/jsx.js': ['Fragment', 'Gone'] } }), 'Gone is left out and not exported'], ['a listed name left out too', fnWith({ leftOut: { ...data.functions.leftOut, 'kit/core/toast.js': true } }), 'toast is listed and left out'], ['a flag no command has', fnWith({ commands: [{ run: 'x --nowhere', from: '', what: '' }] }), 'no command has --nowhere']];
  const fnMissed = fnCases.filter(([, got, want]) => !got.some((g) => g.includes(want))).map(([w]) => w);
  check(!fnMissed.length, `site: the Functions line catches each fault in its fixtures (${fnCases.map(([w]) => w).join(', ')})`, `not caught: ${fnMissed.join(', ')}. functionProblems in scripts/site-check.mjs`);
  // every state of every picker: the HTML form validates, and A2UI's form is there exactly where kit/a2ui.ts covers the state and comes back through the kit's adapter as the same element (the other forms are rendered in siteWiring)
  const states = waysIn(), wayBad = [];
  let covered = 0, count = 0;
  for (const [path, entry, texts] of states) {
    const a = a2uiProblems(entry, texts, a2uiBasicCatalog); covered += a.covered; count += texts.length;
    wayBad.push(...a.bad.map((b) => `${path} ${b}`), ...texts.flatMap((t) => validate(t.html, data.catalog, { fragment: true }).errors.map((e) => `${path} ${Object.values(t.state).join(' ')}: ${e.id} (${e.message})`)));
  }
  check(!wayBad.length && covered > 0 && covered < count, `site: each of the ${count} states of the pickers validates as HTML, and ${covered} have an A2UI form, the ones kit/a2ui.ts covers, with what its catalog requires, which the kit's adapter turns back into the same element; the others say what A2UI lacks`, `${wayBad.slice(0, 4).join(' | ') || `${covered} of ${count} covered`}. The states are in site/pickers.mjs, the forms in site/ways.mjs`);
  {
    const [, entry, texts] = states[0], off = (edit) => a2uiProblems(entry, texts.map(edit), a2uiBasicCatalog).bad.length;
    const wayCases = [['a covered state refused', off((t) => ({ ...t, a2ui: null, gap: t.gap || 'nothing' }))], ['another variant written', off((t) => ({ ...t, a2ui: t.a2ui?.replace('borderless', 'primary') ?? null }))], ['a gap that names nothing', off((t) => ({ ...t, gap: t.gap && 'A2UI has no form.' }))], ['a Button with no action', off((t) => ({ ...t, a2ui: t.a2ui?.replace('"action"', '"does"') ?? null }))], ['an action with no event', off((t) => ({ ...t, a2ui: t.a2ui?.replace('"event"', '"does"') ?? null }))], ['a form for a state it lacks', off((t) => ({ ...t, a2ui: t.a2ui ?? texts.find((x) => x.a2ui).a2ui }))]];
    const missed = wayCases.filter(([, n]) => !n).map(([w]) => w);
    // the files each form's note names, and what each registers, read from the file
    const files = {}, registers = (f) => files[f] ?? []; for (const [, , t] of states) for (const f of new Set(t.flatMap((x) => Object.values(x.notes).flatMap(namedIn)))) files[f] = [...(await read(f.replace('@affine-ui/', '')).catch(() => '')).matchAll(/^define\('([\w-]+)'/gm)].map((m) => m[1]);
    const unnamed = states.flatMap(([path, , t]) => importProblems(t, registers).map((b) => `${path} ${b}`)), cut = (text, to = '') => importProblems(texts.map((t) => ({ ...t, notes: { ...t.notes, html: t.notes.html.replace(text, to) } })), registers).length;
    check(!unnamed.length && cut(/ and `[^`]*icon\.define\.js`/) > 0 && cut('button/button', 'button/buton') > 0, `site: the note over each form names the files that register its elements, no more and no fewer, in every state, and a file left out or misnamed is caught (2 fixtures)`, `${unnamed.slice(0, 3).join(' | ') || 'a fixture passed'}. imports in site/ways.mjs`);
    check(!missed.length, `site: the A2UI rule catches each fault in its fixtures (${wayCases.map(([w]) => w).join(', ')})`, `not caught: ${missed.join(', ')}. a2uiProblems in scripts/check/way-rules.mjs`);
  }
  // every form lineOf prints is read back as the length it was made from, and no other text is a length
  {
    const { lineOf, printLine } = await import('../site/pages.mjs'), forms = { '4F − 26': (F) => 4 * F - 26, 'F': (F) => F, '1.5F + 2': (F) => 1.5 * F + 2, '3': () => 3, '-3': () => -3, '0': () => 0, '-0.5F + 20': (F) => 20 - F / 2, '-F − 3': (F) => -F - 3, 'max(-3, F − 14)': (F) => Math.max(-3, F - 14), 'min(-14, -F)': (F) => Math.min(-F, -14), 'max(3, F − 9)': (F) => Math.max(3, F - 9), 'min(2F − 19, F − 5)': (F) => Math.min(2 * F - 19, F - 5) };
    const sizes = Array.from({ length: 13 }, (_, i) => i + 10), lineBad = Object.entries(forms).flatMap(([want, f]) => { const got = printLine(lineOf(f)); return got !== want || offLine(got, sizes.map(f)) >= 0 ? [`${want} prints "${got}", read as ${printedLineAt(got, 10)} at 10px for ${f(10)}`] : []; });
    for (const text of ['about half', '', 'F F', '4F - 26 px', '1.F', 'max(3, half)']) if (offLine(text, sizes.map(() => 3)) !== 0) lineBad.push(`"${text}" is read as a length`);
    check(!lineBad.length, `site: a length's printed line is read back as the length it was made from, in each form there is (${Object.keys(forms).length}, falling and below nought with them), and six texts that are no line are refused`, `${lineBad.join('; ')}. lineOf in site/pages.mjs, printedLineAt in scripts/site-check.mjs`);
  }
  const badSample = [{ slug: 'x', title: 'x', summary: 'x', parts: [{ blocks: [{ code: { kind: 'html', validate: 'fragment', title: 't', text: '<ui-button variant="huge">x</ui-button>' } }, { code: { kind: 'html', files: true, title: 'f', text: '<link rel="stylesheet" href="kit/nowhere.css">' } }] }] }];
  const badLink = await storyProblems([{ slug: 'z', title: 'z', summary: 'z', parts: [{ blocks: [{ link: { to: '/components/nothing', text: 'x' } }, { link: { to: '/components/button', text: '' } }] }] }]);
  check(badLink.length === 2 && badLink[0].includes('no page of the site') && badLink[1].includes('no words'), 'site: the story rules catch, in a fixture, a link to a page that is not a route and a link with no words', `got ${badLink.length} problems: ${badLink.join('; ')}`);
  const badGot = await storyProblems(badSample);
  check(badGot.length === 2, 'site: the story rules catch an invalid sample and a file that is not there in a fixture', `got ${badGot.length} problems: ${badGot.join('; ')}`);
  const badCss = [{ slug: 'y', title: 'y', summary: 'y', parts: [{ blocks: [{ pair: { lede: 'y', dont: { kind: 'css', title: 'a', text: 'a { color: var(--accnet-9); }' }, do: { kind: 'css', title: 'b', from: 'kit/components/button/button.css', text: '--_button-primary-bg: var(--button-primary-bg, var(--color-accent, white));' } } }, { tiers: { size: 14, markup: '<ui-tier tier="{tier}"><ui-button variant="huge">x</ui-button></ui-tier>', tokens: [] } }] }] }];
  const cssGot = await storyProblems(badCss);
  check(cssGot.length === 5 && cssGot.some((x) => x.includes('--accnet-9')) && cssGot.some((x) => x.includes('is not in kit/components/button/button.css')), 'site: the story rules catch, in a fixture, a css sample naming a token nothing declares, a quote its file does not hold, and a tier specimen that does not validate (once per tier)', `got ${cssGot.length} problems: ${cssGot.join('; ')}`);

  // The colour reader of the hierarchy walk (L-041): every case reads its colour, and the rgb()-only reader it replaced misses the OKLCH ones, so the cases can tell the two apart.
  {
    const wrong = COLOUR_CASES.filter(([v, want]) => firstColour(v) !== want).map(([v, want]) => `${v} reads ${firstColour(v)}, not ${want}`);
    const old = COLOUR_CASES.filter(([v, want]) => ((String(v).match(/rgba?\([^)]*\)/g) ?? [])[0] ?? null) !== want).length;
    check(!wrong.length && old > 0, `site: the hierarchy walk's colour reader takes rgb, rgba, oklch and color() alone or in a gradient (${COLOUR_CASES.length} cases, ${old} of which the rgb()-only reader misread)`, wrong.join('; ') || 'the cases cannot tell the reader from an rgb()-only one');
  }

  // The fixtures: each fault must give its own problem, and the real site none (above).
  const faults = [];
  const button = routesOf(built).find((r) => r.path === '/components/button');
  if (!button) { check(false, 'site: the page rules catch each fault in their fixtures', 'the real site has no /components/button page to break: run `npm run build`'); return; }
  const swapIn = (path, edit) => { const r = routesOf(built).find((x) => x.path === path); return r ? built.replace(r.html, (h) => edit(h)) : built; }; // a page that is gone leaves the file as it is, which the loop below reports as a fixture that changed nothing
  const stale = structuredClone(data);
  stale.catalog.components.find((c) => c.tag === 'ui-button').props.find((x) => x.name === 'variant').default = 'quiet';
  const notesPattern = data.patterns.find((r) => r.notes?.length && r.element !== 'dialog')?.id;
  const matrixCount = expected(data)['/stories/matrix']?.page.specimens.length ?? 0;
  const cut = (id) => new RegExp(`<section data-part="part"(?: data-section="[a-z]+")? aria-labelledby="site-${id}">[\\s\\S]*?</section>(?=<section data-part="part"|</article>)`);
  const cases = [
    ['a missing route', built.replace(/<template data-route="\/components\/button"[\s\S]*?<\/template><!--\/route-->/, ''), data, 'routes', 'no page for /components/button'],
    ['a dropped row', swapIn('/components/button', (h) => h.replace(/(data-table="settings"[\s\S]*?<tbody>)<tr>[\s\S]*?<\/tr>/, '$1')), data, 'tables', '/components/button settings: '],
    ['a swapped cell', swapIn('/components/button', (h) => h.replace(/(<tbody><tr><td><code>[^<]*<\/code><\/td>)(<td[^>]*>[^<]*<\/td>)(<td[^>]*>(?:<code>.*?<\/code>)?<\/td>)/, '$1$3$2')), data, 'tables', '/components/button settings row 1'],
    ['a stale cell', built, stale, 'tables', '/components/button settings row'],
    ['a duplicate id', swapIn('/components/button', (h) => h.replace('<div data-part="body">', '<div data-part="body"><span id="site-title"></span>')), data, 'specimens', 'the id site-title is held 2 times'],
    ['an invalid example', swapIn('/components/button', (h) => h.replace(/(data-specimen>)/, '$1<ui-button variant="huge">x</ui-button>')), data, 'specimens', 'enum-value'],
    ['the head summary replaced by the use text', swapIn('/components/button', (h) => h.replace(/(<p data-part="summary"[^>]*>)[^<]*/, '$1Use it for an action.')), data, 'parts', '/components/button: head summary'],
    ['the Use part dropped', swapIn('/components/button', (h) => h.replace(cut('use'), '')), data, 'parts', '/components/button: no Use part'],
    ['the Markdown link cut', swapIn('/patterns/table', (h) => h.replace(/<a href="[^"]*\.md">[^<]*<\/a>/, '')), data, 'parts', "/patterns/table: the head's links"],
    ['the link to the page of its own cut', swapIn('/shells/app', (h) => h.replace(/<a [^>]*data-site="own">[^<]*<\/a>/, '')), data, 'parts', "/shells/app: the head's links"],
    ['another status in the head', swapIn('/components/button', (h) => h.replace(/data-status="[a-z]+">[a-z]+/, 'data-status="new">new')), data, 'parts', "/components/button: the head's status is new"],
    // D260: the order of an entry's parts, their words and labels, what each holds, and the links to them
    ['two parts in another order', swapIn('/components/button', (h) => { const [use] = cut('use').exec(h), [set] = cut('settings').exec(h); return h.replace(use, '').replace(set, () => set + use); }), data, 'parts', '/components/button: the parts are example, variants, geometry, settings, use'],
    ['a part under another word', swapIn('/blocks/command', (h) => h.replace('data-section="style"', 'data-section="styles"')), data, 'parts', '/blocks/command: the parts are'],
    ['a table in another part', swapIn('/components/button', (h) => { const t = /<table [^>]*data-table="events"[\s\S]*?<\/table>/.exec(h)[0]; return h.replace(t, '').replace(/(<table [^>]*data-table="settings"[\s\S]*?<\/table>)/, (m) => m + t); }), data, 'parts', '/components/button: the parts are'],
    ['a part with no address', swapIn('/patterns/kbd', (h) => h.replace(' data-section="notes"', '').replace(' data-section="use"', '')), data, 'parts', '/patterns/kbd: a part has no address'],
    ['a link to a part dropped', swapIn('/components/button', (h) => h.replace(/<li><a class="nav-item" href="#\/components\/button\/use">[\s\S]*?<\/li>/, '')), data, 'parts', '/components/button: the links to its parts'],
    ['a label its link cannot focus', swapIn('/components/button', (h) => h.replace('id="site-use" tabindex="-1"', 'id="site-use"')), data, 'parts', '/components/button: the label of use takes no focus'],
    ['a variant beside the example', swapIn('/components/button', (h) => { const f = /<figure data-part="specimen"[^>]*><figcaption>10px[\s\S]*?<!--\/specimen--><\/div><\/figure>/.exec(h)[0]; return h.replace(f, '').replace('<!--/specimen--></div></figure>', (m) => m + f); }), data, 'parts', '/components/button: the example shows 2 specimens'],
    ['the style properties unfolded', swapIn('/components/button', (h) => h.replace(' hidden="until-found"', '')), data, 'parts', '/components/button: the style properties are not folded'],
    ['a related answer that leads elsewhere', swapIn('/components/button', (h) => h.replace(/(data-section="related"[\s\S]*?href="#\/components\/)tooltip"/, '$1card"')), data, 'parts', '/components/button: Related answers'],
    ['a relative Markdown link', swapIn('/components/button', (h) => h.replace('https://affine.nonoun.io/components/button.md', 'components/button.md')), data, 'parts', "/components/button: the head's links"],
    ['a story link to another page', swapIn('/stories/nesting', (h) => h.replace('href="#/components/card"', 'href="#/components/badge"')), data, 'parts', '/stories/nesting: story links'],
    ['a specimen showing another example', swapIn('/components/button', (h) => h.replace(/(data-specimen>)[\s\S]*?(<!--\/specimen--><\/div><\/figure>)/, '$1<ui-badge>x</ui-badge>$2')), data, 'parts', '/components/button: specimen 1 shows'],
    ['an index link to #/nowhere', built.replace('href="#/components/button"', 'href="#/nowhere/button"'), data, 'parts', 'a link to #/nowhere/button'],
    ['a kicker back in the head', swapIn('/components/button', (h) => h.replace('<h1 ', '<p class="ty t-label t-kicker">Component · Action</p><h1 ')), data, 'parts', '/components/button: the head holds a paragraph besides the summary'],
    ['a pattern without its notes', notesPattern ? swapIn(`/patterns/${notesPattern}`, (h) => h.replace(cut('notes'), '')) : built, data, 'parts', `/patterns/${notesPattern}: no Notes part`],
    ['a row preview showing another example', swapIn('/', (h) => h.replace(/(<template data-part="preview"><div class="scope" data-specimen data-preview style="font-size: 14px">)[\s\S]*?(<\/div><\/template>)/, '$1<ui-badge>x</ui-badge>$2')), data, 'parts', '/: index row 1'],
    ['a row preview without its Preview button', swapIn('/components', (h) => h.replace(/(<\/div><\/template>)<ui-button data-part="preview-button" tabindex="-1" size="sm">Preview<\/ui-button>/, '$1')), data, 'parts', 'with no Preview button'],
    ['a sheet number back in the head', swapIn('/components/button', (h) => h.replace('<h1 ', '<p data-part="label">SHEET C-02</p><h1 ')), data, 'parts', 'a kicker, a label or a sheet number'],
    ['the version printed in a body', swapIn('/components/button', (h) => h.replace('<div data-part="body">', `<div data-part="body"><p>Affine UI ${data.version}</p>`)), data, 'parts', 'is printed outside the bar'],
    ['the version alone in a code sample', swapIn('/stories/install-and-theme', (h) => h.replace('npm install', `${data.version} npm install`)), data, 'parts', 'is printed outside the bar'],
    ['a package pinned to another version in a code sample', swapIn('/stories/install-and-theme', (h) => h.replaceAll(`@affine-ui/tokens@${data.version}`, '@affine-ui/tokens@0.0.1')), data, 'parts', 'a code sample pins @affine-ui/tokens@0.0.1'],
    ['a backtick printed in a note', swapIn('/components/button', (h) => h.replace('<div data-part="body">', '<div data-part="body"><p>a `broken` pair</p>')), data, 'parts', 'a backtick is printed'],
    ['the code sample of a page changed', swapIn('/components/button', (h) => h.replace(/(<pre data-part="code"[^>]*>)/, '$1x')), data, 'parts', '/components/button: 7 code samples'],
    ['the Layers on Home with a wrong count', swapIn('/', (h) => h.replace(/<td>(\d+) token groups<\/td>/, '<td>99 token groups</td>')), data, 'tables', '/ layers row 1'],
    ['a lone dash in an empty cell', swapIn('/components/button', (h) => h.replace('<tbody><tr>', '<tbody><tr><td>–</td>')), data, 'parts', '/components/button: a cell prints a lone dash'],
    ['a count beside a label that is no index', swapIn('/components/button', (h) => h.replace('id="site-settings" tabindex="-1">Settings', 'id="site-settings" tabindex="-1">Settings <code data-count>3</code>')), data, 'parts', 'the label "Settings 3" carries a count'],
    ['one sentence printed in two parts', swapIn('/components/button', (h) => h.replace('<div class="specimens">', '<p>An action on this page: submit, reset, open, toggle, delete.</p><div class="specimens">')), data, 'parts', 'is printed in site-example and again in site-use'],
    ['a sample letter in the Key column', swapIn('/components/select', (h) => h.replace('a letter</code>', 'c</code>')), data, 'parts', 'the Key column holds the single character "c"'],
    ['a rule a counter-example shows listed again', swapIn('/components/button', (h) => h.replace(/(data-section="use"[\s\S]*?<\/ul>)/, '$1<h3>Rules</h3><ul><li>An icon and no text makes an icon button: give it aria-label. icon-only-needs-name</li></ul>')), data, 'parts', '/components/button: Use list'],
    ['a reader dropped from a Read by cell', swapIn('/tokens/color', (h) => h.replace(/(data-table="readers"[\s\S]*?)<span data-token><a href="[^"]*">[^<]*<\/a>,<\/span> /, '$1')), data, 'tables', '/tokens/color readers row '], // the first row with two readers or more (L-065: the first rung has one)
    ['a Read by link to another page', swapIn('/tokens/color', (h) => h.replace(/(data-table="readers"[\s\S]*?<span data-token>)<a href="#\/components\/[^"]*">/, '$1<a href="#/components/card">')), data, 'parts', '/tokens/color: Read by links'],
    // the guidance (L-052): an entry's row dropped from a token sheet, and a sheet's whole Guidance part cut, each fail against the second derivation
    ['a guidance row dropped from a token sheet', swapIn('/tokens/page', (h) => h.replace(/(data-table="guidance"[\s\S]*?<tbody>)<tr>[\s\S]*?<\/tr>/, '$1')), data, 'tables', '/tokens/page guidance: '],
    ['the Guidance part cut from a token sheet', swapIn('/tokens/motion', (h) => h.replace(cut('guidance'), '')), data, 'tables', '/tokens/motion: no guidance table'],
    // the matrix (L-023): a state's row of three dropped, and a control's part written in by hand, each fail against the second derivation
    ['a state row dropped from the matrix', swapIn('/stories/matrix', (h) => h.replace(/(?:<figure data-part="specimen"><figcaption>disabled, (?:10|14|22)px<\/figcaption>[\s\S]*?<!--\/specimen--><\/div><\/figure>){3}/, '')), data, 'parts', `/stories/matrix: ${matrixCount - 3} specimens, expected ${matrixCount}`],
    // a matrix specimen's caption is its row's state and its size (L-026): one naming another state, one naming another size
    ['a matrix caption naming another state', swapIn('/stories/matrix', (h) => h.replace('<figcaption>disabled, 14px</figcaption>', '<figcaption>checked, 14px</figcaption>')), data, 'parts', 'captioned "checked, 14px", expected "disabled, 14px"'],
    ['a matrix caption naming another size', swapIn('/stories/matrix', (h) => h.replace('<figcaption>disabled, 10px</figcaption>', '<figcaption>disabled, 22px</figcaption>')), data, 'parts', 'captioned "disabled, 22px", expected "disabled, 10px"'],
    ['a control added to the matrix by hand', swapIn('/stories/matrix', (h) => h.replace('<section data-part="part" aria-labelledby="site-unshown">', '<section data-part="part" aria-labelledby="site-matrix-icon"><h2 data-part="label" class="ty t-label t-kicker" id="site-matrix-icon">ui-icon</h2><div data-part="body"><div class="specimens"><figure data-part="specimen"><figcaption>14px</figcaption><div class="scope" style="font-size: 14px" data-specimen><ui-icon name="user"></ui-icon><!--/specimen--></div></figure></div></div></section><section data-part="part" aria-labelledby="site-unshown">')), data, 'parts', `/stories/matrix: ${matrixCount + 1} specimens, expected ${matrixCount}`],
    ['every title X', built.replace(/data-title="[^"]*"/g, 'data-title="X"').replace(/(<h1[^>]*>)[^<]*/g, '$1X'), data, 'parts', '/components/button: title "X"'],
    // L-057: the primitive layer (a row dropped, the part cut, a swatch drawn by another value) and the matrix's interaction rows (one no longer marked to operate, a variant row dropped)
    ['a primitive row dropped from a token sheet', swapIn('/tokens/control', (h) => h.replace(/(data-table="primitives"[\s\S]*?<tbody>)<tr>[\s\S]*?<\/tr>/, '$1')), data, 'tables', '/tokens/control primitives: '],
    ['the Primitives part cut from a token sheet', swapIn('/tokens/radius', (h) => h.replace(cut('primitives'), '')), data, 'parts', '/tokens/radius: no Primitives part'],
    ['a palette swatch labelled in ink again', swapIn('/tokens/color', (h) => h.replace(/(data-table="palettes"[\s\S]*?<span class="badge" style="--pattern-badge-bg: [^;]*; --pattern-badge-fg: )[^;]*/, '$1var(--color-ink)')), data, 'parts', '/tokens/color: Primitives swatches'],
    ['a palette swatch drawn by another value', swapIn('/tokens/color', (h) => h.replace(/(data-table="palettes"[\s\S]*?<span class="badge" style="--pattern-badge-bg: )[^;]*/, '$1red')), data, 'parts', '/tokens/color: Primitives swatches'],
    ['an interaction row no longer marked to operate', swapIn('/stories/matrix', (h) => h.replace(' data-operate="press"', '')), data, 'parts', 'is marked to operate as nothing, expected press'],
    // L-064: a shadow's summary (a cast row dropped, a far drop blanked), the Materials tab's matrix (a row in another material, a row dropped) and the Themes tab (an input row dropped, a frame without its theme, a member's sentence changed)
    ['a cast row dropped from the elevation sheet', swapIn('/tokens/elevation', (h) => h.replace(/(data-table="casts"[\s\S]*?<tbody>)<tr>[\s\S]*?<\/tr>/, '$1')), data, 'tables', '/tokens/elevation casts: '],
    ['a far drop left blank', swapIn('/tokens/elevation', (h) => h.replace(/(data-table="casts"[\s\S]*?<tbody><tr>[\s\S]*?<\/td>)<td data-figure>[^<]*<\/td>/, '$1<td data-figure></td>')), data, 'tables', 'a far drop is blank'],
    // D260: an entry's picker, its ways and its drawing
    ['a pick dropped', swapIn('/components/button', (h) => h.replace(/<ui-field label="Icons">[\s\S]*?<\/ui-field>/, '')), data, 'parts', '/components/button: the picks '],
    ['a value the manifest has and the picker has not', swapIn('/components/button', (h) => h.replace('<ui-option value="quiet">quiet</ui-option>', '')), data, 'parts', '/components/button: the picks '],
    ['the React form with no listener', swapIn('/components/button', (h) => h.replaceAll(' onClick={run}', '')), data, 'parts', '/components/button: '],
    ['a way with no code and no reason', swapIn('/components/button', (h) => h.replace(/<p data-gap>[\s\S]*?<\/p>/, '')), data, 'parts', 'the a2ui way shows no code and says nothing'],
    ['a compared button in another state', swapIn('/components/button', (h) => h.replace(/(<td data-case data-label="Pressed"><ui-button[^>]*?) aria-pressed="true"/, '$1')), data, 'parts', '/components/button: compare default Pressed draws '],
    ['a compared button that loads another state', swapIn('/components/button', (h) => h.replace('data-load="variant=default size=sm', 'data-load="variant=default size=md')), data, 'parts', '/components/button: compare default sm loads '],
    ['a disabled one that loads its state', swapIn('/components/button', (h) => h.replace(/(<td data-case data-label="Disabled"><ui-button) /, '$1 data-load="variant=default size=md icons=none state=disabled" ')), data, 'parts', '/components/button: compare default Disabled loads '],
    ['two compared buttons of one name', swapIn('/components/button', (h) => h.replace('aria-label="Download, size sm"', 'aria-label="Download, size md"')), data, 'parts', 'compare default sm is named "Download, size md", as another is'],
    ['what a variant is for changed over its row', swapIn('/components/button', (h) => h.replace('The one main action of a form', 'A main action of a form')), data, 'parts', '/components/button: compare explains '],
    ['the sentence that says to press left out', swapIn('/components/button', (h) => h.replace(/<p data-press>.*?<\/p>/, '')), data, 'parts', '/components/button: Variants says '],
    ['a material the comparison leaves out', swapIn('/components/button', (h) => h.replace(/<figure data-part="specimen" data-wide data-material="outline">[\s\S]*?<!--\/specimen--><\/div><\/figure>/, '')), data, 'parts', '/components/button: '],
    ['an example the comparison shows drawn again', swapIn('/components/button', (h) => h.replace('>Text sizes</h3><div class="specimens">', (at) => `${at}<figure data-part="specimen"><figcaption>A quiet button, 14px</figcaption><div class="scope" style="font-size: 14px" data-specimen><ui-button variant="quiet">Cancel</ui-button><!--/specimen--></div></figure>`)), data, 'parts', '/components/button: 9 specimens, expected 8'],
    ['a comparison on an entry with none', swapIn('/components/select', (h) => h.replace('<div class="specimens">', '<p data-load="x"></p><div class="specimens">')), data, 'parts', '/components/select: a comparison'],
    ['a picker on an entry with none', swapIn('/components/select', (h) => h.replace('<div class="specimens">', '<div class="site-picks"></div><div class="specimens">')), data, 'parts', '/components/select: a picker'],
    ['a wrong length', swapIn('/components/button', (h) => h.replace(/(--button-sm-end-width<\/span><\/code><\/td>(?:<td[^>]*>.*?<\/td>){2}<td[^>]*>)[\d.]+/, '$110')), data, 'tables', '/components/button lengths-sm row 5'],
    ['a line that is not the formula\'s', swapIn('/components/button', (h) => h.replace('>max(3, F − 9)<', '>max(3, 1.25F − 14.5)<')), data, 'tables', '/components/button lengths-sm --button-sm-radius: the line'],
    ['a line in words', swapIn('/components/button', (h) => h.replace('>max(3, F − 9)<', '>about half<')), data, 'tables', '/components/button lengths-sm --button-sm-radius: the line "about half" gives NaN'],
    ['a line of another sign', swapIn('/components/button', (h) => h.replace('>max(3, F − 9)<', '>−3<')), data, 'tables', '/components/button lengths-sm --button-sm-radius: the line "−3" gives -3'],
    ['a matrix row in another material', swapIn('/materials', (h) => h.replace('data-material="physical"', 'data-material="outline"')), data, 'parts', 'stands in the material outline, expected physical'],
    ['a matrix row dropped', swapIn('/materials', (h) => h.replace(/<figure data-part="specimen" data-wide data-material="flat">[\s\S]*?<!--\/specimen--><\/div><\/figure>/, '')), data, 'parts', '/materials: '],
    ['a theme input row dropped', swapIn('/themes', (h) => h.replace(/(data-table="theme-inputs"[\s\S]*?<tbody>)<tr>[\s\S]*?<\/tr>/, '$1')), data, 'tables', '/themes theme-inputs: '],
    ['the theme frame without its theme', swapIn('/themes', (h) => h.replace(' data-frame-affine-theme="affine"', '')), data, 'parts', 'the theme frames open as'],
    ['a theme tab that writes another theme', swapIn('/themes', (h) => h.replace('data-root-affine-theme="mauve-violet"', 'data-root-affine-theme="affine"')), data, 'parts', 'the theme tabs are'],
    ['a theme member with another sentence', swapIn('/themes', (h) => h.replace(/(data-table="theme-sets"[\s\S]*?<span data-part="text">)[^<]*/, '$1Something else.')), data, 'tables', '/themes theme-sets row 1'],
    ['a variant row dropped from the matrix', swapIn('/stories/matrix', (h) => h.replace(/(?:<figure data-part="specimen"><figcaption>variant quiet, (?:10|14|22)px<\/figcaption>[\s\S]*?<!--\/specimen--><\/div><\/figure>){3}/, '')), data, 'parts', `/stories/matrix: ${matrixCount - 3} specimens, expected ${matrixCount}`],
  ];
  const brokenAsset = (edit) => assetProblems(edit(built), items);
  const buttonCss = items.find((i) => i.name === 'ui-button').css.at(-1);
  if (!brokenAsset((h) => h.replace(buttonCss, '')).some((x) => x.startsWith('ui-button: its stylesheet'))) faults.push('a missing stylesheet (ui-button) was not named');
  if (!brokenAsset((h) => h.replace(/"ui-button"/g, '"ui-x"')).some((x) => x.startsWith('ui-button: its define file'))) faults.push('a missing define file (ui-button) was not named');
  // No manifest example holds an id today, so the suffix is proved on markup of its own: every id and every reference to one, and nothing else.
  const { suffixIds } = await import('../site/pages.mjs');
  const suffixed = suffixIds('<label for="a">A</label><ui-input id="a" aria-describedby="a b" data-for="a"></ui-input><p id="b">B</p><ui-button form="f">x</ui-button>', 's10');
  const wantSuffix = '<label for="a-s10">A</label><ui-input id="a-s10" aria-describedby="a-s10 b-s10" data-for="a"></ui-input><p id="b-s10">B</p><ui-button form="f">x</ui-button>';
  if (suffixed !== wantSuffix) faults.push(`suffixIds: ${suffixed}, expected ${wantSuffix}`);
  for (const [what, html, d, kind, wantText] of cases) {
    if (html === built && d === data) { faults.push(`${what}: the fixture edit changed nothing`); continue; }
    const got = siteProblems(html, d)[kind];
    if (!got.some((x) => x.includes(wantText))) faults.push(`${what}: expected "${wantText}" among the ${kind} problems, got ${got.length ? got.slice(0, 3).join(' | ') : 'none'}`);
  }
  // The index fixtures (L-020): pages built from an index with one item wrong, the expectation untouched, must fail. Each edits the index input alone.
  const { sitePagesFrom } = await import('../site/pages.mjs');
  const siteParts = derived.assets;
  const wrongItem = (key, edit) => ({ ...data, index: { items: data.index.items.map((it) => (it.key === key ? edit({ ...it }) : it)) } });
  const withManifest = (id, edit) => ({ ...data, components: data.components.map((m) => (m.id === id ? edit(structuredClone(m)) : m)) });
  const indexCases = [
    ['an index item with a wrong summary', wrongItem('ui-button', (it) => ({ ...it, summary: 'Nothing of the kind.' })), 'tables', '/components index row 2: ["ui-button","Nothing of the kind."'],
    ['an index item with a wrong status', wrongItem('ui-button', (it) => ({ ...it, status: 'deprecated' })), 'tables', '"deprecated"], expected ["ui-button","A button.","stable"]'],
    // L-045: a pattern carries its manifest's status (D52), read from the manifest, never the index; a token group carries none
    ['a pattern item whose status is dropped from the page', wrongItem('pattern-dialog', (it) => ({ ...it, status: null })), 'tables', '/patterns index row 1: ["dialog.dialog"'],
    ['a pattern item with another status', wrongItem('pattern-dialog', (it) => ({ ...it, status: 'stable' })), 'tables', '"stable"], expected ["dialog.dialog"'],
    ['a token group item with a status its manifest lacks', wrongItem('tokens-control', (it) => ({ ...it, status: 'stable' })), 'tables', '/tokens: a index table no manifest calls for'],
    ['an index item with a wrong layer', wrongItem('pattern-dialog', (it) => ({ ...it, layer: 'blocks' })), 'tables', '/patterns index'],
    // the matrix's generator: a manifest edited under it, the expectation untouched (a state it would drop, a control its filter would let in)
    ['a matrix that drops the checkbox\'s checked state', withManifest('checkbox', (m) => ({ ...m, states: m.states.filter((s) => s.name !== 'checked') })), 'parts', '/stories/matrix: specimen'],
    ['a matrix that takes in ui-radio', withManifest('radio', (m) => ({ ...m, kinds: [...m.kinds, 'form-control'] })), 'parts', '/stories/matrix: '],
    // L-064: the Themes tab's generator given a theme the registry does not hold, and the Materials tab's a material MATERIALS does not, the expectation untouched
    ['a theme the generator adds', { ...data, themes: [...data.themes, { ...data.themes[1], id: 'x', name: 'X', attrs: { 'data-affine-theme': 'x' } }] }, 'tables', '/themes theme-inputs: '],
    ['a material the generator drops', { ...data, materials: data.materials.slice(0, -1) }, 'tables', '/materials materials: '],
  ];
  for (const [what, d, kind, wantText] of indexCases) {
    const html = await siteHtml({ pages: sitePagesFrom(d), assets: siteParts });
    if (html === built) { faults.push(`${what}: the fixture edit changed nothing`); continue; }
    const got = siteProblems(html, data)[kind];
    if (!got.some((x) => x.includes(wantText))) faults.push(`${what}: expected "${wantText}" among the ${kind} problems, got ${got.length ? got.slice(0, 3).join(' | ') : 'none'}`);
  }
  // the Prototypes list (D60), on a registry of its own, so the fixtures bite whatever the folder holds or wherever it has gone: a row dropped, a link to another address, and a generator that writes the address its own way (the expectation derives it from PROTOTYPES and the id)
  const protoData = { ...data, prototypes: [{ id: 'x', name: 'X', summary: 'Tries x.', status: 'trial', date: '2026-01-01', href: `${PROTOTYPES}/x/` }] };
  const protoBuilt = await siteHtml({ pages: sitePagesFrom(protoData), assets: siteParts });
  const protoCases = [
    ['a prototype row dropped', protoBuilt.replace(/(data-table="prototypes"[\s\S]*?<tbody>)<tr>[\s\S]*?<\/tr>/, '$1'), 'tables', '/prototypes prototypes: '],
    ['a prototype linked to another address', protoBuilt.replace(/(data-table="prototypes"[\s\S]*?<tbody><tr><td><a href=")[^"]*/, '$1/elsewhere/x/'), 'parts', '/prototypes: prototype links'],
    ['a generator that writes another address', await siteHtml({ pages: sitePagesFrom({ ...protoData, prototypes: [{ ...protoData.prototypes[0], href: '/x/' }] }), assets: siteParts }), 'parts', '/prototypes: prototype links'],
  ];
  if (siteProblems(protoBuilt, protoData).tables.some((x) => x.startsWith('/prototypes')) || siteProblems(protoBuilt, protoData).parts.some((x) => x.startsWith('/prototypes'))) faults.push('a well-formed prototype list fails its own rules');
  for (const [what, html, kind, wantText] of protoCases) {
    if (html === protoBuilt) { faults.push(`${what}: the fixture edit changed nothing`); continue; }
    const got = siteProblems(html, protoData)[kind];
    if (!got.some((x) => x.includes(wantText))) faults.push(`${what}: expected "${wantText}" among the ${kind} problems, got ${got.length ? got.slice(0, 3).join(' | ') : 'none'}`);
  }
  check(!faults.length, 'site: the page rules catch each fault in their fixtures (a pick or a pick\'s value dropped, a form with no listener, a way with neither code nor reason, a picker on an entry with none, a compared button in another state, loading another or named as another, a disabled one that loads, what a variant is for changed, the sentence that says to press or a material left out, a compared example drawn again, a comparison on an entry with none, a wrong length, a line that is not the formula\'s, an index item with a wrong summary, status or layer, a pattern item with its status dropped or changed, and a token group item with a status, the expectation untouched; a missing route, a dropped row, a swapped cell, a stale cell, a duplicate id, an invalid example, the head summary replaced by use, a kicker or a sheet number back in the head, the version printed in a body or alone in a code sample, a package pinned to another version, the Use part dropped, another example in a specimen, an index link to #/nowhere, a pattern without its notes, a lone dash, a count on a label that is no index, one sentence in two parts, a sample letter in the Key column, a Rules part for a shown rule, a reader dropped from a Read by cell, a Read by link to another page, a row preview showing another example, a row preview without its button, every title X, a state row dropped from the size-by-state matrix, a control added to it by hand, a variant row dropped and an interaction row unmarked, a primitive row dropped, the Primitives part cut, a palette swatch drawn by another value and one labelled in ink again, and pages from a manifest whose state the matrix drops or whose kinds it would let in; a missing stylesheet and a missing define file), and suffixIds suffixes every id and reference', faults.join('; '));
}

// ---- the browser lines ----
/** The heavy fixture: the repo's site with 30 more components, clones of ui-select (so its size is the registry's plus 30), one of them with 40 settings rows, a 60-word summary, 26 properties and a very long default. */
export async function heavySite(derived) {
  const data = derived.data;
  const select = data.components.find((m) => m.id === 'select');
  const clones = Array.from({ length: 30 }, (_, i) => ({ ...structuredClone(select), id: `select-${i + 1}`, tag: `ui-select-${i + 1}` })); // a tag of its own: pages look a component's catalog entry up by tag
  const heavy = clones[0];
  heavy.summary = Array.from({ length: 60 }, (_, i) => ['choose', 'one', 'value', 'from', 'a', 'list', 'of', 'options'][i % 8]).join(' ') + '.';
  heavy.props = [...select.props, ...Array.from({ length: Math.max(0, 40 - select.props.length) }, (_, i) => ({ name: `setting${i + 1}`, type: 'string', default: i === 0 ? 'calc(' + 'var(--control-height)+'.repeat(16) + '0px)' : '', purpose: 'config', note: 'A fixture setting.' }))];
  heavy.properties = Array.from({ length: 26 }, (_, i) => ({ name: `--select-fixture-property-${i + 1}`, default: `var(--control-height, 2.375em)`, note: 'A fixture property.' }));
  const comps = [...data.components, ...clones];
  const { KINDS } = await import('../kit/manifest.ts');
  const catalog = { ...catalogFrom({ components: comps, choices: data.catalog.choices, kinds: KINDS, version: data.version, css: () => '' }), readBy: data.catalog.readBy }; // the token sheets keep their Read by tables
  const { sitePagesFrom } = await import('../site/pages.mjs');
  // the index the pages list from, with the clones after the real components: each a copy of ui-select's item (site-check builds no index of its own and never derives from one)
  const selectItem = data.index.items.find((it) => it.key === 'ui-select');
  const lastComp = data.index.items.findLastIndex((it) => it.layer === 'components');
  const cloneItems = clones.map((m) => ({ ...selectItem, key: m.tag, id: m.id, name: m.tag, summary: m.summary, m }));
  const idx = { items: [...data.index.items.slice(0, lastComp + 1), ...cloneItems, ...data.index.items.slice(lastComp + 1)] };
  const pages = sitePagesFrom({ ...data, index: idx, components: comps, catalog });
  return { html: await siteHtml({ pages, assets: derived.assets, registered: true }), pages, heavy: `/components/${heavy.id}`, counts: { components: comps.length, settings: heavy.props.length, words: heavy.summary.split(' ').length, properties: heavy.properties.length } };
}

/** Walks every route of the open site page, in the page: per route its title, undefined tags, h1 focus, tables and (for a geometry token group) a probe of each derived token at 10, 14 and 22. */
const walk = (opts) => async ({ paths, probe, size }) => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  if (size) document.documentElement.style.fontSize = `${size}px`;
  const out = [];
  for (const path of paths) {
    // The router runs on hashchange, a task of its own: under load WebKit ran two frames before it, and the walk read the route before (L-403). Wait for it, unless the hash is already there.
    if (location.hash !== `#${path}`) await new Promise((r) => { addEventListener('hashchange', r, { once: true }); location.hash = `#${path}`; });
    await frame();
    const main = document.getElementById('page');
    await Promise.all([...main.querySelectorAll('*')].map((e) => e.settled));
    await frame();
    const tpl = [...document.querySelectorAll('template[data-route]')].find((t) => t.dataset.route === path);
    const r = { path, ok: !!tpl, rendered: !!main.querySelector('article.sheet h1'), title: document.title === tpl?.dataset.title, focused: document.activeElement === main.querySelector('h1'), undefinedTags: [...new Set([...main.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t) && !customElements.get(t)))] };
    r.blankIcons = [...document.querySelectorAll('ui-icon')].filter((i) => i.getAttribute('name') && !i.querySelector(':scope > svg[data-part="glyph"]')).map((i) => i.getAttribute('name'));
    r.tables = Object.fromEntries([...main.querySelectorAll('table[data-table]')].map((t) => [t.dataset.table, { columns: [...t.querySelectorAll('thead th')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()), rows: [...t.querySelectorAll('tbody tr')].filter((tr) => !tr.querySelector(':scope > th[scope="rowgroup"]')).map((tr) => [...tr.children].flatMap((c) => { const x = /** @type {Element} */ (c.cloneNode(true)); x.querySelectorAll('[data-part="preview-button"]').forEach((b) => b.remove()); return [x.textContent.replace(/\s+/g, ' ').trim(), ...Array(Math.max(0, Number(c.getAttribute('colspan') || 1) - 1)).fill('')]; })) }]));
    const html = document.documentElement;
    r.width = html.scrollWidth; r.client = html.clientWidth;
    // what sticks out: elements past the edge with no ancestor that clips them (text that overflows its box shows as its box, so look inside the first one named)
    const clipped = (e) => { for (let a = e.parentElement; a && a !== main; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') return true; return false; };
    if (r.width > r.client) r.wide = [...main.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > r.client + 0.5 && !clipped(e)).slice(0, 3).map((e) => `${e.localName}${e.className ? '.' + String(e.className).split(' ')[0] : ''}${e.dataset.part ? `[data-part=${e.dataset.part}]` : ''} to ${Math.round(e.getBoundingClientRect().right)}`);
    if (probe && main.querySelector('td[data-probe]')) {
      // a tier's figure (site/stories/three-tiers.mjs) is its token read inside a ui-tier of that tier, in a .scope of the printed text size
      r.probes = r.probes ?? [];
      for (const td of main.querySelectorAll('td[data-probe]')) {
        const scope = Object.assign(document.createElement('div'), { className: 'scope' });
        scope.style.fontSize = `${td.dataset.probeSize}px`;
        const tier = document.createElement('ui-tier'); tier.setAttribute('tier', td.dataset.probeTier);
        const el = document.createElement('div');
        tier.append(el); scope.append(tier); document.body.append(scope);
        const read = (v) => { el.style.marginLeft = v; return parseFloat(getComputedStyle(el).marginLeft); };
        const a = read(`var(${td.dataset.probe})`), b = read(`calc(var(${td.dataset.probe}) * 1px)`);
        const v = a !== 0 ? a : b, fig = td.textContent.trim();
        if (!(Math.abs(v - parseFloat(fig)) <= 1 / 64 + 0.001)) r.probes.push(`${td.dataset.probe} in the ${td.dataset.probeTier} tier at ${td.dataset.probeSize}px: printed ${fig}, the token is ${v}`);
        scope.remove();
      }
    }
    // a shadow's far drop (L-064: the Casts table, on the elevation sheet and the Materials tab) is probed as a derived figure is, its figures in the columns after the name
    const probed = [...(path.startsWith('/tokens/') && r.tables.derived ? [[r.tables.derived.rows, 2]] : []), ...(r.tables.casts ? [[r.tables.casts.rows, 1]] : [])];
    if (probe && probed.length) {
      r.probes = [];
      for (const [i, F] of [10, 14, 22].entries()) {
        const scope = Object.assign(document.createElement('div'), { className: 'scope' });
        scope.style.fontSize = `${F}px`;
        const el = document.createElement('div');
        scope.append(el); document.body.append(scope);
        for (const [rows, at] of probed) for (const row of rows) {
          const fig = row[at + i];
          if (fig === '') continue;
          const read = (v) => { el.style.marginLeft = v; return parseFloat(getComputedStyle(el).marginLeft); };
          const a = read(`var(${row[0]})`), b = read(`calc(var(${row[0]}) * 1px)`);
          // a shadow (D82) reads as no length: its figure is its far layer's drop, the second length of its last computed layer
          const drop = () => { el.style.boxShadow = `var(${row[0]})`; const sh = getComputedStyle(el).boxShadow; el.style.boxShadow = ''; if (sh === 'none') return 0; let dd = 0, last = ''; for (const ch of sh) { if (ch === '(') dd++; if (ch === ')') dd--; if (ch === ',' && !dd) last = ''; else last += ch; } return Number([...last.replace(/(rgba?|color|oklch|lab|lch)\([^)]*\)/g, '').matchAll(/(-?[\d.e-]+)px/g)][1]?.[1] ?? NaN); };
          const v = a !== 0 ? a : b !== 0 ? b : drop();
          if (!Number.isFinite(v)) { r.probes.push(`${row[0]} at ${F}: printed ${fig}, and the token reads as neither a length nor a shadow`); continue; }
          if (Math.abs(v - parseFloat(fig)) > 1 / 64 + 0.001) r.probes.push( // WebKit lays out in 1/64 px
          `${row[0]} at ${F}: printed ${fig}, the token is ${v}`);
        }
        scope.remove();
      }
    }
    out.push(r);
  }
  return out;
};


/** The column modes (L-057, the user's "hug", "fill", "wide", "wider", "widest" of D69), written out here a second time (site/pages.mjs's MODES is the first): the whole grid columns each takes beside a label (of ten) and folded under it (of twelve).
 *  `fill` is not here: it takes what the others leave, shared out evenly, the columns over going one each to the last fills. A table has at least one fill, and a fill is at least one column beside and two folded (the folded floor: a column of one is 40px at the narrowest grid, too narrow for a word). */
export const MODE_TWIN = { hug: [1, 2], wide: [2, 2], name: [2, 3], wider: [3, 3], token: [3, 4], widest: [4, 4] };
/** Each table's columns by mode, in the order of HEADS, written out here a second time (site/pages.mjs's SIZES_OF is the first). */
export const SIZE_TWIN = {
  settings: ['wide', 'hug', 'hug', 'fill'], parts: ['wide', 'hug', 'hug', 'hug', 'hug', 'fill'], events: ['name', 'fill'], states: ['name', 'fill', 'fill'], keys: ['token', 'fill'],
  properties: ['token', 'wider', 'fill'], exports: ['name', 'fill', 'fill'], regions: ['name', 'hug', 'fill'], uses: ['fill', 'fill'], constants: ['token', 'wide', 'fill'],
  derived: ['wide', 'wide', 'hug', 'hug', 'hug', 'fill'], lengths: ['fill', 'wide', 'fill', 'hug', 'hug', 'hug'], 'lengths-sm': ['fill', 'wide', 'fill', 'hug', 'hug', 'hug'], index: ['wider', 'fill', 'name'], 'index-lite': ['wider', 'fill'], stories: ['wider', 'fill'], prototypes: ['wider', 'fill', 'name'], news: ['hug', 'fill'], readout: ['widest', 'widest', 'fill'], layers: ['wide', 'fill', 'wide'],
  readers: ['name', 'fill', 'name', 'name'], guidance: ['token', 'hug', 'fill', 'fill'], roles: ['token', 'hug', 'hug', 'fill'], pairs: ['widest', 'fill'], 'rule-weights': ['hug', 'widest', 'wide', 'fill'], tiers: ['fill', 'wide', 'wide', 'wide'], unshown: ['name', 'name', 'fill'],
  primitives: ['token', 'wide', 'fill'], palettes: ['name', 'fill'],
  casts: ['wide', 'hug', 'hug', 'hug', 'hug', 'fill'], materials: ['wide', 'wide', 'wide', 'wide', 'fill'], reliefs: ['name', 'name', 'fill'], 'cast-layers': ['fill', 'hug', 'hug', 'hug', 'wide', 'wide'],
  paint: ['token', 'widest', 'fill'], 'theme-sets': ['name', 'fill'], 'theme-inputs': ['name', 'name', 'wide', 'fill'],
  'compose-edits': ['name', 'name', 'fill', 'fill'], 'compose-reads': ['name', 'name', 'fill', 'fill'], 'compose-history': ['name', 'name', 'fill', 'fill'], 'compose-steps': ['name', 'name', 'fill', 'fill'], 'compose-types': ['name', 'fill', 'fill'],
  'commands': ['fill', 'name', 'fill'], 'fn-state': ['fill', 'wider', 'fill'], 'fn-markup': ['fill', 'wider', 'fill'], 'fn-page': ['fill', 'wider', 'fill'], 'fn-color': ['fill', 'wider', 'fill'], 'fn-agent': ['fill', 'wider', 'fill'], 'fn-compose': ['fill', 'wider', 'fill'], 'fn-check': ['fill', 'wider', 'fill'], 'fn-author': ['fill', 'wider', 'fill'], 'tools': ['hug', 'name', 'name', 'fill'], 'formats': ['name', 'fill', 'fill', 'name'], 'fn-roadmap': ['wider', 'fill', 'fill'],
};
/** A table's modes as spans, `[beside, folded]`, by the rule written a second time; a list it cannot resolve gives its problem as a string instead. */
export const spansTwin = (modes) => {
  const out = [];
  for (const [k, total, least] of [[0, 10, 1], [1, 12, 2]]) {
    const unknown = modes.find((m) => m !== 'fill' && !(m in MODE_TWIN));
    if (unknown) return `the mode ${unknown} is none of ${Object.keys(MODE_TWIN).join(', ')} or fill`;
    const fills = modes.filter((m) => m === 'fill').length;
    if (!fills) return `${modes.join(' ')}: no fill, so the columns cannot sum to ${total}`;
    const left = total - modes.reduce((s, m) => s + (m === 'fill' ? 0 : MODE_TWIN[m][k]), 0), each = Math.floor(left / fills);
    if (each < least) return `${modes.join(' ')}: a fill is ${left / fills} of ${total} ${k ? 'folded' : 'beside'}, under ${least}`;
    let over = left - each * fills, seen = 0;
    const spans = modes.map((m) => (m === 'fill' ? each + (++seen > fills - over ? 1 : 0) : MODE_TWIN[m][k]));
    out.push(spans);
  }
  return out;
};
// an entry's comparisons (site/pickers.mjs): a column headed by each value they name, all of one mode
for (const { compare, picks } of Object.values(PICKERS)) for (const t of compare?.tables ?? []) { HEADS[t.id] = t.columns.map(([id, value]) => Object.fromEntries(picks.find((p) => p.id === id).values)[value]); SIZE_TWIN[t.id] = HEADS[t.id].map(() => 'fill'); }
/** The spans of each table's columns in both layouts of a sheet's body, from its modes: beside a label the body is ten columns, folded under it twelve. */
export const SPAN_TWIN = Object.fromEntries(Object.entries(SIZE_TWIN).map(([id, modes]) => [id, spansTwin(modes)]));
/** Every table heading of the file names its column's mode (data-size) and carries that mode's spans (data-span, data-span-folded), after a column no row fills has given its spans to the last (DROP), which then reads fill: it holds what the others leave. */
export function spanProblems(html) {
  const out = [];
  for (const r of routesOf(html)) for (const t of elementsIn(parse(r.html).nodes).filter((n) => n.tag === 'table' && attr(n, 'data-table'))) {
    const id = attr(t, 'data-table'), H = HEADS[id], modes = SIZE_TWIN[id], pair = SPAN_TWIN[id];
    if (!H || !modes || typeof pair === 'string') { out.push(`${r.path}: a ${id} table with ${typeof pair === 'string' ? `modes that do not resolve (${pair})` : 'no modes in SIZE_TWIN'}`); continue; }
    const thead = elementsIn(t.children).find((n) => n.tag === 'thead');
    const ths = thead ? elementsIn(thead.children).filter((n) => n.tag === 'th') : [];
    const idx = ths.map((th) => H.indexOf(squash(textOf(th))));
    const take = (full) => { const o = idx.map((j) => full[j]); H.forEach((_, j) => { if (!idx.includes(j)) o[o.length - 1] += full[j]; }); return o; };
    const [b, f] = [take(pair[0]), take(pair[1])];
    ths.forEach((th, j) => {
      const got = [attr(th, 'data-size'), attr(th, 'data-span'), attr(th, 'data-span-folded')], want = [idx.length < H.length && j === ths.length - 1 ? 'fill' : modes[idx[j]], String(b[j]), String(f[j])];
      if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`${r.path} ${id} "${squash(textOf(th))}": mode ${got[0] ?? '(none)'}, spans ${got[1]} / ${got[2]}; expected ${want[0]}, ${want[1]} / ${want[2]}`);
    });
  }
  return out;
}
/** The pages the grid walk visits at every width: Home, the component index, two component sheets, a pattern, a block, the shell, a token group and each story. */
export const GRID_PAGES = ['/', '/components', '/components/button', '/components/tabs', '/patterns/sheet', '/blocks/index', '/shells/app', '/tokens/control', '/tokens/elevation', '/materials', '/themes', '/functions', '/stories/every-length', '/stories/manifest', '/stories/start', '/stories/install-and-theme', '/stories/colour-by-role', '/stories/three-tiers', '/stories/matrix', '/prototypes'];
export const GRID_WIDTHS = [320, 380, 600, 768, 820, 1024, 1280, 1600, 2000];

/** The page's twelve columns, computed from the live sheet and checked against what a person sees: in the page. For every route it returns `{ path, bad, n, parts }`: the places where something does not start or end where the grid says (tolerance 1/16px), how many elements it measured and in how many parts.
 *  It walks every text-bearing block of a part (labels, paragraphs, list items, code, every cell of a table, each figure's caption and exhibit), measures the left edge of the TEXT (a Range), and asserts the column line it expects: a label on line 1, a body block on line 3 beside the label or line 1 folded under it, a table's nth column on the line its span says in that layout (`twin`), a figure on its span's first line. A table is a column grid while its box (the body's columns) is at least its own min-inline-size and scrolls inside its body below that; the walk asserts which. */
export const gridWalk = async ({ paths, twin, heads }) => {
  const TOL = 1 / 16; // a width snaps to 1/64px (WebKit's layout unit) and a column edge sums up to five of them
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = [];
  for (const path of paths) {
    if (location.hash !== `#${path}`) await new Promise((r) => { addEventListener('hashchange', r, { once: true }); location.hash = `#${path}`; }); // the router's task first (L-403)
    await frame();
    await Promise.all([...document.querySelectorAll('#page *')].map((e) => e.settled));
    await frame();
    for (const d of document.querySelectorAll('#page ui-disclosure.site-fold')) { d.open = true; await d.settled; } // the folded reference is measured as it opens (D260)
    const bad = [];
    const sheet = document.querySelector('#page article.sheet');
    if (!sheet) { out.push({ path, bad: ['no sheet'], n: 0, parts: 0 }); continue; }
    const box = sheet.getBoundingClientRect();
    const px = (v) => { const e = document.createElement('i'); e.style.cssText = `position:absolute;margin-left:${v}`; sheet.append(e); const n = parseFloat(getComputedStyle(e).marginLeft); e.remove(); return n; };
    const cols = px('var(--page-columns)') ? Number(getComputedStyle(sheet).getPropertyValue('--page-columns')) || 12 : 12;
    const inset = px('var(--page-inset)');
    const colw = box.width / cols;
    const lines = Array.from({ length: cols + 1 }, (_, k) => box.left + k * colw);
    const onLine = (x) => lines.some((l) => Math.abs(l - x) <= TOL);
    const inner = (el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft) + parseFloat(getComputedStyle(el).borderLeftWidth);
    const say = (m) => bad.push(m);
    const cut = (v) => { const t = String(v).split(' ')[0], m = /calc\(100% - ([\d.]+)px\)/.exec(t); return t === '100%' ? 0 : m ? parseFloat(m[1]) : NaN; }; // what a background size takes off 100%
    const barEl = document.querySelector('.site-bar'), bar = barEl?.getBoundingClientRect();
    // an entry's page has the list beside it from 88 text sizes of page width (D260): the bar runs over both, and the list's text starts on the bar's
    const beside = document.querySelector('.site-list'), entry = !!sheet.querySelector(':scope > [data-section]'), rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize), wide = document.documentElement.getBoundingClientRect().width >= 88 * rootSize;
    const listed = !!beside && beside.getClientRects().length > 0, side = listed ? px('var(--layout-sidebar-width)') : 0;
    if (listed !== (entry && wide)) say(`the list of entries is ${listed ? '' : 'not '}drawn on ${entry ? 'an entry\'s' : 'another'} page ${wide ? 'over' : 'under'} 88 text sizes wide`);
    if (listed) { const lb = beside.getBoundingClientRect(), a = beside.querySelector('a [data-part="label"]'), rg = document.createRange(); rg.selectNodeContents(a); if (Math.abs(lb.right - box.left + parseFloat(getComputedStyle(document.querySelector('shell-app > main')).paddingLeft)) > TOL || Math.abs(rg.getBoundingClientRect().left - document.querySelector('.site-bar > a').getBoundingClientRect().left) > TOL) say(`the list runs to ${lb.right} beside a sheet from ${box.left}, its text from ${rg.getBoundingClientRect().left}: not the wordmark's edge`); }
    if (!bar || Math.abs(bar.left - (box.left - side)) > TOL || Math.abs(bar.right - box.right) > TOL) say(`the bar runs ${bar?.left}..${bar?.right}, the sheet ${box.left}..${box.right}`);
    else { const bcs = getComputedStyle(barEl); if (Math.abs(bar.left + parseFloat(bcs.paddingLeft) - (lines[0] + inset - side)) > TOL || Math.abs(bar.right - parseFloat(bcs.paddingRight) - (lines[cols] - inset)) > TOL) say(`the bar's items run ${bar.left + parseFloat(bcs.paddingLeft)}..${bar.right - parseFloat(bcs.paddingRight)}, not the first column line + ${inset} (${lines[0] + inset}) to the last column's end - ${inset} (${lines[cols] - inset})`); }
    // the page is the root's box: the window's width, or the width Settings sets on it (L-029), which the root's container queries read; x0 and x1 are its edges in the window
    const pageBox = document.documentElement.getBoundingClientRect(), x0 = pageBox.left, x1 = pageBox.right, vw = pageBox.width, win = document.documentElement.clientWidth;
    const left = px('var(--site-left)'), right = px('var(--site-right)');
    if (Math.abs(lines[0] + inset - (x0 + left)) > TOL || Math.abs(lines[cols] - inset - (x1 - right)) > TOL) say(`the sheet's text edges run ${lines[0] + inset}..${lines[cols] - inset}, the page padding gives ${x0 + left}..${x1 - right}`);
    { // the page's padding is the grid's two steps (tokens/page): the slot from 72 text sizes up, the gutter (floored at half a slot) below it, equal on every side of main and read live, and no tier multiplies it
      const mcs = getComputedStyle(document.querySelector('shell-app > main')), rootF = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const slot = px('var(--control-slot)'), compactWant = Math.max(px('var(--page-gutter)'), slot / 2), want = vw < 72 * rootF ? compactWant : slot, step = vw < 72 * rootF ? 'compact' : 'regular';
      const ins0 = px('var(--page-inset)'), pads = [parseFloat(mcs.paddingLeft) + ins0, parseFloat(mcs.paddingRight) + ins0, parseFloat(mcs.paddingTop)];
      if (pads.some((v) => Math.abs(v - want) > TOL)) say(`the page's padding (left, right, top) is ${pads.join(', ')}px, the ${step} step is ${want}px (the slot ${slot}px; the gutter ${px('var(--page-gutter)')}px)`);
      const hcs = getComputedStyle(document.querySelector('shell-app > header')); // one padding for the header and the main, the same properties: the bar and the sheet sit on one box model
      if (hcs.paddingInlineStart !== mcs.paddingInlineStart || hcs.paddingInlineEnd !== mcs.paddingInlineEnd || Math.abs(parseFloat(mcs.paddingInlineStart) + ins0 - want) > TOL) say(`the header's inline padding is ${hcs.paddingInlineStart} / ${hcs.paddingInlineEnd}, the main's ${mcs.paddingInlineStart} / ${mcs.paddingInlineEnd}, the ${step} step less the inset is ${want - ins0}px`);
      if (Math.abs(left - side - want) > TOL || Math.abs(right - want) > TOL) say(`--site-left and --site-right are ${left} and ${right}px, the ${step} step is ${want}px`);
      const bi = document.querySelector('.site-bar > a'), bv = document.querySelector('.site-bar > .site-version'), bn = document.querySelector('.site-bar > block-nav-menu');
      if (bi && Math.abs(bi.getBoundingClientRect().left - (x0 + want)) > TOL) say(`the bar's first item starts at ${bi.getBoundingClientRect().left}, the page padding is ${want}px from the page's edge at ${x0}: it does not share the sheet's text edge`);
      if (step === 'compact' && bi && bv && bn) { // the wordmark and the version share a line, the tabs are one line below, scrolled inside themselves, and the page scrolls sideways at no width
        const A = bi.getBoundingClientRect(), V = bv.getBoundingClientRect(), N = bn.getBoundingClientRect();
        if (Math.abs(A.top - V.top) > A.height / 2 || V.right > x1 - want + TOL) say(`the wordmark (${A.top}) and the version (${V.top}..${V.right}) are not on one line at the page's edge`);
        if (N.top < A.bottom - 1 || N.height > 2 * px('var(--control-height)')) say(`the tabs are not one line under the wordmark (top ${N.top}, height ${N.height})`);
        if (barEl.scrollWidth > barEl.clientWidth + 1 || document.documentElement.scrollWidth > win) say(`something other than the tab row scrolls sideways: the bar ${barEl.scrollWidth}/${barEl.clientWidth}, the page ${document.documentElement.scrollWidth}/${win}`);
        const cur = bn.querySelector('a[aria-current="page"]');
        if (cur) { const c = cur.getBoundingClientRect(); if (c.left < N.left - 1 || c.right > N.right + 1) say(`the current tab (${c.left}..${c.right}) is out of the tab row (${N.left}..${N.right})`); }
      }
      if (step === 'compact') { // a tier on the page's scope must not reach the edge
        document.body.classList.add('tier-content'); await frame();
        const t = getComputedStyle(document.querySelector('shell-app > main')), tw = Math.max(px('var(--page-gutter)'), px('var(--control-slot)') / 2);
        if (Math.abs(parseFloat(t.paddingLeft) + px('var(--page-inset)') - tw) > TOL) say(`under a content tier the compact padding is ${t.paddingLeft} + the inset, not ${tw}px: a tier multiplies the page's edge`);
        document.body.classList.remove('tier-content'); await frame();
      }
    }
    if (barEl) { const bcs = getComputedStyle(barEl), l = bar.left + parseFloat(bcs.backgroundPositionX), rr = l + bar.width - cut(bcs.backgroundSize); if (Math.abs(l - (lines[0] + inset - side)) > TOL || Math.abs(rr - (lines[cols] - inset)) > TOL) say(`the bar's rule runs ${l}..${rr}, not ${lines[0] + inset}..${lines[cols] - inset}`); }
    let n = 0, partsSeen = 0;
    const figmin = px('var(--layout-sidebar-width)');
    const name = (el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
    /** The first (or last) text of an element that is drawn, outside a template and a control: the range of its glyph run. */
    const textRect = (el, last = false) => {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let found = null;
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        if (!t.data.trim() || t.parentElement.closest('template, ui-button, button, ui-input, [hidden]')) continue;
        // a badge (a swatch, kit/patterns/badge) is a box like a control: its edge sits on the line and its label is padded inside it
        const badge = t.parentElement.closest('span.badge');
        const r = document.createRange(); if (badge) r.selectNode(badge); else r.selectNodeContents(t);
        const rs = (badge ? [badge.getBoundingClientRect()] : [...r.getClientRects()]).filter((x) => x.width > 0);
        if (!rs.length) continue;
        found = last ? rs[rs.length - 1] : rs[0];
        if (!last) break;
      }
      return found;
    };
    for (const el of sheet.querySelectorAll(':scope > [data-part="head"], :scope > [data-part="part"]')) {
      const r = el.getBoundingClientRect();
      const ecs = getComputedStyle(el);
      const label = el.querySelector(':scope > [data-part="label"]');
      const body = el.querySelector(':scope > [data-part="body"]');
      if (parseFloat(ecs.borderTopWidth) > 0) { const pcs = getComputedStyle(el, '::before'), l = r.left + parseFloat(pcs.left), rr = r.right - parseFloat(pcs.right), tl = (label ?? el.firstElementChild); const t0 = tl ? inner(tl) : lines[0] + inset; if (Math.abs(l - t0) > TOL || Math.abs(rr - (lines[cols] - inset)) > TOL) say(`the rule above a ${el.dataset.part} runs ${l}..${rr}, the first column's text starts at ${t0} and the last column's end less the inset is ${lines[cols] - inset}`); }
      if (Math.abs(r.left - box.left) > TOL || Math.abs(r.right - box.right) > TOL) say(`a ${el.dataset.part} (${label?.textContent.trim().slice(0, 20)}) runs ${r.left}..${r.right}, not the sheet's ${box.left}..${box.right}`);
      if (!label || !body) continue;
      const lr = label.getBoundingClientRect(), br = body.getBoundingClientRect();
      const stacked = br.top >= lr.bottom - 1; // folded: the label is above its body
      const b = stacked ? 0 : 2; // the body's first column line
      const bodyCols = cols - b;
      let seen = 0;
      const want = (what, got, line, side = 'text') => { seen++; if (Number.isNaN(got) || Math.abs(got - line) > TOL) say(`${what} has its ${side} at ${got}, expected ${line} (${side === 'right' ? 'a column end less' : 'a column line plus'} the inset ${inset}, or the figure's pad)`); };
      const lt = textRect(label);
      if (lt) want(`the label "${name(label)}" (${stacked ? 'folded' : 'beside'})`, lt.left, lines[0] + inset);
      // every table of the body: a column grid, or a scrolling box when the columns cannot hold
      for (const tb of body.querySelectorAll('table[data-grid]')) {
        if (tb.getClientRects().length === 0 || tb.closest('[data-specimen], [data-preview]')) continue; // an exhibit is a scope of its own, with a sheet of its own
        const id = tb.dataset.table, kr = tb.getBoundingClientRect();
        // under 44 text sizes a table of an entry is a list (D260): no heading, each cell the body's whole width with its text on the part's text edge, a named cell led by its column
        const listedRows = entry && vw < 44 * rootSize;
        if ((getComputedStyle(tb).display === 'block') !== listedRows) say(`the ${id} table's rows are ${listedRows ? 'not ' : ''}stacked at ${vw}px`);
        if (listedRows) {
          if (tb.tHead.getClientRects().length) say(`the stacked ${id} table draws its headings`);
          for (const c of tb.querySelectorAll(':scope > tbody > tr > :is(td, th)')) { if (!c.getClientRects().length) continue; const cr = c.getBoundingClientRect(), tr = textRect(c); if (Math.abs(cr.left - lines[b]) > TOL || Math.abs(cr.right - lines[cols]) > TOL) say(`a stacked cell "${name(c)}" of ${id} runs ${cr.left}..${cr.right}, not ${lines[b]}..${lines[cols]}`); const it = c.matches('[data-case]') && c.firstElementChild.getBoundingClientRect(); if (it && it.right > cr.right + TOL) say(`a stacked cell's element "${c.firstElementChild.getAttribute('aria-label')}" of ${id} ends at ${it.right}, past ${cr.right}`); if (tr && !c.dataset.label) want(`a stacked cell "${name(c)}" of ${id}`, tr.left, lines[b] + inset); }
          n++; seen++;
          continue;
        }
        const names = [...tb.querySelectorAll(':scope > thead > tr:first-child > th')].map((th) => th.textContent.trim());
        const H = heads[id], pair = twin[id];
        if (!H || !pair) { say(`a ${id} table the walk has no spans for`); continue; }
        const take = (which) => { const idx = names.map((c) => H.indexOf(c)), full = pair[which], o = idx.map((j) => full[j]); H.forEach((_, j) => { if (!idx.includes(j)) o[o.length - 1] += full[j]; }); return o; };
        let spans = take(stacked ? 1 : 0);
        const ths = [...tb.querySelectorAll(':scope > thead > tr:first-child > th')];
        // an index in block-index has a stage where its Name column's three columns hold a sidebar and the rest of the body holds a preview's width (9H), the block's clamp (L-036, L-037):
        // then the list is a column of names, its Name column alone on its three columns and every other column not drawn, and the stage is the rest of the body
        const bi = tb.closest('block-index'), listCols = spans[0];
        const staged = !!bi && listCols * colw >= px('var(--layout-sidebar-width)') && (bodyCols - listCols) * colw >= px('calc(9 * var(--control-height))');
        if (bi && bi.matches(':state(staged)') !== staged) say(`the ${id} index is ${bi.matches(':state(staged)') ? '' : 'not '}staged where its ${listCols} columns (${listCols * colw}px) and the body's other ${bodyCols - listCols} say it should ${staged ? '' : 'not '}be`);
        if (staged) {
          spans = spans.map((x, j) => (j === 0 ? x : 0));
          for (const row of tb.querySelectorAll(':scope > thead > tr, :scope > tbody > tr:not([hidden])')) for (const c of [...row.children].slice(1)) if (c.getClientRects().length) say(`a staged ${id} index draws "${name(c)}", a cell after the name`);
          const st = bi.querySelector(':scope > [data-part="stage"]')?.getBoundingClientRect();
          if (!st || Math.abs(st.left - lines[b + listCols]) > TOL || Math.abs(st.right - lines[cols]) > TOL) say(`the ${id} index's stage runs ${st?.left}..${st?.right}, not column lines ${b + listCols + 1}..${cols + 1} (${lines[b + listCols]}..${lines[cols]}): the rest of the body`);
        }
        const endCol = staged ? b + listCols : cols;
        ths.forEach((th, j) => { if (th.dataset.span !== String(take(0)[j]) || th.dataset.spanFolded !== String(take(1)[j])) say(`the ${id} table's "${th.textContent.trim()}" says span ${th.dataset.span} / folded ${th.dataset.spanFolded}, the spans are ${take(0)[j]} / ${take(1)[j]}`); });
        const need = parseFloat(getComputedStyle(tb).minWidth);
        const gridWidth = bodyCols * colw; // the box the body's columns give a table
        const isGrid = staged || gridWidth >= need - TOL;
        if (kr.right > lines[endCol] + TOL && isGrid) say(`the ${id} table ends at ${kr.right}, past column ${endCol} (${lines[endCol]})`);
        if (!isGrid) {
          if (Math.abs(kr.width - need) > TOL) say(`the ${id} table is ${kr.width}px wide where its columns cannot hold (the body's ${bodyCols} columns are ${gridWidth}px, its least is ${need}px): it should be ${need}px and scroll in its body`);
          if (!(body.scrollWidth > body.clientWidth + TOL)) say(`the ${id} table is ${kr.width}px in a body of ${gridWidth}px and its body does not scroll`);
          n++; seen++;
          continue;
        }
        if (Math.abs(kr.left - lines[b]) > TOL || Math.abs(kr.right - lines[endCol]) > TOL) say(`the ${id} table runs ${kr.left}..${kr.right}, not column line ${b + 1}..${endCol + 1} (${lines[b]}..${lines[endCol]})`);
        n++;
        for (const row of tb.querySelectorAll(':scope > thead > tr, :scope > tbody > tr')) {
          let c = 0;
          for (const cell of row.children) {
            const span = cell.colSpan || 1;
            const first = b + spans.slice(0, c).reduce((x, y) => x + y, 0), end = b + spans.slice(0, c + span).reduce((x, y) => x + y, 0);
            c += span;
            if (cell.getClientRects().length === 0) continue;
            const cr = cell.getBoundingClientRect();
            const at = `a cell "${name(cell)}" of ${id} (${names[Math.min(c - span, names.length - 1)]}, ${stacked ? 'folded' : 'beside'})`;
            if (Math.abs(cr.left - lines[first]) > TOL || Math.abs(cr.right - lines[end]) > TOL) say(`${at} runs ${cr.left}..${cr.right}, not column lines ${first + 1}..${end + 1} (${lines[first]}..${lines[end]})`);
            const endAligned = getComputedStyle(cell).textAlign === 'end' || getComputedStyle(cell).textAlign === 'right';
            // a compared element (site/pickers.mjs, `compare`) is a box like a control: it starts on the text edge and ends inside its column
            const it = cell.matches('[data-case]') && cell.firstElementChild.getBoundingClientRect();
            if (it) { want(`${at}, its element`, it.left, lines[first] + inset); if (it.right > lines[end] + TOL) say(`${at}: its element ends at ${it.right}, past its column's ${lines[end]}`); }
            const tr = textRect(cell, endAligned);
            if (!tr) continue;
            if (endAligned) want(at, tr.right, lines[end] - inset, 'right');
            else want(at, tr.left, lines[first] + inset);
          }
        }
      }
      // every row of specimens: whole columns, 3 + 3 + 4 of ten beside while a figure is at least the least width, else one a row; folded, one a row, all twelve (L-053, the user's word: "One specimen per row when folded")
      for (const sp of body.querySelectorAll('div.specimens')) {
        if (sp.closest('[data-specimen], [data-preview]')) continue;
        const figs = [...sp.children].filter((f) => f.matches('[data-part="specimen"]') && f.getClientRects().length);
        let rowTop = null, used = 0;
        figs.forEach((f, i) => {
          const fr = f.getBoundingClientRect(), cap = name(f.querySelector('figcaption, [data-part="caption"]') ?? f);
          if (rowTop === null || Math.abs(fr.top - rowTop) > 1) { rowTop = fr.top; used = 0; }
          const per = stacked ? 4 : (i % 3 === 2 ? 4 : 3);
          const whole = stacked || f.hasAttribute('data-wide') || f.hasAttribute('data-whole') || per * colw < figmin - 1;
          const take = whole ? bodyCols : per;
          const first = b + used; used += take;
          const at = `the specimen "${cap}" (${stacked ? 'folded' : 'beside'}, ${whole ? 'the whole line' : `${take} columns`})`;
          if (Math.abs(fr.left - lines[first]) > TOL || Math.abs(fr.right - lines[first + take]) > TOL) say(`${at} runs ${fr.left}..${fr.right}, not column lines ${first + 1}..${first + take + 1} (${lines[first]}..${lines[first + take]})`);
          else if (!onLine(fr.left) || !onLine(fr.right)) say(`${at} is not between two column lines`);
          const pad = Math.max(inset, 4); // the focus ring's reach, 2px outline and 2px offset, when the inset is under it (10px text)
          const c1 = f.querySelector('figcaption, [data-part="caption"]'), ct = c1 && textRect(c1);
          if (ct) want(`${at} caption`, ct.left, lines[first] + pad);
          const ex = f.querySelector('[data-specimen]'), e1 = ex && [...ex.children].find((x) => x.localName !== 'template' && x.getClientRects().length && !/^(fixed|absolute)$/.test(getComputedStyle(x).position));
          if (e1) want(`${at} exhibit`, e1.getBoundingClientRect().left, lines[first] + pad);
          n++;
        });
      }
      // every pair (Do not, Do): the two halves of the body side by side while each is a sidebar wide, else one under the other; the second half on a column line
      for (const pair of body.querySelectorAll('[data-part="pair"]')) {
        if (pair.closest('[data-specimen], [data-preview]') || pair.getClientRects().length === 0) continue;
        const [one, two] = pair.querySelectorAll(':scope > [data-part="side"]'), r1 = one.getBoundingClientRect(), r2 = two.getBoundingClientRect();
        const together = Math.abs(r1.top - r2.top) < 1, wantTogether = (bodyCols * colw) / 2 >= figmin - TOL;
        if (together !== wantTogether) say(`a pair is ${together ? 'side by side' : 'one under the other'} in a body of ${bodyCols * colw}px where a half is ${(bodyCols * colw) / 2}px and the least is ${figmin}px (${stacked ? 'folded' : 'beside'})`);
        const half = lines[b + bodyCols / 2];
        if (Math.abs(r1.left - lines[b]) > TOL || Math.abs(r1.right - (together ? half : lines[cols])) > TOL) say(`the first half of a pair runs ${r1.left}..${r1.right}, not ${lines[b]}..${together ? half : lines[cols]} (${stacked ? 'folded' : 'beside'})`);
        if (together && (Math.abs(r2.left - half) > TOL || Math.abs(r2.right - lines[cols]) > TOL)) say(`the second half of a pair runs ${r2.left}..${r2.right}, not ${half}..${lines[cols]} (${stacked ? 'folded' : 'beside'})`);
        if (!together && Math.abs(r2.left - lines[b]) > TOL) say(`the second half of a pair starts at ${r2.left}, not column line ${b + 1} (${lines[b]})`);
        n++; seen++;
      }
      // every other text-bearing block of the part's body: a paragraph, a list item, a line of code, the kicker
      const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      const blocks = new Map();
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (!t.data.trim()) continue;
        const pe = t.parentElement;
        if (pe.closest('table, template, [data-specimen], figure, ui-field, ui-button, button, ui-input, ui-tab, svg, [hidden], [popover]')) continue;
        let blk = pe;
        while (blk !== body && /^(inline|contents)/.test(getComputedStyle(blk).display)) blk = blk.parentElement;
        if (!blocks.has(blk)) blocks.set(blk, t);
      }
      for (const [blk, t] of blocks) {
        const rg = document.createRange(); rg.selectNodeContents(t);
        const rs = [...rg.getClientRects()].filter((x) => x.width > 0);
        if (!rs.length) continue;
        if (getComputedStyle(blk).textAlign === 'center') continue;
        const side = blk.closest('[data-part="side"]'), sideLeft = side ? side.getBoundingClientRect().left + parseFloat(getComputedStyle(side).paddingLeft) : lines[b] + inset; // a pair's second half starts on its own column line
        want(`${blk.localName}${blk.dataset.part ? `[${blk.dataset.part}]` : ''} "${name(blk)}" (${stacked ? 'folded' : 'beside'})`, rs[0].left, sideLeft + (blk.matches('.site-fold > [data-part="summary"]') ? px('var(--control-slot)') : 0)); // a fold's caret stands on the text edge, its words one slot on
      }
      // a control the body holds (a field, the index's search): its box starts at the column line + the inset; its own text is its component's (a field's label pads to the control's text edge)
      for (const c of body.querySelectorAll('ui-field, ui-input[data-part="search"]')) { if (c.parentElement.closest('ui-field, ui-input') || c.closest('table, template, [data-specimen], figure, [hidden]') || c.getClientRects().length === 0) continue;
        // a pick (site.css, .site-picks) stands on a column of its row: a quarter of the body, half of it on a phone
        if (c.parentElement.matches('.site-picks')) { const per = vw < 44 * rootSize ? 2 : stacked ? 4 : 5, i = [...c.parentElement.children].indexOf(c) % per, cr = c.getBoundingClientRect(), w = bodyCols * colw / per; want(`the pick "${c.getAttribute('label')}" (${stacked ? 'folded' : 'beside'}) box`, cr.left, lines[b] + i * w + inset); want(`the pick "${c.getAttribute('label')}" (${stacked ? 'folded' : 'beside'}) box`, cr.right, lines[b] + (i + 1) * w - inset, 'right'); continue; }
        want(`${c.localName} "${c.getAttribute('label') ?? c.getAttribute('aria-label') ?? ''}" (${stacked ? 'folded' : 'beside'}) box`, c.getBoundingClientRect().left, lines[b] + inset); }
      n += blocks.size;
      if (seen === 0) say(`the ${el.dataset.part} "${label.textContent.trim().slice(0, 20)}" measured nothing`);
      partsSeen++;
      n += lt ? 1 : 0;
    }
    if (partsSeen === 0) say('no part of the sheet was measured');
    out.push({ path, bad, n, parts: partsSeen });
  }
  return out;
};

/** Specimens fit their rows (docs/loops/site-faults, item 1): in the page, per route, every specimen's content is inside its figure; one wider than its span is alone on a row (the whole body); and a row of specimens draws one rule, from the first figure's start to the last figure's end (item 3).
 *  Returns `{ path, bad, tight }`: `bad` the sentences that are wrong, `tight` the specimens wider than even the whole line, which overflow into the part's scroll box, or which hold a scroller of their own. */
export const fitWalk = async ({ paths }) => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = [];
  for (const path of paths) {
    if (location.hash !== `#${path}`) await new Promise((r) => { addEventListener('hashchange', r, { once: true }); location.hash = `#${path}`; }); // the router's task first (L-403)
    await frame();
    await Promise.all([...document.querySelectorAll('#page *')].map((e) => e.settled));
    await frame(); await frame();
    const bad = [], tight = [];
    const sheet = document.querySelector('#page article.sheet');
    if (!sheet) { out.push({ path, bad: ['no sheet'], tight }); continue; }
    for (const box of sheet.querySelectorAll('div.specimens')) {
      const figs = [...box.querySelectorAll(':scope > figure[data-part="specimen"]')];
      const br = box.getBoundingClientRect();
      const rows = [];
      for (const f of figs) { const t = f.getBoundingClientRect().top; const row = rows.at(-1); if (row && Math.abs(row[0].getBoundingClientRect().top - t) < 1) row.push(f); else rows.push([f]); }
      for (const f of figs) {
        const cap = f.querySelector('figcaption')?.textContent ?? '';
        const ex = [...f.children].find((c) => c.localName !== 'figcaption');
        if (!ex) continue;
        // wider than its room: it overflows, or an element inside it that scrolls or clips holds more than it shows (a tab list)
        const inner = [ex, ...ex.querySelectorAll('*')].map((d) => { if (d === ex) return d.scrollWidth - d.clientWidth; const cs = getComputedStyle(d); return cs.overflowX !== 'visible' && d.clientWidth > 2 && cs.scrollSnapType === 'none' && cs.textOverflow !== 'ellipsis' ? d.scrollWidth - d.clientWidth : 0; });
        const over = Math.max(...inner);
        if (inner[0] > 1 && getComputedStyle(ex).overflowX === 'visible') bad.push(`the specimen "${cap}" is ${inner[0]}px wider than its line, so its part scrolls sideways`);
        const alone = rows.find((r) => r.includes(f)).length === 1 && f.getBoundingClientRect().width >= br.width - 1;
        if (over > 1) { if (alone) tight.push(`${cap} (${over}px more than it shows)`); else bad.push(`the specimen "${cap}" is wider than its span (${over}px more than it shows) and is not alone on a row of the whole line`); }
        if (f.scrollWidth > f.clientWidth + 1 && getComputedStyle(f).overflowX !== 'visible') bad.push(`the specimen "${cap}" scrolls or clips its box`);
      }
      rows.forEach((row, i) => {
        const last = row.at(-1).getBoundingClientRect(), first = row[0].getBoundingClientRect();
        const joined = row.slice(0, -1).every((f) => f.hasAttribute('data-joined')) && !row.at(-1).hasAttribute('data-joined');
        if (!joined) bad.push(`a row of ${row.length} specimens is not marked joined: data-joined is on every figure but the last`);
        if (row.length > 1) for (let k = 0; k < row.length - 1; k++) {
          const a = row[k].getBoundingClientRect(), b = row[k + 1].getBoundingClientRect();
          if (Math.abs(a.right - b.left) > 1 / 16) bad.push(`the figures "${row[k].querySelector('figcaption')?.textContent}" and "${row[k + 1].querySelector('figcaption')?.textContent}" do not touch: ${a.right} and ${b.left}, so the row's rule is broken`);
          const rr = parseFloat(getComputedStyle(row[k], '::before').right);
          if (rr !== 0) bad.push(`the rule of "${row[k].querySelector('figcaption')?.textContent}" ends ${rr}px past its figure, and the figures touch`);
        }
        const lastRule = parseFloat(getComputedStyle(row.at(-1), '::before').right), firstRule = parseFloat(getComputedStyle(row[0], '::before').left), ins = (() => { const e = document.createElement('i'); e.style.cssText = 'position:absolute;margin-left:var(--page-inset)'; (row[0].closest('[data-specimen]') ? row[0] : document.querySelector('#page article.sheet')).append(e); const n = parseFloat(getComputedStyle(e).marginLeft); e.remove(); return n; })();
        if (Math.abs(lastRule - ins) > 1 / 16) bad.push(`the last figure of a row draws its rule ${lastRule}px short of its end, one inset is ${ins}px`);
        if (Math.abs(firstRule - ins) > 1 / 16) bad.push(`the first figure of a row draws its rule from ${firstRule}px, one inset is ${ins}px`);
        if ((i === 0) !== (getComputedStyle(row[0], '::before').display === 'none')) bad.push(i === 0 ? 'the first row of specimens draws a rule under the rule above it' : `row ${i + 1} of specimens draws no rule`);
        if (Math.abs(first.left - br.left) > 1 / 16 || last.right > br.right + 1 / 16) bad.push(`a row runs ${first.left}..${last.right}, the box ${br.left}..${br.right}`);
      });
    }
    out.push({ path, bad, tight });
  }
  return out;
};

/** The bar and the head at one width (L-010, L-053), in the page: for each route the bar's tabs are a row of the bar where its parts fit side by side (their natural widths and gaps against the bar's own width: `fits`),
 *  and where they do not, one menu button (block-nav-menu's disclosure item, "Menu") stands for them and its panel holds the six, drawn inside the viewport when it opens: no tab wraps onto a line of its own.
 *  The bar is one line while what it draws fits; nothing is clipped and nothing scrolls. Settings is an icon button, a gear, one control tall, named "Settings". The wordmark's first letter, the head's first letter and the first part's
 *  first text share the page's left text edge, the version's last character is on the right one, and the current tab's underline sits on the bar's rule. Returns `{ path, bad }` for each route. */
export const barWalk = async ({ paths, tabCount }) => {
  const TOL = 1 / 16;
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = [];
  const text = (el, last = false) => { // the glyph run of the first (or last) text of an element
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let found = null;
    for (let t = w.nextNode(); t; t = w.nextNode()) { if (!t.data.trim() || t.parentElement.closest('template, [hidden]')) continue; const r = document.createRange(); r.selectNodeContents(t); const rs = [...r.getClientRects()].filter((x) => x.width > 0); if (!rs.length) continue; found = last ? rs[rs.length - 1] : rs[0]; if (!last) break; }
    return found;
  };
  const drawn = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  for (const path of paths) {
    if (location.hash !== `#${path}`) await new Promise((r) => { addEventListener('hashchange', r, { once: true }); location.hash = `#${path}`; }); // the router's task first (L-403)
    await frame(); await Promise.all([...document.querySelectorAll('#page *')].map((e) => e.settled)); await frame(); await frame();
    const bad = [], say = (m) => bad.push(m);
    const pageBox = document.documentElement.getBoundingClientRect(), x0 = pageBox.left, vw = pageBox.right, win = document.documentElement.clientWidth; // the page's edges: the window's, or the width Settings sets (L-029)
    const bar = document.querySelector('.site-bar'), mark = bar?.querySelector(':scope > a'), nav = bar?.querySelector('block-nav-menu'), end = bar?.querySelector('.site-end'), ver = bar?.querySelector('.site-version');
    const ul = nav?.querySelector(':scope > ul'), menuLi = ul?.querySelector(':scope > li[data-site="menu"]'), menu = menuLi?.querySelector('ui-disclosure'), summary = menu?.querySelector(':scope > [data-part="summary"]'), panel = menu?.querySelector(':scope > [data-part="panel"]');
    const tabs = ul ? [...ul.querySelectorAll(':scope > li:not([data-site="menu"]) > a[href]')] : [], inMenu = panel ? [...panel.querySelectorAll(':scope > li > a[href]')] : [];
    if (!bar || !mark || !nav || !ver || !ul) { out.push({ path, bad: ['the bar, its wordmark, tabs or version is missing'] }); continue; }
    if (!menu || !summary || !panel) { out.push({ path, bad: ['the bar has no menu button (li[data-site="menu"] > ui-disclosure with a summary and a panel) to fold its tabs behind'] }); continue; }
    const one = (a, b) => Math.abs(a - b) <= TOL;
    const box = (e) => e.getBoundingClientRect();
    if (tabs.length !== tabCount || inMenu.length !== tabCount) say(`the bar holds ${tabs.length} tabs and its menu ${inMenu.length}, not ${tabCount} each`);
    if (bar.scrollWidth > bar.clientWidth + 1 || nav.scrollWidth > nav.clientWidth + 1 || document.documentElement.scrollWidth > win) say(`something scrolls sideways: the bar ${bar.scrollWidth}/${bar.clientWidth}, the tabs ${nav.scrollWidth}/${nav.clientWidth}, the page ${document.documentElement.scrollWidth}/${win}`);
    if (['auto', 'scroll'].includes(getComputedStyle(nav).overflowX)) say('the tab list is a scroller');
    // fits: the natural widths of the wordmark, the six tabs in a row and the end group, and the gaps between them, against the bar's content width, measured with the tabs drawn in the row (the fold taken off for the measure and put back)
    const cs = getComputedStyle(bar), avail = bar.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), gap = parseFloat(cs.columnGap) || 0;
    const folded = bar.hasAttribute('data-fold');
    const natural = (() => { bar.removeAttribute('data-fold'); const was = ul.style.flexWrap; ul.style.flexWrap = 'nowrap'; nav.style.flex = '0 0 auto'; const w = tabs.reduce((sum, t) => sum + box(t.parentElement).width, 0) + (tabs.length - 1) * (parseFloat(getComputedStyle(ul).columnGap) || 0); nav.style.flex = ''; ul.style.flexWrap = was; if (folded) bar.setAttribute('data-fold', ''); return w; })();
    const need = box(mark).width + natural + (end ? box(end).width : box(ver).width) + 2 * gap, fits = need <= avail + 0.5;
    if (fits) {
      if (tabs.some((t) => !drawn(t)) || drawn(summary)) say(`the parts fit (${Math.round(need)}px of ${Math.round(avail)}px) and the tabs are not the bar's row: ${tabs.filter(drawn).length} drawn, the menu button ${drawn(summary) ? 'drawn' : 'not drawn'}`);
      for (const t of tabs) { const r = box(t); if (!(r.width > 0) || r.left < x0 - TOL || r.right > vw + TOL) say(`the tab "${t.textContent.trim()}" is at ${r.left}..${r.right} in a page of ${x0}..${vw}px`); }
    } else {
      if (tabs.some(drawn) || !drawn(summary)) say(`the parts need ${Math.round(need)}px of ${Math.round(avail)}px and the tabs are not folded behind one menu button: ${tabs.filter(drawn).length} tabs drawn in the bar, the menu button ${drawn(summary) ? 'drawn' : 'not drawn'}`);
      if (summary.localName !== 'button' || summary.textContent.trim() !== 'Menu' || summary.getAttribute('aria-expanded') !== 'false') say(`the menu button is a ${summary.localName} "${summary.textContent.trim()}", aria-expanded ${summary.getAttribute('aria-expanded')}: expected a native button "Menu", closed`);
      else {
        summary.click(); await frame(); await frame();
        const pr = box(panel);
        if (summary.getAttribute('aria-expanded') !== 'true' || !drawn(panel)) say('a press on the menu button does not open its panel');
        else {
          if (pr.left < x0 - TOL || pr.right > vw + TOL || pr.top < box(summary).bottom - TOL) say(`the open menu runs ${pr.left}..${pr.right} x ${pr.top}..${pr.bottom}: not under its button inside the page ${x0}..${vw}`);
          for (const t of inMenu) { const r = box(t); if (!drawn(t) || r.left < pr.left - TOL || r.right > pr.right + TOL) say(`in the open menu the tab "${t.textContent.trim()}" is at ${r.left}..${r.right}, its panel ${pr.left}..${pr.right}`); }
          const tops = inMenu.map((t) => box(t).top); if (tops.some((y, i) => i && y < tops[i - 1] + 1)) say('the open menu\'s tabs are not one under another');
        }
        summary.click(); await frame(); await frame();
        if (drawn(panel)) say('a second press on the menu button does not close its panel');
      }
    }
    // one line: everything the bar draws is centred on one row, as long as the wordmark, what stands for the tabs and the end group fit side by side
    const shown = [mark, ...(fits ? tabs : [summary]), end ?? ver], drawnNeed = fits ? need : box(mark).width + box(menuLi).width + box(end ?? ver).width + 2 * gap;
    const tops = shown.map((e) => box(e).top + box(e).height / 2), lines = Math.max(...tops) - Math.min(...tops) > box(mark).height / 2 ? 2 : 1;
    if (drawnNeed <= avail + 0.5 && lines !== 1) say(`what the bar draws fits on one line (${Math.round(drawnNeed)}px of ${Math.round(avail)}px) and it takes two`);
    // Settings: an icon button, a gear, one control tall, named "Settings", with no text
    const settings = bar.querySelector('#site-bar-settings'), probe = document.createElement('i'); probe.style.cssText = 'position:absolute;display:block;height:var(--control-height)'; bar.append(probe); const ch = box(probe).height; probe.remove();
    if (!settings || settings.getAttribute('aria-label') !== 'Settings' || settings.textContent.trim() || !settings.querySelector('ui-icon[name="gear"]') || !one(box(settings).height, ch)) say(`Settings is not an icon button with a gear, named Settings, one control tall: label "${settings?.getAttribute('aria-label')}", text "${settings?.textContent.trim()}", ${settings?.querySelector('ui-icon[name="gear"]') ? 'a gear' : 'no gear'}, ${settings ? box(settings).height : 0}px of ${ch}px`);
    // edges: the wordmark's first letter, the head's, the first part's: one left text edge; the version's last character and the bar's rule: one right edge
    const sheet = document.querySelector('#page article.sheet'), h1 = sheet?.querySelector('h1'), first = sheet?.querySelector(':scope > section[data-part="part"]');
    const m = text(mark), h = h1 && text(h1), f = first && text(first.querySelector(':scope > [data-part="label"]') ?? first);
    const beside = document.querySelector('.site-list'), entries = beside && drawn(beside) ? text(beside) : null, side = entries ? parseFloat(getComputedStyle(document.querySelector('shell-app')).gridTemplateColumns) : 0; // the list beside an entry's page (D260) stands on the edge, the sheet one sidebar on
    if (m && entries && !one(m.left, entries.left)) say(`the wordmark's first letter is at ${m.left}, the list's at ${entries.left}`);
    if (m && h && !one(m.left + side, h.left)) say(`the wordmark's first letter is at ${m.left}, the head's at ${h.left}`);
    if (m && f && !one(m.left + side, f.left)) say(`the wordmark's first letter is at ${m.left}, the first part's text at ${f.left}`);
    const rr = box(bar).right - parseFloat(cs.paddingRight), v = text(ver, true);
    if (v && !one(v.right, rr)) say(`the version's last character is at ${v.right}, the bar's right text edge at ${rr}`);
    // the current tab in the bar's row: weight 600, an ink underline that is not a text decoration, its bottom on the rule's top
    const cur = fits ? tabs.find((t) => t.getAttribute('aria-current') === 'page') : null;
    if (cur) {
      const c = getComputedStyle(cur), r = box(cur), ruleTop = box(bar).bottom - parseFloat(cs.paddingBottom);
      if (c.fontWeight !== '600') say(`the current tab's weight is ${c.fontWeight}, not 600`);
      if (c.textDecorationLine !== 'none' || c.boxShadow === 'none') say(`the current tab is underlined by ${c.textDecorationLine !== 'none' ? 'a text decoration' : 'nothing'}: it needs an inset shadow of its own`);
      if (Math.abs(r.bottom - ruleTop) > 1) say(`the current tab ends at ${r.bottom}, the bar's rule begins at ${ruleTop}`);
    }
    { // aria-current follows the route, in the row and in the menu: a tab for a layer or a page under it (the shells under Blocks), the wordmark on Home
      const seg = path === '/' ? null : ({ shells: 'blocks' }[path.split('/')[1]] ?? path.split('/')[1]);
      for (const [where, list] of [['row', tabs], ['menu', inMenu]]) {
        const marked = list.filter((t) => t.getAttribute('aria-current') === 'page').map((t) => t.getAttribute('href'));
        if (JSON.stringify(marked) !== JSON.stringify(seg ? [`#/${seg}`] : [])) say(`the tabs of the ${where} marked current are ${JSON.stringify(marked)}, expected ${seg ? `#/${seg}` : 'none'}`);
      }
      if ((mark.getAttribute('aria-current') === 'page') !== (path === '/')) say(`the wordmark's aria-current is ${mark.getAttribute('aria-current')} on ${path}`);
    }
    if (nav.getAttribute('aria-label') !== 'Site' || nav.querySelectorAll('a[href][tabindex]').length) say('the tabs are not a nav named "Site" with one tab stop each');
    if (getComputedStyle(mark).textDecorationLine !== 'none') say('the wordmark is underlined');
    if (tabs.some((t) => getComputedStyle(t.parentElement).borderLeftWidth !== '0px')) say('a hairline stands between the tabs');
    out.push({ path, bad, fits, lines });
  }
  return out;
};

export const COLOUR_IN = String.raw`\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)`;
export const firstColour = (v, source = COLOUR_IN) => (String(v).match(new RegExp(source)) ?? [])[0] ?? null;
/** The reader's cases: computed values seen in Chromium, Firefox and WebKit, each with the colour it must read. Before L-041 the reader took rgb() alone and read null for the OKLCH rows. */
export const COLOUR_CASES = [
  ['rgb(220, 221, 230)', 'rgb(220, 221, 230)'],
  ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)'],
  ['linear-gradient(rgb(1, 2, 3), rgb(1, 2, 3))', 'rgb(1, 2, 3)'],
  ['oklch(0.6895 0.0165 277.68)', 'oklch(0.6895 0.0165 277.68)'],
  ['linear-gradient(oklch(0.6895 0.0165 277.68), oklch(0.6895 0.0165 277.68))', 'oklch(0.6895 0.0165 277.68)'],
  ['linear-gradient(to top, oklch(0.6895 0.0165 277.679993) 1px, rgba(0, 0, 0, 0) 1px)', 'oklch(0.6895 0.0165 277.679993)'],
  ['linear-gradient(color(srgb 1 0.8926 0.8887 / 0.5), transparent)', 'color(srgb 1 0.8926 0.8887 / 0.5)'],
  ['oklch(0.9 0.01 270 / 0.5)', 'oklch(0.9 0.01 270 / 0.5)'],
  ['none', null],
];

/** The text roles and the rule weights (docs/loops/site-faults, items 6 and 7; the sheet pattern's manifest states both), read as computed in the page, per route: a head is muted, a name ink, prose muted, a dash faint, a label and a caption quiet, a count faint; a part's rule is the edge role, the rule under a head the line role, a row's the track role, three different colours;
 *  no rule under a table's last row; no two horizontal rules closer than one row; where the label sits beside the body (extent) a part's rule runs the sheet's whole width and a row's rule only its table's. Returns, per route, the sentences that are wrong and the classes it saw. */
export const hierarchyWalk = async ({ paths, extent, colour }) => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = [];
  for (const path of paths) {
    if (location.hash !== `#${path}`) await new Promise((r) => { addEventListener('hashchange', r, { once: true }); location.hash = `#${path}`; }); // the router's task first (L-403)
    await frame();
    await Promise.all([...document.querySelectorAll('#page *')].map((e) => e.settled));
    await frame();
    const bad = [], seen = [];
    const sheet = document.querySelector('#page article.sheet');
    if (!sheet) { out.push({ path, bad: ['no sheet'], seen }); continue; }
    const box = sheet.getBoundingClientRect();
    const tok = (name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; sheet.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    const px = (v) => { const e = document.createElement('i'); e.style.cssText = `position:absolute;margin-left:${v}`; sheet.append(e); const n = parseFloat(getComputedStyle(e).marginLeft); e.remove(); return n; };
    const cut = (v) => { const t = String(v).split(' ')[0], m = /calc\(100% - ([\d.]+)px\)/.exec(t); return t === '100%' ? 0 : m ? parseFloat(m[1]) : NaN; }; // what a background size takes off 100%
    const rgb = (v) => (String(v).match(new RegExp(colour)) ?? [])[0] ?? null; // firstColour, which the walk cannot import: COLOUR_IN is passed in
    const say = (m) => bad.push(m);
    const classes = [
      ['a table head', 'table.index thead th', '--color-muted'], ['a row name', 'table.index tbody td > code', '--color-ink'], ['prose in a cell', 'table.index tbody td > [data-part="text"]', '--color-ink'],
      ['a part label', 'article.sheet > section[data-part="part"] > [data-part="label"]', '--color-muted'],
      ['a specimen caption', 'figure[data-part="specimen"] > figcaption', '--color-muted'], ['a paragraph of a body', 'section[data-part="part"] > [data-part="body"] > p', '--color-ink'],
      // L-053: a link in the content is the accent's text step (step 11, as the demo's links), underlined, the user's "Links in the accent colour"; a link's code takes it too
      ['a link in a part', 'section[data-part="part"] a:any-link:not([data-specimen] *)', '--color-accent-11'],
    ];
    for (const [what, sel, role] of classes) {
      const el = sheet.querySelector(sel);
      if (!el) continue;
      seen.push(what);
      const got = getComputedStyle(el).color, want = tok(role);
      if (got !== want) say(`${what} (${sel}) is ${got}, ${role} is ${want}`);
    }
    { const a = sheet.querySelector('section[data-part="part"] a:any-link:not([data-specimen] *)'); if (a && getComputedStyle(a).textDecorationLine !== 'underline') say(`a link in a part is not underlined: ${getComputedStyle(a).textDecorationLine}`); }
    // not the bar's: the wordmark is strong, a tab that is not the current one muted (L-053)
    { const mk = document.querySelector('.site-bar > a'), tab = document.querySelector('.site-bar block-nav-menu > ul > li > a[href]:not([aria-current])'); if (mk && getComputedStyle(mk).color !== tok('--color-strong')) say(`the wordmark is ${getComputedStyle(mk).color}, not the strong role`); if (tab && getComputedStyle(tab).color !== tok('--color-muted')) say(`a bar tab is ${getComputedStyle(tab).color}, not the muted role`); }
    const parts = [...sheet.querySelectorAll(':scope > section[data-part="part"]')];
    const tables = [...sheet.querySelectorAll('table.index[data-grid]')].filter((t) => !t.closest('template'));
    const edge = tok('--color-edge'), line = tok('--color-line'), track = tok('--color-track');
    if (new Set([edge, line, track]).size !== 3) say('the edge, line and track roles are not three colours');
    if (parts[1]) {
      const pcs = getComputedStyle(parts[1], '::before');
      if (pcs.borderTopColor !== edge || parseFloat(pcs.borderTopWidth) <= 0) say(`a part's rule is ${pcs.borderTopColor} ${pcs.borderTopWidth}, the edge role is ${edge}`);
      const r = parts[1].getBoundingClientRect(), ins = px('var(--page-inset)'), ruleL = r.left + parseFloat(pcs.left), ruleR = r.right - parseFloat(pcs.right);
      if (extent && (Math.abs(ruleL - (box.left + ins)) > 1 / 16 || Math.abs(ruleR - (box.right - ins)) > 1 / 16)) say(`a part's rule runs ${ruleL}..${ruleR}, not from the first column line + the inset to the last column's end - the inset (${box.left + ins}..${box.right - ins})`);
    }
    const ys = [];
    parts.slice(1).forEach((p) => ys.push(['a part rule', p.getBoundingClientRect().top]));
    for (const t of tables) {
      const th = t.querySelector('thead th'), rows = [...t.tBodies].flatMap((b) => [...b.rows]);
      if (th && rgb(getComputedStyle(th).backgroundImage) !== edge) say(`${t.dataset.table}: the rule under the head is ${rgb(getComputedStyle(th).backgroundImage)}, the edge role is ${edge}`);
      const td = rows.find((r) => !r.dataset.value)?.querySelector('td'), lead = rows.find((r) => r.dataset.value)?.querySelector('td'); // a compared value's words and its elements are one row: the rule is under the second line only
      if (lead && rgb(getComputedStyle(lead).backgroundImage)) say(`${t.dataset.table}: a rule parts what a value is for from its elements`);
      if (td && rows.length > 1 && rgb(getComputedStyle(td).backgroundImage) !== line) say(`${t.dataset.table}: a row's rule is ${rgb(getComputedStyle(td).backgroundImage)}, the line role is ${line}`);
      const lastCell = rows.at(-1)?.querySelector('td, th');
      if (lastCell && getComputedStyle(lastCell).backgroundImage !== 'none') say(`${t.dataset.table}: the last row draws a rule`);
      if (th) ys.push(['a head rule', th.getBoundingClientRect().bottom]);
      rows.slice(0, -1).forEach((r) => { if (r.getClientRects().length) ys.push(['a row rule', r.getBoundingClientRect().bottom]); });
      if (extent) {
        const tr = t.getBoundingClientRect(), left = tr.left;
        if (!(left > box.left + 1 / 16) || tr.right - left >= box.width - 1 / 16) say(`${t.dataset.table}: a row's rule runs ${left}..${tr.right}, as wide as the sheet ${box.left}..${box.right}`);
        const rcells = [...(rows[0]?.querySelectorAll('td, th') ?? [])];
        rcells.forEach((c, k) => { const cw = c.getBoundingClientRect().width, got = cw - cut(getComputedStyle(c).backgroundSize), want = cw - (k === 0 ? px('var(--page-inset)') : 0) - (k === rcells.length - 1 ? px('var(--page-inset)') : 0); if (Math.abs(got - want) > 1 / 16) say(`${t.dataset.table}: the rule under a cell of "${c.textContent.trim().slice(0, 20)}" is ${got}px wide, it should be ${want}px (the cell's ${cw}px, less one inset at the table's outer ends): the row's rule is broken or crosses an outer inset`); });
      }
    }
    for (const c of sheet.querySelectorAll('section.story[data-ruled] > pre[data-part="code"]')) { const r = c.getBoundingClientRect(), cs = getComputedStyle(c); if (parseFloat(cs.borderTopWidth) > 0) ys.push(['a code rule', r.top]); if (parseFloat(cs.borderBottomWidth) > 0) ys.push(['a code rule', r.bottom]); }
    for (const f of sheet.querySelectorAll('figure[data-part="specimen"]')) if (getComputedStyle(f, '::before').display !== 'none') ys.push(['a specimen rule', f.getBoundingClientRect().top]);
    const row = px('var(--control-height)');
    const sorted = ys.sort((a, b) => a[1] - b[1]);
    for (let i = 1; i < sorted.length; i++) { const d = sorted[i][1] - sorted[i - 1][1]; if (d > 0.5 && d < row - 1) say(`${sorted[i - 1][0]} and ${sorted[i][0]} are ${d.toFixed(1)}px apart, closer than a row (${row}px) at y ${sorted[i][1].toFixed(0)}`); }
    out.push({ path, bad, seen });
  }
  return out;
};

/**
 * A material never moves a box (L-062, D80): a page function that reads every element's box with no data-material on the root, then under each material of `materials`, and lists every
 * element whose box moved by more than 0.01px. `open` names popovers to open first (a floating surface inside a lifted one: a backdrop filter makes its element a containing block),
 * `extra` is CSS added for the walk (a fixture). Animations are paused at their start, so a turning ring reads the same box each time. The root's own data-material is put back.
 */
export const materialWalk = () => async ({ materials, open = [], extra = '' }) => {
  const root = document.documentElement, was = root.getAttribute('data-material');
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const style = document.createElement('style'); style.textContent = extra; document.head.append(style);
  const opened = [];
  for (const sel of open) { const el = document.querySelector(sel); try { el.showPopover(); opened.push(el); } catch { /* not a popover, or already open */ } }
  root.removeAttribute('data-material');
  const els = [...document.body.querySelectorAll('*')];
  const label = (e) => `${e.localName}${e.id ? `#${e.id}` : ''}${typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}${e.dataset?.part ? `[data-part=${e.dataset.part}]` : ''}`;
  const read = async () => { await frame(); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 0; } catch { /* finished */ } } return els.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }); };
  const base = await read();
  const moved = [];
  for (const m of materials) {
    root.setAttribute('data-material', m);
    const got = await read();
    got.forEach((b, i) => { if (b.some((v, k) => Math.abs(v - base[i][k]) > 0.01)) moved.push(`${m}: ${label(els[i])} [${base[i].join(', ')}] to [${b.join(', ')}]`); });
  }
  if (was === null) root.removeAttribute('data-material'); else root.setAttribute('data-material', was);
  for (const el of opened) { try { el.hidePopover(); } catch { /* closed already */ } }
  style.remove();
  for (const a of document.getAnimations()) { try { a.play(); } catch { /* gone */ } }
  return { elements: els.length, opened: opened.length, count: moved.length, moved: moved.slice(0, 6) };
};
/** The fixture the walk must catch: a rule that pads a button only under Outline. */
export const MATERIAL_WALK_FIXTURE = '@scope ([data-material="outline"]) to ([data-material]) { ui-button { padding-inline-start: 9px; } }';

/** How many of the site's walks and wiring shards run at once in one engine (the engines run at once too). */
/** What a failed line's page says about its mouse, after the first problem: how many moves were read back, sent again and never landed. @param {{ mouse?: { moves: number, resent: number, lost: string[] } }} o */
const mouseNote = (o) => (o.mouse?.moves ? ` [the mouse, read back after each move: ${o.mouse.moves} moves, ${o.mouse.resent} sent again, ${o.mouse.lost.length} never landed${o.mouse.lost.length ? ` (first: ${o.mouse.lost[0]})` : ''}]` : '');
export const SITE_PARALLEL = 6;
/** How long one click may take, in ms. An input, not a speed the site is held to: it only ends a click that never lands. With three engines at once on four cores a Firefox click took up to 6.3s and always landed
 * (measured 2026-12-31, issue 180: 5s closed Firefox and its other lines with it), so it is well past that, and under the site's stall bound (120s with no line or beat), so a dead click is named by its own line. */
const CLICK_MS = 30000;
/** A queue that runs at most `limit` async functions at once, in the order given; each call resolves with its function's result. */
export const pool = (limit) => {
  let active = 0; const waiting = [];
  const next = () => { while (active < limit && waiting.length) { const { fn, ok, fail } = waiting.shift(); active++; fn().then(ok, fail).finally(() => { active--; next(); }); } };
  return (fn) => new Promise((ok, fail) => { waiting.push({ fn, ok, fail }); next(); });
};
/** The seconds a wiring line takes, measured; a line not listed counts one. The shards share the lines out by these, the same way in each (siteWiring). */
export const WIRING_COST = { 'row previews on the stage and floating': 31, 'a part by its address': 20, "the entries' own pages": 16, "the matrix's interaction rows": 11, 'the measured drawing': 8, 'a picker and its code': 6, 'a comparison pressed': 3, 'the ways, rendered': 3 };

export async function siteBrowser({ context, base, name, check, beat = () => {}, newContext, ownContext, derived, heavyOf }) {
  const { routes } = await sitePages(derived.data);
  const paths = routes.map((r) => r.path);
  // a page may ask for its own document and the answered icon and font hosts, nothing else: a link into site/ is a request the single file must not make
  // since the trigger (L11) not even an icon: the site registers each one it draws (site/icons.js) and turns the CDN source off; fonts.css's Google Fonts are the one host left
  const allowedFor = (own) => (u) => u.split('#')[0] === own || /^https?:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u) || u.startsWith('data:') || u.startsWith('blob:') /* in memory, never the network: WebKit draws a video's native controls from blob: images (/patterns/video) */ || u === 'about:srcdoc';
  const openIn = (context) => async (url) => {
    const page = await context.newPage();
    const errors = [], requests = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    const allowed = allowedFor(url.split('#')[0]);
    page.on('request', (r) => { if (!allowed(r.url())) requests.push(r.url()); });
    // As the kit suite's pointer (exposeDrive, L-257): each mouse move is read back where the page saw it and sent again, up to three times 100ms apart, when it landed off by
    // more than a pixel, because WebKit's test mouse has landed a row off (2026-12-20: two pointer lines of the site red in WebKit, each passing alone). A move over a frame is not
    // read (the frame's window sees it). A failed line says what the mouse did (done).
    await page.addInitScript(() => { const p = /** @type {any} */ (window).__pointer = [NaN, NaN]; for (const t of ['mousemove', 'mousedown', 'mouseup']) window.addEventListener(t, (e) => { p[0] = e.clientX; p[1] = e.clientY; }, true); });
    const mouse = { moves: 0, resent: 0, lost: /** @type {string[]} */ ([]) }, send = page.mouse.move.bind(page.mouse);
    page.mouse.move = async (x, y, options) => {
      await send(x, y, options);
      const seen = () => page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.tagName === 'IFRAME' ? null : /** @type {any} */ (window).__pointer?.slice() ?? null, [x, y]).catch(() => null);
      let saw = await seen();
      if (!saw) return;
      mouse.moves++;
      for (let i = 1; i <= 3 && !(Math.abs(saw[0] - x) <= 1 && Math.abs(saw[1] - y) <= 1); i++) {
        await page.waitForTimeout(100); await send(x, y); saw = await seen();
        if (!saw) return;
        if (Math.abs(saw[0] - x) <= 1 && Math.abs(saw[1] - y) <= 1) { mouse.resent++; return; }
        if (i === 3) mouse.lost.push(`sent ${Math.round(x)},${Math.round(y)}, the page saw ${saw.map(Math.round)}`);
      }
    };
    await page.goto(url);
    await page.waitForFunction(() => customElements.get('shell-app'), null, { timeout: 15000 }).catch(() => {});
    return { page, errors, requests, mouse };
  };
  const open = openIn(context);

  const done0 = async (o, bad) => { bad.push(...o.errors.map((e) => `error: ${e}`), ...o.requests.map((u) => `requested ${u}`)); if (bad.length) bad[0] += mouseNote(o); await o.page.close(); };
  // The walks that need nothing from one another run at once, each on a page of its own in a context of its own (its own storage), at most SITE_PARALLEL together, started first so that the long ones
  // overlap the loading lines below; the wiring lines run in three shards, each in a browser of its own (pages of one Firefox share a mouse session). Their checks are made after, in the order the lines always printed.
  const siteUrl = `${base}/site/dist/site.html`;
  const limited = pool(SITE_PARALLEL);
  const later = (fn, { own = false } = {}) => {
    const s = limited(async () => { const made = await (own ? ownContext : newContext)(); try { return await fn(openIn(made.context), made.context); } finally { await made.close(); } }).then((v) => ({ v }), (e) => ({ e }));
    return async () => { const r = await s; if (r.e) throw r.e; return r.v; };
  };
  const subset = GRID_PAGES.filter((p) => paths.includes(p));
  const barPaths = ['/', '/components', '/components/button', '/shells/app', '/prototypes'].filter((p) => paths.includes(p));
  const wiringT = [0, 1, 2].map((shard) => later((open) => siteWiring({ open, base, name, shard, of: 3, beat }), { own: true }));
  const countedT = later(async () => { const got = []; await analyticsBrowser({ newContext, base, name, beat, check: (...args) => got.push(args) }); return got; });
  const fitT = [380, 768, 1280, 2000].map((width) => later(async (open) => {
    const o = await open(siteUrl); await o.page.setViewportSize({ width, height: 900 });
    const bad = [], tight = [];
    for (const p of paths) {
      for (const r of await o.page.evaluate(fitWalk, { paths: [p] })) { for (const m of r.bad) bad.push(`${r.path} at ${width}px: ${m}`); for (const m of r.tight) tight.push(`${r.path} at ${width}px: ${m}`); }
      beat(`the specimens' fit, ${p} at ${width}px`);
    }
    await o.page.close(); return { bad, tight };
  }));
  const gridT = [[1280], [2000], GRID_WIDTHS.filter((w) => w !== 1280 && w !== 2000)].map((widths) => later(async (open) => {
    const o = await open(siteUrl); const got = [];
    for (const width of widths) {
      await o.page.setViewportSize({ width, height: 900 });
      const r = { n: 0, parts: 0, pages: 0, bad: [] };
      // one page a call, and a beat after each (L-026): the walk prints one line for all its pages, and the site's stall bound (scripts/check.mjs) counts a beat as a line
      for (const p of width === 1280 || width === 2000 ? paths : subset) {
        for (const x of await o.page.evaluate(gridWalk, { paths: [p], twin: SPAN_TWIN, heads: HEADS })) { r.n += x.n; r.parts += x.parts; r.pages++; for (const m of x.bad) r.bad.push(`${x.path} at ${width}px: ${m}`); }
        beat(`the grid walk, ${p} at ${width}px`);
      }
      got.push([width, r]);
    }
    await o.page.close(); return got;
  }));
  const narrowT = [14, 22].map((size) => later(async (open) => {
    const o = await open(siteUrl); await o.page.setViewportSize({ width: 380, height: 800 });
    const bad = [];
    for (const r of await o.page.evaluate(walk(), { paths, size })) if (!r.rendered) bad.push(`${r.path} at ${size}px: nothing rendered`); else if (r.width > r.client) bad.push(`${r.path} at ${size}px: ${r.width}px wide in ${r.client}${r.wide?.length ? ` (${r.wide.join(', ')})` : ''}`);
    beat(`the narrow walk at ${size}px`);
    await o.page.close(); return bad;
  }));
  const barRolesT = later(async (open) => {
    const o = await open(siteUrl); const bar = [], roles = { bad: [], seen: [] };
    for (const width of [320, 380, 850, 1340]) {
      await o.page.setViewportSize({ width, height: 900 });
      for (const r of await o.page.evaluate(barWalk, { paths: barPaths, tabCount: TABS.length })) for (const m of r.bad) bar.push(`${r.path} at ${width}px: ${m}`);
    }
    const roleSheets = ['/components/button', '/components/tabs', '/tokens/control'];
    for (const scheme of ['light', 'dark']) {
      await o.page.emulateMedia({ colorScheme: scheme });
      for (const width of [820, 1280, 2000]) {
        await o.page.setViewportSize({ width, height: 900 });
        for (const r of await o.page.evaluate(hierarchyWalk, { paths: roleSheets, extent: width >= 1280, colour: COLOUR_IN })) { roles.seen.push(...r.seen); for (const m of r.bad) roles.bad.push(`${r.path} in ${scheme} at ${width}px: ${m}`); }
      }
    }
    beat('the bar and the text roles');
    await o.page.close(); return { bar, roles };
  });
  const widthT = later(async (open) => {
    const o = await open(siteUrl); const widthBad = [], wtally = { n: 0, pages: 0 };
  await o.page.setViewportSize({ width: 2000, height: 900 });
  for (const w of WIDTHS) {
    await o.page.evaluate((v) => { localStorage.setItem('affine-ui-site', JSON.stringify({ width: v })); }, w);
    await o.page.reload(); await o.page.waitForFunction(() => customElements.get('shell-app'), null, { timeout: 15000 }).catch(() => {});
    const got = await o.page.evaluate(() => document.documentElement.getBoundingClientRect().width);
    if (Math.abs(got - w) > 0.01) { widthBad.push(`${w}px: the root is ${got}px wide after a load with the width stored`); continue; }
    for (const p of subset) {
      for (const r of await o.page.evaluate(gridWalk, { paths: [p], twin: SPAN_TWIN, heads: HEADS })) { wtally.n += r.n; wtally.pages++; for (const m of r.bad) widthBad.push(`${r.path} at Width ${w}px: ${m}`); }
      beat(`the grid walk, ${p} at Width ${w}px`);
    }
    for (const r of await o.page.evaluate(barWalk, { paths: ['/', '/components', '/components/button', '/shells/app', '/prototypes'].filter((p) => paths.includes(p)), tabCount: TABS.length })) for (const m of r.bad) widthBad.push(`${r.path} at Width ${w}px: the bar: ${m}`);
  }
    await o.page.evaluate(() => localStorage.removeItem('affine-ui-site'));
    await o.page.close(); return { widthBad, wtally };
  });
  const tierT = later(async (open) => {
    const o = await open(siteUrl); const tierBad = [], ttally = { n: 0, pages: 0 };
    await o.page.setViewportSize({ width: 1280, height: 900 });
    for (const t of ['content', 'brand']) {
      await o.page.evaluate((v) => { localStorage.setItem('affine-ui-site', JSON.stringify({ tier: v })); }, t);
      await o.page.reload(); await o.page.waitForFunction(() => customElements.get('shell-app'), null, { timeout: 15000 }).catch(() => {});
      for (const p of subset) {
        for (const r of await o.page.evaluate(gridWalk, { paths: [p], twin: SPAN_TWIN, heads: HEADS })) { ttally.n += r.n; ttally.pages++; for (const m of r.bad) tierBad.push(`${r.path} at Tier ${t}: ${m}`); }
        beat(`the grid walk, ${p} at Tier ${t}`);
      }
    }
    await o.page.evaluate(() => localStorage.removeItem('affine-ui-site'));
    await o.page.close(); return { tierBad, ttally };
  });
  const heavyT = later(async (open, context) => {
  const heavy = await heavyOf();
  await context.route(`${base}/site/heavy.html`, (r) => r.fulfill({ contentType: 'text/html', body: heavy.html }));
  const h = await open(`${base}/site/heavy.html`);
  await h.page.setViewportSize({ width: 380, height: 800 });
  const heavyBad = [];
  for (const r of await h.page.evaluate(walk(), { paths: heavy.pages.routes.map((x) => x.path), size: 22 })) if (!r.rendered) heavyBad.push(`${r.path}: nothing rendered`); else if (r.width > r.client) heavyBad.push(`${r.path}: ${r.width}px wide in ${r.client}${r.wide?.length ? ` (${r.wide.join(', ')})` : ''}`);
  // the load is on the page, not only in the data: count it in the DOM
  const counted = await h.page.evaluate(async (path) => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // The page follows hashchange, which Firefox may fire after two frames: wait for the page itself, 3s at most, then count whatever is there.
    const shown = async (sel) => { const until = performance.now() + 3000; await frame(); while (!document.querySelector(sel) && performance.now() < until) await frame(); };
    location.hash = '#/components'; await shown('#page block-index > table[data-table="index"] > tbody > tr');
    const li = document.querySelectorAll('#page block-index > table[data-table="index"] > tbody > tr').length;
    location.hash = `#${path}`; await shown('#page table[data-table="settings"] tbody tr');
    const rows = (id) => document.querySelectorAll(`#page table[data-table="${id}"] tbody tr`).length;
    return { components: li, settings: rows('settings'), properties: rows('properties'), words: document.querySelector('#page [data-part="head"] [data-part="summary"]')?.textContent.trim().split(/\s+/).length ?? 0 };
  }, heavy.heavy);
  if (JSON.stringify(counted) !== JSON.stringify({ components: heavy.counts.components, settings: heavy.counts.settings, properties: heavy.counts.properties, words: heavy.counts.words })) heavyBad.push(`the heavy page holds ${JSON.stringify(counted)}, expected ${heavy.counts.components} component rows, ${heavy.counts.settings} settings rows, ${heavy.counts.properties} property rows and a ${heavy.counts.words}-word summary`);
  heavyBad.push(...h.errors.map((e) => `error: ${e}`));
    await h.page.close(); return { heavy, heavyBad };
  });

  // 1. every page loads clean
  const site = await open(`${base}/site/dist/site.html`);
  const walked = await site.page.evaluate(walk(), { paths, probe: true });
  const loadBad = [...walked.flatMap((r) => [!r.ok && `${r.path}: no template`, !r.rendered && `${r.path}: nothing rendered in main#page`, !r.title && `${r.path}: the title is not the template's`, !r.focused && r.path !== '/' && `${r.path}: the h1 is not focused after the navigation`, r.undefinedTags.length && `${r.path}: not defined: ${r.undefinedTags.join(', ')}`, r.blankIcons?.length && `${r.path}: ui-icon drawn blank: ${[...new Set(r.blankIcons)].join(', ')} (add its path data to registerIcons in site/site.js)`].filter(Boolean)), ...site.errors.map((e) => `error: ${e}`), ...site.requests.map((u) => `requested ${u}`)];
  check(!loadBad.length, `${name}: site loads every page clean, every tag defined (${walked.length} pages; no request but fonts.css's Google Fonts, answered; no icon from the CDN, and every ui-icon drawn)`, `${loadBad.slice(0, 8).join(' | ')}. The router is site/site.js; a tag's define file comes into the bundle from its registry (siteAssets in scripts/build/site-data.mjs)`);

  // 1a. a material never moves a box (L-062): the card's component sheet under each material, every element's box as with none; a fixture that pads a button under Outline is caught
  {
    const { MATERIALS } = await import('../tokens/manifest.ts');
    const sheet = await open(`${base}/site/dist/site.html#/components/card`);
    await sheet.page.waitForFunction(() => document.querySelector('#page ui-card'), null, { timeout: 15000 }).catch(() => {});
    const real = await sheet.page.evaluate(materialWalk(), { materials: MATERIALS });
    const fixture = await sheet.page.evaluate(materialWalk(), { materials: MATERIALS, extra: MATERIAL_WALK_FIXTURE });
    await sheet.page.close();
    check(real.elements > 100 && !real.count && fixture.count > 0 && fixture.moved.every((x) => x.startsWith('outline:')), `${name}: site: a material never moves a box: the card sheet's ${real.elements} elements keep their boxes under each of ${MATERIALS.join(', ')} (a fixture that pads a button under Outline moves ${fixture.count})`,
      `${real.count ? `${real.count} boxes moved: ${real.moved.join(' | ')}` : ''}${fixture.count ? '' : ' the fixture moved nothing: the walk does not read the boxes'}. A material sets relief roles only (tokens/materials); a surface reads them for its ground, edge, shadow and backdrop filter, never a length`);
    beat();
  }

  // 1a2. the Themes tab (L-064): its one frame opens the themes document under the first theme; a click on each theme's tab puts that theme on the frame's root, and the bento is painted by it: the primary button's ground (the accent) and the card's (a neutral rung)
  //      differ from Affine's for a theme that swaps those scales and equal it for one that swaps none. Its fixture: with the theme taken off the frame's root again, a swapping theme's bento paints as Affine's, so the line reads the root and not the tab.
  if (paths.includes('/themes')) {
    const { THEMES: themeList } = await import('./build/themes.mjs');
    const o = await open(`${base}/site/dist/site.html#/themes`);
    const ready = () => o.page.waitForFunction(() => { const f = document.querySelector('#page iframe[data-frame="themes"]'); return f?.contentDocument?.readyState === 'complete' && f.contentWindow?.customElements.get('ui-card') && f.contentDocument.querySelector('ui-button[variant="primary"]'); }, null, { timeout: 15000 }).catch(() => {});
    await ready();
    const read = () => o.page.evaluate(() => { const d = document.querySelector('#page iframe[data-frame="themes"]')?.contentDocument, cs = (sel, prop) => { const e = d?.querySelector(sel); return e ? getComputedStyle(e)[prop] : null; }; return { id: d?.documentElement.getAttribute('data-affine-theme') ?? null, button: cs('ui-button[variant="primary"]', 'backgroundColor'), card: cs('ui-card', 'backgroundColor'), icons: d?.querySelectorAll('ui-icon').length ?? 0, blank: [...d?.querySelectorAll('ui-icon') ?? []].filter((i) => !i.querySelector('svg path[d]')).map((i) => i.getAttribute('name')) }; });
    const bad = [], got = [];
    const first = await read();
    if (first.id !== themeList[0].id) bad.push(`on load the frame's root carries ${first.id}, expected ${themeList[0].id}`);
    for (const t of themeList) {
      await o.page.click(`#page ui-tab[value="${t.id}"]`, { timeout: CLICK_MS });
      await o.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      got.push(await read());
    }
    if (!first.icons || first.blank.length) bad.push(`of the bento's ${first.icons} icons these are blank: ${first.blank.join(', ') || 'there are none'} (siteIcons in scripts/build/site-data.mjs registers them)`);
    const base0 = got[0];
    themeList.forEach((t, i) => {
      const g = got[i], swaps = Object.keys(t.colour ?? {});
      if (g.id !== t.id) bad.push(`${t.id}'s tab: the frame's root carries data-affine-theme="${g.id}"`);
      if (!g.button || !g.card) bad.push(`${t.id}: the bento has no primary button or card drawn`);
      if (i > 0 && swaps.includes('accent') && g.button === base0.button) bad.push(`${t.id} swaps the accent and its primary button is Affine's ${g.button}`);
      if (i > 0 && swaps.includes('neutral') && g.card === base0.card) bad.push(`${t.id} swaps the neutrals and its card is Affine's ${g.card}`);
      if (!swaps.length && (g.button !== base0.button || g.card !== base0.card)) bad.push(`${t.id} swaps nothing and paints otherwise than Affine`);
    });
    const at = themeList.findIndex((t, i) => i > 0 && t.colour?.accent);
    let fixture = at < 0;
    if (at > 0) {
      await o.page.click(`#page ui-tab[value="${themeList[at].id}"]`, { timeout: CLICK_MS });
      await o.page.evaluate(() => document.querySelector('#page iframe[data-frame="themes"]').contentDocument.documentElement.removeAttribute('data-affine-theme'));
      fixture = (await read()).button === base0.button;
    }
    if (!fixture) bad.push('the fixture: the frame with its theme taken off its root still paints as that theme, so the line does not read the root');
    await done0(o, bad);
    check(!bad.length, `${name}: site: the Themes tab's frame opens under ${themeList[0].id}, a click on each of the ${themeList.length} theme tabs puts that theme on the frame's root, and a theme that swaps the accent or the neutrals repaints the bento's primary button or card from Affine's (its fixture: the theme taken off the root paints as Affine)`, `${bad.join(' | ')}. The tab and the frame are themesPage in site/pages.mjs and themesFrame in scripts/build/site-data.mjs; site/site.js writes the chosen tab's attributes on the frame's root`);
    beat();
  }

  // 1b. a first load at a hash that is not a route shows Home (a click on a specimen's own #p2 link changes nothing, but a reload there must not be blank)
  const homeTitle = routes.find((r) => r.path === '/')?.title;
  const hashBad = [];
  for (const hash of ['#p2', '#/nowhere']) {
    const h = await open(`${base}/site/dist/site.html${hash}`);
    const got = await h.page.evaluate(() => ({ children: document.getElementById('page').children.length, h1: !!document.querySelector('#page h1'), title: document.title }));
    if (!got.children || !got.h1) hashBad.push(`${hash}: main#page holds ${got.children} children and ${got.h1 ? 'an' : 'no'} h1`);
    else if (got.title !== homeTitle) hashBad.push(`${hash}: the title is "${got.title}", expected Home's "${homeTitle}"`);
    hashBad.push(...h.errors.map((e) => `${hash}: error: ${e}`), ...h.requests.map((u) => `${hash}: requested ${u}`));
    await h.page.close();
  }
  // 1c. icons where allowed (L-056, D71): the built file, the one published, keeps the online source off (the build's <meta name="affine-icons" content="registered">), so an unregistered name stays blank and asks nothing;
  // the same file without that line, which is what the dev server answers at / (siteHtml with no option), loads it from the source, answered here by check's route.
  {
    const builtText = await read('site/dist/site.html');
    await context.route(`${base}/site/live.html`, (r) => r.fulfill({ contentType: 'text/html', body: builtText.replace(ICONS_REGISTERED, '') }));
    const probe = async (url) => {
      const o = await open(url);
      await o.page.evaluate(() => { const i = document.createElement('ui-icon'); i.setAttribute('name', 'acorn'); i.id = 'l056-probe'; document.body.append(i); });
      await o.page.waitForFunction(() => document.querySelector('#l056-probe > svg[data-part="glyph"]'), null, { timeout: 3000 }).catch(() => {});
      await new Promise((r) => setTimeout(r, 200));
      const drawn = await o.page.evaluate(() => !!document.querySelector('#l056-probe > svg[data-part="glyph"]'));
      const asked = o.requests.some((u) => /cdn\.jsdelivr\.net\/.*\/acorn/.test(u));
      await o.page.close();
      return { drawn, asked };
    };
    const onBuilt = await probe(`${base}/site/dist/site.html`), onLive = await probe(`${base}/site/live.html`);
    await context.unroute(`${base}/site/live.html`);
    check(builtText.includes(ICONS_REGISTERED) && !onBuilt.drawn && !onBuilt.asked && onLive.drawn && onLive.asked, `${name}: site: an unregistered icon stays blank and unasked on the built file, and loads from the online source where the page may fetch (the same file without the build's registered-only line)`,
      `built: ${builtText.includes(ICONS_REGISTERED) ? '' : 'no registered-only line, '}${onBuilt.asked ? 'asked' : 'not asked'}, ${onBuilt.drawn ? 'drawn' : 'blank'}; live: ${onLive.asked ? 'asked' : 'not asked'}, ${onLive.drawn ? 'drawn' : 'blank'}. site/icons.js turns the source off only under ${ICONS_REGISTERED}, which siteHtml writes for the build (outputs() in scripts/build/outputs.mjs)`);
  }
  check(!hashBad.length, `${name}: the site loaded at a hash that is not a route (#p2, #/nowhere) shows Home`, `${hashBad.join(' | ')}. The router is site/site.js: its first call shows Home for any hash`);

  // 2. the tables as rendered are the model, and each printed figure is its token
  const tableBad = [];
  for (const r of walked) {
    const model = routes.find((x) => x.path === r.path);
    const want = Object.fromEntries(model.tables.filter((t) => t.rows.length).map((t) => [t.id, { columns: t.columns, rows: t.rows.map((row) => row.map((c) => String(c).replace(/`/g, '').replace(/\s+/g, ' ').trim())) }]));
    if (JSON.stringify(want) !== JSON.stringify(r.tables)) {
      const ids = [...new Set([...Object.keys(want), ...Object.keys(r.tables)])].filter((id) => JSON.stringify(want[id]) !== JSON.stringify(r.tables[id]));
      tableBad.push(`${r.path}: ${ids.map((id) => `${id} ${r.tables[id] ? `${r.tables[id].rows.length} rows` : 'missing'}, model ${want[id] ? `${want[id].rows.length} rows` : 'none'}`).join(', ')}`);
    }
    tableBad.push(...(r.probes ?? []).map((p) => `${r.path}: ${p}`));
  }
  check(!tableBad.length, `${name}: site tables render as their model, and each derived figure is its token in a .scope at 10, 14 and 22`, `${tableBad.slice(0, 6).join(' | ')}. A figure is computed by tokenValues in site/pages.mjs from the formulas; a table that renders otherwise than the model was changed after the build or by a script`);

  await site.page.close();
  // 3. at 380px nothing scrolls sideways, at 14 and 22px text
  const narrowBad = [];
  for (const g of await Promise.all(narrowT.map((t) => t()))) narrowBad.push(...g);
  check(!narrowBad.length, `${name}: no site page scrolls sideways at 380px at 14 and 22px text`, `${narrowBad.slice(0, 6).join(' | ')}. Whatever is wider than the page belongs in a sheet part's body, which scrolls inside itself (kit/patterns/sheet)`);
  // 3b. the twelve columns, at every width a person uses: every text-bearing block, cell and figure of a part sits on the column line its layout gives it (gridWalk); every page at 1280 and 2000px, the pages of GRID_PAGES at all of GRID_WIDTHS
  const gridBad = [], tally = { n: 0, parts: 0, pages: 0 };
  for (const p of GRID_PAGES) if (!paths.includes(p)) gridBad.push(`${p}: a page the grid walk visits is no route`);
  const gridGot = new Map(); for (const g of await Promise.all(gridT.map((t) => t()))) for (const [width, r] of g) gridGot.set(width, r);
  for (const width of GRID_WIDTHS) { const r = gridGot.get(width); tally.n += r.n; tally.parts += r.parts; tally.pages += r.pages; gridBad.push(...r.bad); }
  check(!gridBad.length, `${name}: at ${GRID_WIDTHS.join(', ')}px every label, paragraph, list item, code block, table cell and specimen of a part sits on the column line its layout gives it (a label on line 1, a body block on line 3 beside or line 1 folded, a table's columns by their spans in that layout, a figure by its columns), a table or figure box is on two lines, none passes column 12, a table that cannot hold its columns scrolls in its body, and the bar and every part share the sheet's edges (${tally.n} elements in ${tally.parts} parts, ${tally.pages} page views)`, `${gridBad.length} off the grid, first: ${gridBad.slice(0, 6).join(' | ')}. The grid is tokens/page and the sheet pattern's columns; a table's columns are data-span and data-span-folded on its headings (kit/patterns/index, SPANS in site/pages.mjs)`);
  // 3b2. the bar and the head (L-010, L-053) at 320, 380, 850 and 1340px, on Home, the components page and a component's sheet: the tabs a row where the parts fit, else behind one menu button; one left text edge, the underline on the rule
  const barBad = [], roleBad = [], roleSeen = new Set();
  const { bar: barGot, roles: roleGot } = await barRolesT();
  barBad.push(...barGot);
  check(!barBad.length, `${name}: at 320, 380, 850 and 1340px the ${TABS.length} tabs are a row of the bar where its parts fit and fold behind one menu button where they do not (its panel holds them, drawn inside the viewport when it opens), the bar is one line while what it draws fits, Settings is a gear one control tall, nothing scrolls, the wordmark, the head and the first part start on one left text edge, the version ends on the right one, and the current tab's underline sits on the bar's rule`, `${barBad.slice(0, 8).join(' | ')}. The bar is .site-bar in site/site.css; the fold is measured in site/site.js`);
  // 3d. specimens fit their rows at 380, 768, 1280 and 2000px: nothing clipped, an exhibit wider than its span alone on a row, one rule per row of specimens
  const fitBad = [], fitTight = [];
  for (const g of await Promise.all(fitT.map((t) => t()))) { fitBad.push(...g.bad); fitTight.push(...g.tight); }
  check(!fitBad.length, `${name}: at 380, 768, 1280 and 2000px no specimen is clipped, scrolls its box or is wider than its line (a table scrolls in a box of its own), a specimen wider than its span is alone on a row of the whole line, and a row of specimens draws one rule from its first figure to its last (${paths.length} pages)`, `${fitBad.length} wrong, first: ${fitBad.slice(0, 4).join(' | ')}. The script is kit/core/specimens.js, called by site/site.js`);
  const tightWide = fitTight.filter((m) => !/ at (380|768)px: /.test(m) && !/^(?:\/patterns\/scroller at 1280px: 22px|\/patterns\/code at 1280px: A long line, 14px) \(/.test(m)); // the list takes a sidebar of an entry's page there (D260), and these two exhibits are made to scroll
  check(!tightWide.length, `${name}: from 1280px up no specimen is wider than the whole line, but a scroller's row and a code's long line beside the list at 1280px (at 380 and 768px ${fitTight.length} exhibits are or hold a box that scrolls inside itself: a table, a code)`, `${tightWide.length} too wide for a line of the sheet, first: ${tightWide.slice(0, 6).join(' | ')}`);
  // 3c. the text roles and the rule weights, on three sheets in both schemes, with the label beside the body (1280, 2000) and folded above it (820)
  roleBad.push(...roleGot.bad); roleGot.seen.forEach((x) => roleSeen.add(x));
  for (const need of ['a table head', 'a row name', 'prose in a cell', 'a part label', 'a specimen caption', 'a paragraph of a body', 'a link in a part']) if (!roleSeen.has(need)) roleBad.push(`no element of the class "${need}" on any of the three sheets: the line read nothing`);
  check(!roleBad.length, `${name}: on the ui-button, ui-tabs and control sheets in light and dark at 820, 1280 and 2000px each text class is its role (head, label, caption and kicker muted; names ink; prose ink; a link in a part, underlined, accent 11, and not the bar's wordmark or tabs), the part, head and row rules are the edge, line and track roles, the last row draws none, no two rules sit closer than a row, a part's rule runs the sheet and a row's its table`, `${roleBad.length} wrong, first: ${roleBad.slice(0, 4).join(' | ')}. The roles are the sheet and index patterns' (kit/patterns/sheet/sheet.manifest.ts states the rule)`);
  // 3e. Settings' Width (L-029): in a 2000px window, each width of WIDTHS, restored from storage on load, holds the pages of GRID_PAGES to the same grid walk and the bar to the same bar walk as a window of that width
  const { widthBad, wtally } = await widthT();
  check(!widthBad.length, `${name}: with Settings' Width at ${WIDTHS.join(', ')}px in a 2000px window, the root is that wide and every page of GRID_PAGES passes the grid walk and the bar walk as a window of that width does (${wtally.n} elements, ${wtally.pages} page views)`, `${widthBad.length} wrong, first: ${widthBad.slice(0, 6).join(' | ')}. The width is html[data-width] in site/site.css, set by site/site.js; the walks are gridWalk and barWalk`);

  // 3f. Settings' Tier (L-194): at Content and Brand the pages of GRID_PAGES pass the grid walk as they do at Product, at 1280px
  const { tierBad, ttally } = await tierT();
  check(!tierBad.length, `${name}: with Settings' Tier at Content and Brand at 1280px every page of GRID_PAGES passes the grid walk (${ttally.n} elements, ${ttally.pages} page views)`, `${tierBad.length} wrong, first: ${tierBad.slice(0, 6).join(' | ')}. The tier is html[data-tier], set by site/site.js, which draws the live previews bigger only`);

  // 4. the heavy fixture, served from memory
  const { heavy, heavyBad } = await heavyT();
  check(!heavyBad.length, `${name}: the heavy fixture site does not scroll sideways at 380px at 22px text (${heavy.counts.components} components, ${heavy.counts.settings} settings rows, a ${heavy.counts.words}-word summary, ${heavy.counts.properties} properties, a very long default)`, `${heavyBad.slice(0, 6).join(' | ')}. heavySite() in scripts/site-check.mjs builds it`);

  // the wiring lines ran in shards of their own: their checks are made here, in the order the lines stand
  for (const w of (await Promise.all(wiringT.map((t) => t()))).flat().sort((a, b) => a.at - b.at)) check(...w.args);
  // what the public site counts, and when (scripts/analytics-check.mjs)
  for (const args of await countedT()) check(...args);
}

/** The host a published frame wraps the site in (docs/loops/site-wiring): its style is unlayered and comes after the site's. */
export const HOST_STYLE = ':root{color-scheme:light} body{margin:0;background:#fff;color:#000}';

/** The Settings item, its popover, the two dialogs and the row previews, driven with trusted keys and clicks (docs/loops/pages/plan.md, L11; L-010 moved the trigger into the bar). Each line starts from empty storage. */
async function siteWiring({ open, base, name, shard = 0, of = 1, beat = () => {} }) {
  // Every line is independent (each opens its own page from empty storage), so the shards each run the lines it is given, by WIRING_COST, the same split in each; the checks come back tagged with the line's number.
  const records = []; let at = 0; const load = Array(of).fill(0);
  const check = (...args) => records.push({ at, args });
  const url = `${base}/site/dist/site.html`;
  const fresh = async (hash = '', { host = false } = {}) => {
    const o = await open(`${url}${hash}`);
    await o.page.evaluate(() => { try { localStorage.clear(); } catch {} });
    await o.page.reload();
    await o.page.waitForFunction(() => customElements.get('ui-popover') && customElements.get('ui-button'), null, { timeout: 15000 }).catch(() => {});
    if (host) await o.page.addStyleTag({ content: HOST_STYLE });
    return o;
  };
  const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const openPanel = async (page) => {
    await page.focus('#site-bar-settings');
    await page.keyboard.press('Enter');
    await settle(page);
    return page.evaluate(() => document.querySelector('ui-popover.site-settings')?.matches(':popover-open'));
  };
  // a throw inside one line (a click that times out) is a FAIL of that line, and the next runs
  const line = async (label, fn) => { at++; const to = load.indexOf(Math.min(...load)); load[to] += WIRING_COST[label] ?? 1; if (to !== shard) return; try { await fn(); } catch (e) { check(false, `${name}: site: ${label} ran to its end`, `${String(e.message).split('\n').slice(0, 3).join(' / ')}. In siteWiring, scripts/site-check.mjs`); } beat(`the wiring line "${label}"`); };
  const done = async (o, bad) => { bad.push(...o.errors.map((e) => `error: ${e}`), ...o.requests.map((u) => `requested ${u}`)); if (bad.length) bad[0] += mouseNote(o); await o.page.close(); };

  // D241: the palette opens by its shortcut and by its button; a command picked by Enter shows that page with the focus on its h1, also when the page is the one shown; the scheme changes and is kept; Escape gives the focus back
  await line('the palette', async () => {
    const o = await fresh(); const bad = [];
    const state = () => o.page.evaluate(() => ({ open: document.querySelector('block-command[data-site="palette"] > dialog').open, hash: location.hash, focus: document.activeElement?.localName, id: document.activeElement?.id, scheme: document.documentElement.getAttribute('data-theme') }));
    const run = async (how, words) => {
      if (how === 'the shortcut') await o.page.keyboard.press('ControlOrMeta+k'); else await o.page.click('#site-bar-search', { timeout: CLICK_MS });
      await settle(o.page); if (!(await state()).open) bad.push(`${how} opened no palette`);
      await o.page.keyboard.type(words); await settle(o.page); await o.page.keyboard.press('Enter'); await settle(o.page); await settle(o.page); return state();
    };
    for (const how of ['the shortcut', 'the button']) { const s = await run(how, 'ui-slider'); if (s.open || s.hash !== '#/components/slider' || s.focus !== 'h1') bad.push(`${how}, "ui-slider", Enter: open ${s.open}, at ${s.hash}, focus on ${s.focus}; expected closed, #/components/slider and its h1`); }
    for (const scheme of ['dark', 'light']) { const s = await run('the shortcut', `Use the ${scheme}`); if (s.scheme !== scheme || (await o.page.evaluate(() => document.querySelector('ui-select[data-site="theme"]').value)) !== scheme) bad.push(`"Use the ${scheme} scheme" left the page ${s.scheme}`); }
    await o.page.evaluate(() => document.querySelector('[data-site="everything"]').click()); await settle(o.page);
    const over = await run('the shortcut', 'ui-switch'), all = await o.page.evaluate(() => document.querySelector('dialog.site-everything').open);
    if (all || over.hash !== '#/components/switch' || over.focus !== 'h1') bad.push(`over Show everything, "ui-switch", Enter: that dialog open ${all}, at ${over.hash}, focus on ${over.focus}; expected closed, #/components/switch and its h1`);
    await o.page.click('#site-bar-search', { timeout: CLICK_MS }); await settle(o.page); await o.page.keyboard.press('Escape'); await settle(o.page);
    const shut = await state(); if (shut.open || shut.id !== 'site-bar-search') bad.push(`Escape: open ${shut.open}, focus on ${shut.id || shut.focus}; expected closed and site-bar-search`);
    await done(o, bad);
    check(!bad.length, `${name}: site: the palette opens by Mod+K and its button, a page picked is shown with its h1 focused, the scheme changes, and Escape gives the focus back`, `${bad.join(' | ')}. The palette is block-command[data-site="palette"] in site/index.html, its commands run in site/site.js`);
  });

  // D260. the list beside an entry's page: the page marked, in view and with its parts; another page chosen leaves the list the same element, its row under the pointer; drawn from 88 text sizes of page width, "On this page" under it, and neither on a page that is no entry
  await line('the list of entries', async () => {
    const o = await fresh('#/components/button'); const bad = [];
    await o.page.setViewportSize({ width: 1500, height: 700 }); await settle(o.page); await settle(o.page);
    const state = () => o.page.evaluate(() => { const l = document.querySelector('.site-list'), h = document.querySelector('.site-here'), now = [...l.querySelectorAll('a[aria-current="page"]')], b = l.getBoundingClientRect(), r = now[0]?.getBoundingClientRect(), drawn = (e) => e.getClientRects().length > 0; return { list: drawn(l), here: drawn(h), same: /** @type {any} */ (l).__kept === true, at: now.map((a) => a.getAttribute('href')).join(), seen: !!r && r.top >= b.top - 1 && r.bottom <= b.bottom + 1, y: r?.top ?? 0, parts: [...l.querySelectorAll('.site-sections a')].map((a) => a.getAttribute('href')), page: [...document.querySelectorAll('#page section[data-section]')].map((s) => s.getAttribute('data-section')), scroll: l.scrollTop, focus: document.activeElement?.localName, top: scrollY }; });
    const holds = (s, path, what) => { if (!s.list || s.here || s.at !== `#${path}` || !s.seen || s.parts.join() !== s.page.map((id) => `#${path}/${id}`).join() || !s.page.length) bad.push(`${what}: ${JSON.stringify(s)}`); };
    holds(await state(), '/components/button', 'button at 1500px');
    await o.page.evaluate(() => { /** @type {any} */ (document.querySelector('.site-list')).__kept = true; });
    for (const path of ['/patterns/table', '/shells/app', '/components/slider']) {
      const link = o.page.locator(`.site-list a[href="#${path}"]`); await link.scrollIntoViewIfNeeded(); await settle(o.page);
      const y = await link.evaluate((a) => a.getBoundingClientRect().top); await link.click({ timeout: CLICK_MS }); await settle(o.page); await settle(o.page);
      const s = await state(); holds(s, path, `${path} chosen in the list`);
      if (!s.same || (!(s.scroll > 0) && !path.startsWith('/components/')) || Math.abs(s.y - y) > 1) bad.push(`${path} chosen in the list: the list is ${s.same ? 'kept' : 'drawn again'}, scrolled ${s.scroll}, its row moved from ${y} to ${s.y}`);
      if (s.focus !== 'h1' || s.top !== 0) bad.push(`${path} chosen in the list: focus on ${s.focus}, the page scrolled ${s.top}`);
    }
    await o.page.goBack(); await settle(o.page); await settle(o.page); holds(await state(), '/shells/app', 'Back');
    for (const [hash, want] of [['#/tokens', false], ['#/components', false], ['#/components/button', true]]) { await o.page.evaluate((h) => { location.hash = h; }, hash); await settle(o.page); await settle(o.page); const s = await state(); if (s.list !== want || s.here) bad.push(`${hash}: the list ${s.list ? 'drawn' : 'not drawn'}, "On this page" ${s.here ? 'drawn' : 'not drawn'}`); }
    const line88 = 88 * await o.page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    for (const [width, wide] of [[line88 - 1, false], [line88, true], [700, false]]) { await o.page.setViewportSize({ width, height: 700 }); await settle(o.page); await settle(o.page); const s = await state(); if (s.list !== wide || s.here === wide) bad.push(`${width}px: the list ${s.list ? 'drawn' : 'not drawn'}, "On this page" ${s.here ? 'drawn' : 'not drawn'}`); if (wide && !s.seen) bad.push(`${width}px: the current page is out of the list's view`); }
    await done(o, bad);
    check(!bad.length, `${name}: site: from 88 text sizes wide the list stands beside an entry's page with the page marked, in view and its parts under it; choosing another keeps the list and its scroll, and focuses the h1; under 88 "On this page" stands for it, and neither is on another page`, `${bad.join(' | ')}. beside() and reveal() in site/site.js, .site-list in site/site.css`);
  });

  // D260. a part's address: opened first, by the list, by Back and Forward and pressed twice, the part's label is under the bar with the focus, a folded one opened; an unknown part is the page, and a hash that is no route does nothing
  await line('a part by its address', async () => {
    const o = await fresh('#/components/button/keyboard'); const bad = [];
    const look = () => o.page.evaluate(() => { const at = document.activeElement, part = at?.closest('section[data-section]'), bars = [document.querySelector('.site-bar'), document.querySelector('.site-here')].filter((e) => e?.getClientRects().length).map((e) => e?.getBoundingClientRect().bottom ?? 0), end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2; return { hash: location.hash, on: part?.getAttribute('data-section') ?? at?.localName, h1: document.querySelector('#page h1')?.textContent, gap: (part ?? at)?.getBoundingClientRect().top - Math.max(...bars), end, y: scrollY, fold: document.querySelector('#page .site-fold')?.hasAttribute('open') }; });
    const sees = async (what, on, hash) => { let s; for (let i = 0; i < 20; i++) { await settle(o.page); s = await look(); if (s.on === on && s.gap > -1 && (s.gap < 40 || s.end)) break; await o.page.waitForTimeout(50); } if (s.on !== on || s.hash !== hash || !(s.gap > -1) || (on !== 'h1' && !(s.gap < 40) && !s.end) || (on === 'h1' && s.y !== 0)) bad.push(`${what}: ${JSON.stringify(s)}, expected ${on} at ${hash}`); return s; };
    const at = '#/components/button';
    for (const width of [1500, 700]) {
      await o.page.setViewportSize({ width, height: 700 });
      await o.page.evaluate(() => { location.hash = '#/'; }); await settle(o.page); await o.page.evaluate((h) => { location.hash = h; }, `${at}/settings`);
      await sees(`${width}px, from Home`, 'settings', `${at}/settings`);
      await o.page.evaluate((h) => { location.hash = h; }, `${at}/style`); const s = await sees(`${width}px, Style properties`, 'style', `${at}/style`); if (!s.fold) bad.push(`${width}px: Style properties is not opened by its address`);
      await o.page.goBack(); await sees(`${width}px, Back`, 'settings', `${at}/settings`);
      await o.page.goForward(); await sees(`${width}px, Forward`, 'style', `${at}/style`);
      await o.page.evaluate((h) => { location.hash = h; }, at); await sees(`${width}px, the page's own address`, 'h1', at);
      await o.page.goBack(); await sees(`${width}px, Back from it`, 'style', `${at}/style`);
      await o.page.evaluate((h) => { location.hash = h; }, `${at}/nothing`); await sees(`${width}px, a part no page has`, 'h1', `${at}/nothing`);
      const was = await look(); await o.page.evaluate(() => { location.hash = '#p2'; }); await settle(o.page); const now = await look(); if (now.h1 !== was.h1 || now.on !== was.on) bad.push(`${width}px, #p2: ${JSON.stringify(now)}`);
    }
    await o.page.setViewportSize({ width: 1500, height: 700 }); await o.page.evaluate((h) => { location.hash = h; }, at); await settle(o.page); await settle(o.page);
    const link = o.page.locator('.site-list a[href$="/settings"]'); await link.click({ timeout: CLICK_MS }); await sees('its link in the list', 'settings', `${at}/settings`);
    await o.page.mouse.move(900, 400); await o.page.mouse.wheel(0, 900); await o.page.waitForTimeout(300); await link.click({ timeout: CLICK_MS }); await sees('its link pressed again after a scroll', 'settings', `${at}/settings`);
    await o.page.reload(); await o.page.waitForFunction(() => customElements.get('shell-app'), null, { timeout: 15000 }).catch(() => {}); await sees('a reload', 'settings', `${at}/settings`);
    await done(o, bad);
    check(!bad.length, `${name}: site: a part's address shows its page with the part under the bar and the focus on its label, wide and narrow, by link, reload, Back and Forward and pressed twice; the folded part opens, and a part no page has is the page`, `${bad.join(' | ')}. route() and showPart() in site/site.js, scroll-padding in site/site.css`);
  });

  // D260. "On this page" under 88 text sizes: by keys alone, open, along the links, one chosen, and Escape; and what Tab reaches is never under the bars
  await line('On this page', async () => {
    const o = await fresh('#/components/select'); const bad = [], tab = name === 'webkit' ? 'Alt+Tab' : 'Tab', back = name === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab'; // Safari's default: plain Tab skips links
    await o.page.setViewportSize({ width: 700, height: 700 }); await settle(o.page);
    const state = () => o.page.evaluate(() => { const p = document.querySelector('ui-popover.site-parts'), at = document.activeElement, r = p.getBoundingClientRect(); return { open: p.matches(':popover-open'), said: document.querySelector('#site-here-button')?.getAttribute('aria-expanded'), on: at?.closest('section[data-section]')?.getAttribute('data-section') || at?.id || at?.getAttribute('href') || at?.localName, inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1, links: p.querySelectorAll('a').length }; });
    const is = (s, want, what) => { if (Object.entries(want).some(([k, v]) => s[k] !== v)) bad.push(`${what}: ${JSON.stringify(s)}, expected ${JSON.stringify(want)}`); };
    await o.page.focus('#site-here-button'); await o.page.keyboard.press('Enter'); await settle(o.page);
    const s = await state(); is(s, { open: true, said: 'true', inside: true }, 'Enter'); if (s.links < 6) bad.push(`it links ${s.links} parts`);
    await o.page.keyboard.press('Escape'); await settle(o.page); is(await state(), { open: false, said: 'false', on: 'site-here-button' }, 'Escape');
    await o.page.keyboard.press('Enter'); await settle(o.page);
    for (let i = 0; i < 12 && (await state()).on !== '#/components/select/settings'; i++) await o.page.keyboard.press(tab);
    is(await state(), { open: true, on: '#/components/select/settings' }, 'Tab to Settings');
    await o.page.keyboard.press('Enter'); await settle(o.page); await settle(o.page); is(await state(), { open: false, on: 'settings' }, 'Enter on Settings');
    // up the page from its end: each stop is below the bars
    for (const width of [700, 1500]) {
      await o.page.setViewportSize({ width, height: 700 }); await settle(o.page); await o.page.evaluate(() => { scrollTo(0, document.documentElement.scrollHeight); const links = document.querySelectorAll('#page a[href]'); /** @type {HTMLElement} */ (links[links.length - 1]).focus(); });
      let stops = 0;
      // read two frames after the press: WebKit moves the focus first and scrolls to it in the next frame, so under load a read at once finds the place it scrolls from (issue 180)
      for (let i = 0; i < 40; i++) { await o.page.keyboard.press(back); await settle(o.page); const hid = await o.page.evaluate(() => { const at = document.activeElement; if (!at?.closest('#page') || at.matches('iframe')) return null; const top = Math.max(...[document.querySelector('.site-bar'), document.querySelector('.site-here')].map((e) => e?.getBoundingClientRect().bottom ?? 0)), r = at.getBoundingClientRect(); return r.top < top - 1 && r.bottom < top + 8 ? `${at.localName} "${(at.getAttribute('aria-label') ?? at.textContent ?? '').trim().slice(0, 30)}" at ${r.top}..${r.bottom} under ${top}` : ''; }); if (hid === null) break; stops++; if (hid) bad.push(`${width}px, ${back}: ${hid}`); }
      if (stops < 10) bad.push(`${width}px: only ${stops} stops were read`);
    }
    await done(o, bad);
    check(!bad.length, `${name}: site: "On this page" opens, closes and leads to a part by keys alone, the focus back on its button or on the part; what ${back} reaches up the page is never under the bar`, `${bad.join(' | ')}. ui-popover.site-parts in site/index.html, the click on .site-sections in site/site.js`);
  });

  // D260. the entries' own pages: each loads its shared script and styles and nothing else, throws nothing, draws its elements, opens a part by #name, folded or not; its head, words, code and tables are read with scripts off
  await line("the entries' own pages", async () => {
    const bad = [], folder = `${base}/site/dist/`, pages = ['components/button', 'components/select', 'patterns/sheet', 'blocks/trigger', 'shells/app', 'components/tier'];
    for (const path of pages) {
      const o = await open(`${folder}${path}.html`); await settle(o.page);
      const got = await o.page.evaluate(async () => { await Promise.all([...document.querySelectorAll('#page *')].map((e) => e.settled)); return { upgraded: !!customElements.get('ui-button') && !!customElements.get('shell-app'), blank: [...document.querySelectorAll('#page ui-icon:not([hidden])')].filter((i) => i.getClientRects().length && !i.querySelector('svg, path') && getComputedStyle(i).maskImage === 'none' && getComputedStyle(i, '::before').maskImage === 'none').length, h1: document.querySelectorAll('h1').length, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, dead: document.querySelectorAll('[data-site="everything"], dialog.site-everything').length }; });
      const other = o.requests.filter((u) => !u.startsWith(folder));
      if (!got.upgraded || got.h1 !== 1 || got.wide > 0 || got.dead || o.errors.length || other.length) bad.push(`${path}.html: ${JSON.stringify(got)} ${[...o.errors, ...other].slice(0, 3).join('; ')}`);
      if (path === 'components/button') {
        await o.page.setViewportSize({ width: 1500, height: 700 }); await settle(o.page);
        const atOn = async (page, id, tries = 20) => { for (let i = 0; ; i++) { await settle(page); const r = await page.evaluate((x) => { const p = document.getElementById(x), bar = document.querySelector('.site-bar').getBoundingClientRect().bottom, fold = p.querySelector('.site-fold'); return { on: document.activeElement?.closest('section')?.id ?? document.activeElement?.localName, gap: p.getBoundingClientRect().top - bar, open: fold ? fold.hasAttribute('open') : true, end: scrollY + innerHeight >= document.documentElement.scrollHeight - 2 }; }, id); const ok = r.on === id && r.gap > -1 && (r.gap < 40 || r.end) && r.open; if (ok || i >= tries) return ok ? '' : `#${id}: ${JSON.stringify(r)}`; await page.waitForTimeout(50); } }, at = (id) => atOn(o.page, id);
        for (const id of ['settings', 'style']) { await o.page.click(`.site-list .site-sections a[href="#${id}"]`, { timeout: CLICK_MS }); const wrong = await at(id); if (wrong) bad.push(`${path}.html, its link: ${wrong}`); }
        await o.page.goBack(); const wrong = await at('settings'); if (wrong) bad.push(`${path}.html, Back: ${wrong}`);
        // as a search result arrives: the page and the folded part in one address, nothing pressed; read once, well after `load`, when the browser has made its own jump to the #name
        // and once with its fonts' stylesheet a moment late: WebKit then runs the page's script before any style of the page applies (site/styled.js), and takes the focus off after `load`
        const slowFonts = (page) => page.route(/\/\/fonts\.googleapis\.com\//, async (r) => { await new Promise((k) => setTimeout(k, 50)); await r.fulfill({ contentType: 'text/css', body: '' }); });
        for (const late of [0, 50]) {
          const straight = await open(`${folder}${path}.html#style`); if (late) await slowFonts(straight.page); await straight.page.setViewportSize({ width: 1500, height: 700 }); if (late) { await straight.page.goto('about:blank'); await straight.page.goto(`${folder}${path}.html#style`); } else await straight.page.reload(); await straight.page.waitForFunction(() => customElements.get('shell-app'), null, { timeout: 15000 }).catch(() => {});
          const landed = await (await straight.page.waitForLoadState('load'), await straight.page.waitForTimeout(late ? 700 : 400), await atOn(straight.page, 'style', 0)); if (landed) bad.push(`${path}.html#style, loaded${late ? `, its fonts ${late}ms late` : ''}: ${landed}`); await straight.page.close();
        }
        await slowFonts(o.page);
        const row = o.page.locator('.site-list a[href="../patterns/table.html"]'); await row.scrollIntoViewIfNeeded(); await o.page.evaluate(() => { document.querySelector('.site-list').scrollTop += 120; }); /* off the middle, where a page's row is put when nothing is kept */ const y0 = await row.evaluate((a) => a.getBoundingClientRect().top); await row.click({ timeout: CLICK_MS }); await o.page.waitForURL('**/table.html'); await o.page.waitForFunction(() => customElements.get('shell-app')); await settle(o.page);
        const y1 = await o.page.evaluate(() => document.querySelector('.site-list a[aria-current="page"]').getBoundingClientRect().top); if (Math.abs(y1 - y0) > 1) bad.push(`${path}.html, Table in its list: the row moved from ${y0} to ${y1}`);
        await o.page.click('.site-list a[href="../patterns/dialog.html"]', { timeout: CLICK_MS }); await o.page.waitForURL('**/dialog.html'); await o.page.waitForLoadState(); const h1 = await o.page.evaluate(() => [location.pathname.split('/').at(-1), document.querySelector('h1')?.textContent, document.querySelector('.site-list a[aria-current="page"]')?.getAttribute('href')].join(' ')); if (!/^dialog\.html dialog\.dialog \.\.\/patterns\/dialog\.html$/i.test(h1)) bad.push(`${path}.html, Dialog in its list: ${h1}`);
      }
      await o.page.close();
    }
    const first = await open('about:blank'), still = await first.page.context().browser().newContext({ javaScriptEnabled: false, viewport: { width: 1500, height: 900 } }); await first.page.close();
    try {
      await still.route((u) => u.hostname !== new URL(base).hostname, (r) => r.abort());
      for (const [path, width] of [...pages.map((p) => [p, 1500]), [pages[0], 380]]) {
        const page = await still.newPage(); await page.setViewportSize({ width, height: 900 }); await page.goto(`${folder}${path}.html`);
        const s = await page.evaluate(() => { const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility === 'visible'; }, sheet = document.querySelector('#page article'), of = (sel) => [...sheet.querySelectorAll(sel)].filter((e) => !e.closest('[data-specimen]')); return { h1: seen(sheet.querySelector('h1')), code: of('[data-section="example"] pre').filter(seen).length === 1, tables: of('table').length, hid: [...of('table tbody tr'), ...of('[data-section] > [data-part="label"]')].filter((e) => !seen(e)).length, wide: document.documentElement.scrollWidth - innerWidth, list: seen(document.querySelector('.site-list')) === innerWidth > 1000, mark: document.querySelector('.site-bar > a').getBoundingClientRect().top, dead: [...document.querySelectorAll('#site-bar-search, #site-bar-settings, #site-here-button, .site-bar block-nav-menu, .site-fold button, main#page [data-part="copy"], #page .site-picks, #page .site-drawing, #page ui-tabs.site-ways > [data-part="list"], #page .site-ways > ui-tab-panel ~ ui-tab-panel, #page [data-press]')].filter((e) => e.getClientRects().length).length + [...document.querySelectorAll('#page [data-case] > *')].filter((e) => !e.getClientRects().length || getComputedStyle(e).pointerEvents !== 'none' || e.tabIndex >= 0 || e.hasAttribute('role') || (getComputedStyle(e).opacity < 1) !== e.hasAttribute('disabled')).length }; });
        if (!s.h1 || !s.code || !s.tables || s.hid || s.wide > 0 || !s.list || !(s.mark >= 0) || s.dead) bad.push(`${path}.html at ${width}px with scripts off: ${JSON.stringify(s)}`);
        await page.close();
      }
    } finally { await still.close(); }
    check(!bad.length, `${name}: site: ${pages.length} entries' own pages load the shared script and styles and nothing else, throw nothing, open a part by #name and lead to one another; with scripts off the head, the example's code and every table row are drawn, and no button that needs a script`, `${bad.join(' | ')}. entryHtml in scripts/build/site-data.mjs, (scripting: none) in site/site.css`);
  });

  // a. Settings opens by Enter and by a click, Escape closes it and focus returns to Settings
  await line('Settings opens and closes', async () => {
    const o = await fresh(); const bad = [];
    const state = () => o.page.evaluate(() => ({ open: document.querySelector('ui-popover.site-settings').matches(':popover-open'), expanded: document.querySelector('#site-bar-settings').getAttribute('aria-expanded'), focus: document.activeElement?.id || document.activeElement?.localName }));
    for (const how of ['Enter', 'a click']) {
      if (how === 'Enter') { if (!(await openPanel(o.page))) bad.push('Enter on Settings opened no popover'); }
      else { await o.page.click('#site-bar-settings', { timeout: CLICK_MS }); await settle(o.page); }
      const open = await state();
      if (!open.open || open.expanded !== 'true') bad.push(`${how}: open ${open.open}, aria-expanded ${open.expanded}; expected open and true`);
      await o.page.keyboard.press('Escape'); await settle(o.page);
      const shut = await state();
      if (shut.open || shut.focus !== 'site-bar-settings') bad.push(`${how}, then Escape: open ${shut.open}, focus on ${shut.focus}; expected closed and focus on site-bar-settings`);
    }
    await done(o, bad);
    check(!bad.length, `${name}: site: Settings in the bar opens its popover by Enter and by a click, and Escape closes it with focus back on Settings`, `${bad.join(' | ')}. Settings is ui-button#site-bar-settings and its popover is ui-popover[for] in site/index.html`);
  });

  // a2. Theme and Material (L-064), from empty storage: the root starts under Affine and no material, Home's primary button in Affine's accent with no cast; choosing a theme that swaps the accent repaints it and writes the theme on the root, choosing Physical casts its shadow;
  //     both are stored and on the root again after a reload, before anything is chosen; choosing a theme again puts its own material back (Flat: no data-material)
  await line('Settings Theme and Material', async () => {
    const o = await fresh(); const bad = [];
    const swap = (await import('./build/themes.mjs')).THEMES.find((t, i) => i > 0 && t.colour?.accent);
    const state = () => o.page.evaluate(() => { const b = document.querySelector('#page ui-button[variant="primary"]'), cs = b ? getComputedStyle(b) : null; return { theme: document.documentElement.getAttribute('data-affine-theme'), material: document.documentElement.getAttribute('data-material'), bg: cs?.backgroundColor ?? null, shadow: cs?.boxShadow ?? null }; });
    const pick = (site, value) => o.page.evaluate(([s, v]) => { const e = document.querySelector(`[data-site="${s}"]`); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [site, value]);
    const first = await state();
    if (first.theme !== 'affine' || first.material !== null || !first.bg || first.shadow !== 'none') bad.push(`from empty storage: theme ${first.theme}, material ${first.material}, the button's cast ${first.shadow}; expected affine, none and none`);
    if (swap) {
      await pick('look', swap.id); await settle(o.page);
      const s1 = await state();
      if (s1.theme !== swap.id) bad.push(`Theme ${swap.id}: the root carries ${s1.theme}`);
      if (s1.bg === first.bg) bad.push(`Theme ${swap.id}: the primary button is still ${s1.bg}`);
    }
    await pick('material', 'physical'); await settle(o.page);
    const s2 = await state();
    if (s2.material !== 'physical' || s2.shadow === 'none') bad.push(`Material physical: data-material ${s2.material}, the button's cast ${s2.shadow}`);
    await o.page.reload(); await o.page.waitForFunction(() => customElements.get('ui-button'), null, { timeout: 15000 }).catch(() => {}); await settle(o.page);
    const s3 = await state();
    if (s3.theme !== (swap?.id ?? 'affine') || s3.material !== 'physical' || s3.shadow === 'none') bad.push(`after a reload: theme ${s3.theme}, material ${s3.material}, cast ${s3.shadow}; expected ${swap?.id ?? 'affine'}, physical and a cast`);
    const shown = await o.page.evaluate(() => [document.querySelector('[data-site="look"]').value, document.querySelector('[data-site="material"]').value]);
    if (shown[0] !== (swap?.id ?? 'affine') || shown[1] !== 'physical') bad.push(`after a reload Settings shows ${shown.join(' and ')}`);
    await pick('look', 'affine'); await settle(o.page);
    const s4 = await state();
    if (s4.theme !== 'affine' || s4.material !== null || s4.shadow !== 'none' || s4.bg !== first.bg) bad.push(`Theme Affine again: theme ${s4.theme}, material ${s4.material}, cast ${s4.shadow}, button ${s4.bg}; expected Affine's own, Flat`);
    await o.page.evaluate(() => { try { localStorage.clear(); } catch {} });
    await done(o, bad);
    check(!bad.length, `${name}: site: Settings' Theme puts the theme on the root and repaints the page, its Material casts under Physical, both stored and applied again on load, and a theme chosen again brings its own material back`, `${bad.join(' | ')}. Theme and Material are wired in site/site.js; their options are written by siteHtml in scripts/build/site-data.mjs`);
  });

  // b. the popover under Settings, inside the viewport at 320, 380 and 1340px, its right edge on Settings' (at 1340), no shadow
  await line('the Settings popover placement', async () => {
    const o = await fresh(); const bad = [];
    for (const width of [320, 380, 400, 1340]) {
      await o.page.setViewportSize({ width, height: 900 }); await settle(o.page);
      if (!(await openPanel(o.page))) { bad.push(`${width}px: Enter on Settings opened no popover`); continue; }
      const g = await o.page.evaluate(() => { const box = (e) => e.getBoundingClientRect().toJSON(); const p = document.querySelector('ui-popover.site-settings'); return { b: box(document.querySelector('#site-bar-settings')), p: box(p), bar: box(document.querySelector('.site-bar')), nav: box(document.querySelector('.site-bar block-nav-menu')), fold: document.querySelector('.site-bar').hasAttribute('data-fold'), w: document.documentElement.clientWidth, hh: innerHeight, shadow: getComputedStyle(p).boxShadow, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
      if (g.p.left < -0.5 || g.p.right > g.w + 0.5 || g.p.top < -0.5 || g.p.bottom > g.hh + 0.5) bad.push(`${width}px: the popover runs ${Math.round(g.p.left)}..${Math.round(g.p.right)} and ${Math.round(g.p.top)}..${Math.round(g.p.bottom)} in ${g.w} by ${g.hh}`);
      if (g.p.top < g.b.bottom - 0.5) bad.push(`${width}px: the popover starts at ${g.p.top}, above Settings' bottom ${g.b.bottom}`);
      // folded, the tabs are a row under Settings: the popover opens under the bar's last line, never over a tab (L-029)
      if (width < 1340 && !g.fold) bad.push(`${width}px: the bar is not folded, so the line below reads nothing`);
      if (g.fold && g.p.top < g.nav.bottom - 0.5) bad.push(`${width}px: the popover starts at ${g.p.top} and covers the tab row (${g.nav.top}..${g.nav.bottom})`);
      if (width === 1340 && Math.abs(g.p.right - g.b.right) > 1) bad.push(`${width}px: the popover's right edge is ${g.p.right}, Settings' is ${g.b.right}`);
      if (g.shadow !== 'none') bad.push(`${width}px: a box-shadow on the popover: ${g.shadow}`);
      if (g.wide > 0) bad.push(`${width}px: the page scrolls sideways by ${g.wide}px with the popover open`);
      await o.page.keyboard.press('Escape'); await settle(o.page);
    }
    await done(o, bad);
    check(!bad.length, `${name}: site: Settings' popover opens under it, inside the viewport at 320, 380, 400 and 1340px, with its right edge on Settings' at 1340px, under the folded bar's tab row at 320 to 400px, and has no box-shadow`,`${bad.join(' | ')}. The popover's width and place are in site/site.css`);
  });

  // c. Theme: the panel's select writes data-theme and changes the mid rung, under the published frame's host style too, and a reload keeps it; Text size writes the root font size, kept by a reload
  await line('the settings', async () => {
    const bad = [];
    for (const host of [false, true]) {
      const o = await fresh('#/components/button', { host });
      const paper = () => o.page.evaluate(() => getComputedStyle(document.querySelector('shell-app')).backgroundColor);
      const before = await paper();
      await openPanel(o.page);
      await o.page.click('ui-select[data-site="theme"]', { timeout: CLICK_MS }); await settle(o.page);
      await o.page.click('ui-select[data-site="theme"] ui-option[value="dark"]', { timeout: CLICK_MS }); await settle(o.page);
      const dark = await paper(), attr = await o.page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      if (attr !== 'dark' || dark === before) bad.push(`${host ? 'under the host style' : 'alone'}: data-theme ${attr}, the mid rung ${before} then ${dark}; expected dark and another colour`);
      if (!host) {
        await o.page.focus('ui-slider[data-site="size"]'); await o.page.keyboard.press('End');
        await settle(o.page);
        const read = () => o.page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), size: getComputedStyle(document.documentElement).fontSize }));
        const now = await read();
        await o.page.reload(); await o.page.waitForFunction(() => customElements.get('ui-popover'), null, { timeout: 15000 }).catch(() => {}); await settle(o.page);
        const kept = await read();
        for (const [when, v] of [['set', now], ['after a reload', kept]]) if (v.theme !== 'dark' || v.size !== '22px') bad.push(`${when}: theme ${v.theme}, root font size ${v.size}; expected dark and 22px`);
      }
      await done(o, bad);
    }
    check(!bad.length, `${name}: site: the panel's Theme select writes data-theme and changes the mid rung (alone and under the published frame's host style); Text size at its end is a 22px root; a reload keeps both`, `${bad.join(' | ')}. The settings are wired in site/site.js`);
  });

  // c2. Width (L-029): each width of WIDTHS, picked in a window wider than all of them, makes the root that wide (the box the page's container queries read), folds the bar as a window of that width does, keeps the grid overlay on the page, and survives a reload; Full takes the constraint off and stores none
  await line('the Width setting', async () => {
    const o = await fresh('#/components/button'); const bad = [];
    const widest = Math.max(...WIDTHS) + 400;
    const foldAt = {};
    for (const w of WIDTHS) { await o.page.setViewportSize({ width: w, height: 900 }); await settle(o.page); await settle(o.page); foldAt[w] = await o.page.evaluate(() => document.querySelector('.site-bar').hasAttribute('data-fold')); }
    await o.page.setViewportSize({ width: widest, height: 900 }); await settle(o.page);
    const read = () => o.page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const d = document.documentElement, r = d.getBoundingClientRect(), g = document.querySelector('.site-grid');
      d.setAttribute('data-grid', ''); const gr = g.getBoundingClientRect(); d.removeAttribute('data-grid');
      let stored = null; try { stored = JSON.parse(localStorage.getItem('affine-ui-site') ?? '{}').width ?? null; } catch {}
      // The window around a narrowed page keeps the page's own ground, the mid rung, and the page draws no edge (L-056, D69's "The area around the page stays the page's own colour, with no edge"): the canvas takes the root's background.
      const probe = document.createElement('i'); probe.style.backgroundColor = 'var(--color-mid)'; document.body.append(probe); const paper = getComputedStyle(probe).backgroundColor; probe.remove();
      const bcs = getComputedStyle(document.body), edge = [d, document.body].map((e) => getComputedStyle(e)).some((cs) => cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || parseFloat(bcs.borderLeftWidth) > 0 || parseFloat(bcs.borderRightWidth) > 0;
      return { left: r.left, width: r.width, win: d.clientWidth, grid: [gr.left, gr.right], fold: document.querySelector('.site-bar').hasAttribute('data-fold'), value: document.querySelector('ui-select[data-site="width"]')?.value, stored, wide: d.scrollWidth - d.clientWidth, ground: getComputedStyle(d).backgroundColor, paper, edge };
    });
    const full = await read();
    if (full.width !== full.win || full.value !== 'full' || full.stored !== null) bad.push(`from empty storage: the root is ${full.width}px in a ${full.win}px window, the select reads ${full.value}, storage holds ${full.stored}; expected the window's width, full and nothing`);
    const pick = async (value, byKey) => {
      if (!(await openPanel(o.page))) { bad.push(`${value}: no popover`); return; }
      if (byKey) { await o.page.focus('ui-select[data-site="width"]'); await o.page.keyboard.press(byKey); await settle(o.page); await o.page.keyboard.press('Enter'); }
      else { await o.page.click('ui-select[data-site="width"]', { timeout: CLICK_MS }); await settle(o.page); await o.page.click(`ui-select[data-site="width"] ui-option[value="${value}"]`, { timeout: CLICK_MS }); }
      await settle(o.page); await o.page.keyboard.press('Escape'); await settle(o.page);
    };
    for (const w of WIDTHS) {
      await pick(String(w), w === WIDTHS.at(-1) ? 'End' : null); // the last by the keyboard: End opens the list on its last option, Enter picks it
      for (const when of ['picked', 'after a reload']) {
        if (when !== 'picked') { await o.page.reload(); await o.page.waitForFunction(() => customElements.get('ui-select'), null, { timeout: 15000 }).catch(() => {}); await settle(o.page); }
        const r = await read();
        if (Math.abs(r.width - w) > 0.01) bad.push(`${w}px ${when}: the root is ${r.width}px wide`);
        if (Math.abs(r.left - (r.win - w) / 2) > 0.5) bad.push(`${w}px ${when}: the root starts at ${r.left}, not centred in the ${r.win}px window`);
        if (Math.abs(r.grid[0] - r.left) > 0.5 || Math.abs(r.grid[1] - (r.left + r.width)) > 0.5) bad.push(`${w}px ${when}: the grid overlay runs ${r.grid.join('..')}, the page ${r.left}..${r.left + r.width}`);
        if (r.fold !== foldAt[w]) bad.push(`${w}px ${when}: the bar is ${r.fold ? '' : 'not '}folded, a ${w}px window ${foldAt[w] ? 'folds' : 'does not fold'} it`);
        if (r.value !== String(w) || r.stored !== w) bad.push(`${w}px ${when}: the select reads ${r.value}, storage holds ${r.stored}`);
        if (r.wide > 0) bad.push(`${w}px ${when}: the window scrolls sideways by ${r.wide}px`);
        if (r.ground !== r.paper) bad.push(`${w}px ${when}: the window around the page is ${r.ground}, not the page's paper ${r.paper}`);
        if (r.edge) bad.push(`${w}px ${when}: the page draws an edge (an outline or a side border on the root or the body)`);
      }
    }
    await pick('full', 'Home');
    const back = await read();
    if (back.width !== back.win || back.value !== 'full' || back.stored !== null) bad.push(`Full by the keyboard: the root is ${back.width}px in a ${back.win}px window, the select reads ${back.value}, storage holds ${back.stored}; expected the window's width, full and nothing`);
    await done(o, bad);
    check(!bad.length, `${name}: site: Settings' Width at ${WIDTHS.join(', ')}px (the last and Full by the keyboard) makes the root that wide and centred in a ${widest}px window on the page's own mid rung with no edge, folds the bar as a window of that width does, keeps the grid overlay on the page, and a reload keeps it; Full takes it off and stores nothing`, `${bad.join(' | ')}. The setting is wired in site/site.js and drawn by html[data-width] in site/site.css`);
  });

  // c3. Tier (L-194, D114): Settings' Tier draws the live previews (each sheet's Specimens, the Size by state matrix, a block's and a shell's) at their size plus the tier's text step and under its multiplier, each caption naming that size and the tier,
  // and nothing else: the page's text, the bar and Settings keep their size. Product restores the build's sizes and captions and stores nothing; a reload keeps the tier; the three-tiers story's specimens are the tiers and stay.
  await line('the Tier setting', async () => {
    const o = await fresh('#/components/button'); const bad = [];
    const STEP = { product: 0, content: 2, brand: 4 }, MULT = { product: 1, content: 1.5, brand: 2 };
    const read = () => o.page.evaluate(() => {
      const scopes = [...document.querySelectorAll('#page .scope[data-specimen]:not([data-preview])')];
      const size = (e) => parseFloat(getComputedStyle(e).fontSize);
      return { n: scopes.length, specimens: scopes.map((s) => ({ size: size(s), tier: getComputedStyle(s).getPropertyValue('--tiers-base').trim(), own: !!s.querySelector('ui-tier'), cap: s.closest('figure')?.querySelector('figcaption')?.textContent ?? null })), h1: size(document.querySelector('#page h1')), bar: size(document.querySelector('.site-bar')), panel: size(document.querySelector('ui-popover.site-settings')), attr: document.documentElement.getAttribute('data-tier'), stored: (() => { try { return JSON.parse(localStorage.getItem('affine-ui-site') ?? '{}').tier ?? null; } catch { return null; } })(), value: document.querySelector('ui-select[data-site="tier"]')?.value };
    });
    const go = async (hash) => { await o.page.evaluate((h) => { location.hash = h; }, hash); await settle(o.page); await settle(o.page); };
    const pick = async (value) => { await o.page.evaluate((v) => { const e = document.querySelector('[data-site="tier"]'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, value); await settle(o.page); await settle(o.page); };
    const label = (t) => `${t[0].toUpperCase()}${t.slice(1)}`;
    const check1 = (where, base, got, t) => {
      if (got.n !== base.n || !got.n) bad.push(`${where} under ${t}: ${got.n} specimens, ${base.n} under Product`);
      got.specimens.forEach((g, i) => {
        const b = base.specimens[i]; if (!b || b.cap === null) return;
        const fixed = /control/.test(b.cap) || /three-tiers/.test(where) || b.own;
        const want = fixed ? b.size : b.size + STEP[t];
        if (Math.abs(g.size - want) > 0.01) bad.push(`${where} specimen "${b.cap}" under ${t}: drawn at ${g.size}px, expected ${want}px`);
        if (!fixed && t !== 'product' && Math.abs(Number(g.tier) - MULT[t]) > 0.001) bad.push(`${where} specimen "${b.cap}" under ${t}: --tiers-base is ${g.tier}, expected ${MULT[t]}`);
        if (t === 'product' && !fixed && g.tier !== b.tier) bad.push(`${where} specimen "${b.cap}" under product: --tiers-base is ${g.tier}, the build's is ${b.tier} (the tier class stayed)`);
        if (fixed || t === 'product') { if (g.cap !== b.cap) bad.push(`${where} specimen "${b.cap}" under ${t}: captioned "${g.cap}", it should read as under Product`); }
        else if (!(g.cap ?? '').includes(`${want}px`) || !(g.cap ?? '').includes(`(${label(t)})`)) bad.push(`${where} specimen "${b.cap}" under ${t}: captioned "${g.cap}", which does not name ${want}px and (${label(t)})`);
      });
      if (got.h1 !== base.h1 || got.bar !== base.bar || got.panel !== base.panel) bad.push(`${where} under ${t}: the head, the bar or Settings changed size (${base.h1}, ${base.bar}, ${base.panel} became ${got.h1}, ${got.bar}, ${got.panel})`);
    };
    const pages = ['/components/button', '/stories/matrix', '/blocks/index', '/shells/app', '/stories/three-tiers', '/stories/nesting', '/components/tier'];
    const product = {};
    const empty = await read();
    if (empty.attr !== null || empty.stored !== null || empty.value !== 'product') bad.push(`from empty storage: data-tier ${empty.attr}, storage ${empty.stored}, the select reads ${empty.value}; expected none, none and product`);
    for (const p of pages) { await go(`#${p}`); product[p] = await read(); }
    for (const t of ['content', 'brand']) {
      await go('#/components/button'); await pick(t);
      for (const p of pages) { await go(`#${p}`); check1(p, product[p], await read(), t); }
      const kept = await read(); if (kept.attr !== t || kept.stored !== t || kept.value !== t) bad.push(`${t}: data-tier ${kept.attr}, storage ${kept.stored}, the select reads ${kept.value}`);
      await o.page.reload(); await o.page.waitForFunction(() => customElements.get('ui-select'), null, { timeout: 15000 }).catch(() => {}); await settle(o.page); await settle(o.page);
      for (const p of pages) { await go(`#${p}`); check1(`${p} after a reload`, product[p], await read(), t); }
    }
    await go('#/components/button'); await pick('product');
    for (const p of pages) { await go(`#${p}`); const r = await read(); check1(`${p} back to Product`, product[p], r, 'product'); if (r.attr !== null || r.stored !== null) bad.push(`${p} back to Product: data-tier ${r.attr}, storage ${r.stored}; expected none`); }
    await done(o, bad);
    check(!bad.length, `${name}: site: Settings' Tier at Content and Brand draws every live preview of a component, the matrix, a block and a shell at its size plus 2 or 4px under the tier's multiplier with its caption naming that size and the tier, leaves the head, the bar and Settings and the three-tiers story as they are, survives a reload, and Product restores the build and stores nothing`, `${bad.slice(0, 6).join(' | ')}${bad.length > 6 ? ` | and ${bad.length - 6} more` : ''}. The setting is tierSpecimens in site/site.js; the steps and multipliers are tokens/tiers`);
  });

  // d. at 380px and 22px text set from the panel, Home, the components page and the open modal index do not scroll sideways
  await line('the narrow page', async () => {
    const o = await fresh(); const bad = [];
    await o.page.setViewportSize({ width: 380, height: 800 });
    await openPanel(o.page);
    await o.page.focus('ui-slider[data-site="size"]'); await o.page.keyboard.press('End'); await settle(o.page);
    const wide = (where) => o.page.evaluate((w) => { const d = document.documentElement; return d.scrollWidth > d.clientWidth ? `${w}: ${d.scrollWidth}px wide in ${d.clientWidth}` : ''; }, where);
    for (const hash of ['#/', '#/components']) { await o.page.evaluate((h) => { location.hash = h; }, hash); await settle(o.page); const w = await wide(hash); if (w) bad.push(w); }
    await openPanel(o.page);
    // a press: at 22px text the popover scrolls inside itself, and with an anchor-size() cap WebKit reset that scroll on the press, which then landed elsewhere (L-029)
    await o.page.click('[data-site="everything"]', { timeout: CLICK_MS }); await settle(o.page);
    const dlg = await o.page.evaluate(() => { const d = document.querySelector('dialog.site-everything'); const r = d.getBoundingClientRect(); return { open: d.open, left: r.left, right: r.right, w: innerWidth, size: getComputedStyle(document.documentElement).fontSize }; });
    if (!dlg.open) bad.push('the modal index did not open');
    else if (dlg.left < -0.5 || dlg.right > dlg.w + 0.5) bad.push(`the modal index runs from ${dlg.left} to ${dlg.right} in ${dlg.w}`);
    const w = await wide('the modal index open'); if (w) bad.push(w);
    // the index is the scroller: the dialog itself holds still (its content fits) while the index's rows run past its box
    const sc = await o.page.evaluate(() => { const d = document.querySelector('dialog.site-everything'), i = d.querySelector('block-index'); return { dlg: d.scrollHeight - d.clientHeight, dlgX: d.scrollWidth - d.clientWidth, idx: i.scrollHeight - i.clientHeight, over: getComputedStyle(i).overflowY }; });
    if (sc.dlg > 1 || sc.dlgX > 1 || sc.idx <= 1) bad.push(`the modal index at 380px: the dialog scrolls by ${sc.dlg}px (sideways ${sc.dlgX}px) and the index by ${sc.idx}px (overflow ${sc.over}); expected the dialog still and the index scrolling`);
    if (dlg.size !== '22px') bad.push(`the root font size is ${dlg.size}, not 22px`);
    await done(o, bad);
    check(!bad.length, `${name}: site: at 380px with 22px text set from the panel, Home, the components page and the open modal index do not scroll sideways`, `${bad.join(' | ')}. A wide table scrolls inside its sheet part or inside the dialog's block-index (site/site.css)`);
  });

  // d2. at 320 and 380px and at 14 and 22px text, every control of the popover fits its width
  await line('the Settings popover at 380px', async () => {
    const o = await fresh(); const bad = [];
    for (const width of [320, 380]) for (const size of [14, 22]) {
      await o.page.setViewportSize({ width, height: 800 });
      await o.page.evaluate((f) => { document.documentElement.style.fontSize = `${f}px`; }, size);
      await settle(o.page);
      if (!(await openPanel(o.page))) { bad.push(`${width}px, ${size}px: no popover`); continue; }
      const g = await o.page.evaluate(() => {
        const p = document.querySelector('ui-popover.site-settings'), pr = p.getBoundingClientRect(), cs = getComputedStyle(p);
        const inner = pr.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
        const out = [...p.querySelectorAll('ui-slider, ui-select, ui-button, ui-field')].filter((c) => c.getBoundingClientRect().right > inner + 0.5).map((c) => `${c.localName}[${c.dataset.site ?? ''}] ${Math.round(c.getBoundingClientRect().width)}px`);
        // and in the block axis (L-029): under the folded bar's tab row, inside the window, its last control (Tune) reached by scrolling inside it
        const nav = document.querySelector('.site-bar block-nav-menu').getBoundingClientRect(), fold = document.querySelector('.site-bar').hasAttribute('data-fold');
        p.scrollTop = p.scrollHeight; const tune = p.querySelector('[data-site="tune"]').getBoundingClientRect(), r2 = p.getBoundingClientRect(); p.scrollTop = 0;
        const block = [fold && r2.top < nav.bottom - 0.5 && `it starts at ${r2.top}, over the tab row (${nav.top}..${nav.bottom})`, r2.bottom > innerHeight + 0.5 && `it ends at ${r2.bottom}, past the window's ${innerHeight}`, (tune.bottom > r2.bottom + 0.5 || tune.bottom > innerHeight + 0.5) && `Tune ends at ${tune.bottom}, out of reach`].filter(Boolean);
        return { side: p.scrollWidth - p.clientWidth, out, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, block };
      });
      if (g.side > 0 || g.out.length || g.doc > 0) bad.push(`${width}px, ${size}px: the popover scrolls sideways by ${g.side}px, the page by ${g.doc}px; past its content: ${g.out.join(', ') || 'none'}`);
      if (g.block.length) bad.push(`${width}px, ${size}px: ${g.block.join('; ')}`);
      await o.page.keyboard.press('Escape'); await settle(o.page);
    }
    await done(o, bad);
    check(!bad.length, `${name}: site: at 320 and 380px with 14 and 22px text every control in Settings' popover fits its content width, neither it nor the page scrolls sideways, and it opens under the folded tab row, inside the window, with Tune reached by scrolling inside it`,`${bad.join(' | ')}. The slider's width is site.css's --slider-width`);
  });

  // e. the modal index: "sel" filters; Down reaches the rows, which arrows move over, and Enter on ui-select's row goes to its page and closes the dialog; Escape closes a row's preview, then the dialog, and focus is on Settings; no shadow on the dialog or the preview
  await line('the modal index', async () => {
    const o = await fresh(); const bad = [];
    const showAll = async () => { await openPanel(o.page); await o.page.click('[data-site="everything"]', { timeout: CLICK_MS }); await settle(o.page); };
    await showAll();
    const total = await o.page.evaluate(() => document.querySelector('dialog.site-everything block-index')?.count);
    await o.page.keyboard.type('sel'); await settle(o.page);
    const shown = await o.page.evaluate(() => ({ count: document.querySelector('dialog.site-everything block-index').count, hrefs: [...document.querySelectorAll('dialog.site-everything tbody > tr')].filter((tr) => !tr.hidden && !tr.querySelector(':scope > th[scope="rowgroup"]')).map((tr) => tr.querySelector('a').getAttribute('href')) }));
    if (!(shown.count < total) || !shown.hrefs.includes('#/components/select')) bad.push(`"sel" shows ${shown.count} of ${total} rows (${shown.hrefs.join(', ')}); expected fewer, ui-select's among them`);
    await o.page.keyboard.press('ArrowDown');
    const first = await o.page.evaluate(() => document.activeElement?.getAttribute('href'));
    if (first !== shown.hrefs[0]) bad.push(`Down from the search focused ${first}, expected the first row shown, ${shown.hrefs[0]}`);
    // the filter reads each row's summary too, so the first row "sel" shows need not be ui-select's: Down walks to it
    const toSelect = async () => { for (let i = 0; i <= Math.max(total, shown.hrefs.length) && (await o.page.evaluate(() => document.activeElement?.getAttribute('href'))) !== '#/components/select'; i++) await o.page.keyboard.press('ArrowDown'); await settle(o.page); };
    await toSelect();
    const shadows = await o.page.evaluate(() => [getComputedStyle(document.querySelector('dialog.site-everything')).boxShadow, getComputedStyle(document.querySelector('dialog.site-everything .preview')).boxShadow, (() => { const p = document.querySelector('dialog.site-everything .preview'); return p.matches(':popover-open') || (!p.hasAttribute('popover') && p.getClientRects().length > 0); })(), document.activeElement?.getAttribute('href')]);
    if (shadows[3] !== '#/components/select') bad.push(`Down never reached ui-select's row (focus on ${shadows[3]})`);
    if (!shadows[2]) bad.push("ui-select's row, focused by a key, opened no preview in the modal");
    if (shadows[0] !== 'none' || shadows[1] !== 'none') bad.push(`a box-shadow on the modal or its preview: ${shadows[0]} / ${shadows[1]}`);
    await o.page.keyboard.press('Enter'); await settle(o.page); await settle(o.page);
    const went = await o.page.evaluate(() => ({ hash: location.hash, open: document.querySelector('dialog.site-everything').open, h1: document.activeElement === document.querySelector('#page h1') }));
    if (went.hash !== '#/components/select' || went.open || !went.h1) bad.push(`Enter on ui-select's row: hash ${went.hash}, dialog ${went.open ? 'open' : 'closed'}, focus ${went.h1 ? 'on' : 'not on'} the page's h1; expected #/components/select, closed, on`);
    await showAll();
    const again = await o.page.evaluate(() => { const i = document.querySelector('dialog.site-everything block-index'); return { count: i.count, query: i.querySelector('[data-part="search"]').value, focus: document.activeElement === i.querySelector('[data-part="search"]') || i.querySelector('[data-part="search"]').contains(document.activeElement) }; });
    if (again.count !== total || again.query) bad.push(`the second open: ${again.count} of ${total} rows with "${again.query}" typed; expected every row and an empty search`);
    if (!again.focus) bad.push('the second open: focus is not in the search');
    // the row of the page already shown: the dialog closes and the h1 takes focus, as after any other pick
    await toSelect();
    await o.page.keyboard.press('Enter'); await settle(o.page); await settle(o.page);
    const same = await o.page.evaluate(() => ({ hash: location.hash, open: document.querySelector('dialog.site-everything').open, h1: document.activeElement === document.querySelector('#page h1') }));
    if (same.hash !== '#/components/select' || same.open || !same.h1) bad.push(`Enter on the row of the page shown: hash ${same.hash}, dialog ${same.open ? 'open' : 'closed'}, focus ${same.h1 ? 'on' : 'not on'} the h1; expected #/components/select, closed, on`);
    await showAll();
    await toSelect();
    const esc = [];
    for (let i = 0; i < 2; i++) { await o.page.keyboard.press('Escape'); await settle(o.page); esc.push(await o.page.evaluate(() => ({ preview: (() => { const p = document.querySelector('dialog.site-everything .preview'); return p.matches(':popover-open') || (!p.hasAttribute('popover') && p.getClientRects().length > 0); })(), open: document.querySelector('dialog.site-everything').open, handle: document.activeElement === document.querySelector('#site-bar-settings') }))); }
    if (esc[0].preview || !esc[0].open) bad.push(`the first Escape: preview ${esc[0].preview ? 'open' : 'closed'}, dialog ${esc[0].open ? 'open' : 'closed'}; expected the preview closed and the dialog open`);
    if (esc[1].open || !esc[1].handle) bad.push(`the second Escape: dialog ${esc[1].open ? 'open' : 'closed'}, focus ${esc[1].handle ? 'on' : 'not on'} Settings; expected closed, on`);
    await done(o, bad);
    check(!bad.length, `${name}: site: in the modal index "sel" filters, Down goes to the first row shown, arrows reach ui-select's row, whose preview opens, and Enter goes to #/components/select with the dialog closed and the h1 focused; Escape closes the preview, then the dialog, with focus on the handle; the dialog opens empty on every row each time, and the row of the page shown closes it and focuses the h1; no box-shadow on the modal or the preview`, `${bad.join(' | ')}. The dialog and its wiring are in site/index.html and site/site.js; the rows are block-index's`);
  });

  // f. a Home row's preview opens from its link and a control inside it can be operated
  await line('the row preview', async () => {
    const o = await fresh(); const bad = [];
    await o.page.evaluate(() => document.querySelector('#page block-index a[href="#/components/switch"]').focus());
    await settle(o.page);
    const opened = await o.page.evaluate(() => { const p = document.querySelector('#page block-index > [data-part="stage"] > .preview'); return { open: !!p && (p.matches(':popover-open') || (!p.hasAttribute('popover') && p.getClientRects().length > 0)), has: !!p?.querySelector('ui-switch'), checked: p?.querySelector('ui-switch')?.checked }; });
    if (!opened.open || !opened.has) bad.push(`focus on ui-switch's row: preview ${opened.open ? 'open' : 'closed'}, ${opened.has ? 'holding' : 'not holding'} a ui-switch`);
    await o.page.keyboard.press('Tab'); await o.page.keyboard.press('Space'); await settle(o.page);
    const after = await o.page.evaluate(() => { const sw = document.querySelector('#page block-index > [data-part="stage"] > .preview ui-switch'); return { focus: document.activeElement === sw, checked: sw?.checked }; });
    if (!after.focus || after.checked === opened.checked) bad.push(`Tab then Space in the preview: focus ${after.focus ? 'on' : 'not on'} its ui-switch, checked ${opened.checked} then ${after.checked}`);
    // L-053: the group headings after the row are Tab stops now, and the preview still comes first: Shift+Tab from it goes back to the row, and Tab past it to the next stop after the row, the Patterns heading
    const where = () => o.page.evaluate(() => document.activeElement?.getAttribute?.('href') ?? document.activeElement?.localName ?? null);
    await o.page.keyboard.press('Shift+Tab'); await settle(o.page);
    const back = await where();
    if (back !== '#/components/switch') bad.push(`Shift+Tab from the preview's ui-switch lands on ${back}, not its row`);
    await o.page.keyboard.press('Tab'); await settle(o.page); await o.page.keyboard.press('Tab'); await settle(o.page);
    const past = await where();
    if (past !== '#/patterns') bad.push(`Tab past the preview's ui-switch lands on ${past}, not the next group's heading (#/patterns)`);
    await done(o, bad);
    check(!bad.length, `${name}: site: a Home row's preview opens when its link is focused, Tab enters it before the next group's heading and Space toggles the ui-switch inside; Shift+Tab goes back to the row, Tab past it to the next heading`, `${bad.join(' | ')}. The row's template is written by previewHtml in site/pages.mjs; the preview is block-index's`);
  });

  // f2. L-036, L-037 (D72): where the index holds a stage (the rest of the body past a list of three columns, which hold a sidebar, where the rest holds 9H) the list is a column of names and a row's preview stands on the stage under the row's sentence and status, centred, not tied to its row, and stays when the pointer leaves the rows; the row is filled with the tint. Where it does not, the preview floats over the rows: no row moves, nothing scrolls sideways. Hover, a press and focus open it in both; after Escape the next hover opens it again
  await line('row previews on the stage and floating', async () => {
    const o = await fresh('', { host: true }); const bad = [];
    const rowsOf = (scope) => o.page.evaluate((sc) => [...document.querySelectorAll(`${sc} block-index tbody > tr`)].filter((tr) => !tr.hidden && tr.querySelector(':scope > td a[href]') && tr.getClientRects().length).map((tr) => { const r = tr.getBoundingClientRect(); return { href: tr.querySelector('a[href]').getAttribute('href'), top: r.top, bottom: r.bottom, left: r.left, right: r.right }; }), scope);
    const shown = (scope) => o.page.evaluate((sc) => {
      const bi = document.querySelector(`${sc} block-index`), pv = bi?.querySelector(':scope > [data-part="stage"] > .preview'), st = bi?.querySelector(':scope > [data-part="stage"]');
      if (!pv || !(pv.matches(':popover-open') || (!pv.hasAttribute('popover') && pv.getClientRects().length))) return null;
      const r = pv.getBoundingClientRect(), s = st.getBoundingClientRect(), t = bi.querySelector('table').getBoundingClientRect(), sheet = document.querySelector('#page article.sheet')?.getBoundingClientRect(), row = bi.previewRow;
      const bcs = getComputedStyle(bi), bb = bi.getBoundingClientRect(), content = [bb.left + parseFloat(bcs.paddingLeft) + parseFloat(bcs.borderLeftWidth), bb.right - parseFloat(bcs.paddingRight) - parseFloat(bcs.borderRightWidth)];
      const caption = [...(pv.querySelector(':scope > [data-part="caption"]')?.children ?? [])].map((p) => p.textContent.replace(/\s+/g, ' ').trim());
      const others = row ? [...row.cells].slice(1).map((c) => c.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean) : [];
      const drawnAfter = [...bi.querySelector('table').querySelectorAll(':scope > thead > tr, :scope > tbody > tr:not([hidden])')].flatMap((tr) => [...tr.children].slice(1)).filter((c) => c.getClientRects().length).length;
      const tint = (() => { const i = document.createElement('i'); i.style.color = 'var(--color-tint)'; bi.append(i); const c = getComputedStyle(i).color; i.remove(); return c; })();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, stage: [s.left, s.top, s.right, s.bottom], table: t.right, sheetLeft: sheet?.left, sheetRight: sheet?.right, popover: pv.hasAttribute('popover'), staged: bi.matches(':state(staged)'), row: row?.querySelector('a[href]')?.getAttribute('href'), filled: !!row && getComputedStyle(row.cells[0]).backgroundColor === tint, view: innerHeight, side: document.documentElement.scrollWidth - document.documentElement.clientWidth, tableLeft: t.left, content, caption, others, drawnAfter, card: !!pv.querySelector(':scope > [data-part="card"]'), pad: parseFloat(getComputedStyle(pv).marginBlockStart), gap: parseFloat(getComputedStyle(pv).rowGap) || 0, cap: (() => { const c = pv.querySelector(':scope > [data-part="caption"]')?.getBoundingClientRect(); return c && [c.left, c.top, c.right, c.bottom]; })(), cardBox: (() => { const c = pv.querySelector(':scope > [data-part="card"]')?.getBoundingClientRect(); return c && [c.left, c.top, c.right, c.bottom]; })() };
    }, scope);
    const at = (selector) => o.page.evaluate((s) => { const a = document.querySelector(s); a.scrollIntoView({ block: 'center' }); const r = a.getBoundingClientRect(); return { x: r.left + 4, y: r.top + r.height / 2 }; }, selector);
    const rest = async (selector) => { // a trusted mouse: from far away onto the row's text, two moves, then still
      const box = await at(selector);
      await o.page.mouse.move(2, 2); await o.page.mouse.move(box.x - 2, box.y); await o.page.mouse.move(box.x, box.y); await o.page.waitForTimeout(500); await settle(o.page);
    };
    const pick = (scope) => o.page.evaluate((sc) => { const as = [...document.querySelectorAll(`${sc} block-index tbody > tr`)].filter((tr) => !tr.hidden && tr.querySelector(':scope > td template[data-part="preview"]') && tr.getClientRects().length).map((tr) => tr.querySelector('a[href]').getAttribute('href')); return [as[0], as[Math.floor(as.length / 2)], as[as.length - 1]]; }, scope);
    const covers = (pv, rows) => rows.filter((r) => pv.left < r.right - 0.5 && pv.right > r.left + 0.5 && pv.top < r.bottom - 0.5 && pv.bottom > r.top + 0.5);
    // the group fills the part of the stage in the window (the modal's: its own scroller, so the sides only), less one stage padding: the caption at its top start, the specimen centred across it and down in the height under the caption
    const fits = (pv, here, scope) => {
      if (pv.top < -0.5 || pv.bottom > pv.view + 0.5) bad.push(`${here}: the preview runs ${Math.round(pv.top)}..${Math.round(pv.bottom)}, outside the window (0..${pv.view})`);
      if (Math.abs(pv.left - (pv.stage[0] + pv.pad)) > 1 || Math.abs(pv.right - (pv.stage[2] - pv.pad)) > 1) bad.push(`${here}: the preview ${Math.round(pv.left)}..${Math.round(pv.right)} does not fill the stage ${Math.round(pv.stage[0])}..${Math.round(pv.stage[2])} less its padding ${pv.pad}`);
      if (scope === '#page') {
        const seenTop = Math.max(0, pv.stage[1]), seenBottom = Math.min(pv.view, pv.stage[3]);
        if (Math.abs(pv.top - (seenTop + pv.pad)) > 1 || Math.abs(pv.bottom - (seenBottom - pv.pad)) > 1) bad.push(`${here}: the preview ${Math.round(pv.top)}..${Math.round(pv.bottom)} does not fill the part of the stage in the window ${Math.round(seenTop)}..${Math.round(seenBottom)} less its padding ${pv.pad}`);
      }
      if (pv.cap && (Math.abs(pv.cap[0] - pv.left) > 1 || Math.abs(pv.cap[1] - pv.top) > 1)) bad.push(`${here}: the caption starts at ${pv.cap.slice(0, 2).map(Math.round)}, not at the preview's top start (${Math.round(pv.left)},${Math.round(pv.top)})`);
      if (pv.cardBox && pv.cap) {
        const cx = (pv.cardBox[0] + pv.cardBox[2]) / 2, cy = (pv.cardBox[1] + pv.cardBox[3]) / 2, under = (pv.cap[3] + pv.gap + pv.bottom) / 2;
        if (Math.abs(cx - (pv.left + pv.right) / 2) > 1) bad.push(`${here}: the specimen is not centred across the preview (${cx} against ${(pv.left + pv.right) / 2})`);
        if (Math.abs(cy - under) > 1) bad.push(`${here}: the specimen is not centred in the height under the caption (${cy} against ${under})`);
      }
    };
    const staged = async (scope, path, width, columns) => {
      const hrefs = await pick(scope);
      const where = `${scope === '#page' ? path : 'the modal'} at ${width}px`;
      for (const href of hrefs) {
        await rest(`${scope} block-index a[href="${href}"]`);
        const pv = await shown(scope), rows = await rowsOf(scope), here = `${where}, ${href}`;
        if (!pv) { bad.push(`${here}: resting the mouse on the row showed no preview`); continue; }
        if (!pv.staged || pv.popover) bad.push(`${here}: the preview ${pv.popover ? 'floats' : 'is in flow'} with the block ${pv.staged ? '' : 'not '}staged; expected it on a stage`);
        if (pv.row !== href || !pv.filled) bad.push(`${here}: the stage shows ${pv.row}, its row ${pv.filled ? '' : 'not '}filled with the tint`);
        if (pv.left < pv.stage[0] - 0.5 || pv.right > pv.stage[2] + 0.5 || pv.top < pv.stage[1] - 0.5 || pv.bottom > pv.stage[3] + 0.5) bad.push(`${here}: the preview ${[pv.left, pv.top, pv.right, pv.bottom].map(Math.round)} is not inside the stage ${pv.stage.map(Math.round)}`);
        fits(pv, here, scope);
        if (Math.abs(pv.stage[0] - pv.table) > 1 / 16) bad.push(`${here}: the stage starts at ${pv.stage[0]}, the list ends at ${pv.table}`);
        const hit = covers(pv, rows);
        if (hit.length) bad.push(`${here}: the preview covers ${hit.length} row(s), from ${hit[0].href}`);
        if (pv.side > 0) bad.push(`${here}: the page scrolls sideways by ${pv.side}px`);
        // the list is three columns (of the sheet's twelve; in the modal of the index's ten) from the list's start, and the stage the rest, to the index's end
        const colw = columns === 12 ? (pv.sheetRight - pv.sheetLeft) / 12 : (pv.content[1] - pv.content[0]) / 10;
        if (Math.abs(pv.stage[0] - (pv.tableLeft + 3 * colw)) > 1 / 16) bad.push(`${here}: the stage starts at ${pv.stage[0]}, not three columns (${3 * colw}px) after the list's start (${pv.tableLeft})`);
        if (columns === 12 && Math.abs((pv.tableLeft - pv.sheetLeft) / colw - Math.round((pv.tableLeft - pv.sheetLeft) / colw)) * colw > 1 / 16) bad.push(`${here}: the list starts at ${pv.tableLeft}, off the sheet's column lines`);
        if (Math.abs(pv.stage[2] - (columns === 12 ? pv.sheetRight : pv.content[1])) > 1 / 16) bad.push(`${here}: the stage ends at ${pv.stage[2]}, not at the ${columns === 12 ? "sheet's" : "index's"} end (${columns === 12 ? pv.sheetRight : pv.content[1]})`);
        if (pv.drawnAfter) bad.push(`${here}: the list draws ${pv.drawnAfter} cell(s) after the names`);
        if (JSON.stringify(pv.caption) !== JSON.stringify(pv.others) || !pv.card) bad.push(`${here}: the stage's caption is ${JSON.stringify(pv.caption)}${pv.card ? '' : ' with no card'}; the row's other cells say ${JSON.stringify(pv.others)}`);
        if (scope === '#page') { // the group follows the part of the stage in the window as the page scrolls
          for (const dy of [300, -150]) {
            await o.page.evaluate((d) => scrollBy(0, d), dy); await o.page.waitForTimeout(150); await settle(o.page);
            const again = await shown(scope);
            if (!again) bad.push(`${here}: the preview is gone after scrolling ${dy}px`); else if (again.row === href) fits(again, `${here}, scrolled ${dy}px`, scope);
          }
        }
      }
      // the pointer leaves the rows: the stage keeps the last row's
      const last = (await shown(scope))?.row;
      await o.page.mouse.move(2, 2); await o.page.waitForTimeout(500); await settle(o.page);
      const kept = await shown(scope);
      if (!kept || kept.row !== last) bad.push(`${where}: after the pointer left the rows the stage shows ${kept?.row ?? 'nothing'}, expected ${last}`);
    };
    for (const width of [1280, 1600, 2000]) {
      await o.page.setViewportSize({ width, height: 900 });
      for (const path of ['/', '/components']) { await o.page.evaluate((p) => { location.hash = `#${p}`; }, path); await settle(o.page); await staged('#page', path, width, 12); }
      await o.page.evaluate(() => scrollTo(0, 0));
      await openPanel(o.page); await o.page.click('[data-site="everything"]', { timeout: CLICK_MS }); await settle(o.page);
      await staged('dialog.site-everything', '', width, 10);
      await o.page.keyboard.press('Escape'); await settle(o.page); await o.page.evaluate(() => { const d = document.querySelector('dialog.site-everything'); if (d.open) d.close(); }); await settle(o.page);
    }
    // at 1280px on Home, the index's top two thirds down the window (it is Home's last part): resting on its first row shows the preview inside the window
    await o.page.setViewportSize({ width: 1280, height: 900 }); await o.page.evaluate(() => { location.hash = '#/'; }); await settle(o.page);
    {
      const [first] = await pick('#page');
      await o.page.evaluate(() => { const t = document.querySelector('#page block-index table').getBoundingClientRect(); scrollBy(0, t.top - innerHeight * 2 / 3); }); await settle(o.page);
      const p0 = await o.page.evaluate((h) => { const r = document.querySelector(`#page block-index a[href="${h}"]`).getBoundingClientRect(); return { x: r.left + 4, y: r.top + r.height / 2 }; }, first);
      await o.page.mouse.move(2, 2); await o.page.mouse.move(p0.x, p0.y); await o.page.waitForTimeout(500); await settle(o.page);
      const low = await shown('#page');
      if (!low || low.row !== first) bad.push(`at 1280px with the index low in the window, resting on ${first} showed ${low?.row ?? 'nothing'}`);
      else if (low.top < -0.5 || low.bottom > low.view + 0.5) bad.push(`at 1280px with the index low in the window, the preview runs ${Math.round(low.top)}..${Math.round(low.bottom)}, outside the window (0..${low.view})`);
    }
    // at 1280px on Home: a press on a row's text opens it at once; Escape empties the stage; the next hover shows it again
    await o.page.setViewportSize({ width: 1280, height: 900 }); await o.page.evaluate(() => { location.hash = '#/'; }); await settle(o.page);
    {
      const [first, mid] = await pick('#page');
      // a press on the row past its name: the name cell is the only one drawn, so its far end
      const cell = await o.page.evaluate((h) => { const c = document.querySelector(`#page block-index a[href="${h}"]`).closest('tr').cells[0]; c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return { x: r.right - r.width / 8, y: r.top + r.height / 2 }; }, mid);
      await o.page.mouse.move(cell.x, cell.y); await o.page.mouse.down(); const pressed = await shown('#page'); await o.page.mouse.up(); await settle(o.page);
      if (!pressed || pressed.row !== mid) bad.push(`at 1280px a press on ${mid}'s row showed ${pressed?.row ?? 'nothing'} at once`);
      await rest(`#page block-index a[href="${first}"]`);
      await o.page.keyboard.press('Escape'); await settle(o.page);
      const gone = await shown('#page');
      if (gone) bad.push(`at 1280px Escape left ${gone.row} on the stage`);
      const t = await o.page.evaluate((h) => { const c = document.querySelector(`#page block-index a[href="${h}"]`).closest('tr').cells[0].getBoundingClientRect(); return { x: c.right - c.width / 8, y: c.top + c.height / 2 }; }, first);
      await o.page.mouse.move(t.x, t.y); await o.page.waitForTimeout(500); await settle(o.page);
      const back = await shown('#page');
      if (!back || back.row !== first) bad.push(`at 1280px after Escape the next hover on ${first}'s row showed ${back?.row ?? 'nothing'}`);
    }
    for (const width of [768, 380]) {
      await o.page.setViewportSize({ width, height: 900 });
      await o.page.evaluate(() => { location.hash = '#/components'; }); await settle(o.page);
      const [first, mid] = await pick('#page');
      await at(`#page block-index a[href="${mid}"]`);
      const before = await rowsOf('#page');
      await rest(`#page block-index a[href="${mid}"]`);
      const pv = await shown('#page'), rows = await rowsOf('#page');
      if (!pv) bad.push(`at ${width}px resting the mouse on a row showed no preview`);
      else {
        if (pv.staged || !pv.popover) bad.push(`at ${width}px the preview is ${pv.popover ? 'a popover' : 'in flow'} with the block ${pv.staged ? '' : 'not '}staged; expected it floating, with no stage`);
        const own = rows.find((r) => r.href === mid);
        if (own && covers(pv, [own]).length) bad.push(`at ${width}px the preview covers its own row`);
        if (!covers(pv, rows).length) bad.push(`at ${width}px the preview floats over no row`);
        const moved = rows.filter((r, i) => before[i] && Math.abs(r.top - before[i].top) > 0.5);
        if (moved.length) bad.push(`at ${width}px ${moved.length} row(s) moved when the preview opened, from ${moved[0].href}`);
        if (pv.left < -0.5 || pv.right > width + 0.5) bad.push(`at ${width}px the preview runs ${Math.round(pv.left)}..${Math.round(pv.right)}, outside the window`);
        if (pv.side > 0) bad.push(`at ${width}px the page scrolls sideways by ${pv.side}px`);
      }
      await o.page.mouse.move(width - 2, 2); await o.page.waitForTimeout(500); await settle(o.page);
      if (await shown('#page')) bad.push(`at ${width}px a floating preview the pointer opened stayed after it left`);
      await o.page.focus(`#page block-index a[href="${first}"]`); await settle(o.page);
      if (!(await shown('#page'))) bad.push(`at ${width}px focus on a row opened no preview`);
      await o.page.keyboard.press('ArrowDown'); await settle(o.page);
      const next = await o.page.evaluate(() => ({ focus: document.activeElement?.getAttribute('href'), row: document.querySelector('#page block-index')?.previewRow?.querySelector('a[href]')?.getAttribute('href') }));
      if (!next.focus || next.focus === first || next.row !== next.focus) bad.push(`at ${width}px ArrowDown focused ${next.focus} and the preview is of ${next.row}`);
      await o.page.keyboard.press('Escape'); await settle(o.page);
      const esc = await o.page.evaluate(() => ({ open: !!document.querySelector('#page block-index')?.previewRow, focus: document.activeElement?.getAttribute('href') }));
      if (esc.open || esc.focus !== next.focus) bad.push(`at ${width}px Escape: preview ${esc.open ? 'open' : 'closed'}, focus on ${esc.focus}; expected closed and focus kept on ${next.focus}`);
    }
    await done(o, bad);
    check(!bad.length, `${name}: site: at 1280, 1600 and 2000px a mouse resting on a row (the first, a middle and the last of Home, Components and the modal) shows its preview on the stage beside a list of names, under the row's other cells as a caption, inside the stage and the window, centred across it (and down it while the stage fills the window), covering no row, also with the index low in the window, its row filled with the tint, the list three columns and the stage the rest to the index's end, and the stage keeps it after the pointer leaves; a press opens it, and after Escape the next hover; at 768 and 380px hover shows it floating over other rows, not its own, inside the window, no row moved, closed when the pointer leaves; focus opens it, Down replaces it and Escape closes it with focus kept; nothing scrolls sideways`, `${bad.slice(0, 8).join(' | ')}${bad.length > 8 ? ` | and ${bad.length - 8} more` : ''}. The stage is block-index's (kit/blocks/index), the list's width site.css's --block-index-list-width, the caption and card and the float the preview pattern's (kit/patterns/preview)`);
  });

  await line('a stage beside the rows', async () => {
    // h. at 1200, 1280 and 1600px with 14px text and 2800px with 22px, Home's index and the modal's have a stage that holds a preview's width (9H) and a margin each side; at 380px Home's list fills its part, with no stage. With "system" under the host style, a dark system gives the dark mid rung.
    const o = await fresh('', { host: true }); const bad = [];
    const room = (scope) => o.page.evaluate((sc) => {
      const probe = document.createElement('div'); probe.style.inlineSize = 'calc(9 * var(--control-height))'; document.body.append(probe);
      const need = probe.getBoundingClientRect().width; probe.remove();
      const bi = document.querySelector(`${sc} block-index`), st = bi?.querySelector(':scope > [data-part="stage"]')?.getBoundingClientRect(), t = bi?.querySelector('table')?.getBoundingClientRect(), part = bi?.parentElement?.getBoundingClientRect();
      return { need, stage: st?.width ?? -1, staged: !!bi?.matches(':state(staged)'), rowW: t?.width ?? 0, partW: part?.width ?? 0, side: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    }, scope);
    for (const [size, width] of [[14, 1200], [14, 1280], [14, 1600], [22, 2800]]) {
      await o.page.setViewportSize({ width, height: 800 });
      await o.page.evaluate((f) => { document.documentElement.style.fontSize = `${f}px`; location.hash = '#/'; scrollTo(0, 0); }, size); await settle(o.page);
      for (const scope of ['#page', 'dialog.site-everything']) {
        if (scope !== '#page') { await openPanel(o.page); await o.page.click('[data-site="everything"]', { timeout: CLICK_MS }); await settle(o.page); }
        const r = await room(scope);
        if (!r.staged || r.stage < r.need - 0.5) bad.push(`${scope === '#page' ? 'Home' : 'the modal'} at ${width}px and ${size}px text: a stage of ${Math.round(r.stage)}px (${r.staged ? 'staged' : 'not staged'}), a preview needs ${Math.round(r.need)}`);
        if (r.side > 0) bad.push(`at ${width}px and ${size}px text the page scrolls sideways by ${r.side}px`);
        if (scope !== '#page') { await o.page.keyboard.press('Escape'); await settle(o.page); await o.page.evaluate(() => { const d = document.querySelector('dialog.site-everything'); if (d.open) d.close(); }); await settle(o.page); }
      }
    }
    await o.page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    await o.page.setViewportSize({ width: 380, height: 800 }); await settle(o.page);
    const narrow = await room('#page');
    if (narrow.staged || narrow.stage > 0.5) bad.push(`at 380px Home's index has a stage of ${narrow.stage}px`);
    if (Math.abs(narrow.rowW - narrow.partW) > 1 && narrow.rowW < narrow.partW) bad.push(`at 380px the rows are ${Math.round(narrow.rowW)}px in a ${Math.round(narrow.partW)}px part: the index should fill it`);
    await o.page.emulateMedia({ colorScheme: 'dark' }); await settle(o.page);
    const sys = await o.page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), paper: getComputedStyle(document.querySelector('shell-app')).backgroundColor }));
    await o.page.emulateMedia({ colorScheme: 'light' }); await settle(o.page);
    const light = await o.page.evaluate(() => getComputedStyle(document.querySelector('shell-app')).backgroundColor);
    if (sys.theme !== 'dark' || sys.paper === light) bad.push(`"system" with a dark system under the host style: data-theme ${sys.theme}, paper ${sys.paper} (light ${light}); expected dark and another colour`);
    await done(o, bad);
    check(!bad.length, `${name}: site: Home's index and the modal's have a stage that holds 9H at 1200, 1280 and 1600px with 14px text and at 2800px with 22px, nothing scrolling sideways; at 380px Home's has none and fills its part; and "system" follows a dark system under the published frame's host style`, `${bad.join(' | ')}. The stage is block-index's track (kit/blocks/index), the rest past site.css's --block-index-list-width; the scheme is theme() in site/site.js`);
  });

  // g. Tune: the jig opens in the dialog's iframe, from its srcdoc, with an empty change set
  // The blocks live in a frame (FRAMED, L-056, D69's "Render them live in a frame"): on each sheet the frame is the specimen's whole width, loads its document, defines the block inside and holds it, takes the site's theme
  // and follows a change of it, and is operable: the jig answers its change set, the trigger moves one place with Space held and an arrow.
  await line('the blocks in a frame', async () => {
    const bad = [];
    for (const id of Object.keys(FRAMED)) {
      const o = await fresh(`#/blocks/${id}`);
      const tag = `block-${id}`;
      const handle = await o.page.waitForFunction((t) => { const f = document.querySelector('#page iframe[data-frame]'); try { const w = f?.contentWindow; return !!(w && w.customElements.get(t) && w.document.querySelector(t)); } catch { return false; } }, tag, { timeout: 15000 }).catch(() => null);
      if (!handle) { bad.push(`${id}: the frame did not load ${tag}, defined and on its body`); await done(o, bad); continue; }
      const g = await o.page.evaluate(() => { const f = document.querySelector('#page iframe[data-frame]'), fig = f.closest('figure'), cs = getComputedStyle(fig), fr = f.getBoundingClientRect(), gr = fig.getBoundingClientRect(); return { width: fr.width, room: gr.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), body: fig.parentElement.getBoundingClientRect().width, fig: gr.width, theme: [document.documentElement.getAttribute('data-theme'), f.contentDocument.documentElement.getAttribute('data-theme')] }; });
      if (Math.abs(g.width - g.room) > 0.5 || Math.abs(g.fig - g.body) > 0.5) bad.push(`${id}: the frame is ${g.width}px in a specimen of ${g.room}px, the specimen ${g.fig}px of a ${g.body}px line`);
      if (!g.theme[1] || g.theme[0] !== g.theme[1]) bad.push(`${id}: the frame's theme is ${g.theme[1]}, the site's ${g.theme[0]}`);
      const flipped = await o.page.evaluate(async () => { const d = document.documentElement, f = document.querySelector('#page iframe[data-frame]'); const to = d.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; d.setAttribute('data-theme', to); await new Promise((r) => setTimeout(r, 50)); return [to, f.contentDocument.documentElement.getAttribute('data-theme')]; });
      if (flipped[0] !== flipped[1]) bad.push(`${id}: after the site's theme became ${flipped[0]} the frame's is ${flipped[1]}`);
      const frame = o.page.frameLocator('#page iframe[data-frame]');
      if (id === 'jig') {
        const f = await (await o.page.$('#page iframe[data-frame]'))?.contentFrame();
        const clean = await f?.evaluate(() => window.jig?.changeSet().changes.length === 0).catch(() => false);
        if (!clean) bad.push('jig: the jig inside the frame has no window.jig with an empty change set');
      } else if (id === 'trigger') {
        await frame.locator('block-trigger-handle').focus();
        const before = await frame.locator('block-trigger').getAttribute('place');
        await o.page.keyboard.down(' '); await o.page.keyboard.press('ArrowLeft'); await o.page.keyboard.up(' ');
        await settle(o.page);
        const after = await frame.locator('block-trigger').getAttribute('place');
        if (before !== null || after !== 'bottom') bad.push(`trigger: Space held and ArrowLeft in the frame moved it from ${before ?? 'the default'} to ${after ?? 'the default'}, expected bottom`);
      }
      await done(o, bad);
    }
    check(!bad.length, `${name}: site: ${Object.keys(FRAMED).join(' and ')} are live in a frame on their sheets, the specimen's whole width, defined, on the site's theme and operable`, `${bad.join(' | ')}. The frame is frameHtml in site/pages.mjs, its document siteFrames in scripts/build/site-data.mjs, given by frames() in site/site.js`);
  });

  await line('Tune', async () => {
    const o = await fresh(); const bad = [];
    const before = await o.page.evaluate(() => document.querySelector('dialog.site-tune iframe').hasAttribute('srcdoc'));
    if (before) bad.push('the iframe holds the jig before Tune is pressed');
    await openPanel(o.page);
    await o.page.click('[data-site="tune"]', { timeout: CLICK_MS });
    const frame = o.page.frame({ url: 'about:srcdoc' }) ?? o.page.frames().find((f) => f !== o.page.mainFrame());
    let set = null;
    try { await frame.waitForFunction(() => window.jig, null, { timeout: 15000 }); set = await frame.evaluate(() => window.jig.changeSet()); } catch (e) { bad.push(`the jig did not start in the iframe: ${e.message.split('\n')[0]}`); }
    if (set && set.changes.length) bad.push(`its change set holds ${set.changes.length} changes`);
    const open = await o.page.evaluate(() => document.querySelector('dialog.site-tune').open);
    if (!open) bad.push('the Tune dialog is not open');
    // the jig fills the dialog and the dialog does not scroll sideways, at 1280px and at 380px
    const sideways = [];
    for (const w of [1280, 380]) { await o.page.setViewportSize({ width: w, height: 800 }); await settle(o.page); sideways.push(await o.page.evaluate(() => { const d = document.querySelector('dialog.site-tune'); return d.scrollWidth - d.clientWidth; })); }
    if (sideways.some((x) => x > 0)) bad.push(`the Tune dialog scrolls sideways by ${sideways[0]}px at 1280px and ${sideways[1]}px at 380px`);
    await o.page.setViewportSize({ width: 1280, height: 800 }); await settle(o.page);
    // the jig's own menu takes the first Escape and Tune the second
    if (frame) {
      await frame.click('#more', { timeout: CLICK_MS }); await settle(o.page);
      await o.page.keyboard.press('Escape'); await settle(o.page);
      const one = await o.page.evaluate(() => document.querySelector('dialog.site-tune').open);
      const menu = await frame.evaluate(() => document.getElementById('menu').hidden);
      if (!one || !menu) bad.push(`one Escape with the jig's menu open: Tune ${one ? 'open' : 'closed'}, menu ${menu ? 'closed' : 'open'}; expected Tune open and the menu closed`);
    }
    // focus is in the frame: Escape there must still close Tune, and focus goes back to Settings
    const inFrame = await o.page.evaluate(() => document.activeElement?.localName);
    if (frame) await frame.evaluate(() => document.querySelector('ui-slider, ui-number, button, [tabindex]')?.focus());
    await o.page.keyboard.press('Escape'); await settle(o.page);
    const after = await o.page.evaluate(() => ({ open: document.querySelector('dialog.site-tune').open, handle: document.activeElement === document.querySelector('#site-bar-settings') }));
    if (after.open || !after.handle) bad.push(`Escape with focus in the jig (${inFrame}): Tune ${after.open ? 'stays open' : 'closed'}, focus ${after.handle ? 'on' : 'not on'} the handle`);
    await done(o, bad);
    check(!bad.length, `${name}: site: Tune opens the built jig in an iframe given its srcdoc on the first press, its change set is empty, the dialog does not scroll sideways at 1280px or 380px, the first Escape with the jig's menu open closes the menu only, and the next Escape with focus in the jig closes Tune with focus on the handle`, `${bad.join(' | ')}. The jig is inlined by siteJig in scripts/build/site-data.mjs and given to the iframe by site/site.js`);
  });

  // l. a code sample's Copy button copies the text as printed and says "Copied"; a clipboard the browser refuses is "Copy failed", with no error and no unhandled rejection; nothing asks for the clipboard on load
  // the h1 a navigation focuses is where a screen reader starts: after a key it draws the kit's focus ring, as any focus a keyboard user must see (L-026); after a click none (L-024), so a pointer user sees no ring on a heading
  await line('the focused h1', async () => {
    const o = await fresh('#/components'); const bad = [];
    const ring = await o.page.evaluate(() => { const p = document.createElement('i'); p.style.outline = 'var(--color-focus-ring)'; document.getElementById('page').append(p); const cs = getComputedStyle(p), r = `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`; p.remove(); return r; });
    if (/^none /.test(ring)) bad.push(`the probe for --color-focus-ring reads ${ring}: the token is not on the page`);
    const read = () => o.page.evaluate(() => { const a = document.activeElement, cs = getComputedStyle(a); return { h1: a === document.querySelector('#page h1'), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`, hash: location.hash }; });
    for (const [how, what] of [['a click', 'Patterns'], ['Enter', 'Blocks'], ['a click', 'Tokens'], ['Enter', 'Stories'], ['Enter', 'a row'], ['a click', 'a row']]) {
      if (what === 'a row') { await o.page.evaluate(() => { location.hash = '#/components'; }); await settle(o.page); }
      const link = what === 'a row' ? o.page.locator('#page table a[href^="#/"]').first() : o.page.locator('header').getByRole('link', { name: what, exact: true }).first();
      if (how === 'Enter') { await link.focus(); await o.page.keyboard.press('Enter'); } else await link.click({ timeout: CLICK_MS });
      await settle(o.page); await o.page.waitForTimeout(100);
      const r = await read(), want = how === 'Enter' ? ring : 'none';
      if (!r.h1 || !r.outline.startsWith(want)) bad.push(`${how} on ${what} (${r.hash}): focus ${r.h1 ? 'on' : 'not on'} the h1, its outline ${r.outline}; expected on, ${how === 'Enter' ? `the kit's ring, ${ring}` : 'none'}`);
    }
    await done(o, bad);
    check(!bad.length, `${name}: site: after a navigation by Enter (a bar tab, an index row) the page's h1 has focus and draws the kit's focus ring (--color-focus-ring), and after a click none`, `${bad.join(' | ')}. The rule is main#page h1[tabindex="-1"] in site/site.css; the focus, with focusVisible from a key since the last navigation, is route() in site/site.js`);
  });

  // the browser's Back and Forward put no input in the page: the ring is decided by the input since the last navigation, so a key before an earlier navigation does not ring the h1 after Back (L-029)
  await line('the h1 after Back and Forward', async () => {
    const o = await fresh('#/components'); const bad = [];
    const read = () => o.page.evaluate(() => { const a = document.activeElement, cs = getComputedStyle(a); return { h1: a === document.querySelector('#page h1'), outline: cs.outlineStyle, hash: location.hash }; });
    const tab = (what) => o.page.locator('header').getByRole('link', { name: what, exact: true }).first();
    const after = async (label, want) => { await settle(o.page); await o.page.waitForTimeout(100); const r = await read(); if (!r.h1 || (r.outline !== 'none') !== want) bad.push(`${label} (${r.hash}): focus ${r.h1 ? 'on' : 'not on'} the h1, outline ${r.outline}; expected on, ${want ? 'the ring' : 'none'}`); };
    await tab('Patterns').focus(); await o.page.keyboard.press('Enter'); await after('Enter on Patterns', true);
    await o.page.goBack(); await after('then Back, with no input since', false);
    await o.page.goForward(); await after('then Forward', false);
    await tab('Blocks').click({ timeout: CLICK_MS }); await after('a click on Blocks', false);
    await o.page.goBack(); await after('then Back', false);
    await o.page.keyboard.press('Shift'); await o.page.goForward(); await after('a key in the page, then Forward', true);
    await done(o, bad);
    check(!bad.length, `${name}: site: after the browser's Back or Forward the h1 has focus and draws the ring only when a key was pressed in the page since the last navigation (after Enter then Back, none; after a key then Forward, the ring)`, `${bad.join(' | ')}. The cause of a navigation is read and cleared on each hashchange in site/site.js`);
  });

  // L-053: a group heading's link in Home's index is a Tab stop of its own (the user's "Leave it in the Tab order"), and the block's arrows still move over the rows only
  await line('the group headings in the Tab order', async () => {
    const o = await fresh('#/'); const bad = [];
    const tab = name === 'webkit' ? 'Alt+Tab' : 'Tab'; // Safari's default: plain Tab skips links, Option+Tab reaches them (block-nav-menu's manifest)
    const at = () => o.page.evaluate(() => { const a = document.activeElement; return { href: a?.getAttribute?.('href') ?? null, head: !!a?.closest?.('th[scope="rowgroup"]'), tag: a?.localName }; });
    await o.page.evaluate(() => document.querySelector('#page block-index [data-part="search"]').focus()); await settle(o.page);
    await o.page.keyboard.press(tab); await settle(o.page);
    const h = await at();
    if (!h.head || h.href !== '#/components') bad.push(`Tab from the filter lands on ${h.tag} ${h.href}, not the Components group heading's link`);
    await o.page.keyboard.press(tab); await settle(o.page);
    const r1 = await at();
    if (r1.head || !/^#\/components\//.test(r1.href ?? '')) bad.push(`Tab from the Components heading lands on ${r1.tag} ${r1.href}, not the first row's link`);
    await o.page.keyboard.press('ArrowDown'); await settle(o.page);
    const r2 = await at();
    if (r2.head || !/^#\/components\//.test(r2.href ?? '') || r2.href === r1.href) bad.push(`Down from the first row lands on ${r2.tag} ${r2.href}, not the next row's link`);
    // a link's name in code, a row's and a heading's, is the link's accent (L-053): the code inside takes it, not the ink of a name
    const inks = await o.page.evaluate(() => { const i = document.createElement('i'); i.style.color = 'var(--color-accent-11)'; document.getElementById('page').append(i); const want = getComputedStyle(i).color; i.remove(); return { want, row: getComputedStyle(document.querySelector('#page block-index tbody td > a[href] > code')).color, head: getComputedStyle(document.querySelector('#page block-index th[scope="rowgroup"] > a[href] > code')).color }; });
    if (inks.row !== inks.want || inks.head !== inks.want) bad.push(`a link's code is ${inks.row} in a row and ${inks.head} in a heading, not accent 11 (${inks.want})`);
    await done(o, bad);
    check(!bad.length, `${name}: site: on Home a group heading's link is a Tab stop (Tab from the filter reaches the Components heading, the next Tab its first row), Down still moves from row to row, and a link's name in code, a row's and a heading's, is accent 11`, `${bad.join(' | ')}. The heading rows are written by indexHtml in site/pages.mjs; the rows' keys are block-index's`);
  });

  await line('the Copy button', async () => {
    const o = await fresh('#/components/tabs'); const bad = [];
    const stub = (mode) => o.page.evaluate((m) => { window.__got = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__got.push(t); return m === 'refuse' ? Promise.reject(new DOMException('no', 'NotAllowedError')) : Promise.resolve(); } } }); }, mode);
    const live = () => o.page.evaluate(() => document.querySelector('[data-kit-live="polite"]')?.textContent ?? '');
    const press = async () => { await o.page.click('#page [data-part="copy"]'); await settle(o.page); await o.page.waitForTimeout(100); };
    // L-053: Copy copies the raw source (data-source: the markup as the manifest holds it), not the formatted text the code part prints, and says what it copied
    const first = () => o.page.evaluate(() => { const c = document.querySelector('#page [data-part="copy"]'), pre = c.previousElementSibling; return { printed: pre.textContent, name: pre.getAttribute('aria-label'), label: c.getAttribute('aria-label'), text: c.textContent.trim(), icon: !!c.querySelector('ui-icon[name="copy"]'), source: c.getAttribute('data-source') }; });
    const f0 = await first(), want = f0.source ?? '(no data-source)';
    if (!f0.printed.includes('\n  ')) bad.push('the first code sample is not formatted (no indented line)');
    if (want === f0.printed || want.includes('\n  ')) bad.push(`Copy would copy the formatted text, not the raw source: ${JSON.stringify(want).slice(0, 80)}`);
    if (f0.label !== 'Copy' || f0.text || !f0.icon) bad.push(`Copy is not an icon button named "Copy": label "${f0.label}", text "${f0.text}", ${f0.icon ? 'an icon' : 'no icon'}`);
    // Copy sits inside its code block's box, in its top end corner (L-011), on a sheet with a pair and one with a single sample, at two widths
    for (const [path, width] of [['/components/button', 1340], ['/components/button', 400], ['/components/tabs', 850]]) {
      await o.page.setViewportSize({ width, height: 900 });
      await o.page.evaluate((p) => { location.hash = `#${p}`; }, path); await settle(o.page);
      const miss = await o.page.evaluate(() => [...document.querySelectorAll('#page [data-part="copy"]')].flatMap((c) => { const pre = c.previousElementSibling.getBoundingClientRect(), r = c.getBoundingClientRect(), t = 0.5; return [r.left >= pre.left - t && r.right <= pre.right + t && r.top >= pre.top - t && r.bottom <= pre.bottom + t ? null : `Copy ${Math.round(r.left)}..${Math.round(r.right)} x ${Math.round(r.top)}..${Math.round(r.bottom)} is not inside its code ${Math.round(pre.left)}..${Math.round(pre.right)} x ${Math.round(pre.top)}..${Math.round(pre.bottom)}`, r.top - pre.top <= pre.bottom - r.bottom && pre.right - r.right <= r.left - pre.left ? null : 'Copy is not in the top end corner of its code'].filter(Boolean); }));
      if (miss.length) bad.push(`${path} at ${width}px: ${miss.slice(0, 2).join('; ')}`);
    }
    await o.page.setViewportSize({ width: 1280, height: 720 }); await o.page.evaluate(() => { location.hash = '#/components/tabs'; }); await settle(o.page);
    await stub('allow'); await press();
    const got = await o.page.evaluate(() => window.__got);
    if (JSON.stringify(got) !== JSON.stringify([want])) bad.push(`the clipboard received ${JSON.stringify(got).slice(0, 80)}, the sample reads ${JSON.stringify(want).slice(0, 80)}`);
    if ((await live()) !== `Copied: ${f0.name}`) bad.push(`the live region says "${await live()}" after a copy, not "Copied: ${f0.name}"`);
    await stub('refuse'); await press();
    if (!(await live()).startsWith('Copy failed')) bad.push(`the live region says "${await live()}" when the clipboard is refused, not "Copy failed"`);
    if (name === 'chromium') {
      await o.page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin }).catch(() => {});
      await o.page.reload(); await settle(o.page);
      await o.page.click('#page [data-part="copy"]'); await settle(o.page); await o.page.waitForTimeout(150);
      const real = await o.page.evaluate(() => navigator.clipboard.readText()).catch((e) => `read failed: ${e.message}`);
      if (real !== want) bad.push(`the system clipboard holds ${JSON.stringify(real).slice(0, 80)} after a real press, not the sample`);
    }
    await done(o, bad);
    check(!bad.length, `${name}: site: a code sample's Copy button, an icon button named Copy, puts the raw source (not the formatted text) on the clipboard and says Copied and what${name === 'chromium' ? ' (the system clipboard read back)' : ''}, says Copy failed where the clipboard is refused, and throws nothing`, `${bad.join(' | ')}. The button is made by code() in site/pages.mjs and wired by the click listener in site/site.js`);
  });

  // L-057: the size-by-state matrix's interaction rows are live: each specimen marked to operate takes the state its row names by a trusted pointer or key, from the opposite state, without its box moving
  // D260: every state of a picker draws the one live element and each form's code as the forms say, by the picks alone; by keys the focus stays on the select, a tab shows its form, and Copy copies that form's source; another page and back starts it again
  // each button of a comparison loads its own state into the example, by a click with no ring on the label and by Enter with one, and says so; a disabled one does nothing, forced too; on the site and on the entry's own page
  for (const [path, entry] of waysIn().filter(([, e]) => e.compare)) await line('a comparison pressed', async () => {
    const o = await fresh(`#${path}`), own = await open(`${base}/site/dist${path}.html`), bad = [], sel = '#page [data-section="variants"] [data-case] > *';
    const cells = entry.compare.tables.flatMap((t) => (t.of ? entry.picks.find((p) => p.id === t.of).values.map(([v]) => ({ [t.of]: v })) : [{}]).flatMap((row) => t.columns.map(([id, v]) => ({ ...Object.fromEntries(entry.picks.map((p) => [p.id, p.values[0][0]])), ...t.at, ...row, [id]: v }))));
    const read = (page) => page.evaluate(() => { const part = document.querySelector('#page section[data-section="example"]'), label = part.querySelector('h2'), top = label.getBoundingClientRect().top; return { state: Object.fromEntries([...part.querySelectorAll('[data-pick]')].map((c) => [c.dataset.pick, c.value])), code: part.querySelector('ui-tab-panel[value="html"] pre').textContent, focus: document.activeElement === label, ring: label.matches(':focus-visible'), seen: top >= 0 && top < innerHeight / 2, said: document.querySelector('[data-kit-live="polite"]')?.textContent ?? '', url: location.href, steps: history.length }; });
    for (const [where, page, every] of [['', o.page, 1], ['on its own page, ', own.page, 5]]) {
      await page.waitForFunction(() => customElements.get('shell-app')); await settle(page);
      const n = await page.locator(sel).count(); if (n !== cells.length) { bad.push(`${where}${n} compared buttons, expected ${cells.length}`); continue; }
      for (let i = 0; i < n; i += every) {
        const state = cells[i], html = htmlOf(entry.node(state)), off = / disabled[ >]/.test(html), at = `${where}${Object.values(state).join(' ')}`, el = page.locator(sel).nth(i), keys = i % 2 === 1, before = await read(page);
        await el.scrollIntoViewIfNeeded();
        if (off) {
          await el.click({ force: true, timeout: CLICK_MS }); await el.evaluate((b) => { b.focus(); b.click(); }); await page.keyboard.press('Enter'); await settle(page);
          const s = await read(page), takes = await el.evaluate((b) => b.tabIndex >= 0 || document.activeElement === b);
          if (takes || JSON.stringify(s.state) !== JSON.stringify(before.state) || s.code !== before.code || s.focus !== false && !before.focus) bad.push(`${at}: disabled, and a press ${takes ? 'gave it the focus' : `loaded ${Object.values(s.state).join(' ')}`}`);
          continue;
        }
        if (keys) { await el.focus(); await page.keyboard.press('Enter'); } else await el.click({ timeout: CLICK_MS });
        await settle(page); await page.waitForTimeout(150);
        const s = await read(page), want = printedWay(waysOf(entry, state)[0].text), miss = entry.picks.filter((p) => !s.said.includes(`${p.label} ${p.values.find(([v]) => v === state[p.id])[1]}`.toLowerCase()));
        if (JSON.stringify(s.state) !== JSON.stringify(state)) bad.push(`${at}: the picks say ${Object.values(s.state).join(' ')}`);
        if (s.code !== want) bad.push(`${at}: the code is ${JSON.stringify(s.code).slice(0, 100)}`);
        if (!s.focus || !s.seen || s.ring !== keys) bad.push(`${at}: by ${keys ? 'Enter' : 'a click'} the Example label ${s.focus ? 'has' : 'lacks'} the focus, ${s.ring ? 'a' : 'no'} ring, ${s.seen ? 'in' : 'out of'} view`);
        if (miss.length) bad.push(`${at}: it says ${JSON.stringify(s.said)}`);
        if (s.url !== before.url || s.steps !== before.steps) bad.push(`${at}: the address or the history changed`);
        const kept = await el.evaluate((b) => b.outerHTML.includes('aria-pressed="true"')); if (kept !== html.includes('aria-pressed="true"')) bad.push(`${at}: a press changed the compared button itself`);
      }
    }
    bad.push(...o.errors, ...own.errors);
    await own.page.close(); await done(o, []);
    check(!bad.length, `${name}: site: ${path}: each of the ${cells.length} compared buttons loads its state, its code and its focus into the example and says so, by a click and by Enter, a disabled one nothing; its own page the same`, `${bad.slice(0, 5).join(' | ')}. The click listener on [data-load] in site/site.js, loaded() in site/picker.js, compareOf in site/pages.mjs`);
  });
  for (const [path, entry, texts] of waysIn()) await line('a picker and its code', async () => {
    const o = await fresh(`#${path}`), bad = [], own = await open(`${base}/site/dist${path}.html`);
    const want = texts.map((t) => ({ state: t.state, html: t.html, forms: waysOf(entry, t.state).map((x) => ({ id: x.id, text: x.text, printed: printedWay(x.text), note: x.note.replaceAll('`', ''), gap: x.gap.replaceAll('`', '') })) }));
    const sweep = (page, list) => page.evaluate(async (all) => {
      const part = document.querySelector('#page section[data-section="example"]'), out = [];
      const shape = (n) => (n.nodeType === 3 ? n.data.trim() : [n.localName, [...n.attributes].map((a) => `${a.name}=${a.value}`).sort(), [...n.childNodes].filter((c) => (c.nodeType === 1 ? c.localName !== 'svg' : c.nodeType === 3 && c.data.trim())).map(shape)]);
      for (const { state, html, forms } of all) {
        const at = Object.values(state).join(' '), say = (m) => out.push(`${at}: ${m}`);
        for (const [id, v] of Object.entries(state)) part.querySelector(`[data-pick="${id}"]`).value = v;
        part.querySelector('[data-pick]').dispatchEvent(new Event('input', { bubbles: true }));
        const live = part.querySelectorAll('[data-specimen] > *'), other = document.createElement('div'); other.innerHTML = html; other.hidden = true; document.body.append(other);
        await Promise.all([live[0], other.firstElementChild].flatMap((e) => [e, ...e.children]).map((e) => e.settled));
        if (live.length !== 1 || JSON.stringify(shape(live[0])) !== JSON.stringify(shape(other.firstElementChild))) say(`the live element is ${live[0]?.outerHTML.slice(0, 120)}, not ${html}`);
        other.remove();
        for (const f of forms) {
          const panel = part.querySelector(`ui-tab-panel[value="${f.id}"]`), pre = panel.querySelectorAll('pre'), copy = panel.querySelectorAll('[data-part="copy"]'), gap = panel.querySelector('[data-gap]')?.textContent ?? '', note = panel.querySelector('p:not([data-gap])')?.textContent;
          if (note !== f.note) say(`the ${f.id} note is ${JSON.stringify(note).slice(0, 160)}, not ${JSON.stringify(f.note).slice(0, 160)}`);
          if (pre.length !== (f.text === null ? 0 : 1) || copy.length !== pre.length || (pre[0]?.textContent ?? '') !== f.printed || (copy[0]?.getAttribute('data-source') ?? null) !== f.text || gap !== f.gap) say(`the ${f.id} form shows ${JSON.stringify(pre[0]?.textContent ?? gap).slice(0, 90)} and copies ${JSON.stringify(copy[0]?.getAttribute('data-source') ?? null).slice(0, 60)}`);
        }
      }
      return out;
    }, list);
    bad.push(...(await sweep(o.page, want)).slice(0, 4), ...(await sweep(own.page, want.filter((_, i) => i % 17 === 0))).slice(0, 2).map((b) => `on its own page, ${b}`));
    // a page given back by the browser with its picks kept, and no event
    await own.page.evaluate(() => { for (const c of document.querySelectorAll('section[data-section="example"] [data-pick]')) c.value = c.querySelectorAll('ui-option')[1].getAttribute('value'); dispatchEvent(new PageTransitionEvent('pageshow')); });
    await own.page.waitForTimeout(50);
    const kept = await own.page.evaluate(() => document.querySelector('section[data-section="example"] pre').textContent), wantKept = printedWay(waysOf(entry, Object.fromEntries(entry.picks.map((p) => [p.id, p.values[1][0]])))[0].text);
    if (kept !== wantKept) bad.push(`a page given back with other picks shows ${JSON.stringify(kept).slice(0, 100)}, not ${JSON.stringify(wantKept).slice(0, 100)}`);
    // away and back, then by keys
    const first = printedWay(waysOf(entry, startOf(entry.picks))[0].text), code = () => o.page.evaluate(() => document.querySelector('#page section[data-section="example"] ui-tab-panel:not([hidden]) pre')?.textContent);
    await o.page.evaluate(() => { location.hash = '#/components/card'; }); await settle(o.page); await o.page.evaluate((p) => { location.hash = `#${p}`; }, path); await settle(o.page);
    if ((await code()) !== first) bad.push(`after another page it shows ${JSON.stringify(await code()).slice(0, 100)}, not its first state`);
    const p0 = entry.picks[0], next = p0.values[(p0.values.findIndex(([v]) => v === p0.start) + 1) % p0.values.length][0];
    await o.page.evaluate(() => document.querySelector('#page [data-pick]').focus()); for (const k of ['Enter', 'ArrowDown', 'Enter']) { await o.page.keyboard.press(k); await settle(o.page); }
    const s = await o.page.evaluate(() => { const c = document.querySelector('#page [data-pick]'); return { value: c.value, focus: document.activeElement === c || c.contains(document.activeElement) }; });
    if (s.value !== next || !s.focus) bad.push(`Enter, Down, Enter on the first pick left ${s.value}, focus ${s.focus ? 'on it' : 'elsewhere'}; expected ${next}, focus on it`);
    await o.page.evaluate(() => { document.querySelector('#page .site-ways ui-tab').focus(); window.__got = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__got.push(t); return Promise.resolve(); } } }); });
    await o.page.keyboard.press('ArrowRight'); await settle(o.page);
    const react = waysOf(entry, { ...startOf(entry.picks), [p0.id]: next })[1];
    if ((await code()) !== printedWay(react.text)) bad.push(`Right on the first tab shows ${JSON.stringify(await code()).slice(0, 100)}, not the ${react.label} form`);
    await o.page.click('#page .site-ways ui-tab-panel:not([hidden]) [data-part="copy"]'); await settle(o.page); await o.page.waitForTimeout(100);
    const copied = await o.page.evaluate(() => [window.__got[0], document.querySelector('[data-kit-live="polite"]')?.textContent]);
    if (copied[0] !== react.text || copied[1] !== `Copied: Example, ${react.label}`) bad.push(`Copy gave ${JSON.stringify(copied)}`);
    // a form the first state has not is made when a pick brings it: its Copy works as the others' do, once, however often it comes and goes
    const last = texts.find((t) => t.a2ui !== null), shown = waysOf(entry, last.state).at(-1);
    for (const state of [last.state, startOf(entry.picks), last.state]) await o.page.evaluate((st) => { for (const [id, v] of Object.entries(st)) document.querySelector(`#page section[data-section="example"] [data-pick="${id}"]`).value = v; document.querySelector('#page [data-pick]').dispatchEvent(new Event('input', { bubbles: true })); }, state);
    await o.page.click(`#page .site-ways ui-tab[value="${shown.id}"]`); await settle(o.page); await o.page.evaluate(() => { window.__got = []; });
    await o.page.click(`#page .site-ways ui-tab-panel[value="${shown.id}"] [data-part="copy"]`, { timeout: 5000 }).catch(() => {}); await settle(o.page); await o.page.waitForTimeout(100);
    const late = await o.page.evaluate(() => [window.__got, document.querySelector('[data-kit-live="polite"]')?.textContent, document.querySelectorAll('#page .site-ways ui-tab-panel:not([hidden]) [data-part="copy"] svg').length]);
    if (JSON.stringify(late) !== JSON.stringify([[shown.text], `Copied: Example, ${shown.label}`, 1])) bad.push(`Copy on the ${shown.label} form a pick brought gave ${JSON.stringify(late)}`);
    bad.push(...own.errors.map((e) => `error on its own page: ${e}`)); await own.page.close(); await done(o, bad);
    check(!bad.length, `${name}: site: ${path}: each of the ${texts.length} states of its picker draws one live element and the six forms of its code, or what A2UI lacks, with no Copy on it; its own page the same; by keys the focus stays on the pick, a tab shows its form and Copy copies that one; another page and back starts it again; a form that a pick brings copies as the others do`, `${bad.join(' | ')}. The picker is site/picker.js, its states site/pickers.mjs, the forms site/ways.mjs`);
  });
  // the forms in the frameworks the repo pins: what each renders is no engine's own, so one engine runs it
  if (name === 'chromium') for (const [path, , texts] of waysIn()) await line('the ways, rendered', async () => {
    const o = await fresh(), js = await wayBundle(texts), run = async (code) => { await o.page.goto('about:blank'); /* a window of its own: the site's has every element registered */ await o.page.setContent('<!doctype html><title>ways</title>'); await o.page.addScriptTag({ content: code }); return o.page.evaluate(() => globalThis.waysRendered); };
    const { counts, bad } = await run(js), n = texts.length;
    for (const way of ['html', 'react', 'vue', 'svelte', 'jsx']) if (counts[way] !== n) bad.unshift(`${way} rendered ${counts[way] ?? 0} of ${n}`);
    await done(o, bad);
    check(!bad.length, `${name}: site: ${path}: React, Vue, Svelte and the kit's JSX, at the versions the repo pins, each render every one of the ${n} states to the element its HTML gives, registered by the files its note names, and a click runs its listener once, or not at all where it is disabled`, `${bad.length} differ: ${bad.slice(0, 3).join(' | ')}. The forms are site/ways.mjs's`);
  });
  // D260: the drawing's lengths are the live button's own: at each size, text size and pair of ends they are what the manifest's formulas give; a button made taller and padded draws so; a theme draws again; at 380px it scrolls in a region of its own
  for (const [path, { drawing }] of Object.entries(PICKERS)) if (drawing) await line('the measured drawing', async () => {
    const o = await fresh(`#${path}`), bad = [], m = (await import(`../kit${path}/${path.split('/').at(-1)}.manifest.ts`)).default, groups = (await import('../tokens/registry.ts')).tokenGroups, own = Object.fromEntries(m.properties.flatMap((p) => [[p.name, p.default], [p.name.replace('--', '--_'), p.default]])), formulas = { ...own, ...Object.fromEntries(groups.flatMap((g) => [...g.constants.map((c) => [c.name, `${c.default}`]), ...g.derived.map((d) => [d.name, d.formula])])) };
    const at = (token, F) => lengthTwin(token, F, (x) => formulas[x]);
    const draw = (state, css = '') => o.page.evaluate(async ([st, extra]) => {
      const part = document.querySelector('#page section[data-section="geometry"]'), frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      let sheet = document.getElementById('planted'); if (!sheet) { sheet = document.createElement('style'); sheet.id = 'planted'; document.head.append(sheet); } sheet.textContent = extra;
      if (st) { for (const [id, v] of Object.entries(st)) part.querySelector(`[data-pick="${id}"]`).value = v; part.querySelector('[data-pick]').dispatchEvent(new Event('input', { bubbles: true })); }
      await frame(); await Promise.all([...part.querySelectorAll('[data-drawn] *')].map((e) => e.settled)); await frame();
      const svg = part.querySelectorAll('[data-drawing] > svg'), num = (t) => (t ? Number(/([\d.]+)$/.exec(t.textContent)?.[1]) : null), dim = (d) => num(svg[0]?.querySelector(`[data-dim="${d}"]`)), named = (w) => [...(svg[0]?.querySelectorAll('text') ?? [])].filter((t) => t.textContent.startsWith(`${w} `)).map(num);
      const b = part.querySelector('[data-drawn] > *').getBoundingClientRect(), edge = svg[0]?.querySelector('rect.edge');
      return { svgs: svg.length, lead: dim('lead'), trail: dim('trail'), label: dim('label'), total: dim('total'), H: dim('H'), inside: dim('inside'), icons: named('icon'), slot: named('slot')[0] ?? null, inset: named('inset')[0] ?? null, radius: Number(edge?.getAttribute('rx')) / 4, box: [b.width, b.height], says: svg[0]?.getAttribute('aria-label'), help: part.querySelector('[data-pick="text"]').closest('ui-field').getAttribute('help') };
    }, [state, css]);
    const near = (a, b) => a !== null && Math.abs(a - b) <= 1 / 64 + 0.005; // the drawing prints two places; a box snaps to 1/64px
    let states = 0;
    for (const size of ['md', 'sm']) for (const F of [10, 11, 12, 13, 14, 18, 22]) for (const [start, end] of [['md', 'sm'], ['none', 'none'], ['lg', 'none'], ['none', 'md']]) {
      const g = await draw({ size, start, end, text: String(F) }), k = size === 'md' ? '--button' : '--button-sm', H = at(`${k}-height`, F), B = at('--button-border-width', F), wide = (x) => at(`${k}-${x === 'none' ? 'end' : 'cell'}-width`, F);
      const icons = [start, end].filter((x) => x !== 'none').map((x) => at(size === 'md' ? `--control-icon-${x}` : '--button-sm-icon-glyph-size', F));
      const want = { H, inside: H - 2 * B, lead: wide(start), trail: wide(end), radius: Math.min(at(`${k}-radius`, F), H / 2), total: 2 * B + wide(start) + wide(end) + g.label, ...(size === 'md' && { slot: at('--control-slot', F), ...(at('--control-inset', F) && { inset: at('--control-inset', F) }) }) };
      states++;
      const off = Object.entries(want).filter(([d, v]) => !near(g[d], v) && !(d === 'total' && Math.abs(g[d] - v) < 0.04)).map(([d, v]) => `${d} ${g[d]} for ${v}`);
      if (g.icons.length !== icons.length || g.icons.some((v, i) => !near(v, icons[i]))) off.push(`icons ${g.icons} for ${icons}`);
      if (g.svgs !== 1 || !near(g.total, g.box[0]) || !near(g.H, g.box[1]) || g.help !== `${F}px` || !g.says?.includes(`height ${Math.round(H * 100) / 100}`)) off.push(`${g.svgs} drawings of ${g.total} by ${g.H} for a button of ${g.box}, "${g.says}", help ${g.help}`);
      if (size === 'sm' && g.slot !== null) off.push('a small button has no slot');
      if (off.length) bad.push(`${size} ${F}px ${start}/${end}: ${off.join(', ')}`);
    }
    if (bad.length > 4) bad.splice(4, bad.length, `and ${bad.length - 4} more`);
    const plain = await draw({ size: 'md', start: 'md', end: 'none', text: '14' }), planted = await draw(null, '#page [data-drawn] > ui-button { height: 41px; padding-inline-start: 5px; }');
    if (!near(planted.H, 41) || !near(planted.lead, plain.lead + 5)) bad.push(`a button made 41px tall and padded 5px is drawn ${planted.H} tall with a start of ${planted.lead}: the drawing does not measure`);
    const slotted = await draw(null, '#page [data-drawn] > ui-button { --control-slot: 7px; --control-inset: 9px; }');
    if (!near(slotted.slot, 7) || !near(slotted.inset, 9)) bad.push(`a slot of 7px and an inset of 9px set on the button are drawn ${slotted.slot} and ${slotted.inset}: they are not read there`);
    await o.page.evaluate(() => document.documentElement.setAttribute('data-affine-theme', 'editorial')); const themed = await draw(null);
    if (themed.svgs !== 1 || !near(themed.H, themed.box[1]) || !near(themed.total, themed.box[0])) bad.push(`under another theme the button is ${themed.box}, its drawing ${themed.total} by ${themed.H}`);
    if (JSON.stringify([themed.H, themed.lead, themed.label, themed.radius]) === JSON.stringify([plain.H, plain.lead, plain.label, plain.radius])) bad.push('the other theme changes no length here: the line proves nothing of it');
    // a change on the root that moves no box is drawn too
    const corner = ':root[data-planted] #page [data-drawn] > ui-button { border-radius: 1px; }'; await draw(null, corner); await o.page.evaluate(() => document.documentElement.setAttribute('data-planted', '')); const cornered = await draw(null, corner);
    if (!near(cornered.radius, 1)) bad.push(`a root whose new attribute gives the button a 1px corner has it drawn ${cornered.radius}px`);
    await o.page.setViewportSize({ width: 380, height: 800 }); await settle(o.page);
    const narrow = await o.page.evaluate(() => { const r = document.querySelector('#page [data-drawing]'), f = [...document.querySelectorAll('#page .site-picks > ui-field')].map((x) => x.getBoundingClientRect()); r.focus(); return { page: document.documentElement.scrollWidth - innerWidth, region: r.scrollWidth > r.clientWidth, focus: document.activeElement === r, out: f.filter((x) => x.left < 0 || x.right > innerWidth || x.width < 100).length }; });
    if (narrow.page > 0 || !narrow.region || !narrow.focus || narrow.out) bad.push(`at 380px: the page ${narrow.page}px over, the drawing ${narrow.region ? '' : 'not '}scrolled in its region, ${narrow.focus ? '' : 'not '}focused, ${narrow.out} fields out of the window or under 100px`);
    await done(o, bad);
    check(!bad.length, `${name}: site: ${path}: the drawing gives the live button's own lengths, and they are its manifest's formulas, in ${states} states (two sizes, seven text sizes from 10 to 22px, four pairs of ends, within 1/64px); it draws again under another theme, and at 380px it scrolls in a region a key reaches`, `${bad.join(' | ')}. The measuring is site/picker.js, the drawing buttonDrawing in kit/blocks/jig/jig.view.js`);
  });

  await line('the matrix\'s interaction rows', async () => {
    const o = await fresh('#/stories/matrix'); const bad = [];
    await o.page.setViewportSize({ width: 1280, height: 900 });
    const tab = name === 'webkit' ? 'Alt+Tab' : 'Tab'; // Safari's default Tab skips buttons; Option+Tab reaches every control
    const count = await o.page.evaluate(() => document.querySelectorAll('#page figure[data-operate]').length);
    if (!count) bad.push('no specimen on #/stories/matrix is marked to operate');
    // the control: the specimen's first element; its centre and box, scrolled into view
    const at = (i) => o.page.evaluate((k) => { const f = document.querySelectorAll('#page figure[data-operate]')[k], c = f.querySelector('[data-specimen] > *'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(), p = (c.querySelector(':scope > ui-radio') ?? c).getBoundingClientRect(); /* a group is pointed at its first item: its centre may fall between two */ return { how: f.dataset.operate, cap: f.querySelector('figcaption').textContent, x: p.left + p.width / 2, y: p.top + p.height / 2, w: r.width, h: r.height }; }, i);
    const read = (i, x, y) => o.page.evaluate(([k, px, py]) => { const c = document.querySelectorAll('#page figure[data-operate]')[k].querySelector('[data-specimen] > *'), a = document.activeElement, r = c.getBoundingClientRect(), hit = document.elementFromPoint(px, py); for (const t of c.getAnimations({ subtree: true })) t.finish(); const paint = [c, ...c.querySelectorAll('*')].flatMap((e) => [null, '::before'].map((ps) => { const st = getComputedStyle(e, ps); return [st.backgroundColor, st.backgroundImage, st.borderTopColor, st.borderBottomColor, st.outlineStyle, st.outlineColor].join(' '); })).join('|'); return { paint, hover: c.matches(':hover'), active: c.matches(':active') || !!c.querySelector(':active') || (!!a && c.contains(a) && a.isContentEditable && a.matches(':focus')), /* Firefox sets no :active on editable content: a press into a text part is that part taking focus */ focus: (a === c || c.contains(a)) && a.matches(':focus-visible'), under: !!hit && (hit === c || c.contains(hit)), w: r.width, h: r.height }; }, [i, x, y]);
    for (let i = 0; i < count; i++) {
      const s = await at(i);
      await o.page.mouse.move(1, 1); await settle(o.page);
      const was = await read(i, s.x, s.y);
      const key = { hover: 'hover', press: 'active', focus: 'focus' }[s.how];
      if (was[key]) { bad.push(`${s.cap}: already ${s.how === 'press' ? 'pressed' : s.how === 'focus' ? 'focused' : 'hovered'} before it is driven`); continue; }
      if (s.how === 'hover') { await o.page.mouse.move(s.x, s.y); await settle(o.page); }
      if (s.how === 'press') { await o.page.mouse.move(s.x, s.y); await o.page.mouse.down(); await settle(o.page); }
      if (s.how === 'focus') {
        // from the caption just before it, made focusable for the move alone: the next Tab stop is the specimen's
        await o.page.evaluate((k) => { const cap = document.querySelectorAll('#page figure[data-operate]')[k].querySelector('figcaption'); cap.tabIndex = -1; cap.focus(); cap.removeAttribute('tabindex'); }, i);
        await o.page.keyboard.press(tab); await settle(o.page);
      }
      const now = await read(i, s.x, s.y);
      if (!now[key]) bad.push(`${s.cap}: not ${s.how === 'press' ? ':active' : s.how === 'focus' ? 'focused with :focus-visible' : ':hover'} after a trusted ${s.how === 'focus' ? tab : s.how === 'press' ? 'press' : 'move'}`);
      // L-058: the state is drawn: a ground, a border, a line or a ring of the control or a part of it differs from the rest it was driven from
      if (now[key] && now.paint === was.paint) bad.push(`${s.cap}: ${s.how === 'press' ? 'held' : s.how === 'focus' ? 'focused' : 'hovered'}, it draws exactly as at rest (no ground, border, line or ring changed)`);
      if (s.how !== 'focus' && !now.under) bad.push(`${s.cap}: the pointer at its centre is over something else`);
      if (Math.abs(now.w - s.w) > 0.5 || Math.abs(now.h - s.h) > 0.5) bad.push(`${s.cap}: its box moves from ${s.w} x ${s.h} to ${now.w} x ${now.h} when ${s.how === 'press' ? 'pressed' : s.how === 'focus' ? 'focused' : 'hovered'}`);
      if (s.how === 'press') { await o.page.mouse.move(1, 1); await o.page.mouse.up(); await o.page.keyboard.press('Escape'); }
      if (s.how === 'focus') await o.page.evaluate(() => document.activeElement?.blur());
      await settle(o.page);
    }
    await done(o, bad);
    check(!bad.length && count > 0, `${name}: site: on Size by state each of the ${count} specimens of a hover, press or focus row takes its state by a trusted pointer move, press or ${tab} from the state before it, under the pointer, its box unchanged, and draws something at rest it did not (a ground, a border, a line or a ring; L-058)`, `${bad.slice(0, 6).join(' | ')}. The rows are OPERATE in site/pages.mjs (stateMatrix); a specimen marked data-operate must be a live control nothing covers`);
  });

  // L-105: a pattern sheet's overlay specimens operate as the pattern does on a page: a trigger button opens the dialog or the drawer through openDialog (modal), Escape, the backdrop and a button of its own close it, and focus goes back to the trigger; the toast's button fires toast() into the site's one region, and Dismiss removes it
  for (const id of ['dialog', 'drawer']) {
    await line(`the ${id} sheet's specimen opens and closes`, async () => {
      const o = await fresh(`#/patterns/${id}`); const bad = [];
      await o.page.setViewportSize({ width: 1280, height: 900 });
      const state = () => o.page.evaluate((k) => { const t = document.querySelectorAll('#page ui-button[data-opens]')[1]; const d = document.getElementById(t?.getAttribute('data-opens') ?? ''); return { dialogs: document.querySelectorAll(`#page dialog.${k}`).length, triggers: document.querySelectorAll('#page ui-button[data-opens]').length, open: !!d?.open, modal: !!d?.matches(':modal'), focusOnTrigger: document.activeElement === t, returned: d?.returnValue ?? null }; }, id);
      const first = await state();
      if (!first.triggers) bad.push(`no ui-button[data-opens] on the ${id} sheet`);
      else {
        if (first.open) bad.push('the dialog is open before anything is pressed');
        const trigger = o.page.locator('#page ui-button[data-opens]').nth(1);
        const open = async (how) => { await trigger.click({ timeout: CLICK_MS }); await settle(o.page); const s = await state(); if (!s.open || !s.modal) bad.push(`${how}: a click on the trigger left the dialog ${s.open ? 'open but not modal' : 'closed'}`); };
        await open('Escape'); await o.page.keyboard.press('Escape'); await settle(o.page);
        let s = await state(); if (s.open) bad.push('Escape left it open'); if (!s.focusOnTrigger) bad.push('after Escape focus is not on the trigger');
        await open('backdrop'); await o.page.mouse.click(4, 4); await settle(o.page);
        s = await state(); if (s.open) bad.push('a click on the backdrop left it open');
        await open('button'); await o.page.locator(`#page dialog.${id}[open] ui-button[value="cancel"]`).click({ timeout: CLICK_MS }); await settle(o.page);
        s = await state(); if (s.open) bad.push('Cancel left it open'); if (s.returned !== 'cancel') bad.push(`Cancel gave returnValue ${JSON.stringify(s.returned)}, expected "cancel"`);
      }
      await done(o, bad);
      check(!bad.length, `${name}: site: on the ${id} sheet a specimen's trigger opens a modal dialog, and Escape, a click on the backdrop and Cancel each close it with focus back on the trigger`, `${bad.join(' | ')}. The trigger is ui-button[data-opens] (operableSpecimens in site/copy.mjs); site/site.js opens it with openDialog`);
    });
  }
  await line('the toast sheet fires a toast', async () => {
    const o = await fresh('#/patterns/toast'); const bad = [];
    await o.page.setViewportSize({ width: 1280, height: 900 });
    const read = () => o.page.evaluate(() => { const r = document.querySelector('section.toasts'); return { regions: document.querySelectorAll('section.toasts').length, toasts: [...(r?.querySelectorAll('[data-part="toast"]') ?? [])].map((t) => t.querySelector('[data-part="content"]')?.textContent), shown: !!r?.matches(':popover-open'), tone: r?.querySelector('[data-part="toast"]')?.getAttribute('data-tone') ?? null }; });
    const triggers = await o.page.locator('#page ui-button[data-toast]').count();
    if (!triggers) bad.push('no ui-button[data-toast] on the toast sheet');
    else {
      const before = await read(); if (before.toasts.length) bad.push(`${before.toasts.length} toasts before a press`);
      await o.page.locator('#page ui-button[data-toast]').first().click({ timeout: CLICK_MS }); await settle(o.page);
      let s = await read();
      if (s.toasts.length !== 1 || !s.shown) bad.push(`after a click: toasts ${JSON.stringify(s.toasts)}, region shown ${s.shown}; expected one toast in a shown region`);
      await o.page.locator('#page ui-button[data-toast][data-toast-tone="critical"]').first().click({ timeout: CLICK_MS }).catch(() => bad.push('no critical trigger')); await settle(o.page);
      s = await read(); if (s.toasts.length !== 2) bad.push(`after the critical trigger: ${s.toasts.length} toasts, expected 2`);
      await o.page.locator('section.toasts [data-part="dismiss"]').first().click({ timeout: CLICK_MS }); await settle(o.page);
      s = await read(); if (s.toasts.length !== 1) bad.push(`after Dismiss: ${s.toasts.length} toasts, expected 1`);
    }
    await done(o, bad);
    check(!bad.length, `${name}: site: on the toast sheet a button fires toast() into the site's region (a neutral one and a critical one), and Dismiss removes a toast`, `${bad.join(' | ')}. The trigger is ui-button[data-toast]; the region is section.toasts in site/index.html`);
  });

  // L-105: the other sheets' specimens act as their pattern does on a page: the form validates (a required email left empty sends nothing) and, valid, shows what it would send without leaving the page; Next and a page link move the pagination's current page; a sortable heading sorts its table by a click and by Enter; an empty state's action and an item's action answer with a toast; the audio specimen has a source
  const operate = async (id, claim, fn) => line(`the ${id} sheet operates`, async () => {
    const o = await fresh(`#/patterns/${id}`); const bad = [];
    await o.page.setViewportSize({ width: 1280, height: 900 });
    const toasts = () => o.page.evaluate(() => [...document.querySelectorAll('section.toasts [data-part="content"]')].map((c) => c.textContent));
    await fn(o.page, bad, toasts);
    for (let i = o.errors.length - 1; i >= 0; i--) if (/invalid form control .* is not focusable/.test(o.errors[i])) o.errors.splice(i, 1); // Firefox logs it on a failed submit of a kit text control (docs/STATE.md, Known gaps); the form line makes one on purpose
    await done(o, bad);
    check(!bad.length, `${name}: site: ${claim}`, `${bad.join(' | ')}. The wiring is in site/site.js (the click and submit handlers on #page), the markup the manifest's example`);
  });
  // D196, L-403: an engine fault of WebKit on Linux, with no kit code in it. Once form.reportValidity() has shown WebKit's validation bubble for a form-associated element whose anchor (setValidity's
  // third argument) is a contenteditable, a click on that anchor and typing write nothing (keydown arrives, no beforeinput) while the bubble shows; once it hides, each character goes in at the start.
  // Cancelling `invalid` (no bubble), no anchor, and a native input all type; Chromium and Firefox type. The repro is FORM_BUBBLE_REPRO below (and docs/loops/stack/L-403-*/repro.html); the line
  // after the form line asserts it still fails, so the stated skip goes once WebKit is fixed.
  const formLine = async (page, bad, toasts) => {
    await page.locator('#page form.form ui-button[type="submit"]').first().click({ timeout: CLICK_MS }); await settle(page);
    if ((await toasts()).length) bad.push(`an empty required email sent anyway (${JSON.stringify(await toasts())})`);
    await page.locator('#page form.form ui-input').first().click(); await page.keyboard.type('me@example.com'); await page.keyboard.press('Enter'); await settle(page);
    const sent = await toasts(); if (sent.length !== 1 || !/me@example\.com/.test(sent[0] ?? '')) bad.push(`a valid submit showed ${JSON.stringify(sent)}, expected one toast naming the email`);
    if (!(await page.evaluate(() => location.hash === '#/patterns/form'))) bad.push('the submit left the page');
  };
  if (name === 'webkit' && process.platform === 'linux') {
    console.log(siteFormLine());
    await line('the WebKit fault behind the form line', async () => {
      const o = await fresh(); const bad = [];
      await o.page.setContent(FORM_BUBBLE_REPRO);
      await o.page.evaluate(() => /** @type {HTMLFormElement} */ (document.querySelector('form')).reportValidity());
      await o.page.waitForTimeout(300);
      await o.page.locator('span').click(); await o.page.keyboard.type('me'); await o.page.waitForTimeout(200);
      const typed = await o.page.evaluate(() => document.querySelector('span')?.textContent ?? null);
      if (typed !== '') bad.push(`it typed ${JSON.stringify(typed)}: WebKit takes the typing now, so the fault is fixed; drop siteFormLine from statedLines in scripts/gate.mjs and let the form line run here`);
      await done(o, bad);
      check(!bad.length, `${name}: site: the engine fault behind the form sheet's stated skip still reproduces on a page with no kit code (after form.reportValidity(), a contenteditable anchor of a form-associated element takes no typing; D196, L-403)`, bad.join(' | '));
    });
  } else await operate('form', 'on the form sheet a required email left empty sends nothing, and a valid one shows what it would send on the same page', formLine);
  await operate('pagination', 'on the pagination sheet Next and a page link move aria-current, and Previous and Next are disabled at the ends', async (page, bad) => {
    const read = () => page.evaluate(() => [...document.querySelector('#page nav.pagination').querySelectorAll('a')].map((a) => `${a.getAttribute('aria-label') ?? a.textContent}${a.hasAttribute('aria-current') ? '*' : ''}${a.getAttribute('aria-disabled') === 'true' ? '!' : ''}`).join(' '));
    const start = await read(); if (start !== 'Previous page! 1* 2 9 Next page') bad.push(`at first: ${start}`);
    await page.locator('#page nav.pagination a[aria-label="Next page"]').first().click({ timeout: CLICK_MS });
    const next = await read(); if (next !== 'Previous page 1 2* 9 Next page') bad.push(`after Next: ${next}`);
    await page.locator('#page nav.pagination a', { hasText: '9' }).first().click({ timeout: CLICK_MS });
    const last = await read(); if (last !== 'Previous page 1 2 9* Next page!') bad.push(`after the last page: ${last}`);
  });
  await operate('table', 'on the table sheet a sortable heading holds a button: one Tab stop each, no tabindex on the th, and a click, Enter and Space sort the rows and move aria-sort with focus kept on the button', async (page, bad) => {
    const read = () => page.evaluate(() => `${[...document.querySelector('#page table.table').querySelectorAll('th')].map((t) => t.getAttribute('aria-sort')).join(',')} ${[...document.querySelector('#page table.table tbody').rows].map((r) => r.cells[0].textContent).join(',')}`);
    const start = await read(); if (start !== 'ascending,none,descending size,density') bad.push(`at first: ${start}`);
    const shape = await page.evaluate(() => [...document.querySelector('#page table.table thead').querySelectorAll('th')].map((t) => `${t.hasAttribute('tabindex') ? 'tabindex ' : ''}${[...t.children].map((c) => c.localName).join('+') || 'no child'}`).join(','));
    if (shape !== 'button,button,button') bad.push(`the headings hold ${shape}, expected a button each and no tabindex on a th`);
    const names = await page.evaluate(() => [...document.querySelector('#page table.table thead').querySelectorAll('th')].map((t) => t.textContent.trim()).join(','));
    if (names !== 'Name,Status,Default') bad.push(`the headings' names are ${names}`);
    await page.locator('#page table.table th button').nth(1).click({ timeout: CLICK_MS });
    const status = await read(); if (!status.startsWith('none,ascending,none')) bad.push(`after a click on Status: ${status}`);
    // from the first heading's button, Tab visits each other button once and leaves the table (no stop on a th or its caret)
    const tab = name === 'webkit' ? 'Alt+Tab' : 'Tab'; // Safari's default: plain Tab skips buttons
    const where = () => page.evaluate(() => (document.activeElement?.closest('thead') ? `${document.activeElement.textContent}@${[...document.querySelectorAll('#page table.table')].indexOf(document.activeElement.closest('table'))}` : `outside ${document.activeElement?.localName}`));
    await page.locator('#page table.table th button').nth(0).focus();
    const stops = [await where()]; for (let i = 0; i < 3; i++) { await page.keyboard.press(tab); stops.push(await where()); }
    if (stops.slice(0, 3).join(',') !== 'Name@0,Status@0,Default@0' || stops[3].endsWith('@0')) bad.push(`Tab from Name visited ${stops.join(', ')}, expected Name, Status, Default of the first table and then out of it (@n is the table's place on the page)`);
    await page.locator('#page table.table th button').nth(2).focus(); await page.keyboard.press('Enter');
    const figure = await read(); if (figure !== 'none,none,ascending density,size') bad.push(`after Enter on Default (figures as numbers): ${figure}`);
    await page.keyboard.press('Space');
    const again = await read(); if (again !== 'none,none,descending size,density') bad.push(`after Space on Default: ${again}`);
    const kept = await page.evaluate(() => document.activeElement?.closest('thead') ? document.activeElement.textContent : document.activeElement?.localName);
    if (kept !== 'Default') bad.push(`focus after the sort is on ${kept}, expected the Default button`);
  });
  await operate('empty', "on the empty sheet the action answers with a toast", async (page, bad, toasts) => {
    await page.locator('#page .empty ui-button').first().click({ timeout: CLICK_MS }); await settle(page);
    if (!(await toasts()).length) bad.push('the action showed no toast');
  });
  await operate('item', "on the item sheet the action answers with a toast naming the file", async (page, bad, toasts) => {
    await page.locator('#page .item ui-button').first().click({ timeout: CLICK_MS }); await settle(page);
    const t = await toasts(); if (t.length !== 1 || !/Report\.pdf/.test(t[0] ?? '')) bad.push(`the action showed ${JSON.stringify(t)}`);
  });
  await operate('audio', 'on the audio sheet the player has a source', async (page, bad) => {
    const src = await page.evaluate(() => document.querySelector('#page audio.audio')?.getAttribute('src') ?? ''); if (!src.startsWith('data:audio/')) bad.push(`its src is ${JSON.stringify(src.slice(0, 40))}, expected a data: URI`);
  });

  return records;
}
