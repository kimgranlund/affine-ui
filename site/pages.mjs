// The site's pages, from the registries and manifests: pure, so build, check and the heavy fixture all call it the same way (site/CONTEXT.md).
// sitePagesFrom({ index, catalog, components, patterns, blocks, shells, tokens, version, news, stories, prototypes, palettes }) → { routes: [{ path, title, kind, id, sheet, tables: [{ id, columns, rows }], specimens: [markup], html }] }
//   catalog     kit/catalog.json's shape (catalog() in scripts/build/catalog.mjs): a component's settings, parts, events, states, accessibility, rules and examples
//   components  the component manifests: their properties, which the catalog leaves out on purpose
//   patterns, blocks, shells, tokens  their manifests, from the registries
//   news, stories  site/news.mjs and site/stories/registry.mjs; the words that are inputs are in site/copy.mjs
//   palettes   the colour source's families (scripts/build/colour.mjs colorSource), the colour group's primitive layer
// A row is an array of cell texts; the HTML holds each as the text of its cell, so a cell's textContent (white space collapsed) equals the model.

import { PICKERS } from './pickers.mjs';
import { htmlOf, startOf, waysOf } from './ways.mjs';
import { formatMarkup, isMarkup } from './format.mjs';
import { LEDE, PACKAGES, LAYERS, TABS, FRAMED, PROTOTYPES_NOTE, MATERIAL_SETTINGS, RELIEF_SPECIMENS, CAST_USE, TEARDOWN, THEME_META, MATERIALS_COPY, COMPOSE_WAYS, COMPOSE_EXAMPLE_LEDE, operableSpecimens } from './copy.mjs';

const esc = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
/** A line as printed: a true minus between terms. */
export const printLine = (line) => String(line ?? '').replace(/ - /g, ' − ');
const kebab = (name) => name.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase());
export const SIZES = [10, 14, 22];
const GEOMETRY = (id) => id !== 'color' && id !== 'materials' && id !== 'motion';

// ---- the tables, as data: one function per table, shared by every page that has it ----
export const COLUMNS = {
  settings: ['Attribute', 'Type', 'Default', 'Note'],
  parts: ['Part', 'Who writes it', 'Accepts', 'Count', 'Order', 'What'],
  events: ['Name', 'When'],
  states: ['Name', 'Means', 'How it happens'],
  keys: ['Key', 'Does'],
  properties: ['Name', 'Default', 'Note'],
  exports: ['Name', 'Signature', 'What'],
  regions: ['Part', 'Required', 'What'],
  uses: ['Components', 'Patterns'],
  constants: ['Name', 'Default', 'Note'],
  derived: ['Name', 'Line', '10', '14', '22', 'Formula'],
  lengths: ['Length', 'Property', 'Line', '10', '14', '22'], 'lengths-sm': ['Length', 'Property', 'Line', '10', '14', '22'],
  index: ['Name', 'What it does', 'Status'],
  'index-lite': ['Name', 'What it does'],
  stories: ['Name', 'What it does'],
  prototypes: ['Name', 'What it tries', 'Status'],
  news: ['Version', 'What'],
  readout: ['Token', 'Line', 'Pixels'],
  layers: ['Layer', 'What it is', 'Count'],
  readers: ['Token', 'Components', 'Patterns', 'Blocks and shells'],
  guidance: ['Token', 'Scales', 'What', 'Use'],
  roles: ['Role', 'Light', 'Dark', 'Use'],
  pairs: ['Pair', 'Drawn as'],
  'rule-weights': ['Weight', 'Property', 'Role', 'Where'],
  tiers: ['Token', 'Product', 'Content', 'Brand'],
  unshown: ['Component', 'State', 'How it happens'],
  primitives: ['Token', 'Value', 'Feeds'],
  palettes: ['Scale', 'Steps'],
  casts: ['Token', '10', '14', '22', 'Layers', 'Used for'],
  materials: ['Material', 'Lighting', 'Transmission', 'Delineation', 'What it does'],
  reliefs: ['Relief', 'Shown by', 'Read by'],
  'cast-layers': ['Layer', 'Drop', 'Blur', 'Spread', 'Light', 'Dark'],
  paint: ['Token', 'Value', 'Note'],
  'theme-sets': ['Input', 'What it sets'],
  'theme-inputs': ['Theme', 'Input', 'Value', 'Reason'],
  'compose-edits': ['Command', 'Function', 'Line', 'What it does'],
  'compose-reads': ['Command', 'Function', 'Line', 'What it does'],
  'compose-history': ['Command', 'Function', 'Line', 'What it does'],
  'compose-steps': ['Step', 'Undone by', 'Arguments', 'What it does'],
  'compose-types': ['Type', 'Shape', 'What it is'],
  'commands': ['Command', 'Package', 'What it does'], 'fn-state': ['Function', 'Import from', 'What it does'], 'fn-markup': ['Function', 'Import from', 'What it does'], 'fn-page': ['Function', 'Import from', 'What it does'], 'fn-color': ['Function', 'Import from', 'What it does'], 'fn-agent': ['Function', 'Import from', 'What it does'], 'fn-compose': ['Function', 'Import from', 'What it does'], 'fn-check': ['Function', 'Import from', 'What it does'], 'fn-author': ['Function', 'Import from', 'What it does'], 'tools': ['Tool', 'Given by', 'Takes', 'What it does'], 'formats': ['Format', 'Where', 'What it holds', 'Read by'], 'fn-roadmap': ['Function', 'What it would do', 'Why'],
};
/** The columns printed as figures: `th[data-figure]` and `td[data-figure]`, which the index pattern end-aligns, sets mono and never wraps. */
export const FIGURES = { derived: ['10', '14', '22'], lengths: ['10', '14', '22'], 'lengths-sm': ['10', '14', '22'], news: ['Version'], readout: ['Pixels'], 'rule-weights': ['Weight'], tiers: ['Product', 'Content', 'Brand'], casts: ['10', '14', '22', 'Layers'], 'cast-layers': ['Drop', 'Blur', 'Spread', 'Light', 'Dark'] };
/** The column modes (L-057; D69, the user's "hug", "fill", "wide", "wider", "widest" …): a table is declared by the mode of each column, never by numbers (twin: MODE_TWIN in scripts/site-check.mjs).
 *  Each is the whole grid columns it takes beside a label (the body's ten) and folded under it (all twelve):
 *  hug 1 / 2, a figure or one short word (folded, the floor lifts it to two);
 *  wide 2 / 2, a short value in code;
 *  name 2 / 3, a name in code that folded needs one more for a long name at the narrowest grid;
 *  wider 3 / 3, an index's name (block-index's list is these three columns);
 *  token 3 / 4, a token's name;
 *  widest 4 / 4;
 *  fill, what the others leave, shared evenly, the columns over going one each to the last fills.
 *  A table has a fill; a fill is at least one column beside and two folded, so no folded column is under two (a word of seven mono characters fits the narrowest grid, `--pattern-index-min-width`, at any text size). */
export const MODES = { hug: [1, 2], wide: [2, 2], name: [2, 3], wider: [3, 3], token: [3, 4], widest: [4, 4] };
/** Each table's columns by mode, in the order of COLUMNS. */
export const SIZES_OF = {
  settings: ['wide', 'hug', 'hug', 'fill'], parts: ['wide', 'hug', 'hug', 'hug', 'hug', 'fill'], events: ['name', 'fill'], states: ['name', 'fill', 'fill'],
  keys: ['token', 'fill'], properties: ['token', 'wider', 'fill'], exports: ['name', 'fill', 'fill'],
  regions: ['name', 'hug', 'fill'], uses: ['fill', 'fill'], constants: ['token', 'wide', 'fill'], derived: ['wide', 'wide', 'hug', 'hug', 'hug', 'fill'], lengths: ['fill', 'wide', 'fill', 'hug', 'hug', 'hug'], 'lengths-sm': ['fill', 'wide', 'fill', 'hug', 'hug', 'hug'],
  index: ['wider', 'fill', 'name'], 'index-lite': ['wider', 'fill'], stories: ['wider', 'fill'], prototypes: ['wider', 'fill', 'name'], news: ['hug', 'fill'],
  readout: ['widest', 'widest', 'fill'], layers: ['wide', 'fill', 'wide'], readers: ['name', 'fill', 'name', 'name'], guidance: ['token', 'hug', 'fill', 'fill'],
  roles: ['token', 'hug', 'hug', 'fill'], pairs: ['widest', 'fill'], 'rule-weights': ['hug', 'widest', 'wide', 'fill'], tiers: ['fill', 'wide', 'wide', 'wide'],
  unshown: ['name', 'name', 'fill'], primitives: ['token', 'wide', 'fill'], palettes: ['name', 'fill'],
  casts: ['wide', 'hug', 'hug', 'hug', 'hug', 'fill'], materials: ['wide', 'wide', 'wide', 'wide', 'fill'], reliefs: ['name', 'name', 'fill'], 'cast-layers': ['fill', 'hug', 'hug', 'hug', 'wide', 'wide'],
  paint: ['token', 'widest', 'fill'], 'theme-sets': ['name', 'fill'], 'theme-inputs': ['name', 'name', 'wide', 'fill'],
  'compose-edits': ['name', 'name', 'fill', 'fill'], 'compose-reads': ['name', 'name', 'fill', 'fill'], 'compose-history': ['name', 'name', 'fill', 'fill'], 'compose-steps': ['name', 'name', 'fill', 'fill'], 'compose-types': ['name', 'fill', 'fill'],
  'commands': ['fill', 'name', 'fill'], 'fn-state': ['fill', 'wider', 'fill'], 'fn-markup': ['fill', 'wider', 'fill'], 'fn-page': ['fill', 'wider', 'fill'], 'fn-color': ['fill', 'wider', 'fill'], 'fn-agent': ['fill', 'wider', 'fill'], 'fn-compose': ['fill', 'wider', 'fill'], 'fn-check': ['fill', 'wider', 'fill'], 'fn-author': ['fill', 'wider', 'fill'], 'tools': ['hug', 'name', 'name', 'fill'], 'formats': ['name', 'fill', 'fill', 'name'], 'fn-roadmap': ['wider', 'fill', 'fill'],
};
for (const t of Object.values(PICKERS).flatMap((e) => e.compare?.tables.map((x) => ({ ...x, picks: e.picks })) ?? [])) { if (COLUMNS[t.id]) throw new Error(`site/pickers.mjs: two tables have the id ${t.id}`); COLUMNS[t.id] = t.columns.map(([id, v]) => t.picks.find((p) => p.id === id).values.find(([x]) => x === v)[1]); SIZES_OF[t.id] = t.columns.map(() => 'fill'); } // an entry's comparisons (site/pickers.mjs): a column a state, in even shares
/** A table's modes as spans, `{ beside, folded }`; throws on a mode it does not know, a table with no fill, and a fill under one column beside or two folded. */
export function spansOf(modes) {
  const at = (k, total, least) => {
    for (const m of modes) if (m !== 'fill' && !(m in MODES)) throw new Error(`site/pages.mjs: no column mode ${m}`);
    const fills = modes.filter((m) => m === 'fill').length;
    if (!fills) throw new Error(`site/pages.mjs: the modes ${modes.join(' ')} have no fill`);
    const rest = total - modes.filter((m) => m !== 'fill').reduce((s, m) => s + MODES[m][k], 0);
    const each = Math.floor(rest / fills);
    if (each < least) throw new Error(`site/pages.mjs: the modes ${modes.join(' ')} leave a fill ${rest / fills} of ${total}, under ${least}`);
    // the columns over go to the last fills, one each
    const fillAt = modes.flatMap((m, i) => (m === 'fill' ? [i] : [])), more = new Set(fillAt.slice(fills - (rest - each * fills)));
    return modes.map((m, i) => (m === 'fill' ? each + (more.has(i) ? 1 : 0) : MODES[m][k]));
  };
  return { beside: at(0, 10, 1), folded: at(1, 12, 2) };
}
/** The spans of every table, from its modes. A table whose column is empty on every row does not draw it, and the last column takes what it had, in both sets. */
export const SPANS = Object.fromEntries(Object.entries(SIZES_OF).map(([id, modes]) => [id, spansOf(modes)]));
/** The tables that drop a column no row fills. */
export const DROPS = ['settings', 'parts', 'states', 'properties', 'regions', 'exports', 'constants', 'readers'];
/** The columns of prose: `th[data-prose]`, at least a sidebar wide, so a table in a narrow body scrolls rather than stacking one word a line. */
export const PROSE = { settings: ['Note'], parts: ['What'], events: ['When'], states: ['Means'], keys: ['Does'], properties: ['Note'], exports: ['What'], regions: ['What'], constants: ['Note'], index: ['What it does'], 'index-lite': ['What it does'], stories: ['What it does'], prototypes: ['What it tries'], news: ['What'], roles: ['Use'], unshown: ['How it happens'], guidance: ['Use'], casts: ['Used for'], materials: ['What it does'], paint: ['Note'], 'theme-sets': ['What it sets'], 'theme-inputs': ['Reason'], 'compose-edits': ['What it does'], 'compose-reads': ['What it does'], 'compose-history': ['What it does'], 'compose-steps': ['What it does'], 'compose-types': ['What it is'], 'commands': ['What it does'], 'fn-state': ['What it does'], 'fn-markup': ['What it does'], 'fn-page': ['What it does'], 'fn-color': ['What it does'], 'fn-agent': ['What it does'], 'fn-compose': ['What it does'], 'fn-check': ['What it does'], 'fn-author': ['What it does'], 'tools': ['What it does'], formats: ['What it holds'], 'fn-roadmap': ['What it would do', 'Why'] };
/** The text columns that keep to one measure: their cells hold the words in a span[data-part=text]. */
const TEXT = { settings: ['Note'], parts: ['What'], events: ['When'], states: ['Means', 'How it happens'], keys: ['Does'], properties: ['Note'], exports: ['What'], regions: ['What'], uses: ['Components', 'Patterns'], constants: ['Note'], news: ['What'], layers: ['What it is'], index: ['What it does'], 'index-lite': ['What it does'], stories: ['What it does'], prototypes: ['What it tries'], roles: ['Use'], pairs: ['Drawn as'], 'rule-weights': ['Where'], unshown: ['How it happens'], guidance: ['What', 'Use'], casts: ['Used for'], materials: ['What it does'], paint: ['Note'], 'theme-sets': ['What it sets'], 'theme-inputs': ['Reason'], 'compose-edits': ['What it does'], 'compose-reads': ['What it does'], 'compose-history': ['What it does'], 'compose-steps': ['What it does'], 'compose-types': ['What it is'], 'commands': ['What it does'], 'fn-state': ['What it does'], 'fn-markup': ['What it does'], 'fn-page': ['What it does'], 'fn-color': ['What it does'], 'fn-agent': ['What it does'], 'fn-compose': ['What it does'], 'fn-check': ['What it does'], 'fn-author': ['What it does'], 'tools': ['What it does'], formats: ['What it holds'], 'fn-roadmap': ['What it would do', 'Why'] };
const TITLES = { settings: 'Settings', parts: 'Parts', events: 'Events', states: 'States', keys: 'Accessibility', properties: 'Properties', exports: 'Exports', regions: 'Regions', uses: 'Uses', constants: 'Constants', derived: 'Derived', index: 'Index', 'index-lite': 'Index', stories: 'Index', prototypes: 'Index', news: 'New', readout: 'Read-out', readers: 'Read by', guidance: 'Guidance', primitives: 'Primitives', palettes: 'Primitives', casts: 'Casts', materials: 'Materials', paint: 'Paint roles', 'theme-sets': 'What a theme sets', 'theme-inputs': 'Inputs', 'compose-edits': 'Edits', 'compose-reads': 'Reads', 'compose-history': 'History and proposals', 'compose-steps': 'Primitive steps', 'compose-types': 'The document', commands: 'Commands', 'fn-state': 'State', 'fn-markup': 'Markup', 'fn-page': 'On a page', 'fn-color': 'Colour, theme and lengths', 'fn-agent': 'For agents', 'fn-compose': 'Compose', 'fn-check': 'Validate', 'fn-author': 'For component authors', tools: 'Model tools', formats: 'Schemas and files', 'fn-roadmap': 'Roadmap' };

/** Text as printed in a cell or a paragraph: escaped first, then each `backtick pair` becomes <code>. The cell's text content is the text without the backticks. */
export const rich = (text) => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
/** The first sentence of a summary, for an index's "What it does". */
export const firstSentence = (summary) => /^[\s\S]*?[.!?](?=\s|$)/.exec(String(summary ?? ''))?.[0] ?? String(summary ?? '');

/** The same sentence is printed once on a sheet (L-011): in the part that comes first. `take(part, text)` gives the text less each sentence of four words or more that an earlier part of the sheet printed (compared trimmed and lower-cased); a part never takes from itself, so "Optional." and "Many." repeat down a table. `removed` lists what was left out, for the result's count. */
export function once() {
  const seen = new Map(), removed = [];
  return {
    removed,
    take(part, text) {
      const given = String(text ?? '');
      const list = given.split(/(?<=[.!?])\s+/).filter((x) => x.trim());
      const kept = list.filter((sentence) => {
        const key = sentence.trim().toLowerCase();
        if (key.split(/\s+/).length < 4) return true;
        if (!seen.has(key)) { seen.set(key, part); return true; }
        if (seen.get(key) === part) return true;
        removed.push({ part, from: seen.get(key), sentence: sentence.trim() });
        return false;
      });
      return kept.length === list.length ? given : kept.join(' ');
    },
  };
}
/** The first letter of a sentence joined to a prefix is lower case, unless the sentence begins with a name in code (`ui-…`, a backtick) or an acronym (two capitals or more). */
export const lowerFirst = (text) => { const t = String(text ?? ''); return /^(?:`|ui-|[A-Z]{2,}\b)/.test(t) ? t : t.replace(/^[A-Z]/, (c) => c.toLowerCase()); };

/** A setting: the attribute, its type, its default and one note cell, which holds the note (after "Required." where the prop is) and then each value of an enum on a line of its own, the value in mono and its note after it. `lines` is those values, for the cell's markup; `noted` false leaves their notes out, where the page's comparison has said them. */
export const settingRow = (p, seen, noted = true) => {
  const lines = p.type === 'enum' ? p.values.map((v) => [v, (noted && p.valueNotes?.[v]) || '']) : [];
  const note = [p.required ? 'Required.' : '', seen.take('settings', p.note ?? '')].filter(Boolean).join(' ');
  const text = [note, ...lines.map(([v, n]) => (n ? `${v} ${n}` : v))].filter(Boolean).join(' ');
  return Object.assign([p.attribute === false ? `${p.name} (property only)` : p.attribute || kebab(p.name), p.type, String(p.default ?? ''), text], { note, lines });
};
/** A part with no name is the element's own children: the table says so rather than printing a schema word. What the element makes itself accepts nothing to say, so its Accepts cell is blank. */
export const partRow = (c, seen) => [c.part || 'Its children', c.by, c.by === 'element' ? '' : c.accepts ? (c.accepts.join(', ') || 'nothing') : 'anything', c.count ?? '', c.order ?? '', seen.take('parts', c.what)];
/** An event's sentence, then (as a line of code under it) the shape of its detail. */
export const eventRow = (e, seen) => [e.name, [seen.take('events', e.when) + (e.value ? ` Value: ${e.value}.` : ''), e.detail].filter((x) => x?.trim()).join(' ').trim(), e.detail ?? ''];
export const stateRow = (s, seen) => (typeof s === 'string' ? [s, '', ''] : [s.name, seen.take('states', s.means), seen.take('states', s.reach)]);
export const propertyRow = (p, seen) => [p.name, p.default, seen.take('properties', p.note ?? '')];

/** A key as the prose writes it: Arrow names without the prefix, Page Up and Page Down, Ctrl. A letter or a digit a test types is "a letter" or "a digit" alone and "letter" or "digit" in a chord. A name this does not know throws, so a new key is written here on purpose. */
const KEY_NAMES = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', PageUp: 'Page Up', PageDown: 'Page Down', Control: 'Ctrl', Enter: 'Enter', Space: 'Space', Tab: 'Tab', Escape: 'Escape', Home: 'Home', End: 'End', Shift: 'Shift', Alt: 'Alt', Meta: 'Meta', F10: 'F10', Backspace: 'Backspace', Delete: 'Delete' };
export const keyName = (key) => {
  const parts = key.split('+'), chord = parts.length > 1;
  return parts.map((k) => {
    if (k in KEY_NAMES) return KEY_NAMES[k];
    if (/^[A-Za-z]$/.test(k)) return chord ? 'letter' : 'a letter';
    if (/^[0-9]$/.test(k)) return chord ? 'digit' : 'a digit';
    if (k === '-') return k;
    throw new Error(`site/pages.mjs does not know the key "${k}": add it to KEY_NAMES`);
  }).join('+');
};
/** A row's own presses as its sentence's keys: one before the last that the sentence does not name only sets the row up (the Down that opens a list before Enter). A row that names none of its presses keeps all of them (typing). */
const pressed = (keys, sentence) => {
  const names = keys.map(keyName), said = (k) => new RegExp(`(?<![\\w+-])${k.replaceAll('+', '\\+')}(?![\\w+-])`).test(sentence);
  return names.some(said) ? names.filter((k, i) => i === names.length - 1 || said(k)) : names;
};
/** The keys each line of `keys` names: those the keymap rows that prove it press (their own `keys`, never `before`, less the presses that only set a row up), written as the prose writes them, each once. */
const keyRows = (a, seen) => { const by = new Map(); for (const r of a?.keymap ?? []) { const list = by.get(r.says) ?? []; for (const k of pressed(r.keys, r.says)) if (!list.includes(k)) list.push(k); by.set(r.says, list); } return (a?.keys ?? []).map((k) => [(by.get(k) ?? []).join(' / '), seen.take('keys', k)]); };
/** The accessibility part's two lines and, where the manifest has key sentences but no key rows, those sentences as a list. */
const a11yData = (a, seen) => (a ? { role: seen.take('a11y', `Role: ${a.role ?? 'none'}`), name: seen.take('a11y', `Name: ${a.name}`) } : null);
/** A manifest's rules as sentences with their ids; a rule some counter-example breaks is shown there, so it is not listed again. */
const ruleItems = (rules, covered, seen) => (rules ?? []).map((r, i) => (typeof r === 'string' ? { id: '', text: r } : { id: r.id, text: r.text })).filter((r) => !covered.has(r.id)).map((r) => ({ ...r, text: seen.take('rules', r.text) })).filter((r) => r.text);

/** A shadow's far drop, in px for a margin M: the y offset of its last layer, `calc(<k> * var(--control-margin))` (scripts/theme.mjs elevationCasts), k × M; `none` drops 0. Throws on any other form. */
export function shadowDrop(formula, M) {
  if (formula === 'none') return 0;
  let d = 0, last = '';
  for (const ch of String(formula)) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) last = ''; else last += ch; }
  const m = /^\s*(?:inset )?0 (?:calc\((-?[\d.e-]+) \* var\(--control-margin\)\)|(0)) /.exec(last);
  if (!m) throw new Error('not a generated shadow');
  return m[2] ? 0 : Number(m[1]) * M;
}
/** A shadow's layers: its value cut at each comma outside parentheses; `none` has none. */
export const shadowLayers = (formula) => { if (String(formula).trim() === 'none') return []; const out = []; let d = 0, cur = ''; for (const ch of String(formula)) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } return [...out, cur.trim()]; };
/** One generated layer read back (scripts/theme.mjs elevationCasts): inset or not, its drop, blur and spread as multiples of M, and its light and dark alpha. Throws on any other form. */
export function shadowLayer(layer) {
  const len = String.raw`(0|calc\((-?[\d.e-]+) \* var\(--control-margin\)\))`;
  const m = new RegExp(String.raw`^(inset )?0 ${len} ${len}(?: ${len})? light-dark\(rgb\([\d ]+ \/ ([\d.e-]+)\), rgb\([\d ]+ \/ ([\d.e-]+)\)\)$`).exec(layer.trim());
  if (!m) throw new Error(`not a generated layer: ${layer.slice(0, 60)}`);
  const k = (all, n) => (all === '0' || all === undefined ? 0 : Number(n));
  return { inset: !!m[1], drop: k(m[2], m[3]), blur: k(m[4], m[5]), spread: k(m[6], m[7]), light: Number(m[8]), dark: Number(m[9]) };
}
/** The shadow tokens of a group: those its guidance gives the kind shadow (the elevation group's generated casts, L-061). */
const shadowsOf = (g) => new Set((g?.guidance ?? []).filter((e) => e.kind === 'shadow').flatMap((e) => e.tokens));
/** A shadow as the site prints it (L-064): a row of the Casts table, not its formula (450 to 990 characters, which tokens/tokens.geometry.css holds as built): its far drop at 10, 14 and 22px, its count of layers and what it is for (CAST_USE in site/copy.mjs). */
export const castRows = (g, values) => g.derived.filter((d) => shadowsOf(g).has(d.name)).map((d) => [d.name, ...SIZES.map((F) => figure(shadowDrop(d.formula, values('--control-margin', F)))), String(shadowLayers(d.formula).length), CAST_USE[d.name.replace(/^--elevation-/, '')] ?? '']);
/** A table whose first column is a token's name, drawn as a box that breaks inside only where the column cannot hold it (`td[data-tokens]`, the index pattern). */
const withTokenNames = (tb) => Object.assign(tb, { cells: tb.rows.map((r) => [`<td data-tokens><code><span data-token>${esc(r[0])}</span></code></td>`]) });
/** Each cast as a specimen: the card's first example at 14px with its shadow property set to the cast, captioned by its height. */
const castSpecimens = (g, card, prefix) => g.derived.filter((d) => shadowsOf(g).has(d.name)).map((d, i) => ({ markup: withAttr(card.example, 'style', `--card-shadow: var(${d.name})`), size: 14, caption: d.name.replace(/^--elevation-/, ''), suffix: `${prefix}${i + 1}` }));

/** A small calc() evaluator for the geometry tokens at a text size F: every length in px, `1em` is F, unitless numbers as they are. Throws on anything else (a colour, a time). `properties` are a component's own (`{ name, default }`), read by their names and by the private ones its stylesheet gives them (`--_button-height`); a fallback counts where nothing declares the name. `set` gives a token a value of its own, as a scope that redefines it does (`{ '--tiers-base': 1.5 }` inside a content tier). */
export function tokenValues(groups, properties = []) {
  const defs = {};
  for (const g of groups.filter((g) => GEOMETRY(g.id))) { for (const c of g.constants) defs[c.name] = c.default; for (const d of g.derived) defs[d.name] = d.formula; }
  for (const p of properties) defs[p.name] = defs[p.name.replace(/^--/, '--_')] = p.default;
  return (name, F, set = {}) => {
    const seen = new Set();
    const value = (n) => { if (n in set) return set[n]; if (!(n in defs) || seen.has(n)) throw new Error(`no value for ${n}`); seen.add(n); const v = evaluate(defs[n]); seen.delete(n); return v; };
    const evaluate = (text) => {
      const t = String(text).match(/--[\w-]+|\d*\.?\d+(?:px|em)?|[a-z-]+\(|[()+*/,-]/g) ?? [];
      let i = 0;
      const peek = () => t[i], take = () => t[i++];
      const expr = () => { let v = term(); while (peek() === '+' || peek() === '-') v = take() === '+' ? v + term() : v - term(); return v; };
      const term = () => { let v = factor(); while (peek() === '*' || peek() === '/') v = take() === '*' ? v * factor() : v / factor(); return v; };
      const args = () => { const out = [expr()]; while (peek() === ',') { take(); out.push(expr()); } if (take() !== ')') throw new Error(')'); return out; };
      const factor = () => {
        const x = take();
        if (x === '-') return -factor();
        if (x === '(' || x === 'calc(') { const v = expr(); if (take() !== ')') throw new Error(')'); return v; }
        if (x === 'var(') { const n = take(); let last = NaN; if (peek() === ',') { take(); last = expr(); } if (take() !== ')') throw new Error(')'); return n === '--F' ? F : n in defs || n in set || Number.isNaN(last) ? value(n) : last; }
        if (x === 'max(') return Math.max(...args());
        if (x === 'min(') return Math.min(...args());
        if (x === 'clamp(') { const [a, b, c] = args(); return Math.max(a, Math.min(b, c)); }
        if (/^\d*\.?\d+(px|em)?$/.test(x ?? '')) return parseFloat(x) * (x.endsWith('em') ? F : 1);
        throw new Error(`cannot read ${x}`);
      };
      const v = expr();
      if (i !== t.length) throw new Error('trailing');
      return v;
    };
    return name === '--F' ? F : value(name);
  };
}

// ---- the colour and tier stories' read-outs (site/stories/colour-by-role.mjs, three-tiers.mjs): every figure and step from a manifest ----
/** The step a colour role points at in a mode, named by the source family of that mode: `var(--color-neutral-2)` is "slate 2" in light and "sand 2" in dark, `var(--color-critical-11)` "red 11",
 *  `var(--color-accent-contrast)` "blue contrast" in both modes (D79), `var(--color-neutral-a3)` "slate a3". The family is the source the colour manifest's note gives for the scale's step 1
 *  ("source: light slate 1 | dark sand 1"). A role that is `var()` of another role reads that role's step. Any other value is printed as written ("white"). */
export function stepOf(group, name, mode) {
  const c = group.constants.find((x) => x.name === name);
  let v = String(c?.default ?? '').trim();
  const ld = /^light-dark\(([\s\S]*)\)$/.exec(v);
  if (ld) { let depth = 0, cut = -1; for (let i = 0; i < ld[1].length && cut < 0; i++) { const ch = ld[1][i]; if (ch === '(') depth++; else if (ch === ')') depth--; else if (ch === ',' && !depth) cut = i; } v = (mode === 'light' ? ld[1].slice(0, cut) : ld[1].slice(cut + 1)).trim(); }
  const role = /^var\((--color-(?!(?:neutral|accent|critical|warning|success|information)-(?:a?\d+|contrast)\))[\w-]+)\)$/.exec(v);
  if (role && role[1] !== name) return stepOf(group, role[1], mode); // a role that names another (an alias kept until a bump, as paper was mid until 0.34.0): that role's step
  const step = /^var\(--color-(neutral|accent|critical|warning|success|information)-(a?\d+|contrast)\)$/.exec(v);
  if (!step) return v;
  const note = group.constants.find((x) => x.name === `--color-${step[1]}-1`)?.note ?? '';
  const fam = /source: light (\S+) 1 \| dark (\S+) 1/.exec(note);
  return `${fam ? (mode === 'light' ? fam[1] : fam[2]) : step[1]} ${step[2]}`;
}
/** The inline style of a `span.badge` that draws a colour by its own token, through the badge's public properties only. With `ground`, the contrast pair of that foreground on that ground: text on the ground, or a border on it. Without, the role as the colour manifest's pairs use it: a ground under the first text paired with it (ink where none is), else the foreground of its first pair. A whole outline value (the focus ring), which no badge property draws, draws its ground alone. A swatch that is not a border's is edged in the line role, so it is a box on any ground. */
export function swatchStyle(group, name, ground = null) {
  const list = group.contrast ?? [];
  const TEXT_KINDS = ['body', 'text', 'large'];
  const draw = (p) => (p.kind === 'focus' ? `--pattern-badge-bg: var(${p.ground}); --pattern-badge-fg: var(--color-ink); --pattern-badge-border-color: var(${p.ground})` : p.kind === 'border'
    ? `--pattern-badge-bg: var(${p.ground}); --pattern-badge-fg: var(--color-ink); --pattern-badge-border-color: var(${p.fg})`
    : `--pattern-badge-bg: var(${p.ground}); --pattern-badge-fg: var(${p.fg}); --pattern-badge-border-color: var(${p.ground})`);
  if (ground) { const p = list.find((x) => x.fg === name && x.ground === ground); return p ? draw(p) : null; }
  const alias = (group.guidance ?? []).find((x) => x.tokens.includes(name))?.aliasOf; // an old name has no pairs: it is drawn as the role it names, by its own token
  if (alias) return swatchStyle(group, alias)?.replace(`var(${alias})`, `var(${name})`) ?? null;
  if (list.some((x) => x.ground === name)) { const on = list.find((x) => x.ground === name && TEXT_KINDS.includes(x.kind)); return `--pattern-badge-bg: var(${name}); --pattern-badge-fg: var(${on?.fg ?? '--color-ink'}); --pattern-badge-border-color: var(${name})`; }
  const p = list.find((x) => x.fg === name);
  return p ? draw(p) : null;
}
/** A colour token's name without its stem: `--color-mid` is "mid", `--color-focus-ring` "focus-ring". */
export const shortName = (n) => n.replace(/^--(color-)?/, '');
/** What a pair's foreground is drawn as, in words, by its kind (D62: a kind sets no threshold, since nothing is measured). */
export const DRAWN_AS = { body: 'Body text', text: 'Other text', large: 'Minor text', border: 'A line, a rail or a fill', focus: 'The focus ring' };
/** Each pair of the colour manifest's `contrast` list as a row: the pair and what its foreground is drawn as. No figure: the list is what the kit allows, not a measure. */
export function pairRows(group) {
  return (group.contrast ?? []).map((p) => ({ pair: p, cells: [`${shortName(p.fg)} on ${shortName(p.ground)}`, DRAWN_AS[p.kind] ?? p.kind] }));
}
/** The rule weights the patterns' manifests name: each property whose note starts "Rule weight N, <where>:", its weight, the role its default reads and the words for where it is drawn. */
export function ruleWeights(patterns) {
  return patterns.flatMap((r) => (r.properties ?? []).map((p) => ({ p, m: /^Rule weight (\d+), ([^:]+):/.exec(p.note ?? '') })).filter((x) => x.m).map(({ p, m }) => ({ weight: Number(m[1]), name: p.name, role: /var\((--color-[\w-]+)/.exec(p.default)?.[1] ?? '', where: m[2] }))).sort((a, b) => a.weight - b.weight);
}
/** A tier's multiplier and text step, from the tiers group: product is `--tiers-base` and no step; content and brand are `--tiers-<id>` and `--tiers-<id>-text`. */
export const tierOf = (values, id, F) => (id === 'product' ? { tier: values('--tiers-base', F), step: 0 } : { tier: values(`--tiers-${id}`, F), step: values(`--tiers-${id}-text`, F) });
/** A token inside a tier, at the text size F of the scope around it: the tier sets its own text size (F plus its step) and its multiplier, and `--tiers-inner` follows. */
export const inTier = (values, name, id, F) => { const t = tierOf(values, id, F); return values(name, F + t.step, { '--tiers-base': t.tier }); };
/** A figure as printed: the value to four places with no trailing zeros (a token at a whole F is a whole or a short ratio). */
export const figure = (v) => (Number.isFinite(v) ? String(Number(v.toFixed(4))) : '');

/** A length as a line of the text size, read from its values at every whole size from 10 to 22: `4F − 26`, or the greater or the less of two lines where it bends once. Throws on any other. @param {(F: number) => number} at */
export function lineOf(at) {
  const all = Array.from({ length: 13 }, (_, i) => i + 10), n = (v) => Number(v.toFixed(4));
  const through = (F) => { const a = n(at(F + 1) - at(F)); return { a, b: n(at(F) - a * F) }; }, [low, high] = [through(10), through(21)], on = (l, F) => l.a * F + l.b;
  const say = ({ a, b }) => (a === 0 ? String(b) : `${a === 1 ? '' : a === -1 ? '-' : a}F${b ? ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : ''}`);
  for (const [f, name] of [[(x) => x, ''], [Math.max, 'max'], [Math.min, 'min']]) if (all.every((F) => Math.abs(f(on(low, F), on(high, F)) - at(F)) < 1e-6)) return name ? `${name}(${say(low)}, ${say(high)})` : say(low);
  throw new Error(`no line of the text size through ${all.map(at)}`);
}

/** A table as data: its columns with their spans, in the order of COLUMNS; a column that is empty on every row of a table in DROPS is left out and its span goes to the last column that is left. An empty cell stays empty: nothing is printed for it. */
export function table(id, rows) {
  let cols = COLUMNS[id].map((name, i) => ({ name, mode: SIZES_OF[id][i], span: SPANS[id].beside[i], folded: SPANS[id].folded[i], i }));
  if (DROPS.includes(id) && rows.length) {
    const empty = cols.filter((c) => rows.every((r) => r[c.i] === ''));
    if (empty.length < cols.length) for (const e of empty) { cols = cols.filter((c) => c !== e); cols[cols.length - 1].span += e.span; cols[cols.length - 1].folded += e.folded; cols[cols.length - 1].mode = 'fill'; } // the last column holds what the others leave: its mode is fill
  }
  return { id, columns: cols.map((c) => c.name), modes: cols.map((c) => c.mode), spans: cols.map((c) => c.span), folded: cols.map((c) => c.folded), rows: rows.map((r) => cols.map((c) => r[c.i])) };
}

/** What a manifest's page holds below its specimens and its Use, in the order it is printed: `tables` (each a table() with its own cells), `a11y` (the role and name lines, and the key sentences as a list where no key row exists: `list`), an entry's `notes` and a token group's `rules`. `seen` is the sheet's `once()`, which the caller has already given the parts above. */
export function tables(kind, x, { manifest, values, seen = once(), readers = null, derived = [], palettes = null, notes = [], compared = [] } = {}) {
  const t = (id, rows) => table(id, rows);
  const ev = (list) => Object.assign(t('events', list.map((e) => eventRow(e, seen)).map((r) => r.slice(0, 2))), { details: list.map((e) => e.detail ?? '') });
  const settings = (props) => { const rows = props.map((p) => settingRow(p, seen, !compared.includes(p.name))), tb = t('settings', rows); if (tb.columns.at(-1) === 'Note') tb.cells = rows.map((r) => tb.columns.map((c, j) => (j === tb.columns.length - 1 ? noteCell(r.note, r.lines) : undefined))); return tb; };
  const a11y = (a, source = a) => {
    const lines = a11yData(a, seen), rows = keyRows(source, seen), keyed = rows.some((r) => r[0] !== '');
    return { lines, table: keyed ? t('keys', rows) : null, list: !keyed && rows.length ? rows.map((r) => r[1]) : [] };
  };
  if (kind !== 'tokens') { // an entry: every table in the order the page prints it (SECTIONS), so the sheet's `once()` leaves a sentence in the part a reader meets first
    const m = manifest ?? x, s = settings(x.props ?? []), fns = t('exports', (x.exports ?? []).map((e) => [e.name, e.signature, e.what ?? ''])), st = t('states', (x.states ?? []).map((c) => stateRow(c, seen))), e = ev(x.events ?? []), k = a11y(x.a11y, m.a11y);
    const parts = x.regions ? t('regions', x.regions.map((r) => [r.part || 'Its children', r.required ? 'yes' : 'no', seen.take('regions', r.what)])) : t('parts', x.children.map((c) => partRow(c, seen)));
    const said = notes.map((n) => seen.take('notes', n)).filter((n) => n.trim());
    return { tables: [s, fns, st, e, ...(k.table ? [k.table] : []), parts, ...(x.regions && x.uses.components.length + x.uses.patterns.length ? [t('uses', [[x.uses.components.join(', '), x.uses.patterns.join(', ')]])] : []), t('properties', (m.properties ?? []).map((p) => propertyRow(p, seen)))], a11y: k, notes: said };
  }
  const shadows = new Set((x.guidance ?? []).filter((g) => g.kind === 'shadow').flatMap((g) => g.tokens));
  // a shadow (the elevation group, D82) has no one length: its figure is its far layer's drop, the drop of its last layer, in px
  const at = (n, F) => { if (!GEOMETRY(x.id)) return ''; try { return figure(shadows.has(n) ? shadowDrop(x.derived.find((d) => d.name === n)?.formula, values('--control-margin', F)) : values(n, F)); } catch { return ''; } };
  // a shadow (L-064) is not a row of Derived: its formula is the built token file's, and the Casts table prints it as a summary
  const plain = x.derived.filter((d) => !shadows.has(d.name));
  const derivedTb = t('derived', plain.map((d) => [d.name, printLine(d.line), ...SIZES.map((F) => at(d.name, F)), d.formula]));
  for (const d of plain) seen.take('derived', d.formula); // the sheet's once() knows each formula the Derived table prints, so a later part does not print it again
  const castTb = shadows.size ? withTokenNames(t('casts', castRows(x, values))) : null;
  // the guidance (L-052): a geometry or motion group's entries after the derived table, before the constants' notes, so a sentence prints in the part a reader meets first
  const guides = ['geometry', 'motion'].includes(x.system) || x.id === 'materials' ? guidanceTable(x, seen) : null; // materials (L-067): the colour system's group with what, use and scales
  const prim = primitivesTable(x, derived, palettes, seen);
  return { tables: [derivedTb, ...(castTb ? [castTb] : []), ...(guides ? [guides] : []), t('constants', x.constants.map((c) => [c.name, c.default, seen.take('constants', c.note ?? '')])), ...(readers ? [readersTable(x, readers)] : []), ...(prim ? [prim] : [])], a11y: null, rules: ruleItems(x.rules, new Set(), seen) };
}

/**
 * A token group's "Read by" table (L-013): for each of its tokens, derived then constants as the sheet prints them, that some stylesheet of the kit reads, who reads it, from the catalog's generated `readBy`.
 * A cell lists its readers as links to their pages, each name as its page names it (a tag, a pattern's selector); a private component counts to its owner. `readers` is `{ readBy, pages: { layer: { name: { label, path } } } }`. No sentence: names only, so nothing is printed twice.
 */
/**
 * A geometry or motion group's "Guidance" table (L-052): one row an entry of its manifest's `guidance`, in its order: the token names (each a box that never breaks inside, a comma with it), what it scales with in words,
 * what it is, and how to use it followed by each avoid as "Not for <when>: <instead>; <why>.". Sentences go through the sheet's `once()`.
 */
export const SCALES_SAID = { F: 'scales with F', viewport: 'scales with the viewport', fixed: 'fixed', none: 'not a length' };
function guidanceTable(g, seen) {
  const list = g.guidance ?? [];
  const useOf = (e) => [e.use ?? '', ...(e.avoid ?? []).map((a) => `Not for ${a.when}: \`${a.instead}\`${a.why ? `; ${a.why}` : ''}.`)].map((x) => seen.take('guidance', x)).filter((x) => x.trim()).join(' ');
  const rows = list.map((e) => [e.tokens.join(', '), SCALES_SAID[e.scales] ?? e.scales ?? '', seen.take('guidance', e.what ?? ''), useOf(e)]);
  const tb = table('guidance', rows);
  tb.cells = list.map((e) => [`<td data-tokens><code>${e.tokens.map((n, k) => `<span data-token>${esc(n)}${k < e.tokens.length - 1 ? ',' : ''}</span>`).join(' ')}</code></td>`]);
  return tb;
}

/**
 * A group's primitive layer (L-057, D69: the user's "a way of showing the raw primitives"), the part after Read by, which lists only what a kit stylesheet reads. Its lede is the layer's `what`.
 * A geometry or type group: each token its guidance puts in the primitive layer, in the sheet's order (derived, then constants), its raw value (the constant's default, the derived token's formula) and what it feeds: every derived token, of any group, whose formula reads it. A blank Feeds is a primitive no formula reads.
 * The colour group, whose primitive layer is no token of its manifest: the source families of `tokens/color/source/radix/` (`palettes`, scripts/build/colour.mjs colorSource), three rows a family (steps 1 to 12, a1 to a12, the tonal ramp 050 to 950), each step a swatch drawn by its raw value as tokens/tokens.palettes.css writes it.
 * Each swatch's label reads on it by the scale's own rule (L-058; Radix Colors, "Understanding the scale"; nothing is measured, D74): on steps 1 to 8 the family's step 12, on 11 and 12 its
 * step 1, and on the solids 9 and 10 its step 1 too (the source has no contrast step), but on the scales the guide names bright (sky, mint, lime, yellow, amber), which carry dark
 * text on 9, the dark end in both schemes (step 12 in light, step 1 in dark); an alpha step as its number's. A tonal ramp has one value per step and no scheme: a step under 500
 * takes its 950, 500 and up its 050.
 */
export const BRIGHT = ['sky', 'mint', 'lime', 'yellow', 'amber'];
export const swatchLabel = (fam, f, kind, k) => {
  if (kind === 'tonal') return (Number(k) < 500 ? f.tonal['950'] : f.tonal['050'])?.css ?? 'var(--color-ink)';
  const n = Number(String(k).replace(/^a/, '')), pair = (s) => `light-dark(${s.light.css}, ${s.dark.css})`;
  if (n <= 8) return pair(f.steps['12']);
  if (n <= 10 && BRIGHT.includes(fam)) return `light-dark(${f.steps['12'].light.css}, ${f.steps['1'].dark.css})`;
  return pair(f.steps['1']);
};
export const paletteRows = (palettes) => Object.entries(palettes ?? {}).flatMap(([fam, f]) => {
  const keys = (o, num) => Object.keys(o ?? {}).sort((a, b) => num(a) - num(b));
  const pair = (s) => `light-dark(${s.light.css}, ${s.dark.css})`;
  return [
    { scale: `--${fam}-1 to 12`, steps: keys(f.steps, Number).map((k) => [k, pair(f.steps[k]), swatchLabel(fam, f, 'steps', k)]) },
    { scale: `--${fam}-a1 to a12`, steps: keys(f.alpha, (a) => Number(a.slice(1))).map((k) => [k, pair(f.alpha[k]), swatchLabel(fam, f, 'alpha', k)]) },
    { scale: `--${fam}-050 to 950`, steps: keys(f.tonal, Number).map((k) => [k, f.tonal[k].css, swatchLabel(fam, f, 'tonal', k)]) },
  ].filter((r) => r.steps.length);
});
function primitivesTable(g, derived, palettes, seen) {
  const layer = (g.layers ?? []).find((l) => l.id === 'primitive');
  if (!layer) return null;
  if (g.system === 'colour' || g.id === 'color') {
    const rows = paletteRows(palettes);
    if (!rows.length) return null;
    const tb = table('palettes', rows.map((r) => [r.scale, r.steps.map(([k]) => k).join(' ')]));
    tb.cells = rows.map((r) => [undefined, `<td>${r.steps.map(([k, v, fg]) => `<span class="badge" style="--pattern-badge-bg: ${esc(v)}; --pattern-badge-fg: ${esc(fg)}; --pattern-badge-border-color: var(--color-line)"><code>${esc(k)}</code></span>`).join(' ')}</td>`]);
    tb.lede = seen.take('primitives', layer.what ?? '');
    return tb;
  }
  // another colour-system group (materials, L-062): its primitive tokens are its constants, each value printed once, in Constants
  if (g.system === 'color') return null;
  const mine = new Set((g.guidance ?? []).filter((e) => e.layer === 'primitive').flatMap((e) => e.tokens));
  const list = [...g.derived.map((d) => ({ name: d.name, value: d.formula })), ...g.constants.map((c) => ({ name: c.name, value: String(c.default) }))].filter((x) => mine.has(x.name));
  if (!list.length) return null;
  const feeds = (n) => derived.filter((d) => new RegExp(`var\\(\\s*${n.replace(/[-]/g, '\\-')}\\s*[,)]`).test(String(d.formula))).map((d) => d.name);
  const rows = list.map((x) => ({ ...x, feeds: feeds(x.name) }));
  // a value is printed once on the sheet (once): a derived primitive's formula the Derived table printed first is blank here
  const tb = table('primitives', rows.map((r) => [r.name, seen.take('primitives', r.value), r.feeds.join(', ')]));
  tb.cells = rows.map((r) => [undefined, undefined, r.feeds.length ? `<td data-tokens><code>${r.feeds.map((n, k) => `<span data-token>${esc(n)}${k < r.feeds.length - 1 ? ',' : ''}</span>`).join(' ')}</code></td>` : '<td></td>']);
  tb.lede = seen.take('primitives', layer.what ?? '');
  return tb;
}

function readersTable(g, { readBy, pages }) {
  const who = (by, layers) => layers.flatMap((l) => (by[l] ?? []).map((n) => pages[l]?.[n] ?? { label: n, path: null }));
  const rows = [...g.derived, ...g.constants].map((d) => d.name).filter((n) => readBy[n] && ['components', 'patterns', 'blocks', 'shells'].some((l) => readBy[n][l]?.length))
    .map((n) => ({ name: n, cols: [who(readBy[n], ['components']), who(readBy[n], ['patterns']), who(readBy[n], ['blocks', 'shells'])] }));
  const tb = table('readers', rows.map((r) => [r.name, ...r.cols.map((list) => list.map((x) => x.label).join(', '))]));
  // as a default cell is: each name a box that breaks inside only where the cell cannot hold it (`td[data-tokens]`, the index pattern), its comma with it, so a line breaks only after a comma
  const link = (x, k, all) => `<span data-token>${x.path ? `<a href="#${x.path}">${esc(x.label)}</a>` : esc(x.label)}${k < all.length - 1 ? ',' : ''}</span>`;
  tb.cells = rows.map((r) => tb.columns.map((c) => { const i = COLUMNS.readers.indexOf(c); return i === 0 ? undefined : r.cols[i - 1].length ? `<td data-tokens><code>${r.cols[i - 1].map(link).join(' ')}</code></td>` : '<td></td>'; }));
  return tb;
}

// ---- the size-by-state matrix (site/stories/size-by-state.mjs, L-023): every row from the manifests ----
/** The markup with its root's attribute `name` set to `value` ('' for a bare boolean) or removed (`null`); only the first opening tag is touched, so a child's attributes stay. */
export const withAttr = (markup, name, value) => markup.replace(/^<([\w-]+)([^>]*)>/, (all, tag, attrs) => `<${tag}${attrs.replace(new RegExp(`\\s${name}(?:="[^"]*")?(?=[\\s/]|$)`), '')}${value === null ? '' : value === '' ? ` ${name}` : ` ${name}="${esc(value)}"`}>`);
/** The attributes that put a component in a state, as its manifest says so a machine can read it: the state's `drive.attrs`, else the first `the <name> attribute` its `reach` names where <name> is one of the component's boolean settings, set bare. Anything else is null: no markup alone holds it. */
const attrsOf = (m, s) => {
  if (s.drive && 'attrs' in s.drive) return s.drive.attrs;
  const flags = new Set(m.props.filter((p) => p.type === 'boolean' && p.attribute !== false).map((p) => p.attribute || kebab(p.name)));
  const hit = [...String(s.reach ?? '').matchAll(/\bthe ([a-z][\w-]*) attribute\b/g)].map((x) => x[1]).find((n) => flags.has(n));
  return hit ? { [hit]: '' } : null;
};
/** The states a person reaches by a pointer or the keyboard, which no markup holds (L-057, D69: the user's "Also show hover, press and focus"): each is a row of live specimens to operate, as the base row is at rest; `check` drives each for real (site-check.mjs, the matrix's interaction line). */
export const OPERATE = ['hover', 'press', 'focus'];
/** Each stable form control (status and kinds, nothing else) with its first example: `rows` is the example with every such attribute removed, then once per state with that state's attributes set,
 *  then once per other value of a `variant` setting (the user's "or one row per variant", D69: the attribute removed for its default, set for any other; a value the example already shows is the base row), then once per interaction of OPERATE (`operate`, the base markup);
 *  `unshown` the states no attribute sets, with their own `reach`. A control with no state an attribute sets is left out. */
export function stateMatrix(components) {
  return components.filter((m) => m.status === 'stable' && (m.kinds ?? []).includes('form-control')).map((m) => {
    const states = (m.states ?? []).filter((s) => typeof s !== 'string').map((s) => ({ s, attrs: attrsOf(m, s) }));
    const shown = states.filter((x) => x.attrs);
    const base = shown.reduce((mk, x) => Object.keys(x.attrs).reduce((k, n) => withAttr(k, n, null), mk), m.example);
    const rows = [{ state: '', markup: base }, ...shown.map((x) => ({ state: x.s.name, markup: Object.entries(x.attrs).reduce((k, [n, v]) => withAttr(k, n, v), base) }))];
    const variant = m.props.find((p) => p.name === 'variant' && p.type === 'enum' && p.attribute !== false);
    const showing = variant && (new RegExp(`^<[\\w-]+[^>]*\\s${variant.attribute || 'variant'}="([^"]*)"`).exec(base)?.[1] ?? variant.default);
    const variants = variant ? variant.values.filter((v) => v !== showing).map((v) => ({ state: `variant ${v}`, markup: withAttr(base, variant.attribute || 'variant', v === variant.default ? null : v) })) : [];
    return { id: m.id, tag: m.tag, rows, all: [...rows, ...variants, ...OPERATE.map((o) => ({ state: o, markup: base, operate: o }))], unshown: states.filter((x) => !x.attrs).map((x) => ({ state: x.s.name, reach: x.s.reach })) };
  }).filter((c) => c.rows.length > 1).map(({ rows, all, ...c }) => ({ ...c, rows: all }));
}

// ---- markup ----
const ATTRS = ['id', 'for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'list', 'form', 'data-opens'];
/** An example's ids, and every for, aria-labelledby, aria-describedby, aria-controls, list and form that names one of them, with a suffix, so three specimens of it on one page hold no id twice. */
export function suffixIds(markup, suffix) {
  const re = new RegExp(`(?<=\\s)(${ATTRS.join('|')})="([^"]*)"`, 'g');
  const ids = new Set([...markup.matchAll(/(?<=\s)id="([^"]*)"/g)].map((m) => m[1]));
  return markup.replace(re, (all, name, value) => `${name}="${value.split(/(\s+)/).map((w) => (ids.has(w) ? `${w}-${suffix}` : w)).join('')}"`);
}

const cell = (text, isFigure, isText) => (text === '' ? `<td${isFigure ? ' data-figure' : ''}></td>` : isFigure ? `<td data-figure>${rich(text)}</td>` : isText ? `<td><span data-part="text">${rich(text)}</span></td>` : `<td>${rich(text)}</td>`);
/** A name, a value or a formula is code: the first column of every table but the prose ones, and these columns by name. */
const MONO = { settings: ['Attribute', 'Default'], parts: ['Part'], events: ['Name'], states: ['Name'], properties: ['Name', 'Default'], exports: ['Name', 'Signature'], regions: ['Part'], constants: ['Name', 'Default'], derived: ['Name', 'Line', 'Formula'], lengths: ['Property', 'Line'], 'lengths-sm': ['Property', 'Line'], readout: ['Token', 'Line'], keys: ['Key'], readers: ['Token'], 'rule-weights': ['Property'], tiers: ['Token'], unshown: ['Component', 'State'], primitives: ['Token', 'Value'], palettes: ['Scale'], casts: ['Token'], materials: ['Material', 'Lighting', 'Transmission', 'Delineation'], reliefs: ['Relief', 'Shown by'], 'cast-layers': ['Layer'], paint: ['Token', 'Value'], 'theme-sets': ['Input'], 'theme-inputs': ['Input', 'Value'], 'compose-edits': ['Command', 'Function', 'Line'], 'compose-reads': ['Command', 'Function', 'Line'], 'compose-history': ['Command', 'Function', 'Line'], 'compose-steps': ['Step', 'Undone by', 'Arguments'], 'compose-types': ['Type', 'Shape'], commands: ['Command', 'Package'], 'fn-state': ['Function', 'Import from'], 'fn-markup': ['Function', 'Import from'], 'fn-page': ['Function', 'Import from'], 'fn-color': ['Function', 'Import from'], 'fn-agent': ['Function', 'Import from'], 'fn-compose': ['Function', 'Import from'], 'fn-check': ['Function', 'Import from'], 'fn-author': ['Function', 'Import from'], tools: ['Tool', 'Takes'] };
/** A default is words and tokens: each run between spaces is one box that does not break inside (a name, a call), so a line breaks only after a space, and a token wider than its cell scrolls in the cell. The text is the same. */
const tokenSpans = (text) => esc(text).split(' ').map((w) => `<span data-token>${w}</span>`).join(' ');
const codeCell = (text, isFigure, isDefault) => (text === '' ? `<td${isFigure ? ' data-figure' : ''}></td>` : isDefault ? `<td data-tokens><code>${tokenSpans(text)}</code></td>` : `<td${isFigure ? ' data-figure' : ''}><code>${esc(text)}</code></td>`);
/** A settings note: the sentence, then each value of an enum on a line of its own, the value in code and what it means after it. White space between the lines is real, so a cell's text reads in order. */
const noteCell = (note, lines) => `<td>${[note ? `<span data-part="text">${rich(note)}</span>` : '', ...lines.map(([v, n]) => `<span data-part="text" data-value><code>${esc(v)}</code>${n ? ` ${rich(n)}` : ''}</span>`)].filter(Boolean).join('\n')}</td>`;
/** `labels`: every cell but a row's name and its prose carries its column's name (`data-label`), which a phone prints before it, its rows stacked and the headings gone (site.css). */
function tableHtml(tb, label, cells, { part: isPart = false, groups = null, labels = false } = {}) {
  const figs = FIGURES[tb.id] ?? [];
  const mono = MONO[tb.id] ?? [];
  const texts = TEXT[tb.id] ?? [];
  const head = tb.columns.map((c, j) => `<th scope="col" data-size="${tb.modes[j]}" data-span="${tb.spans[j]}" data-span-folded="${tb.folded[j]}"${figs.includes(c) ? ' data-figure' : ''}${(PROSE[tb.id] ?? []).includes(c) ? ' data-prose' : ''}>${esc(c)}</th>`).join('');
  const detail = (i, v) => { const d = tb.details?.[i]; if (!d) return null; const text = v.endsWith(d) ? v.slice(0, v.length - d.length).trim() : v; return `<td>${text ? `<span data-part="text">${rich(text)}</span> ` : ''}<code data-part="detail">${esc(d)}</code></td>`; };
  const plain = (j, v) => j === 0 && v === 'Its children';
  const labelled = (td, v, j) => (labels && j && v && !(PROSE[tb.id] ?? []).includes(tb.columns[j]) ? td.replace(/^<td/, `<td data-label="${esc(tb.columns[j])}"`) : td);
  const rowsHtml = tb.rows.map((r, i) => `<tr>${r.map((v, j) => labelled(cells?.[i]?.[j] ?? (tb.id === 'events' && j === 1 ? detail(i, v) : null) ?? (plain(j, v) ? cell(v, false, false) : mono.includes(tb.columns[j]) ? codeCell(v, figs.includes(tb.columns[j]), ['Default', 'Value'].includes(tb.columns[j])) : cell(v, figs.includes(tb.columns[j]), texts.includes(tb.columns[j]))), v, j)).join('')}</tr>`);
  // A grouped table: a tbody per group, a heading row (th[scope=rowgroup]) first in each; block-index reads it (kit/blocks/index).
  let at = 0;
  const body = groups ? groups.map((g) => { const rows = rowsHtml.slice(at, at + g.rows); at += g.rows; return `<tbody>${g.head}${rows.join('')}</tbody>`; }).join('') : `<tbody>${rowsHtml.join('')}</tbody>`;
  return `<table class="index" data-grid${isPart ? ' data-part="table"' : ''} data-table="${tb.id}" aria-labelledby="${label}"><thead><tr>${head}</tr></thead>${body}</table>`;
}
/** A sheet part: a label (with a bare mono count after it when `count` is given, which only an index does) beside a body. */
const part = (id, label, body, { count } = {}) => `<section data-part="part" aria-labelledby="site-${id}"><h2 data-part="label" class="ty t-label t-kicker" id="site-${id}">${esc(label)}${count === undefined ? '' : ` <code data-count>${count}</code>`}</h2><div data-part="body">${body}</div></section>`;
/** A table's part, labelled by its title; no count. */
const tablePart = (tb, cells) => (tb.rows.length ? part(tb.id, TITLES[tb.id], (tb.lede ? `<p>${rich(tb.lede)}</p>` : '') + tableHtml(tb, `site-${tb.id}`, tb.cells ?? cells)) : '');
/** The accessibility part's body: the role and the name rule as two lines, then the keys: a table where the manifest's keymap says which keys, else the sentences as a list. */
const a11yBody = (k) => (!k?.lines ? '' : [k.lines.role, k.lines.name].filter((l) => l.trim()).map((l) => `<p>${rich(l)}</p>`).join('') + (k.table ? tableHtml(k.table, 'site-keyboard', undefined, { labels: true }) : listHtml(k.list)));
const listHtml = (list) => (list.length ? `<ul>${list.map((t) => `<li>${rich(t)}</li>`).join('')}</ul>` : '');
/** The parts of an entry's page, in order: the word its address ends in and its label. The words are an address (`#/components/button/settings`, `components/button.html#settings`), the same on every entry, so one is never renamed; a page leaves out a part it has nothing for.
 *  `geometry` is an entry's measured drawing (site/pickers.mjs). */
export const SECTIONS = [['example', 'Example'], ['variants', 'Variants and sizes'], ['geometry', 'Geometry'], ['use', 'Use'], ['settings', 'Settings'], ['functions', 'Functions'], ['states', 'States and events'], ['keyboard', 'Keyboard and accessibility'], ['parts', 'Parts'], ['notes', 'Notes'], ['related', 'Related'], ['style', 'Style properties']];
/** One part of an entry: a sheet part named by its word (`data-section`, an id on the entry's own HTML page), whose label a link to it focuses. */
const sectionHtml = ([id, label], body) => `<section data-part="part" data-section="${id}" aria-labelledby="site-${id}"><h2 data-part="label" class="ty t-label t-kicker" id="site-${id}" tabindex="-1">${esc(label)}</h2><div data-part="body">${body}</div></section>`;
/** Blocks of one part, each under a heading of its own where there is more than one: `[[id, title, html]]`; `html` takes the id that names its table. */
const under = (id, blocks) => (blocks.length > 1 ? blocks.map(([k, title, html]) => `<h3 class="site-sub" id="site-${id}-${k}">${esc(title)}</h3>${html(`site-${id}-${k}`)}`).join('') : blocks.map(([, , html]) => html(`site-${id}`)).join(''));
/** The links to a page's parts, one list: the router moves it under the current page in the list, and into "On this page" (site.js); an entry's own page holds it in both from the build. */
export const sectionsHtml = (path, ids) => `<ul class="site-sections">${SECTIONS.filter(([id]) => ids.includes(id)).map(([id, label]) => `<li><a class="nav-item" href="#${path}/${id}"><span data-part="label">${esc(label)}</span></a></li>`).join('')}</ul>`;
/** The list's groups, in order. A component is in the first one that names a kind of its manifest's `kinds`; the other layers are one group each. A component with no such kind stops the build. */
const COMPONENT_GROUPS = [['action', 'Actions'], ['form-control', 'Form controls'], ['field', 'Fields'], ['option', 'Options and items'], ['control', 'Menus, tabs and grids'], ['surface', 'Cards and popovers'], ['group', 'Groups and layout'], ['part', 'Content and status'], ['page', 'Page settings']];
const ENTRY_GROUPS = [...COMPONENT_GROUPS, ['pattern', 'Patterns'], ['block', 'Blocks'], ['shell', 'Shells']];
const groupOf = (kind, m) => { if (kind !== 'component') return kind; const g = COMPONENT_GROUPS.find(([k]) => (m.kinds ?? []).includes(k)); if (!g) throw new Error(`${m.tag} has no kind the list groups by (COMPONENT_GROUPS in site/pages.mjs): ${m.kinds}`); return g[0]; };
/** The list beside an entry's page: every entry, a component by what it is for, the rest by layer. `at` marks one as the current page, with its parts under it, as site.js does on the site. */
export const entryListHtml = ({ routes }, at = null) => ENTRY_GROUPS.map(([kind, title]) => `<p class="ty t-label t-kicker" id="site-list-${kind}">${title}</p><ul aria-labelledby="site-list-${kind}">${routes.filter((r) => r.group === kind).map((r) => `<li><a class="nav-item" href="#${r.path}"${r === at ? ' aria-current="page"' : ''}><span data-part="label">${esc(r.name)}</span></a>${r === at ? r.sections : ''}</li>`).join('')}</ul>`).join('');

/** A token sheet's tables, each a part, then its rules. */
const tablesHtml = (sheet) => sheet.tables.map((tb) => tablePart(tb)).join('') + rulesPart(sheet.rules);
/** The rules no counter-example shows: each sentence, then its id in code. */
const ruleList = (list) => `<ul>${list.map((r) => `<li>${rich(r.text)}${r.id ? ` <code>${esc(r.id)}</code>` : ''}</li>`).join('')}</ul>`;
const rulesPart = (list) => (list.length ? part('rules', 'Rules', ruleList(list)) : '');
/** The head of a sheet: the name in the display role and one sentence under it, in a wrapper that holds neither a label nor a body, so the sheet pattern pads it by the inset and both start on the sheet's left text edge at every width (L-010). `about` is an entry's line under them: its status and its links. */
const head = (name, summary, tier = '', about = '') => `<header data-part="head"><div class="site-head${tier ? ` scope tier-${tier}` : ''}"><h1 class="ty t-display" id="site-title" tabindex="-1">${esc(name)}</h1><p data-part="summary" class="ty t-title">${rich(summary)}</p>${about}</div></header>`;
/** Markup shown as code, in the story pattern's code part: a pre that keeps its lines, focusable and named, and its Copy button after it, both in a sample whose top end corner the button sits in. Markup is printed formatted (site/format.mjs), anything else as written.
 *  Copy is an icon button named "Copy" that copies the raw source, the text as the manifest or the story holds it, carried in its data-source (site.js), not the formatted text (L-053, the user's word, D69). */
const code = (text, name) => `<div data-part="sample"><pre data-part="code" tabindex="0" aria-label="${esc(name)}">${esc(isMarkup(text) ? formatMarkup(text) : text)}</pre><ui-button data-part="copy" size="sm" aria-label="Copy" data-source="${esc(text)}"><ui-icon name="copy" size="sm"></ui-icon></ui-button></div>`;
const codes = (name, list) => `<section class="story" data-ruled aria-label="${esc(name)}">${list.map((c) => code(c.markup, c.title)).join('')}</section>`;

// ---- an entry's picker, its ways and its drawing (site/pickers.mjs, D260): each built in its first state, which site/picker.js changes ----
const pickField = (p) => (p.values ? `<ui-field label="${esc(p.label)}"><ui-select data-pick="${p.id}" value="${esc(p.start)}"><div data-part="list">${p.values.map(([v, t]) => `<ui-option value="${esc(v)}">${esc(t)}</ui-option>`).join('')}</div></ui-select></ui-field>`
  : `<ui-field label="${esc(p.label)}" help="${esc(p.start)}px"><ui-slider data-pick="${p.id}" min="${p.min}" max="${p.max}" value="${esc(p.start)}"></ui-slider></ui-field>`);
const picksHtml = (picks, label) => `<div class="site-picks" role="group" aria-label="${esc(label)}">${picks.map(pickField).join('')}</div>`;
/** The forms of the first state, a tab each; a form that cannot say it says why. */
const waysHtml = (entry) => { const ways = waysOf(entry, startOf(entry.picks)); return `<ui-tabs class="site-ways" aria-label="The example's code" value="${ways[0].id}"><div data-part="list">${ways.map((w) => `<ui-tab value="${w.id}">${esc(w.label)}</ui-tab>`).join('')}</div>${ways.map((w) => `<ui-tab-panel value="${w.id}"><p>${rich(w.note)}</p>${w.text === null ? `<p data-gap>${rich(w.gap)}</p>` : codes(`The example in ${w.label}`, [{ markup: w.text, title: `Example, ${w.label}` }])}</ui-tab-panel>`).join('')}</ui-tabs>`; };
/** The head of an entry's Variants part (`compare` in site/pickers.mjs): its tables, then the values in each material. `props` are the manifest's, for what each value is for; `{ html, tables, markup, compared, more }`: `markup` the specimens', `compared` the props whose values it explains, `more` the examples it does not already show.
 *  A cell's element is the node of its state, named apart from the others in its row by the value it shows; `data-load` is that state, which site.js loads into the picker, and a disabled one has none. */
function compareOf({ picks, node, compare }, props, materials, examples) {
  const pick = (id) => picks.find((p) => p.id === id), base = Object.fromEntries(picks.map((p) => [p.id, (p.values ?? [])[0]?.[0]]));
  const cellOf = (state, [id, value]) => {
    const full = { ...state, [id]: value }, n = node(full), said = n.attrs['aria-label'] ?? n.children.filter((c) => typeof c === 'string').join(''), off = n.attrs.disabled;
    const { disabled, ...attrs } = n.attrs, name = pick(id).values.find(([v]) => v === value)[1];
    return { text: n.children.filter((c) => typeof c === 'string').join(''), html: `<td data-case data-label="${esc(name)}">${htmlOf({ ...n, attrs: { ...attrs, 'aria-label': `${said}, ${pick(id).label.toLowerCase()} ${name.toLowerCase()}`, ...(off ? { disabled } : { 'data-load': Object.entries(full).map(([k, v]) => `${k}=${v}`).join(' ') }) } })}</td>` };
  };
  const tbs = [], compared = [];
  const blocks = compare.tables.map((t) => {
    const at = { ...base, ...t.at }, prop = t.of && props.find((p) => p.name === pick(t.of).of), values = t.of ? pick(t.of).values : [[null, null]];
    if (prop) compared.push(prop.name);
    const cells = values.map(([v]) => t.columns.map((c) => cellOf(v === null ? at : { ...at, [t.of]: v }, c))), tb = table(t.id, cells.map((r) => r.map((c) => c.text))), id = t.title ? `site-variants-${t.id}` : 'site-variants';
    tbs.push(tb);
    const groups = prop && values.map(([v]) => ({ rows: 1, head: `<tr data-value="${esc(v)}"><th scope="rowgroup"><code>${esc(v)}</code></th><td colspan="${t.columns.length - 1}"><span data-part="text">${rich(prop.valueNotes?.[v] ?? '')}</span></td></tr>` }));
    return (t.title ? `<h3 class="site-sub" id="${id}">${esc(t.title)}</h3>` : '') + (t.says ? `<p>${rich(t.says)}</p>` : '') + tableHtml(tb, id, cells.map((r) => r.map((c) => c.html)), { groups });
  });
  const m = compare.materials, drawn = m && specimens(materials.map((id, i) => ({ markup: m.values.map((v) => { const n = node({ ...base, [m.of]: v }); return htmlOf({ ...n, attrs: { ...n.attrs, 'aria-label': `${n.children.filter((c) => typeof c === 'string').join('')}, ${id}` } }); }).join(''), size: 14, caption: id, material: id, wide: true, suffix: `x${i + 1}` })));
  // an example some state of the picks writes, its words and its icons' names aside, is in the tables or one pick from them
  const shape = (html) => html.replace(/ (name|aria-label)="[^"]*"/g, ' $1').replace(/>[^<]+</g, '>…<'), shapes = new Set(picks.reduce((all, p) => all.flatMap((s) => p.values.map(([v]) => ({ ...s, [p.id]: v }))), [{}]).map((s) => shape(htmlOf(node(s)))));
  return { html: `<p data-press>${rich(compare.says)}</p>${blocks.join('')}${m ? `<h3 class="site-sub">${esc(m.title)}</h3><p>${rich(m.says)}</p>${drawn.html}` : ''}`, tables: tbs, markup: drawn?.markup ?? [], compared, more: examples.filter((x) => x.size !== 14 || !shapes.has(shape(x.markup))) };
}
/** The rows of a drawing's table: a length, the property or the token it is, its line, and its value at each size. */
const lengthRows = (rows, values) => rows.map(([name, token]) => [name, token, printLine(lineOf((F) => values(token, F))), ...SIZES.map((F) => figure(values(token, F)))]);

/** Specimens of one example at each size, or each example at one size: `div.specimens > figure[data-part=specimen] > figcaption + div.scope`. Returns the html and the markup of each specimen as written. */
/** An exhibit that is a table: its box is the scroller pattern, so on a narrow page the table scrolls there and not its part. */
const SCROLLS = /^\s*<(?:table|ui-grid)[\s>]/;
function specimens(list) {
  const out = [];
  const figures = list.map(({ markup, size, caption, suffix, operate, material, wide }) => { const m = suffixIds(markup, suffix); out.push(m); return `<figure data-part="specimen"${wide ? ' data-wide' : ''}${material ? ` data-material="${esc(material)}"` : ''}${operate ? ` data-operate="${esc(operate)}"` : ''}><figcaption>${esc(caption)}</figcaption><div class="${SCROLLS.test(m) ? 'scope scroller' : 'scope'}" style="font-size: ${size}px"${SCROLLS.test(m) ? ` role="region" aria-label="Example: ${esc(caption)}" tabindex="0"` : ''} data-specimen>${m}<!--/specimen--></div></figure>`; });
  return { html: `<div class="specimens">${figures.join('')}</div>`, markup: out };
}
/** A block live in a frame (FRAMED): one specimen the whole line wide (data-wide), its exhibit an iframe named by its tag; site/site.js gives it its document, held once in the file under [data-frame-doc="<id>"]. */
export const frameHtml = (b) => `<div class="specimens"><figure data-part="specimen" data-wide><figcaption>Live, in a frame</figcaption><iframe data-frame="${esc(b.id)}" title="${esc(b.tag)}, live"></iframe></figure></div>`;
const others = (examples) => examples.map((e, i) => ({ markup: e.markup, size: 14, caption: `${e.title}, 14px`, suffix: `e${i + 1}` }));
/** An example at each text size, as `{ one, sizes }`: at 14px, the whole line wide beside its code, and the other sizes, which close the variants. */
const bySize = (list) => ({ one: list.filter((x) => x.size === 14).map((x) => ({ ...x, wide: true })), sizes: list.filter((x) => x.size !== 14) });
const atSizes = (markup) => bySize(SIZES.map((size) => ({ markup, size, caption: `${size}px`, suffix: `s${size}` })));
/** A manifest's counter-examples, each a pair: one sentence above says what breaks (the example's title, the rule's sentence where the manifest has one, the rule's id in code), then the markup that breaks it under "Do not" and its fix under "Do", side by side while two halves of the body are each at least a figure wide, else one under the other. `lede` is the sentence as text, after the sheet's dedupe; `rules` finds a rule's text by its id. */
const counterLedes = (list, rules, seen) => (list ?? []).map((x) => { const rule = (rules ?? []).find((r) => typeof r !== 'string' && r.id === x.breaks); const sentence = rule ? seen.take('counter', rule.text) : ''; return { title: x.title, sentence, id: x.breaks, hasRule: !!rule }; });
const counterHtml = (list, ledes) => (list?.length ? `<section class="story" data-ruled aria-label="Do and do not">${list.map((x, i) => { const l = ledes[i]; return `<p data-part="lede">${esc(l.title)}.${l.sentence ? ` ${rich(l.sentence)}` : ''} <code>${esc(l.id)}</code></p><div data-part="pair"><div data-part="side"><p data-part="figure">Do not</p>${code(x.markup, `${x.title}, do not`)}</div><div data-part="side"><p data-part="figure">Do</p>${code(x.fix, `${x.title}, do`)}</div></div>`; }).join('')}</section>` : '');
/** What the counter-examples print, in order: each one's markup then its fix. */
export const counterCodes = (list) => (list ?? []).flatMap((x) => [x.markup, x.fix]);

/** A row's preview (block-index, kit/blocks/index): a template of the entry's live specimen at 14px text, then the Preview button for touch. Its scope names data-specimen after data-preview, so specimensIn and the figure rule do not read it as a specimen. */
export const PREVIEW_SIZE = 14;
const previewHtml = (markup, suffix) => (markup == null ? '' : `<template data-part="preview"><div class="scope" data-specimen data-preview style="font-size: ${PREVIEW_SIZE}px">${suffixIds(markup, suffix)}</div></template><ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button>`);
/** The index of entries inside block-index, with its search: each row's first cell is its link and its preview. A table with no status among its rows has no Status column.
 *  With `groups` (`[{ label, path, entries }]`) the rows are grouped: a tbody each, headed by a row (th[scope=rowgroup]) with a link to the layer's page and the count; the link is a Tab stop of its own (L-053, the user's "Leave it in the Tab order"), and block-index's arrows move over the rows only. A group with no status at all leaves no empty cells: its text takes the status column too. */
function indexHtml(entries, label, { search = 'Filter', groups = null } = {}) {
  const lite = entries.every((e) => !e.status);
  const id = lite ? 'index-lite' : 'index';
  const tb = table(id, entries.map((e) => [e.name, firstSentence(e.summary), ...(lite ? [] : [e.status || ''])]));
  const bare = new Set(groups ? groups.filter((g) => g.entries.every((e) => !e.status)).flatMap((g) => g.entries) : []);
  const cells = entries.map((e, i) => [
    `<td><a href="#${e.path}"><code>${esc(e.name)}</code></a>${previewHtml(e.preview, `p${i + 1}`)}</td>`,
    !lite && bare.has(e) ? `<td colspan="2"><span data-part="text">${rich(firstSentence(e.summary))}</span></td>` : undefined,
    ...(lite ? [] : [bare.has(e) ? '' : `<td>${e.status ? esc(e.status) : ''}</td>`]),
  ]);
  const head = (g) => `<tr><th scope="rowgroup" colspan="${tb.columns.length}"><a href="#${g.path}"><code>${esc(g.label)}</code></a> <code data-count>${g.entries.length}</code></th></tr>`;
  return { table: tb, html: `<block-index><ui-input data-part="search" type="search" aria-label="${esc(search)}" placeholder="Filter by name or summary"></ui-input>${tableHtml(tb, label, cells, { part: true, groups: groups ? groups.map((g) => ({ head: head(g), rows: g.entries.length })) : null })}<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index>` };
}

/** Where an entry's page is served as Markdown (D258, site/markdown.mjs), from the public site's root. */
export const markdownPath = (layer, id) => `${layer}/${id}.md`;
/** Where the same page is served as HTML of its own, beside it. */
export const htmlPath = (layer, id) => `${layer}/${id}.html`;
/** What an option of kit/choices.ts or an `instead` names, among `pages` by their `name`: an entry, or null for a native element with no page. */
export const pageNamed = (use, pages) => {
  const native = /^a native <(\w+) class="([\w-]+)">$/.exec(use), name = native ? `${native[1]}.${native[2]}` : use.split(' ')[0];
  return pages.find((p) => p.name === name) ?? null;
};
const page = (path, title, kind, id, body, tbs, spec, codeList = []) => ({ path, title: `${title} · Affine UI`, kind, id, tables: tbs, specimens: spec, codes: codeList, html: `<article class="sheet" aria-labelledby="site-title">${body}</article>` });

/** The bar's tabs: a list of links for block-nav-menu, none current (site.js marks the one the route is under), and after them one more item, a menu button (the block's disclosure item, "Menu") whose panel lists the same tabs (L-053, the user's "A menu button").
 *  site.js draws the one or the other: the tabs in the row where they fit beside the wordmark and the end group, else the menu button (site.css, [data-fold]). One list, TABS, written twice. */
const tabItems = () => TABS.map((t) => `<li><a href="#${t.path}">${esc(t.label)}</a></li>`).join('');
export const tabsHtml = () => `<ul>${tabItems()}<li data-site="menu"><ui-disclosure><button data-part="summary" type="button">Menu</button><ul data-part="panel">${tabItems()}</ul></ui-disclosure></li></ul>`;

/** A colour drawn by its own token in a `span.badge`, through the badge's public properties (swatchStyle): `ground` picks the pair, `rule` draws the colour as the border alone. The text is the name, in code; a pair's cell writes "on" and the ground after it, outside the badge, so the cell can wrap. */
const swatch = (g, name, ground, text, rule = false) => {
  const style = rule ? `--pattern-badge-bg: var(--color-mid); --pattern-badge-fg: var(--color-ink); --pattern-badge-border-color: var(${name})` : swatchStyle(g, name, ground);
  return style ? `<span class="badge" style="${style}"><code>${esc(text)}</code></span>` : `<code>${esc(text)}</code>`;
};
/** A story's blocks as markup in a `section.story`, with the tables, specimens and codes it holds. */
function storyBody(story, ctx) {
  const tbs = [], spec = [], codeList = [];
  // a part `{ matrix: true }` is a part per control of the size-by-state matrix: its tag the label, its rows one specimens block at 10, 14 and 22px
  let k = 0;
  const expand = (p) => (!p.matrix ? [p] : ctx.matrix.map((c) => ({ id: `matrix-${c.id}`, label: c.tag, blocks: [{ specimens: c.rows.flatMap((r) => { k++; return SIZES.map((size) => ({ markup: r.markup, size, caption: r.state ? `${r.state}, ${size}px` : `${size}px`, suffix: `m${k}s${size}`, operate: r.operate })); }) }] })));
  const parts = story.parts.flatMap(expand).map((p) => {
    const inner = p.blocks.map((b) => {
      if (b.lede) return `<p data-part="lede">${rich(b.lede)}</p>`;
      if (b.p) return `<p>${rich(b.p)}</p>`;
      if (b.figure) return `<p data-part="figure">${rich(b.figure)}</p>`;
      if (b.link) return `<p><a href="#${esc(b.link.to)}">${esc(b.link.text)}</a>${b.link.then ? ` ${rich(b.link.then)}` : ''}</p>`;
      if (b.formula) return `<p data-part="formula">${esc(b.formula)}</p>`;
      if (b.code) { codeList.push(b.code.text); return code(b.code.text, b.code.title); }
      if (b.specimens) { const s = specimens(b.specimens.map((x, i) => ({ ...x, suffix: x.suffix ?? `${story.slug}${i}` }))); spec.push(...s.markup); return s.html; }
      if (b.table) {
        const m = ctx.components.find((c) => c.id === b.table.component), c = ctx.byTag.get(m.tag);
        const tb = tables('component', c, { manifest: m }).tables.find((x) => x.id === b.table.id);
        tbs.push(tb);
        return tableHtml(tb, `site-${p.id}`, tb.cells);
      }
      if (b.live === 'geometry') {
        const rows = story.live.tokens.map((n) => { const d = ctx.derived.find((x) => x.name === n); return [n, printLine(d.line), figure(ctx.values(n, 14))]; });
        const tb = table('readout', rows);
        tbs.push(tb);
        const cells = rows.map((r) => [undefined, undefined, `<td data-figure data-readout="${r[0]}">${esc(r[2])}</td>`]);
        return `<div data-live="geometry"><ui-field label="Text size" help="14px"><ui-slider name="live-size" min="10" max="22" value="14" data-live="size"></ui-slider></ui-field><div class="scope" data-live="scope" style="font-size: 14px">${story.live.markup}</div></div>${tableHtml(tb, `site-${p.id}`, cells)}`;
      }
      if (b.roles) {
        // each colour role: a badge drawn with the role itself, then the step it points at in each scheme, and its use
        const g = ctx.color, roles = g.guidance.filter((x) => x.kind === 'role').flatMap((x) => x.tokens.map((t) => ({ t, use: x.use })));
        const tb = table('roles', roles.map((r) => [shortName(r.t), stepOf(g, r.t, 'light'), stepOf(g, r.t, 'dark'), r.use]));
        tbs.push(tb);
        return tableHtml(tb, `site-${p.id}`, roles.map((r) => [`<td>${swatch(g, r.t, null, shortName(r.t))}</td>`]));
      }
      if (b.pairs) {
        // each allowed pair, drawn as the swatch of its foreground on its ground (the focus ring, a whole outline value, as its ground alone)
        const g = ctx.color, rows = pairRows(g);
        const tb = table('pairs', rows.map((r) => r.cells));
        tbs.push(tb);
        return tableHtml(tb, `site-${p.id}`, rows.map((r) => [`<td>${swatch(g, r.pair.fg, r.pair.ground, shortName(r.pair.fg))} on <code>${esc(shortName(r.pair.ground))}</code></td>`]));
      }
      if (b.ruleWeights) {
        const g = ctx.color, rows = ruleWeights(ctx.patterns);
        const tb = table('rule-weights', rows.map((r) => [String(r.weight), r.name, shortName(r.role), r.where]));
        tbs.push(tb);
        return tableHtml(tb, `site-${p.id}`, rows.map((r) => [undefined, undefined, `<td>${swatch(g, r.role, null, shortName(r.role), true)}</td>`]));
      }
      if (b.tiers) {
        // the same markup in each tier at one text size, then each token the tiers move, inside each tier, from the formulas (the browser reads each one again)
        const ids = ctx.tierIds, F = b.tiers.size;
        const s = specimens(ids.map((id, i) => ({ markup: b.tiers.markup.replaceAll('{tier}', id), size: F, caption: `${id[0].toUpperCase()}${id.slice(1)}, ${figure(F + tierOf(ctx.values, id, F).step)}px text`, suffix: `${story.slug}t${i}` })));
        spec.push(...s.markup);
        const tb = table('tiers', b.tiers.tokens.map((n) => [n, ...ids.map((id) => figure(inTier(ctx.values, n, id, F)))]));
        tbs.push(tb);
        const cells = b.tiers.tokens.map((n) => [undefined, ...ids.map((id) => `<td data-figure data-probe="${esc(n)}" data-probe-tier="${id}" data-probe-size="${F}">${esc(figure(inTier(ctx.values, n, id, F)))}</td>`)]);
        return s.html + tableHtml(tb, `site-${p.id}`, cells);
      }
      if (b.unshown) {
        // each state of the matrix's controls that no attribute sets, with how its manifest says it happens
        const rows = ctx.matrix.flatMap((c) => c.unshown.map((u) => [c.tag, u.state, u.reach]));
        const tb = table('unshown', rows);
        tbs.push(tb);
        return tableHtml(tb, `site-${p.id}`);
      }
      if (b.pair) {
        // one Do not and Do, as a manifest's counter-example is drawn: the sentence, then the two samples, each with its Copy
        const x = b.pair;
        codeList.push(x.dont.text, x.do.text);
        return `<p data-part="lede">${rich(x.lede)}</p><div data-part="pair"><div data-part="side"><p data-part="figure">Do not</p>${code(x.dont.text, x.dont.title)}</div><div data-part="side"><p data-part="figure">Do</p>${code(x.do.text, x.do.title)}</div></div>`;
      }
      throw new Error(`story ${story.slug}: a block this page does not know`);
    }).join('');
    return part(p.id, p.label, `<section class="story scope tier-content" data-ruled aria-label="${esc(p.label)}">${inner}</section>`);
  });
  return { html: parts.join(''), tables: tbs, specimens: spec, codes: codeList };
}

export function sitePagesFrom({ index: registryIndex, catalog, components, patterns, blocks, shells, tokens, version, news = [], stories = [], prototypes = [], palettes = {}, materials = [], reliefs = [], themes = [], themeType = '', compose = null, functions = null, base = '' }) {
  if (!registryIndex?.items) throw new Error('sitePagesFrom needs the index (scripts/build/registries.mjs indexFrom): the entries the indexes list come from its items');
  const values = tokenValues(tokens);
  const byTag = new Map(catalog.components.map((c) => [c.tag, c]));
  // who has a page, by the name the catalog's readBy gives it: a tag, or a pattern's id
  const readerPages = { components: Object.fromEntries(components.map((m) => [m.tag, { label: m.tag, path: `/components/${m.id}` }])), patterns: Object.fromEntries(patterns.map((r) => [r.id, { label: r.selector, path: `/patterns/${r.id}` }])), blocks: Object.fromEntries(blocks.map((b) => [b.tag, { label: b.tag, path: `/blocks/${b.id}` }])), shells: Object.fromEntries(shells.map((b) => [b.tag, { label: b.tag, path: `/shells/${b.id}` }])) };
  const routes = [];
  // The entries the indexes list (L-020, schema 5c): one per index item but the private components, its name, summary, status and layer the item's; the path its layer and id; the preview its manifest's first example where the row shows one.
  const KIND = { tokens: 'token group', components: 'component', patterns: 'pattern', blocks: 'block', shells: 'shell' };
  const previewOf = (it) => (it.layer === 'components' || it.layer === 'shells' ? it.m.example : it.layer === 'patterns' && it.m.element !== 'dialog' ? it.m.example : null);
  const entries = registryIndex.items.filter((it) => it.layer in KIND).map((it) => ({ name: it.name, path: `/${it.layer}/${it.id}`, summary: it.summary, kind: KIND[it.layer], status: it.status ?? '', layer: it.layer, preview: previewOf(it) }));

  const removedAll = [];
  /** The page of one entry, the four kinds alike: `m` its manifest, `x` what its tables read (a component's catalog entry, else the manifest), `shown` its first example `{ html, markup }`, `more` its variants' specimens, `samples` its code. */
  const entryPage = (layer, kind, m, x, { shown, more = [], samples, notes = [] }) => {
    const name = m.selector ?? m.tag, path = `/${layer}/${m.id}`, seen = once();
    seen.take('head', x.summary);
    const useText = seen.take('use', x.use ?? ''), avoid = (x.avoid ?? []).map((a) => `Not when ${lowerFirst(a.when)}: use ${a.instead}. ${a.why}`).map((t) => seen.take('use', t)).filter((t) => t.trim());
    const pairs = m.counterExamples ?? [], rules = ruleItems(x.rules, new Set(pairs.map((c) => c.breaks)), seen), ledes = counterLedes(pairs, x.rules, seen);
    const compared = PICKERS[path]?.compare && compareOf(PICKERS[path], m.props, materials, more);
    const sheet = tables(kind, x, { manifest: m, seen, notes, compared: compared?.compared }), tb = (id) => sheet.tables.find((y) => y.id === id && y.rows.length);
    const tableIn = (...ids) => ids.filter(tb).map((id) => [id, TITLES[id], (label) => tableHtml(tb(id), label, tb(id).cells, { labels: true })]);
    const rest = compared ? compared.more : more, plain = rest.length ? specimens(rest) : null;
    const variants = compared ? { html: compared.html + (plain ? `<h3 class="site-sub">Text sizes</h3>${plain.html}` : ''), markup: [...compared.markup, ...(plain?.markup ?? [])] } : plain;
    // the picker, the ways to write what is picked and the measured drawing, for an entry that has a row in site/pickers.mjs
    const picker = PICKERS[path], start = picker && startOf(picker.picks);
    if (picker) {
      if (htmlOf(picker.node(start)) !== m.example) throw new Error(`site/pickers.mjs: ${path} starts at ${htmlOf(picker.node(start))}, its manifest at ${m.example}`);
      for (const p of picker.picks.filter((y) => y.of)) { const want = m.props.find((y) => y.name === p.of)?.values, got = p.values.map(([v]) => v); if (JSON.stringify(want) !== JSON.stringify(got)) throw new Error(`site/pickers.mjs: ${path} picks ${p.id} from ${got}, its manifest has ${want}`); }
    }
    const drawn = picker?.drawing, lengths = drawn ? drawn.tables.map((t) => { const rows = lengthRows(t.rows, tokenValues(tokens, m.properties)), tbl = table(t.id, rows); return { ...t, table: tbl, cells: rows.map((r) => [undefined, `<td data-tokens><code>${tokenSpans(r[1])}</code></td>`]) }; }) : [];
    const takes = new Set(m.properties?.map((p) => p.name));
    for (const [, token] of drawn?.tables.flatMap((t) => t.rows) ?? []) if (token.startsWith(`--${m.id}-`) && !takes.has(token)) throw new Error(`site/pickers.mjs: ${path} lists ${token}, which is no property of ${name}`);
    // the questions of kit/choices.ts this entry answers, each with its other answers
    const me = entries.find((e) => e.path === path);
    const related = (catalog.choices ?? []).filter((c) => c.options.some((o) => pageNamed(o.use, entries) === me)).map((c) => `<h3 class="site-sub">${rich(c.question)}</h3><ul>${c.options.map((o) => { const to = pageNamed(o.use, entries), it = `<code>${esc(o.use.replace(/^a native /, ''))}</code>`; return `<li>${rich(o.when)}: ${/^a native /.test(o.use) ? 'a native ' : ''}${to && to !== me ? `<a href="#${to.path}">${it}</a>` : it}${to === me ? ', this page' : ''}</li>`; }).join('')}</ul>`).join('');
    const properties = tb('properties');
    const bodies = {
      example: picker ? picksHtml(picker.picks, 'What the example shows') + shown.html + waysHtml(picker) : shown.html + codes(`${name}, the example`, samples),
      variants: variants?.html,
      geometry: drawn && `<div class="site-drawing"><p>${rich(drawn.says)}</p>${picksHtml(drawn.picks, 'What the drawing shows')}<div class="scope" data-drawn style="font-size: ${drawn.picks.find((p) => p.id === 'text').start}px" inert>${htmlOf(drawn.node(startOf(drawn.picks)))}</div><div class="scroller" data-drawing role="region" aria-label="The drawing" tabindex="0"></div></div><p>${rich(drawn.lede)}</p>${under('geometry', lengths.map((t) => [t.id, t.title, (label) => tableHtml(t.table, label, t.cells, { labels: true })]))}`,
      use: (useText ? `<p>${rich(useText)}</p>` : '') + listHtml(avoid) + (rules.length ? `<h3 class="site-sub">Rules</h3>${ruleList(rules)}` : '') + (pairs.length ? `<h3 class="site-sub">Do and do not</h3>${counterHtml(pairs, ledes)}` : ''),
      settings: under('settings', tableIn('settings')),
      functions: under('functions', tableIn('exports')),
      states: under('states', tableIn('states', 'events')),
      keyboard: a11yBody(sheet.a11y),
      parts: under('parts', tableIn('parts', 'regions')),
      notes: listHtml(sheet.notes),
      related: related + (tb('uses') ? `<h3 class="site-sub" id="site-uses">Made from</h3>${tableHtml(tb('uses'), 'site-uses', undefined, { labels: true })}` : ''),
      // long, and read by few: folded. The browser's find still reads it and opens it at a match, and so does its link (site.js)
      style: properties && `<ui-disclosure class="site-fold"><span data-part="summary">${properties.rows.length} ${properties.rows.length === 1 ? 'property' : 'properties'}</span><div data-part="panel" hidden="until-found">${tableHtml(properties, 'site-style', undefined, { labels: true })}</div></ui-disclosure>`,
    };
    const have = SECTIONS.filter(([id]) => bodies[id]);
    // the addresses are whole: the site is also copied as one file, where a relative link leads nowhere
    const about = `<div class="site-about"><span class="status" data-status="${esc(m.status)}">${esc(m.status)}</span><a href="${esc(base + markdownPath(layer, m.id))}">This page as Markdown</a><a href="${esc(base + htmlPath(layer, m.id))}" data-site="own">A page of its own</a></div>`;
    const body = head(name, x.summary, '', about) + have.map((sec) => sectionHtml(sec, bodies[sec[0]])).join('');
    routes.push({ ...page(path, name, kind, m.id, body, [...(compared?.tables ?? []), ...lengths.map((t) => t.table), ...sheet.tables], [...shown.markup, ...(variants?.markup ?? [])], [...(picker ? waysOf(picker, start).flatMap((w) => w.text ?? []) : samples.map((c) => c.markup)), ...counterCodes(pairs)]), name, group: groupOf(kind, m), summary: x.summary, sections: sectionsHtml(path, have.map(([id]) => id)) });
    removedAll.push(...seen.removed.map((r) => ({ route: path, ...r })));
  };
  const sample = (markup) => [{ markup, title: 'Example, markup' }];
  for (const m of components) {
    const c = byTag.get(m.tag);
    if (!c) throw new Error(`the catalog has no ${m.tag}`);
    const [first, ...rest] = c.examples, { one, sizes } = atSizes(first.markup);
    entryPage('components', 'component', m, c, { shown: specimens(one), more: [...others(rest), ...sizes], samples: sample(first.markup), notes: m.behaviour });
  }
  for (const r of patterns) {
    const all = [{ title: 'Example', markup: r.example }, ...(r.examples ?? [])];
    // A dialog, a drawer and a toast are shown operable (L-105, operableSpecimens in site/copy.mjs): a trigger and the pattern's own example, closed. Any other pattern on a native dialog is shown as code: its example is written open, and an open dialog sits over the page.
    const op = operableSpecimens(r), asCode = r.element === 'dialog' && !op, { one, sizes } = op ? bySize(op.first) : atSizes(r.example);
    entryPage('patterns', 'pattern', r, r, { shown: asCode ? { html: '', markup: [] } : specimens(one), more: asCode ? [] : [...(op ? op.more : others(all.slice(1))), ...sizes], samples: r.element === 'dialog' ? all.map((e) => ({ markup: e.markup, title: `${e.title}, markup` })) : sample(r.example), notes: r.notes });
  }
  for (const [kind, list, folder] of [['block', blocks, 'blocks'], ['shell', shells, 'shells']]) for (const b of list) {
    // A block is a live specimen at three sizes, except those in FRAMED (site/copy.mjs), each live in one frame of its own, the whole line wide.
    const framed = kind === 'block' && FRAMED[b.id], { one, sizes } = atSizes(b.example);
    entryPage(folder, kind, b, b, { shown: framed ? { html: frameHtml(b), markup: [] } : specimens(one), more: framed ? [] : sizes, samples: sample(b.example), notes: b.notes });
  }
  tokens.forEach((g, n) => {
    const seen = once();
    seen.take('head', g.summary);
    const sheet = tables('tokens', g, { values, seen, readers: catalog.readBy ? { readBy: catalog.readBy, pages: readerPages } : null, derived: tokens.flatMap((x) => x.derived), palettes });
    const tbs = sheet.tables;
    // a group of shadows (L-064) shows each cast live, on a card, before its tables
    const card = components.find((m) => m.id === 'card');
    const casts = shadowsOf(g).size && card ? specimens(castSpecimens(g, card, 'c')) : null;
    const body = head(g.title, g.summary) + (casts ? part('specimens', 'Specimens', casts.html) : '') + tablesHtml(sheet);
    routes.push(page(`/tokens/${g.id}`, g.title, 'tokens', g.id, body, tbs, casts ? casts.markup : []));
    removedAll.push(...seen.removed.map((x) => ({ route: `/tokens/${g.id}`, ...x })));
  });

  // Stories: one sheet each, in a reading measure, then their index.
  const tierProp = components.find((m) => m.id === 'tier')?.props.find((x) => x.name === 'tier');
  const ctx = { components, byTag, values, derived: tokens.flatMap((g) => g.derived), color: tokens.find((g) => g.id === 'color'), patterns, tierIds: tierProp?.values ?? [], matrix: stateMatrix(components) };
  stories.forEach((st, n) => {
    const b = storyBody(st, ctx);
    routes.push(page(`/stories/${st.slug}`, st.title, 'story', st.slug, head(st.title, st.summary) + b.html, b.tables, b.specimens, b.codes));
    entries.push({ name: st.title, path: `/stories/${st.slug}`, summary: st.summary, kind: 'story', status: '', layer: 'stories', preview: null });
  });
  const storyRows = table('stories', stories.map((st) => [st.title, firstSentence(st.summary)]));
  const storyCells = stories.map((st) => [`<td><a href="#/stories/${st.slug}">${esc(st.title)}</a></td>`]);
  const layerPage = (path, name, summary, index) => routes.push(page(path, name, 'grid', '', head(name, summary) + part('index', 'Index', index.html, { count: index.table.rows.length }), [index.table], []));
  const of = (...layers) => entries.filter((e) => layers.includes(e.layer));
  const idx = { components: indexHtml(of('components'), 'site-index'), patterns: indexHtml(of('patterns'), 'site-index'), blocks: indexHtml(of('blocks', 'shells'), 'site-index'), tokens: indexHtml(of('tokens'), 'site-index') };
  layerPage('/components', 'Components', LAYERS.components, idx.components);
  layerPage('/patterns', 'Patterns', LAYERS.patterns, idx.patterns);
  layerPage('/blocks', 'Blocks and shells', LAYERS.blocks, idx.blocks);
  layerPage('/tokens', 'Tokens', LAYERS.tokens, idx.tokens);
  routes.push(page('/stories', 'Stories', 'grid', '', head('Stories', LAYERS.stories) + part('index', 'Index', tableHtml(storyRows, 'site-index', storyCells), { count: stories.length }), [storyRows], []));
  // Prototypes (D60): the registry as a list, each name a link to the prototype's own page at the address scripts/build/registries.mjs gives it (served beside the site, never a route of it); in no other index, and not in the catalog
  const protoRows = table('prototypes', prototypes.map((p) => [p.name, firstSentence(p.summary), p.status]));
  const protoCells = prototypes.map((p) => [`<td><a href="${esc(p.href)}">${esc(p.name)}</a></td>`]);
  routes.push(page('/prototypes', 'Prototypes', 'grid', '', head('Prototypes', LAYERS.prototypes) + part('index', 'Index', `<p>${rich(PROTOTYPES_NOTE)}</p>${tableHtml(protoRows, 'site-index', protoCells)}`, { count: prototypes.length }), [protoRows], []));

  const mat = materialsPage({ components, patterns, blocks, shells, tokens, values, materials, reliefs });
  if (mat) routes.push(page('/materials', 'Materials', 'materials', '', head('Materials', LAYERS.materials) + mat.html, mat.tables, mat.specimens));
  const th = themesPage({ themes, themeType });
  if (th) routes.push(page('/themes', 'Themes', 'themes', '', head('Themes', LAYERS.themes) + th.html, th.tables, th.specimens));
  const cp = composePage(compose);
  if (cp) routes.push(page('/compose', 'Compose', 'compose', '', head('Compose', LAYERS.compose) + cp.html, cp.tables, [], cp.codes));
  const fp = functionsPage(functions);
  if (fp) routes.push(page('/functions', 'Functions', 'functions', '', head('Functions', LAYERS.functions) + fp.html, fp.tables, [], fp.codes));

  // Home: the rule, the layers, the start, the news and the index of everything.
  // Home's index is one filterable table grouped by layer, each group under a heading that links to the layer's page: Components, Patterns, Blocks and shells, Tokens, Stories; each in sheet order within its layer (blocks, then shells).
  const groups = [['Components', '/components', ['components']], ['Patterns', '/patterns', ['patterns']], ['Blocks and shells', '/blocks', ['blocks', 'shells']], ['Tokens', '/tokens', ['tokens']], ['Stories', '/stories', ['stories']]].map(([label, path, layers]) => ({ label, path, entries: of(...layers) }));
  const index = indexHtml(groups.flatMap((g) => g.entries), 'site-index', { groups });
  const control = tokens.find((g) => g.id === 'control');
  const height = control?.derived.find((d) => d.name === '--control-height');
  const button = byTag.get('ui-button');
  let rule = '', ruleSpecimens = [];
  if (control && height && button) {
    const letter = /^(\w+) =/.exec(height.note ?? '')?.[1] ?? 'H';
    const heights = SIZES.map((F) => figure(values(height.name, F)));
    // the figures are the captions: the text size and the height it gives, once; one formula line under them
    const fig = specimens(SIZES.map((size, i) => ({ markup: button.examples[0].markup, size, caption: `${size}px text, ${heights[i]}px control`, suffix: `h${size}` })));
    ruleSpecimens = fig.markup;
    rule = part('rule', 'The rule', `<section class="story" data-ruled aria-label="${esc(control.title)}">${fig.html}<p data-part="formula">${esc(`${letter} = ${printLine(height.line)}`)}</p></section>`);
  }
  const counts = { tokens: tokens.length, components: components.length, patterns: patterns.length, blocks: blocks.length + shells.length };
  const layerList = [['Tokens', '/tokens', 'tokens', 'token groups'], ['Components', '/components', 'components', 'components'], ['Patterns', '/patterns', 'patterns', 'patterns'], ['Blocks and shells', '/blocks', 'blocks', 'blocks and shells']];
  const layersTable = table('layers', layerList.map(([label, , key, noun]) => [label, LAYERS[key], `${counts[key]} ${noun}`]));
  const layers = part('layers', 'Layers', tableHtml(layersTable, 'site-layers', layerList.map(([label, path]) => [`<td><a href="#${path}">${esc(label)}</a></td>`])));
  const start = stories.find((s) => s.slug === 'start');
  const startCode = start?.parts.flatMap((p) => p.blocks).find((b) => b.code?.files)?.code;
  const startPart = startCode ? part('start', 'Start', `<p>Link the token files, then one stylesheet and one define file for each component, and write the tag. <a href="#/stories/start">${esc(start.title)}</a> goes through it, and <a href="#/stories/install-and-theme">Install and theme</a> does it in a project of your own.</p><p>The packages are on <a href="${PACKAGES.npm}" data-packages="npm">npm</a>, and their source is on <a href="${PACKAGES.github}" data-packages="github">GitHub</a>.</p><section class="story" data-ruled aria-label="Start">${code(startCode.text, startCode.title)}</section>`) : '';
  const newsTable = table('news', news.map((n) => [n.version, n.what]));
  const newsPart = news.length ? part('news', 'New', tableHtml(newsTable, 'site-news')) : '';
  const homeBody = head('Affine', LEDE, 'brand') + rule + layers + startPart + newsPart + part('index', 'Index', index.html);
  routes.unshift(page('/', 'Home', 'home', '', homeBody, [layersTable, newsTable, index.table].filter((t) => t.rows.length), ruleSpecimens, [...(startCode ? [startCode.text] : [])]));
  return { routes, removed: removedAll };
}

/** The markup that draws a relief in the Materials tab's matrix: its component's first example (RELIEF_SPECIMENS in site/copy.mjs) with the attributes it needs. */
export const reliefMarkup = (components, relief) => { const r = RELIEF_SPECIMENS[relief], m = components.find((x) => x.id === r?.component); if (!m) throw new Error(`site/copy.mjs RELIEF_SPECIMENS: no component for ${relief}`); return Object.entries(r.attrs ?? {}).reduce((k, [n, v]) => withAttr(k, n, v), m.example); };
/** Who reads a relief's roles: each component whose manifest lists `--materials-relief-<relief>-shadow` among its tokens, then each pattern, block and shell with a property whose default reads it, by the name its page has. */
export const reliefReaders = ({ components, patterns, blocks, shells }, relief) => {
  const name = `--materials-relief-${relief}-shadow`, reads = (list) => (list ?? []).some((p) => String(p.default).includes(name));
  return [...components.filter((m) => (m.tokens ?? []).includes(name)).map((m) => m.tag), ...patterns.filter((r) => reads(r.properties)).map((r) => r.selector), ...[...blocks, ...shells].filter((b) => reads(b.properties)).map((b) => b.tag)];
};
/**
 * The Materials tab (L-064, after massimo-v4's Surfaces page and nowind's materials page): the five materials' settings (MATERIAL_SETTINGS), the relief by material matrix, live on a striped strip, each row one material with a part of each relief on it;
 * the casts of tokens/elevation as a table and live; one cast (TEARDOWN) taken apart, each layer alone and then the sum; the paint roles of tokens/materials. Null without the two groups.
 */
function materialsPage({ components, patterns, blocks, shells, tokens, values, materials, reliefs }) {
  const mat = tokens.find((g) => g.id === 'materials'), elev = tokens.find((g) => g.id === 'elevation'), card = components.find((m) => m.id === 'card');
  if (!mat || !elev || !card || !materials.length) return null;
  const seen = once(), tbs = [], spec = [];
  const keep = (tb) => { tbs.push(tb); return tb; };
  const settings = keep(table('materials', materials.map((id) => { const s = MATERIAL_SETTINGS[id] ?? {}; return [id, s.lighting ?? '', s.transmission ?? '', s.delineation ?? '', seen.take('materials', s.what ?? '')]; })));
  const readers = (r) => reliefReaders({ components, patterns, blocks, shells }, r);
  const shownBy = (r) => { const x = RELIEF_SPECIMENS[r], m = components.find((c) => c.id === x?.component); return m ? [m.tag, ...Object.entries(x.attrs ?? {}).map(([n, v]) => `${n}="${v}"`)].join(' ') : ''; };
  const reliefTb = keep(table('reliefs', reliefs.map((r) => [r, shownBy(r), readers(r).join(', ')])));
  reliefTb.cells = reliefs.map((r) => [undefined, shownBy(r) ? `<td data-tokens><code>${tokenSpans(shownBy(r))}</code></td>` : '<td></td>', readers(r).length ? `<td data-tokens><code>${readers(r).map((n, k, all) => `<span data-token>${esc(n)}${k < all.length - 1 ? ',' : ''}</span>`).join(' ')}</code></td>` : '<td></td>']);
  const matrix = specimens(materials.map((id, i) => ({ markup: reliefs.map((r) => reliefMarkup(components, r)).join(''), size: 14, caption: id, material: id, wide: true, suffix: `x${i + 1}` })));
  spec.push(...matrix.markup);
  const castTb = keep(withTokenNames(table('casts', castRows(elev, values))));
  const casts = specimens(castSpecimens(elev, card, 'k'));
  spec.push(...casts.markup);
  const cast = elev.derived.find((d) => d.name === `--elevation-${TEARDOWN}`);
  const layers = cast ? shadowLayers(cast.formula) : [];
  const M = values('--control-margin', 14);
  const layerName = (l, i) => (i === 0 && !shadowLayer(l).inset ? 'contact' : `key ${i}`);
  const layerTb = keep(table('cast-layers', layers.map((l, i) => { const x = shadowLayer(l); return [layerName(l, i), figure(x.drop * M), figure(x.blur * M), figure(x.spread * M), String(x.light), String(x.dark)]; })));
  const apart = specimens([...layers.map((l, i) => ({ markup: withAttr(card.example, 'style', `--card-shadow: ${l}`), size: 14, caption: layerName(l, i), suffix: `l${i + 1}` })), ...(cast ? [{ markup: withAttr(card.example, 'style', `--card-shadow: var(${cast.name})`), size: 14, caption: 'sum', suffix: 'l0' }] : [])]);
  spec.push(...apart.markup);
  const paintTb = keep(table('paint', mat.constants.filter((c) => c.name.startsWith('--materials-paint-')).map((c) => [c.name, String(c.default), seen.take('paint', c.note ?? '')])));
  const p = (text) => `<p>${rich(text)}</p>`;
  const html = part('materials', 'Materials', tableHtml(settings, 'site-materials'))
    + part('reliefs', 'Reliefs', p(MATERIALS_COPY.reliefs) + tableHtml(reliefTb, 'site-reliefs', reliefTb.cells) + matrix.html)
    + part('casts', 'Elevation', p(MATERIALS_COPY.casts) + tableHtml(castTb, 'site-casts', castTb.cells) + casts.html)
    + (layers.length ? part('cast-layers', 'One cast', p(MATERIALS_COPY.teardown.replace('{cast}', TEARDOWN)) + tableHtml(layerTb, 'site-cast-layers') + apart.html) : '')
    + part('paint', 'Paint roles', tableHtml(paintTb, 'site-paint'));
  return { html, tables: tbs.filter((tb) => tb.rows.length), specimens: spec };
}

/** The Themes tab's exhibit: a ui-tabs with a tab per theme, each carrying its theme's root attributes as data-root-* (never the attributes themselves: a data-material on a tab would make it a material's scope), each panel the theme's sentence (`say`), then the bento's frame, opened under the first theme; site/site.js writes the chosen tab's attributes on the frame's root. */
export const themeBento = (themes, say = (t) => t.sentence) => {
  const rootAttrs = (t, prefix) => Object.entries(t.attrs ?? {}).map(([k, v]) => ` ${prefix}${k.replace(/^data-/, '')}="${esc(v)}"`).join('');
  return `<ui-tabs aria-label="Themes" value="${esc(themes[0].id)}" data-site="themes"><div data-part="list">${themes.map((t) => `<ui-tab value="${esc(t.id)}"${rootAttrs(t, 'data-root-')}>${esc(t.name)}</ui-tab>`).join('')}</div>${themes.map((t) => `<ui-tab-panel value="${esc(t.id)}"><p>${rich(say(t))}</p></ui-tab-panel>`).join('')}</ui-tabs><iframe data-frame="themes"${rootAttrs(themes[0], 'data-frame-')} title="The bento, live, in the theme of the chosen tab"></iframe>`;
};
/** The members of the Theme type, read from tokens/themes/theme.ts's text: each `/** … *\/` comment and the member it stands on, in order. A member with no comment says nothing. */
export const themeMembers = (source) => {
  const body = /export type Theme = \{([\s\S]*?)\n\};/.exec(String(source))?.[1] ?? '';
  return [...body.matchAll(/(?:\/\*\*\s*([\s\S]*?)\s*\*\/\s*)?\b([a-zA-Z]+)\??:/g)].map((m) => ({ name: m[2], what: (m[1] ?? '').replace(/\s*\n\s*\*?\s*/g, ' ').trim() }));
};
/** Each input a theme sets, as a row: its material first (with its reason where it is not Flat), then each scale's families (light | dark), each elevation constant, each other constant, its faces. */
export const themeInputRows = (t) => [
  [t.name, 'material', t.material, t.materialReason ?? ''],
  ...Object.entries(t.colour ?? {}).map(([scale, f]) => [t.name, scale, `${f.light} | ${f.dark}`, f.reason]),
  ...Object.entries(t.elevation ?? {}).map(([n, o]) => [t.name, n, o.value, o.reason]),
  ...Object.entries(t.constants ?? {}).map(([n, o]) => [t.name, n, o.value, o.reason]),
  ...(t.faces ? [[t.name, 'faces', t.faces.stylesheet, t.faces.reason]] : []),
];
/**
 * The Themes tab (L-064, after massimo-v4's Themes page): a ui-tabs with a tab per theme of tokens/themes/registry.ts, each panel its sentence, over one bento (BENTO in site/copy.mjs) live in a frame,
 * since a theme applies on a document's root only (L-063): one document, held once in the file under data-frame-doc="themes", which site/site.js opens under the first theme's attributes and moves to the chosen tab's (themeAttributes, scripts/theme.mjs);
 * then what a theme sets (the Theme type's members, from its own file) and each theme's inputs. Null without a theme.
 */
function themesPage({ themes, themeType }) {
  if (!themes.length) return null;
  const seen = once();
  // one specimen, its exhibit the tabs and the frame together (a row of tabs is no column of the sheet's grid, and an exhibit's insides are its own)
  const bento = themeBento(themes, (t) => seen.take('themes', t.sentence));
  const tabs = specimens([{ markup: bento, size: 14, caption: 'The bento, live in a frame', wide: true, suffix: 't' }]);
  const sets = table('theme-sets', themeMembers(themeType).filter((m) => !THEME_META.includes(m.name)).map((m) => [m.name, seen.take('theme-sets', m.what)]));
  const inputs = table('theme-inputs', themes.flatMap(themeInputRows).map((r) => [r[0], r[1], r[2], seen.take('theme-inputs', r[3])]));
  const html = part('themes', 'Themes', tabs.html) + part('theme-sets', 'What a theme sets', tableHtml(sets, 'site-theme-sets')) + part('theme-inputs', 'Inputs', tableHtml(inputs, 'site-theme-inputs'));
  return { html, tables: [sets, inputs].filter((tb) => tb.rows.length), specimens: tabs.markup };
}

/** A Compose command as a line (compose/spell.js): its words, then each param (`<word>`, `@id`, `"text"`, a target, a value), each prep (`in @parent`), each key (`key=…`), the rest (`attr=value …`) and each flag but `--plan`, which every edit takes; `[…]` is optional. */
export const composeLine = (c) => {
  const opt = (t, o) => (o ? `[${t}]` : t);
  const arg = (p) => (p.kind === 'id' ? `@${p.name}` : p.kind === 'text' ? `"${p.name}"` : `<${p.name}>`);
  return [...c.words, ...(c.params ?? []).map((p) => opt(arg(p), p.optional)), ...Object.entries(c.preps ?? {}).map(([w, p]) => `[${w} ${arg(p)}]`),
    ...Object.keys(c.keys ?? {}).map((k) => `[${k}=…]`), ...(c.rest ? [`[${c.rest === 'paths' ? 'key=path' : 'attr=value'} …]`] : []),
    ...Object.entries(c.flags ?? {}).filter(([f]) => f !== 'plan').map(([f, k]) => `[--${f}${k === 'boolean' ? '' : `=${k === 'handle' ? '$name' : '…'}`}]`)].join(' ');
};
/** A command's function in the typed API (scripts/build/compose-api.mjs jsName): its words in camel case, a read under `read`. */
export const composeFunction = (c) => { const n = c.words.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join(''); return c.effect === 'read' ? `read.${n}()` : `${n}()`; };
/** A primitive step's arguments: each property of its schema, `?` after one it does not require. */
export const composeArgs = (op) => Object.keys(op.args?.properties ?? {}).map((k) => `${k}${(op.args.required ?? []).includes(k) ? '' : '?'}`).join(', ');
/** Every JSDoc typedef of a source, in its order: `[name, type, note]`, the type its braces' text (matched by depth), the note the words after the name. Doc and Result are what a reader needs first, so they lead. */
export const composeTypes = (sources) => {
  const out = [];
  for (const src of sources) for (let at = src.indexOf('@typedef {'); at >= 0; at = src.indexOf('@typedef {', at + 1)) {
    let i = at + '@typedef '.length, depth = 0;
    do { if (src[i] === '{') depth++; else if (src[i] === '}') depth--; i++; } while (depth && i < src.length);
    const [, name, note] = /^\s*(\w+)([^\n@]*)/.exec(src.slice(i)) ?? [];
    if (!name || /^\s*import\(/.test(src.slice(at + '@typedef {'.length))) continue;
    out.push([name, src.slice(at + '@typedef {'.length, i - 1).replace(/\s+/g, ' ').trim(), note.replace(/\*\/.*$/, '').trim()]);
  }
  const first = ['Doc', 'Result'];
  return [...first.flatMap((n) => out.filter((r) => r[0] === n)), ...out.filter((r) => !first.includes(r[0]))];
};
/** The Compose tab: how a line is run, then every command of the registry by what it does (edits, reads, history and proposals) and the primitive steps a command compiles to. Null without the registry. */
function composePage(compose) {
  if (!compose?.commands?.length) return null;
  const seen = once();
  seen.take('head', LAYERS.compose);
  const ways = COMPOSE_WAYS.map((t) => seen.take('ways', t)).filter((t) => t.trim());
  const rows = (id, list) => table(id, list.map((c) => [c.name, composeFunction(c), composeLine(c), seen.take(id, `${c.summary}${c.example ? ` For example \`${c.example}\`.` : ''}`)]));
  const edits = rows('compose-edits', compose.commands.filter((c) => c.effect === 'edit'));
  const reads = rows('compose-reads', compose.commands.filter((c) => c.effect === 'read'));
  const history = rows('compose-history', compose.commands.filter((c) => c.effect !== 'edit' && c.effect !== 'read'));
  const steps = table('compose-steps', (compose.ops ?? []).map((op) => [op.name, op.inverse ?? '', composeArgs(op), seen.take('compose-steps', op.summary ?? '')]));
  const types = table('compose-types', composeTypes(compose.types ?? []).map(([n, t, w]) => [n, t, seen.take('compose-types', w)]));
  // the example: its lines, the document they make, and the first screen in its first state as markup (scripts/build/site-data.mjs runs them)
  const ex = compose.example, codeList = ex ? [ex.lines.join('\n'), JSON.stringify(ex.document, null, 2), ex.show.markup] : [];
  const example = ex ? part('compose-example', 'An example', `<p>${rich(COMPOSE_EXAMPLE_LEDE)}</p>${code(codeList[0], 'The lines')}<p>${rich('The document they make, as the file holds it under `document`:')}</p>${code(codeList[1], 'The document')}<p>${rich(`\`${ex.show.line}\` prints the screen in that state:`)}</p>${code(codeList[2], 'The screen, shown')}`) : '';
  const tbs = [types, edits, reads, history, steps].filter((tb) => tb.rows.length); // in the order the page draws them: the browser line reads them so
  const html = part('ways', 'Run a line', ways.map((t) => `<p>${rich(t)}</p>`).join('')) + (types.rows.length ? tablePart(types) : '') + example + [edits, reads, history, steps].filter((tb) => tb.rows.length).map((tb) => tablePart(tb)).join('');
  return { html, tables: tbs, codes: codeList };
}

/** A function's signature, read from its module's text: its name and its parameters with their defaults and inner renames left out (`createAgent({ allow, timeout, root, limit })`); a class or a constant is its name. Throws on a name the text does not export. */
export function signatureOf(src, name) {
  const at = new RegExp(`^export (?:async )?(?:function|const|class) ${name.replace('$', '\\$')}\\b`, 'm').exec(src);
  if (!at) throw new Error(`site/functions.mjs: ${name} is not exported by its module`);
  const text = src.slice(at.index + at[0].length);
  if (/\bclass /.test(at[0]) || (/\bconst /.test(at[0]) && !/^ = (?:async )?\(/.test(text))) return name;
  const open = text.indexOf('('), pairs = { '(': ')', '{': '}', '[': ']' };
  let out = '', depth = 0, skip = -1; // `skip`: the depth a default began at, while one is passed over
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (text.startsWith('/*', i)) { i = text.indexOf('*/', i) + 1; continue; }
    if (c === '\'' || c === '"') { i = text.indexOf(c, i + 1); continue; } // a string is only ever a default
    if (skip === depth && (c === ',' || ')}]'.includes(c))) { skip = -1; out = out.trimEnd() + (c === '}' ? ' ' : ''); }
    if (c in pairs) depth++; else if (')}]'.includes(c)) depth--;
    if (skip < 0 && c === '=') { skip = depth; continue; }
    if (skip < 0) out += c;
    if (!depth) break;
  }
  return name + out.replace(/\s+/g, ' ').replace(/(\w+): (?:\w+|\[[^\]]*\])/g, '$1'); // a rename is the function's own business
}
/** The Functions tab: how a command and a function are reached, each command, the functions by what they are for (their signatures from the source), the tools a model gets, the formats, one real payload of each kind and the roadmap. Null without its data. */
function functionsPage(fns) {
  if (!fns) return null;
  const seen = once();
  seen.take('head', LAYERS.functions);
  const ways = fns.ways.map((t) => seen.take('ways', t)).filter((t) => t.trim());
  const commands = table('commands', fns.commands.map((c) => [c.run, c.from, seen.take('commands', c.what)]));
  const groups = fns.groups.map((g) => table(g.id, g.modules.flatMap((m) => Object.entries(m.list).map(([name, what]) => [signatureOf(fns.sources[m.src], name), m.from, seen.take(g.id, what)]))));
  const tools = table('tools', fns.tools.map((t) => [t.name, t.by, Object.keys(t.inputSchema.properties ?? {}).map((k) => `${k}${(t.inputSchema.required ?? []).includes(k) ? '' : '?'}`).join(', '), seen.take('tools', firstSentence(t.description))]));
  const formats = table('formats', fns.formats.map((f) => [f.name, f.at, seen.take('formats', f.holds), f.read]));
  const payloads = part('payloads', 'Payloads', fns.payloads.map((p) => `<p>${rich(p.lede)}</p>${p.texts.map((t) => code(t.text, t.name)).join('')}`).join(''));
  const roadmap = fns.roadmap.length ? table('fn-roadmap', fns.roadmap.map((r) => [r.name, seen.take('fn-roadmap', r.does), seen.take('fn-roadmap', r.why)])) : null;
  if (roadmap) roadmap.lede = fns.roadmapLede;
  const html = part('ways', 'Use', ways.map((t) => `<p>${rich(t)}</p>`).join('')) + [commands, ...groups, tools, formats].map((tb) => tablePart(tb)).join('') + payloads + (roadmap ? tablePart(roadmap) : '');
  return { html, tables: [commands, ...groups, tools, formats, ...(roadmap ? [roadmap] : [])], codes: fns.payloads.flatMap((p) => p.texts.map((t) => t.text)) };
}

/** The palette's commands (D241), grouped: every route of the site (its value the route's hash), each page published beside the site (its value the public address) and the scheme. The check derives them again (paletteOf in scripts/site-check.mjs). */
export const paletteHtml = ({ routes }, beside = [], base = '') => {
  const name = (r) => r.title.replace(/ · Affine UI$/, '');
  const of = (...kinds) => routes.filter((r) => kinds.includes(r.kind)).map((r) => [`#${r.path}`, name(r)]);
  const groups = [['Go to', of('home', 'grid', 'materials', 'themes', 'compose', 'functions')], ['Components', of('component')], ['Patterns', of('pattern')], ['Blocks and shells', of('block', 'shell')], ['Tokens', of('tokens')], ['Stories', of('story')],
    ...[...new Set(beside.map((p) => p.group))].map((g) => [g, beside.filter((p) => p.group === g).map((p) => [base + p.path, p.title])]),
    ['Scheme', [['scheme:light', 'Use the light scheme'], ['scheme:dark', 'Use the dark scheme'], ['scheme:system', 'Follow the system scheme']]]];
  return groups.filter(([, list]) => list.length).map(([g, list]) => `<div role="group" aria-label="${esc(g)}">${list.map(([value, label]) => `<ui-option value="${esc(value)}">${esc(label)}</ui-option>`).join('')}</div>`).join('');
};

/**
 * An entry's part of the site as a page of its own, `<layer>/<id>.html` on the public site: the same markup, its addresses alone changed. A part is an anchor (`#settings`), an entry its own file, any other page the site's,
 * and what the public site serves is reached from the folder the page is in; the link to this page is one to the site's. `html` is any markup of the site (the article, the list, the tabs, the palette); samples and specimens hold no such address.
 */
export const ownPage = (html, route, base = '') => html
  .replaceAll(` href="${esc(base + htmlPath(...route.path.slice(1).split('/')))}" data-site="own">A page of its own`, ` href="../#${route.path}" data-site="own">This page on the site`)
  .replaceAll(` href="${esc(base)}`, ' href="../')
  .replace(/ data-section="([a-z]+)"/g, ' data-section="$1" id="$1"')
  .replace(/ (href|value)="#(\/[^"]*)"/g, (_, name, path) => {
    const [, layer, id, part] = path.split('/');
    if (!id || !['components', 'patterns', 'blocks', 'shells'].includes(layer)) return ` ${name}="../#${path}"`;
    return ` ${name}="${part && path === `${route.path}/${part}` ? `#${part}` : `../${layer}/${id}.html${part ? `#${part}` : ''}`}"`;
  });
/** Every page as a template, for site/index.html's PAGES mark. A route's template ends with a comment of its own, so a reader can cut the file per route without parsing it. */
export const templatesHtml = ({ routes }) => routes.map((r) => `<template data-route="${esc(r.path)}" data-title="${esc(r.title)}">${r.sections ?? ''}${r.html}</template><!--/route-->`).join('\n');
