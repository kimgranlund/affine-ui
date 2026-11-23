// The site's pages, from the registries and manifests: pure, so build, check and the heavy fixture all call it the same way (site/CLAUDE.md).
// sitePagesFrom({ catalog, components, recipes, blocks, shells, tokens, version, news, stories }) → { routes: [{ path, title, kind, id, sheet, tables: [{ id, columns, rows }], specimens: [markup], html }] }
//   catalog     kit/catalog.json's shape (lib.mjs catalog()): a component's settings, parts, events, states, accessibility, rules and examples
//   components  the component manifests: their properties, which the catalog leaves out on purpose
//   recipes, blocks, shells, tokens  their manifests, from the registries
//   news, stories  site/news.mjs and site/stories/registry.mjs; the words that are inputs are in site/copy.mjs
// A row is an array of cell texts; the HTML holds each as the text of its cell, so a cell's textContent (white space collapsed) equals the model.

import { formatMarkup, isMarkup } from './format.mjs';
import { LEDE, LAYERS, LETTERS, KIND_WORDS, TABS, NOT_LIVE } from './copy.mjs';

const esc = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
/** A line as printed: a true minus between terms. */
export const printLine = (line) => String(line ?? '').replace(/ - /g, ' − ');
const kebab = (name) => name.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase());
export const SIZES = [10, 14, 22];
const GEOMETRY = (id) => id !== 'color' && id !== 'motion';

// ---- the tables, as data: one function per table, shared by every page that has it ----
export const COLUMNS = {
  settings: ['Attribute', 'Type', 'Default', 'Role', 'Note'],
  parts: ['Part', 'Who writes it', 'Accepts', 'Count', 'Order', 'What'],
  events: ['Name', 'When'],
  states: ['Name', 'Means', 'How it happens'],
  a11y: ['Role', 'Name'],
  keys: ['Key', 'Does'],
  properties: ['Name', 'Default', 'Note'],
  rules: ['Id', 'Text'],
  exports: ['Name', 'Signature', 'What'],
  regions: ['Part', 'Required', 'What'],
  uses: ['Components', 'Recipes'],
  constants: ['Name', 'Default', 'Note'],
  derived: ['Name', 'Line', '10', '14', '22', 'Formula'],
  index: ['Sheet', 'Name', 'What it does', 'Status'],
  'index-lite': ['Sheet', 'Name', 'What it does'],
  stories: ['Sheet', 'Name', 'What it does'],
  news: ['Version', 'What'],
  readout: ['Token', 'Line', 'Pixels'],
  layers: ['Layer', 'What it is', 'Count'],
};
/** The columns printed as figures: `th[data-figure]` and `td[data-figure]`, which the index recipe end-aligns, sets mono and never wraps. */
export const FIGURES = { derived: ['10', '14', '22'], news: ['Version'], readout: ['Pixels'] };
/** The whole grid columns each column takes, in both layouts of a sheet's body, the same on every sheet for the same role (twin: SPAN_TWIN in scripts/site-check.mjs). Beside a label the body is ten columns (`beside`: the name two, a type, a default and a role one each, the note the rest); folded under it the body is all twelve (`folded`: no column under two, so a word of seven mono characters fits the narrowest grid, `--recipe-index-min-width`, at any text size). A table whose column is empty on every row does not draw it, and the last column takes what it had, in both sets. */
export const SPANS = {
  settings: { beside: [2, 1, 1, 1, 5], folded: [3, 2, 2, 2, 3] }, parts: { beside: [2, 1, 1, 1, 1, 4], folded: [2, 2, 2, 2, 2, 2] }, events: { beside: [2, 8], folded: [3, 9] }, states: { beside: [2, 4, 4], folded: [3, 4, 5] },
  a11y: { beside: [4, 6], folded: [4, 8] }, keys: { beside: [3, 7], folded: [4, 8] }, properties: { beside: [3, 3, 4], folded: [4, 3, 5] }, rules: { beside: [2, 8], folded: [2, 10] }, exports: { beside: [2, 4, 4], folded: [3, 4, 5] },
  regions: { beside: [2, 1, 7], folded: [3, 2, 7] }, uses: { beside: [5, 5], folded: [6, 6] }, constants: { beside: [3, 2, 5], folded: [4, 2, 6] }, derived: { beside: [2, 2, 1, 1, 1, 3], folded: [2, 2, 2, 2, 2, 2] },
  index: { beside: [1, 3, 5, 1], folded: [2, 3, 5, 2] }, 'index-lite': { beside: [1, 3, 6], folded: [2, 3, 7] }, stories: { beside: [1, 3, 6], folded: [2, 3, 7] }, news: { beside: [1, 9], folded: [2, 10] },
  readout: { beside: [4, 4, 2], folded: [4, 4, 4] }, layers: { beside: [2, 6, 2], folded: [2, 8, 2] },
};
/** The tables that drop a column no row fills. */
export const DROPS = ['settings', 'parts', 'states', 'properties', 'regions', 'exports', 'keys', 'constants'];
/** The columns of prose: `th[data-prose]`, at least a sidebar wide, so a table in a narrow body scrolls rather than stacking one word a line. */
export const PROSE = { settings: ['Note'], parts: ['What'], events: ['When'], states: ['Means'], a11y: ['Name'], keys: ['Keys'], properties: ['Note'], rules: ['Text'], exports: ['What'], regions: ['What'], constants: ['Note'], index: ['What it does'], 'index-lite': ['What it does'], stories: ['What it does'], news: ['What'] };
/** The text columns that keep to one measure: their cells hold the words in a span[data-part=text]. */
const TEXT = { settings: ['Note'], parts: ['What'], events: ['When'], states: ['Means', 'How it happens'], a11y: ['Role', 'Name'], keys: ['Does'], properties: ['Note'], rules: ['Text'], exports: ['What'], regions: ['What'], uses: ['Components', 'Recipes'], constants: ['Note'], news: ['What'], layers: ['What it is'], index: ['What it does'], 'index-lite': ['What it does'], stories: ['What it does'] };
const TITLES = { settings: 'Settings', parts: 'Parts', events: 'Events', states: 'States', a11y: 'Accessibility', keys: 'Keys', properties: 'Properties', rules: 'Rules', exports: 'Exports', regions: 'Regions', uses: 'Uses', constants: 'Constants', derived: 'Derived', index: 'Index', 'index-lite': 'Index', stories: 'Index', news: 'New', readout: 'Read-out' };

/** Text as printed in a cell or a paragraph: escaped first, then each `backtick pair` becomes <code>. The cell's text content is the text without the backticks. */
export const rich = (text) => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
/** The first sentence of a summary, for an index's "What it does". */
export const firstSentence = (summary) => /^[\s\S]*?[.!?](?=\s|$)/.exec(String(summary ?? ''))?.[0] ?? String(summary ?? '');
/** A sheet number: the layer's letter and two digits (00 is the layer's own index). */
export const sheetNumber = (letter, i) => `${letter}-${String(i).padStart(2, '0')}`;

const settingRow = (p) => {
  const values = p.type === 'enum' ? ` Values: ${p.values.map((v) => (p.valueNotes?.[v] ? `${v} (${p.valueNotes[v]})` : v)).join('; ')}.` : '';
  return [p.attribute === false ? `${p.name} (property only)` : p.attribute || kebab(p.name), p.type, String(p.default ?? ''), [p.role, p.required && 'required'].filter(Boolean).join(', '), `${p.note ?? ''}${values}`.trim()];
};
/** A part with no name is the element's own children: the table says so rather than printing a schema word. */
const partRow = (c) => [c.part || 'Its children', c.by, c.accepts ? (c.accepts.join(', ') || 'nothing') : 'anything', c.count ?? '', c.order ?? '', c.what];
/** An event's sentence, then (as a line of code under it) the shape of its detail. */
const eventRow = (e) => [e.name, `${e.when}${e.value ? ` Value: ${e.value}.` : ''}${e.detail ? ` ${e.detail}` : ''}`, e.detail ?? ''];
const stateRow = (s) => (typeof s === 'string' ? [s, '', ''] : [s.name, s.means, s.reach]);
const a11yRows = (a) => (a ? [[a.role ?? 'none', a.name]] : []);
/** Each line of `keys` with the keys the keymap's rows press to prove it (the manifest's names, joined), none where the manifest has no keymap. */
const keyRows = (a) => { const by = new Map(); for (const r of a?.keymap ?? []) { const list = by.get(r.says) ?? []; for (const k of r.keys) if (!list.includes(k)) list.push(k); by.set(r.says, list); } return (a?.keys ?? []).map((k) => [(by.get(k) ?? []).join(' / '), k]); };
const propertyRow = (p) => [p.name, p.default, p.note ?? ''];
const ruleRows = (rules) => (rules ?? []).map((r, i) => (typeof r === 'string' ? [String(i + 1), r] : [r.id, r.text]));

/** A small calc() evaluator for the geometry tokens at a text size F: every length in px, `1em` is F, unitless numbers as they are. Throws on anything else (a colour, a time). */
export function tokenValues(groups) {
  const defs = {};
  for (const g of groups.filter((g) => GEOMETRY(g.id))) { for (const c of g.constants) defs[c.name] = c.default; for (const d of g.derived) defs[d.name] = d.formula; }
  return (name, F) => {
    const seen = new Set();
    const value = (n) => { if (!(n in defs) || seen.has(n)) throw new Error(`no value for ${n}`); seen.add(n); const v = evaluate(defs[n]); seen.delete(n); return v; };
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
        if (x === 'var(') { const n = take(); if (peek() === ',') throw new Error('a fallback'); if (take() !== ')') throw new Error(')'); return n === '--F' ? F : value(n); }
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
/** A figure as printed: the value to four places with no trailing zeros (a token at a whole F is a whole or a short ratio). */
export const figure = (v) => (Number.isFinite(v) ? String(Number(v.toFixed(4))) : '');

/** A table as data: its columns with their spans, in the order of COLUMNS; a column that is empty on every row of a table in DROPS is left out and its span goes to the last column that is left. An empty cell is an en dash. */
export function table(id, rows) {
  let cols = COLUMNS[id].map((name, i) => ({ name, span: SPANS[id].beside[i], folded: SPANS[id].folded[i], i }));
  if (DROPS.includes(id) && rows.length) {
    const empty = cols.filter((c) => rows.every((r) => r[c.i] === ''));
    if (empty.length < cols.length) for (const e of empty) { cols = cols.filter((c) => c !== e); cols[cols.length - 1].span += e.span; cols[cols.length - 1].folded += e.folded; }
  }
  return { id, columns: cols.map((c) => c.name), spans: cols.map((c) => c.span), folded: cols.map((c) => c.folded), rows: rows.map((r) => cols.map((c) => (r[c.i] === '' ? '–' : r[c.i]))) };
}

export function tables(kind, x, { manifest, values } = {}) {
  const t = (id, rows) => table(id, rows);
  const ev = (list) => Object.assign(t('events', list.map(eventRow).map((r) => r.slice(0, 2))), { details: list.map((e) => e.detail ?? '') });
  if (kind === 'component') return [t('settings', x.props.map(settingRow)), ev(x.events), t('a11y', a11yRows(x.a11y)), t('keys', keyRows(manifest?.a11y ?? x.a11y)), t('parts', x.children.map(partRow)), t('states', x.states.map(stateRow)), t('properties', (manifest?.properties ?? []).map(propertyRow)), t('rules', ruleRows(x.rules))];
  if (kind === 'recipe') return [t('exports', (x.exports ?? []).map((e) => [e.name, e.signature, e.what ?? ''])), t('a11y', a11yRows(x.a11y)), t('keys', keyRows(x.a11y)), t('parts', x.children.map(partRow)), t('properties', x.properties.map(propertyRow))];
  if (kind === 'block' || kind === 'shell') return [t('settings', x.props.map(settingRow)), ev(x.events), t('a11y', a11yRows(x.a11y)), t('keys', keyRows(x.a11y)), t('regions', x.regions.map((r) => [r.part || 'Its children', r.required ? 'yes' : 'no', r.what])), t('uses', [[x.uses.components.join(', '), x.uses.recipes.join(', ')]]), t('states', x.states.map(stateRow)), t('properties', x.properties.map(propertyRow)), t('rules', ruleRows(x.rules))];
  if (kind === 'tokens') {
    const at = (n, F) => { if (!GEOMETRY(x.id)) return ''; try { return figure(values(n, F)); } catch { return ''; } };
    return [t('derived', x.derived.map((d) => [d.name, printLine(d.line), ...SIZES.map((F) => at(d.name, F)), d.formula])), t('constants', x.constants.map((c) => [c.name, c.default, c.note ?? ''])), t('rules', ruleRows(x.rules))];
  }
  return [];
}

// ---- markup ----
const ATTRS = ['id', 'for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'list', 'form'];
/** An example's ids, and every for, aria-labelledby, aria-describedby, aria-controls, list and form that names one of them, with a suffix, so three specimens of it on one page hold no id twice. */
export function suffixIds(markup, suffix) {
  const re = new RegExp(`(?<=\\s)(${ATTRS.join('|')})="([^"]*)"`, 'g');
  const ids = new Set([...markup.matchAll(/(?<=\s)id="([^"]*)"/g)].map((m) => m[1]));
  return markup.replace(re, (all, name, value) => `${name}="${value.split(/(\s+)/).map((w) => (ids.has(w) ? `${w}-${suffix}` : w)).join('')}"`);
}

const cell = (text, isFigure, isText) => (text === '–' ? `<td data-empty${isFigure ? ' data-figure' : ''}>–</td>` : isFigure ? `<td data-figure>${rich(text)}</td>` : isText ? `<td><span data-part="text">${rich(text)}</span></td>` : `<td>${rich(text)}</td>`);
/** A name, a value or a formula is code: the first column of every table but the prose ones, and these columns by name. */
const MONO = { settings: ['Attribute', 'Default'], parts: ['Part'], events: ['Name'], states: ['Name'], properties: ['Name', 'Default'], rules: ['Id'], exports: ['Name', 'Signature'], regions: ['Part'], constants: ['Name', 'Default'], derived: ['Name', 'Line', 'Formula'], readout: ['Token', 'Line'], keys: ['Key'], index: ['Sheet'], 'index-lite': ['Sheet'], stories: ['Sheet'] };
const codeCell = (text, isFigure, sheet) => (text === '–' ? `<td data-empty${isFigure ? ' data-figure' : ''}>–</td>` : `<td${isFigure ? ' data-figure' : ''}${sheet ? ' data-sheet' : ''}><code>${esc(text)}</code></td>`);
function tableHtml(tb, label, cells, { part: isPart = false, groups = null } = {}) {
  const figs = FIGURES[tb.id] ?? [];
  const mono = MONO[tb.id] ?? [];
  const texts = TEXT[tb.id] ?? [];
  const head = tb.columns.map((c, j) => `<th scope="col" data-span="${tb.spans[j]}" data-span-folded="${tb.folded[j]}"${figs.includes(c) ? ' data-figure' : ''}${(PROSE[tb.id] ?? []).includes(c) ? ' data-prose' : ''}>${esc(c)}</th>`).join('');
  const detail = (i, v) => { const d = tb.details?.[i]; return d ? `<td><span data-part="text">${rich(v.slice(0, v.length - d.length - 1))}</span> <code data-part="detail">${esc(d)}</code></td>` : null; };
  const rowsHtml = tb.rows.map((r, i) => `<tr>${r.map((v, j) => (cells?.[i]?.[j] ?? (tb.id === 'events' && j === 1 ? detail(i, v) : null) ?? (mono.includes(tb.columns[j]) ? codeCell(v, figs.includes(tb.columns[j]), tb.columns[j] === 'Sheet') : cell(v, figs.includes(tb.columns[j]), texts.includes(tb.columns[j]))))).join('')}</tr>`);
  // A grouped table: a tbody per group, a heading row (th[scope=rowgroup]) first in each; block-index reads it (kit/blocks/index).
  let at = 0;
  const body = groups ? groups.map((g) => { const rows = rowsHtml.slice(at, at + g.rows); at += g.rows; return `<tbody>${g.head}${rows.join('')}</tbody>`; }).join('') : `<tbody>${rowsHtml.join('')}</tbody>`;
  return `<table class="index" data-grid${isPart ? ' data-part="table"' : ''} data-table="${tb.id}" aria-labelledby="${label}"><thead><tr>${head}</tr></thead>${body}</table>`;
}
/** A sheet part: a label (with a bare mono count after it when `count` is given) beside a body. */
const part = (id, label, body, { count } = {}) => `<section data-part="part" aria-labelledby="site-${id}"><h2 data-part="label" class="ty t-label t-kicker" id="site-${id}">${esc(label)}${count === undefined ? '' : ` <code data-count>${count}</code>`}</h2><div data-part="body">${body}</div></section>`;
/** A table's part, counted by its rows; the two tables that always hold one row (accessibility, uses) carry no count. */
const ONE_ROW = ['a11y', 'uses'];
const tablePart = (tb, cells) => (tb.rows.length ? part(tb.id, TITLES[tb.id], tableHtml(tb, `site-${tb.id}`, cells), { count: ONE_ROW.includes(tb.id) ? undefined : tb.rows.length }) : '');
/** The head of a sheet, laid as a part: the sheet number in the label column, then the kicker, the name in the display role and the summary in the body. */
const head = (sheet, kicker, name, summary, tier = '') => `<header data-part="head"><p data-part="label" class="ty t-label t-kicker">SHEET ${esc(sheet)}</p><div data-part="body"${tier ? ` class="scope tier-${tier}"` : ''}><p class="ty t-label t-kicker">${esc(kicker)}</p><h1 class="ty t-display" id="site-title" tabindex="-1">${esc(name)}</h1><p data-part="summary" class="ty t-title">${rich(summary)}</p></div></header>`;
/** Markup shown as code, in the story recipe's code part: a pre that keeps its lines, focusable and named, and its Copy button after it. Markup is printed formatted (site/format.mjs), anything else as written; Copy copies what is printed (site.js). */
const code = (text, name) => `<pre data-part="code" tabindex="0" aria-label="${esc(name)}">${esc(isMarkup(text) ? formatMarkup(text) : text)}</pre><ui-button data-part="copy" size="sm" aria-label="Copy ${esc(name)}">Copy</ui-button>`;
const codes = (name, list) => `<section class="story" data-ruled aria-label="${esc(name)}">${list.map((c) => code(c.markup, c.title)).join('')}</section>`;

/** Specimens of one example at each size, or each example at one size: `div.specimens > figure[data-part=specimen] > figcaption + div.scope`. Returns the html and the markup of each specimen as written. */
function specimens(list) {
  const out = [];
  const figures = list.map(({ markup, size, caption, suffix }) => { const m = suffixIds(markup, suffix); out.push(m); return `<figure data-part="specimen"><figcaption>${esc(caption)}</figcaption><div class="scope" style="font-size: ${size}px" data-specimen>${m}<!--/specimen--></div></figure>`; });
  return { html: `<div class="specimens">${figures.join('')}</div>`, markup: out };
}
const atSizes = (markup, prefix) => SIZES.map((size) => ({ markup, size, caption: `${size}px`, suffix: `${prefix}${size}` }));
const others = (examples) => examples.map((e, i) => ({ markup: e.markup, size: 14, caption: `${e.title}, 14px`, suffix: `e${i + 1}` }));
const notesPart = (notes, label = 'Notes') => (notes?.length ? part('notes', label, `<ul>${notes.map((n) => `<li>${rich(n)}</li>`).join('')}</ul>`) : '');
/** A manifest's counter-examples as pairs: the markup that breaks a rule, then its fix, each as code under its word. */
const counterPart = (list) => (list?.length ? part('counter', 'Do and do not', `<section class="story" data-ruled aria-label="Do and do not">${list.map((x) => `<p data-part="lede">${esc(x.title)}. It breaks the rule <code>${esc(x.breaks)}</code>.</p><p data-part="figure">Do not</p>${code(x.markup, `${x.title}, do not`)}<p data-part="figure">Do</p>${code(x.fix, `${x.title}, do`)}`).join('')}</section>`) : '');
/** What the counter-examples print, in order: each one's markup then its fix. */
export const counterCodes = (list) => (list ?? []).flatMap((x) => [x.markup, x.fix]);

/** A row's preview (block-index, kit/blocks/index): a template of the entry's live specimen at 14px text, then the Preview button for touch. Its scope names data-specimen after data-preview, so specimensIn and the figure rule do not read it as a specimen. */
export const PREVIEW_SIZE = 14;
const previewHtml = (markup, suffix) => (markup == null ? '' : `<template data-part="preview"><div class="scope" data-specimen data-preview style="font-size: ${PREVIEW_SIZE}px">${suffixIds(markup, suffix)}</div></template><ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button>`);
/** The index of entries inside block-index, with its search: each row's first cell is its link and its preview. A table with no status among its rows has no Status column.
 *  With `groups` (`[{ label, path, entries }]`) the rows are grouped: a tbody each, headed by a row (th[scope=rowgroup]) with a link to the layer's page and the count (tabindex -1: block-index moves over the rows only). A group with no status at all leaves no empty cells: its text takes the status column too. */
function indexHtml(entries, label, { search = 'Filter', groups = null } = {}) {
  const lite = entries.every((e) => !e.status);
  const id = lite ? 'index-lite' : 'index';
  const tb = table(id, entries.map((e) => [e.sheet, e.name, firstSentence(e.summary), ...(lite ? [] : [e.status || ''])]));
  const bare = new Set(groups ? groups.filter((g) => g.entries.every((e) => !e.status)).flatMap((g) => g.entries) : []);
  const cells = entries.map((e, i) => [
    undefined,
    `<td><a href="#${e.path}"><code>${esc(e.name)}</code></a>${previewHtml(e.preview, `p${i + 1}`)}</td>`,
    !lite && bare.has(e) ? `<td colspan="2"><span data-part="text">${rich(firstSentence(e.summary))}</span></td>` : undefined,
    ...(lite ? [] : [bare.has(e) ? '' : `<td>${e.status ? esc(e.status) : '–'}</td>`]),
  ]);
  const head = (g) => `<tr><th scope="rowgroup" colspan="${tb.columns.length}"><a href="#${g.path}" tabindex="-1"><code>${esc(g.label)}</code></a> <code data-count>${g.entries.length}</code></th></tr>`;
  return { table: tb, html: `<block-index><ui-input data-part="search" type="search" aria-label="${esc(search)}" placeholder="Filter by name or summary"></ui-input>${tableHtml(tb, label, cells, { part: true, groups: groups ? groups.map((g) => ({ head: head(g), rows: g.entries.length })) : null })}<div class="preview" data-part="preview" popover="manual"></div></block-index>` };
}

const page = (path, title, kind, id, sheet, body, tbs, spec, codeList = []) => ({ path, title: `${sheet} ${title} · Affine UI`, kind, id, sheet, tables: tbs, specimens: spec, codes: codeList, html: `<article class="sheet" aria-labelledby="site-title">${body}</article>` });

/** The bar's tabs: a list of links for block-nav-menu, none current (site.js marks the one the route is under). */
export const tabsHtml = () => `<ul>${TABS.map((t) => `<li><a href="#${t.path}">${esc(t.label)}</a></li>`).join('')}</ul>`;

/** A story's blocks as markup in a `section.story`, with the tables, specimens and codes it holds. */
function storyBody(story, ctx) {
  const tbs = [], spec = [], codeList = [];
  const parts = story.parts.map((p) => {
    const inner = p.blocks.map((b) => {
      if (b.lede) return `<p data-part="lede">${rich(b.lede)}</p>`;
      if (b.p) return `<p>${rich(b.p)}</p>`;
      if (b.figure) return `<p data-part="figure">${rich(b.figure)}</p>`;
      if (b.formula) return `<p data-part="formula">${esc(b.formula)}</p>`;
      if (b.code) { codeList.push(b.code.text); return code(b.code.text, b.code.title); }
      if (b.specimens) { const s = specimens(b.specimens.map((x, i) => ({ ...x, suffix: `${story.slug}${i}` }))); spec.push(...s.markup); return s.html; }
      if (b.table) {
        const m = ctx.components.find((c) => c.id === b.table.component), c = ctx.byTag.get(m.tag);
        const tb = tables('component', c, { manifest: m }).find((x) => x.id === b.table.id);
        tbs.push(tb);
        return tableHtml(tb, `site-${p.id}`);
      }
      if (b.live === 'geometry') {
        const rows = story.live.tokens.map((n) => { const d = ctx.derived.find((x) => x.name === n); return [n, printLine(d.line), figure(ctx.values(n, 14))]; });
        const tb = table('readout', rows);
        tbs.push(tb);
        const cells = rows.map((r) => [undefined, undefined, `<td data-figure data-readout="${r[0]}">${esc(r[2])}</td>`]);
        return `<div data-live="geometry"><ui-field label="Text size" help="14px"><ui-slider name="live-size" min="10" max="22" value="14" data-live="size"></ui-slider></ui-field><div class="scope" data-live="scope" style="font-size: 14px">${story.live.markup}</div></div>${tableHtml(tb, `site-${p.id}`, cells)}`;
      }
      throw new Error(`story ${story.slug}: a block this page does not know`);
    }).join('');
    return part(p.id, p.label, `<section class="story scope tier-content" data-ruled aria-label="${esc(p.label)}">${inner}</section>`);
  });
  return { html: parts.join(''), tables: tbs, specimens: spec, codes: codeList };
}

export function sitePagesFrom({ catalog, components, recipes, blocks, shells, tokens, version, news = [], stories = [] }) {
  const values = tokenValues(tokens);
  const byTag = new Map(catalog.components.map((c) => [c.tag, c]));
  const routes = [];
  const entries = []; // every page but the layers' own: one row each, in layer then registry order
  const L = LETTERS;
  const kindWords = (c) => (c.kinds ?? []).map((k) => KIND_WORDS[k] ?? k).join(', ');

  components.forEach((m, n) => {
    const c = byTag.get(m.tag);
    if (!c) throw new Error(`the catalog has no ${m.tag}`);
    const sheet = sheetNumber(L.components, n + 1);
    const tbs = tables('component', c, { manifest: m });
    const [first, ...rest] = c.examples;
    const live = specimens(atSizes(first.markup, 's')), more = rest.length ? specimens(others(rest)) : null;
    const use = `<p>${rich(c.use)}</p>${(c.avoid ?? []).length ? `<ul>${c.avoid.map((a) => `<li>Not when ${rich(a.when)}: use <code>${esc(a.instead)}</code>. ${rich(a.why)}</li>`).join('')}</ul>` : ''}`;
    const body = head(sheet, `Component · ${kindWords(c)}`, m.tag, c.summary) + part('use', 'Use', use) + part('specimens', 'Specimens', live.html) + part('markup', 'Markup', codes(`${m.tag}, the example`, [{ markup: first.markup, title: 'Example, markup' }])) + counterPart(m.counterExamples) + (more ? part('examples', 'Examples', more.html) : '') + tbs.map((tb) => tablePart(tb)).join('') + notesPart(m.behaviour, 'Behaviour');
    routes.push(page(`/components/${m.id}`, m.tag, 'component', m.id, sheet, body, tbs, [...live.markup, ...(more?.markup ?? [])], [first.markup, ...counterCodes(m.counterExamples)]));
    entries.push({ name: m.tag, path: `/components/${m.id}`, summary: c.summary, kind: 'component', status: c.status ?? '', sheet, layer: 'components', preview: first.markup });
  });
  recipes.forEach((r, n) => {
    const sheet = sheetNumber(L.recipes, n + 1);
    const tbs = tables('recipe', r);
    const all = [{ title: 'Example', markup: r.example }, ...(r.examples ?? [])];
    // A recipe on a native dialog is shown as code: its example is written open, and an open dialog sits over the page.
    const asCode = r.element === 'dialog';
    const live = asCode ? null : specimens(atSizes(r.example, 's')), more = !asCode && all.length > 1 ? specimens(others(all.slice(1))) : null;
    const shown = asCode ? part('example', 'Example', codes(`${r.selector}, the example`, all.map((e) => ({ markup: e.markup, title: `${e.title}, markup` })))) : part('specimens', 'Specimens', live.html) + part('markup', 'Markup', codes(`${r.selector}, the example`, [{ markup: r.example, title: 'Example, markup' }])) + (more ? part('examples', 'Examples', more.html) : '');
    const body = head(sheet, `Recipe · ${r.element}`, r.selector, r.summary) + shown + tbs.map((tb) => tablePart(tb)).join('') + notesPart(r.notes);
    routes.push(page(`/recipes/${r.id}`, r.selector, 'recipe', r.id, sheet, body, tbs, asCode ? [] : [...live.markup, ...(more?.markup ?? [])], asCode ? all.map((e) => e.markup) : [r.example]));
    entries.push({ name: r.selector, path: `/recipes/${r.id}`, summary: r.summary, kind: 'recipe', status: '', sheet, layer: 'recipes', preview: asCode ? null : r.example });
  });
  for (const [kind, list, folder, letter] of [['block', blocks, 'blocks', L.blocks], ['shell', shells, 'shells', L.shells]]) {
    list.forEach((b, n) => {
      const sheet = sheetNumber(letter, n + 1);
      const tbs = tables(kind, b);
      // A block is a live specimen, except the two in NOT_LIVE (site/copy.mjs), which are shown as code.
      const live = NOT_LIVE[b.id] ? null : specimens(atSizes(b.example, 's'));
      const shown = live ? part('specimens', 'Specimens', live.html) + part('markup', 'Markup', codes(`${b.tag}, the example`, [{ markup: b.example, title: 'Example, markup' }])) : part('example', 'Example', codes(`${b.tag}, the example`, [{ markup: b.example, title: 'Example, markup' }]));
      const body = head(sheet, `${kind === 'block' ? 'Block' : 'Shell'}${b.level ? ` · ${b.level}` : ''}`, b.tag, b.summary) + shown + tbs.map((tb) => tablePart(tb)).join('') + notesPart(b.notes);
      routes.push(page(`/${folder}/${b.id}`, b.tag, kind, b.id, sheet, body, tbs, live ? live.markup : [], [b.example]));
      entries.push({ name: b.tag, path: `/${folder}/${b.id}`, summary: b.summary, kind, status: b.status ?? '', sheet, layer: folder, preview: kind === 'shell' ? b.example : null });
    });
  }
  tokens.forEach((g, n) => {
    const sheet = sheetNumber(L.tokens, n + 1);
    const tbs = tables('tokens', g, { values });
    const body = head(sheet, 'Token group', g.title, g.summary) + tbs.map((tb) => tablePart(tb)).join('');
    routes.push(page(`/tokens/${g.id}`, g.title, 'tokens', g.id, sheet, body, tbs, []));
    entries.push({ name: g.title, path: `/tokens/${g.id}`, summary: g.summary, kind: 'token group', status: '', sheet, layer: 'tokens', preview: null });
  });

  // Stories: one sheet each, in a reading measure, then their index.
  const ctx = { components, byTag, values, derived: tokens.flatMap((g) => g.derived) };
  stories.forEach((st, n) => {
    const sheet = sheetNumber(L.stories, n + 1);
    const b = storyBody(st, ctx);
    routes.push(page(`/stories/${st.slug}`, st.title, 'story', st.slug, sheet, head(sheet, 'Story', st.title, st.summary) + b.html, b.tables, b.specimens, b.codes));
    entries.push({ name: st.title, path: `/stories/${st.slug}`, summary: st.summary, kind: 'story', status: '', sheet, layer: 'stories', preview: null });
  });
  const storyRows = table('stories', stories.map((st, i) => [sheetNumber(L.stories, i + 1), st.title, firstSentence(st.summary)]));
  const storyCells = stories.map((st) => [undefined, `<td><a href="#/stories/${st.slug}">${esc(st.title)}</a></td>`]);
  const layerPage = (path, letter, name, summary, index) => routes.push(page(path, name, 'grid', '', sheetNumber(letter, 0), head(sheetNumber(letter, 0), `Affine UI ${version}`, name, summary) + part('index', 'Index', index.html, { count: index.table.rows.length }), [index.table], []));
  const of = (...layers) => entries.filter((e) => layers.includes(e.layer));
  const idx = { components: indexHtml(of('components'), 'site-index'), recipes: indexHtml(of('recipes'), 'site-index'), blocks: indexHtml(of('blocks', 'shells'), 'site-index'), tokens: indexHtml(of('tokens'), 'site-index') };
  layerPage('/components', L.components, 'Components', `The ${components.length} components of the kit.`, idx.components);
  layerPage('/recipes', L.recipes, 'Recipes', `The ${recipes.length} recipes of the kit: markup and a stylesheet on a native element.`, idx.recipes);
  layerPage('/blocks', L.blocks, 'Blocks and shells', `The ${blocks.length} blocks and ${shells.length} shells of the kit: elements that compose components, and the frame of a page.`, idx.blocks);
  layerPage('/tokens', L.tokens, 'Tokens', `The ${tokens.length} token groups of the system.`, idx.tokens);
  routes.push(page('/stories', 'Stories', 'grid', '', sheetNumber(L.stories, 0), head(sheetNumber(L.stories, 0), `Affine UI ${version}`, 'Stories', `The ${stories.length} stories: short arguments with live specimens.`) + part('index', 'Index', tableHtml(storyRows, 'site-index', storyCells), { count: stories.length }), [storyRows], []));

  // Home: the rule, the layers, the start, the news and the index of everything.
  // Home's index is one filterable table grouped by layer, each group under a heading that links to the layer's page: Components, Recipes, Blocks and shells, Tokens, Stories; each in sheet order within its layer (blocks, then shells).
  const groups = [['Components', '/components', ['components']], ['Recipes', '/recipes', ['recipes']], ['Blocks and shells', '/blocks', ['blocks', 'shells']], ['Tokens', '/tokens', ['tokens']], ['Stories', '/stories', ['stories']]].map(([label, path, layers]) => ({ label, path, entries: of(...layers) }));
  const index = indexHtml(groups.flatMap((g) => g.entries), 'site-index', { groups });
  const control = tokens.find((g) => g.id === 'control');
  const height = control?.derived.find((d) => d.name === '--control-height');
  const button = byTag.get('ui-button');
  let rule = '', ruleSpecimens = [];
  if (control && height && button) {
    const fig = specimens(atSizes(button.examples[0].markup, 'h'));
    ruleSpecimens = fig.markup;
    const letter = /^(\w+) =/.exec(height.note ?? '')?.[1] ?? 'H';
    const heights = SIZES.map((F) => figure(values(height.name, F)));
    rule = part('rule', 'The rule', `<section class="story" data-ruled aria-label="${esc(control.title)}"><p data-part="lede">${esc(control.summary)}</p>${fig.html}<p data-part="figure">ui-button at ${SIZES.join(', ')}px text: one control height each, ${heights.join(', ')}px</p><p data-part="formula">${esc(`${letter} = ${printLine(height.line)}`)}</p>${code(`${height.name}: ${height.formula};`, `${height.name}, the formula`)}</section>`);
  }
  const counts = { tokens: tokens.length, components: components.length, recipes: recipes.length, blocks: blocks.length + shells.length };
  const layerList = [['Tokens', '/tokens', 'tokens', 'token groups'], ['Components', '/components', 'components', 'components'], ['Recipes', '/recipes', 'recipes', 'recipes'], ['Blocks and shells', '/blocks', 'blocks', 'blocks and shells']];
  const layersTable = table('layers', layerList.map(([label, , key, noun]) => [label, LAYERS[key], `${counts[key]} ${noun}`]));
  const layers = part('layers', 'Layers', tableHtml(layersTable, 'site-layers', layerList.map(([label, path]) => [`<td><a href="#${path}">${esc(label)}</a></td>`])));
  const start = stories.find((s) => s.slug === 'start');
  const startCode = start?.parts.flatMap((p) => p.blocks).find((b) => b.code?.files)?.code;
  const startPart = startCode ? part('start', 'Start', `<p>Link the token files, then one stylesheet and one define file for each component, and write the tag. <a href="#/stories/start">${esc(start.title)}</a> goes through it.</p><section class="story" data-ruled aria-label="Start">${code(startCode.text, startCode.title)}</section>`) : '';
  const newsTable = table('news', news.map((n) => [n.version, n.what]));
  const newsPart = news.length ? part('news', 'New', tableHtml(newsTable, 'site-news'), { count: news.length }) : '';
  const homeBody = head(sheetNumber(L.home, 0), `Affine UI ${version}`, 'Affine', LEDE, 'brand') + rule + layers + startPart + newsPart + part('index', 'Index', index.html, { count: index.table.rows.length });
  routes.unshift(page('/', 'Home', 'home', '', sheetNumber(L.home, 0), homeBody, [layersTable, newsTable, index.table].filter((t) => t.rows.length), ruleSpecimens, [...(rule ? [`${height.name}: ${height.formula};`] : []), ...(startCode ? [startCode.text] : [])]));
  return { routes };
}

/** Every page as a template, for site/index.html's PAGES mark. A route's template ends with a comment of its own, so a reader can cut the file per route without parsing it. */
export const templatesHtml = ({ routes }) => routes.map((r) => `<template data-route="${esc(r.path)}" data-title="${esc(r.title)}">${r.html}</template><!--/route-->`).join('\n');
