// The site's pages, from the registries and manifests: pure, so build, check and the heavy fixture all call it the same way (site/CLAUDE.md).
// sitePagesFrom({ catalog, components, recipes, blocks, shells, tokens, version }) → { routes: [{ path, title, kind, id, tables: [{ id, columns, rows }], specimens: [markup], html }] }
//   catalog     kit/catalog.json's shape (lib.mjs catalog()): a component's settings, parts, events, states, accessibility, rules and examples
//   components  the component manifests: their properties, which the catalog leaves out on purpose
//   recipes, blocks, shells, tokens  their manifests, from the registries
// A row is an array of cell texts; the HTML holds each as the text of its cell, so a cell's textContent (white space collapsed) equals the model.

const esc = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
/** A line as printed: a true minus between terms. */
export const printLine = (line) => String(line ?? '').replace(/ - /g, ' − ');
const kebab = (name) => name.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase());
export const SIZES = [10, 14, 22];
const GEOMETRY = (id) => id !== 'color' && id !== 'motion';

// ---- the tables, as data: one function per table, shared by every page that has it ----
export const COLUMNS = {
  settings: ['Attribute', 'Type', 'Default', 'Role', 'Note'],
  parts: ['Part', 'By', 'Accepts', 'Count', 'Order', 'What'],
  events: ['Name', 'When', 'Detail'],
  states: ['Name', 'Means', 'Reach'],
  a11y: ['Role', 'Name', 'Keys'],
  properties: ['Name', 'Default', 'Note'],
  rules: ['Id', 'Text'],
  exports: ['Name', 'Signature', 'What'],
  regions: ['Part', 'Required', 'What'],
  uses: ['Components', 'Recipes'],
  constants: ['Name', 'Default', 'Note'],
  derived: ['Name', 'Formula', 'Line', '10', '14', '22'],
  index: ['Name', 'Kind', 'Status', 'Settings', 'Parts', 'Properties'],
};
/** The columns printed as figures: `th[data-figure]` and `td[data-figure]`, which the index recipe end-aligns, sets mono and never wraps. */
export const FIGURES = { derived: ['10', '14', '22'], index: ['Settings', 'Parts', 'Properties'] };
/** The columns of prose: `th[data-prose]`, at least a sidebar wide, so a table in a narrow body scrolls rather than stacking one word a line. */
export const PROSE = { settings: ['Note'], parts: ['What'], events: ['When'], states: ['Means'], a11y: ['Name'], properties: ['Note'], rules: ['Text'], exports: ['What'], regions: ['What'], constants: ['Note'], index: ['Name'] };
const TITLES = { settings: 'Settings', parts: 'Parts', events: 'Events', states: 'States', a11y: 'Accessibility', properties: 'Properties', rules: 'Rules', exports: 'Exports', regions: 'Regions', uses: 'Uses', constants: 'Constants', derived: 'Derived', index: 'Index' };

const settingRow = (p) => {
  const values = p.type === 'enum' ? ` Values: ${p.values.map((v) => (p.valueNotes?.[v] ? `${v} (${p.valueNotes[v]})` : v)).join('; ')}.` : '';
  return [p.attribute === false ? `${p.name} (property only)` : p.attribute || kebab(p.name), p.type, String(p.default ?? ''), [p.role, p.required && 'required'].filter(Boolean).join(', '), `${p.note ?? ''}${values}`.trim()];
};
const partRow = (c) => [c.part || '(unmarked)', c.by, c.accepts ? (c.accepts.join(', ') || 'nothing') : 'anything', c.count ?? '', c.order ?? '', c.what];
const eventRow = (e) => [e.name, `${e.when}${e.value ? ` Value: ${e.value}.` : ''}`, e.detail ?? ''];
const stateRow = (s) => (typeof s === 'string' ? [s, '', ''] : [s.name, s.means, s.reach]);
const a11yRows = (a) => (a ? [[a.role ?? 'none', a.name, (a.keys ?? []).join('; ')]] : []);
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

export function tables(kind, x, { manifest, values } = {}) {
  const t = (id, rows) => ({ id, columns: COLUMNS[id], rows });
  if (kind === 'component') return [t('settings', x.props.map(settingRow)), t('parts', x.children.map(partRow)), t('events', x.events.map(eventRow)), t('states', x.states.map(stateRow)), t('a11y', a11yRows(x.a11y)), t('properties', (manifest?.properties ?? []).map(propertyRow)), t('rules', ruleRows(x.rules))];
  if (kind === 'recipe') return [t('parts', x.children.map(partRow)), t('exports', (x.exports ?? []).map((e) => [e.name, e.signature, e.what ?? ''])), t('a11y', a11yRows(x.a11y)), t('properties', x.properties.map(propertyRow))];
  if (kind === 'block' || kind === 'shell') return [t('settings', x.props.map(settingRow)), t('regions', x.regions.map((r) => [r.part, r.required ? 'yes' : 'no', r.what])), t('uses', [[x.uses.components.join(', '), x.uses.recipes.join(', ')]]), t('events', x.events.map(eventRow)), t('states', x.states.map(stateRow)), t('a11y', a11yRows(x.a11y)), t('properties', x.properties.map(propertyRow)), t('rules', ruleRows(x.rules))];
  if (kind === 'tokens') {
    const at = (n, F) => { if (!GEOMETRY(x.id)) return ''; try { return figure(values(n, F)); } catch { return ''; } };
    return [t('constants', x.constants.map((c) => [c.name, c.default, c.note ?? ''])), t('derived', x.derived.map((d) => [d.name, d.formula, printLine(d.line), ...SIZES.map((F) => at(d.name, F))])), t('rules', ruleRows(x.rules))];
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

const cell = (text, isFigure) => (isFigure ? `<td data-figure>${esc(text)}</td>` : `<td>${esc(text)}</td>`);
function tableHtml(tb, label, cells, { part: isPart = false } = {}) {
  const figs = FIGURES[tb.id] ?? [];
  const head = tb.columns.map((c) => `<th scope="col"${figs.includes(c) ? ' data-figure' : ''}${(PROSE[tb.id] ?? []).includes(c) ? ' data-prose' : ''}${tb.id === 'index' && c === 'Name' ? ' aria-sort="ascending"' : ''}>${esc(c)}</th>`).join('');
  const body = tb.rows.map((r, i) => `<tr>${r.map((v, j) => (cells?.[i]?.[j] ?? cell(v, figs.includes(tb.columns[j])))).join('')}</tr>`).join('');
  return `<table class="index"${isPart ? ' data-part="table"' : ''} data-table="${tb.id}" aria-labelledby="${label}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}
/** A sheet part: a label (with a span.count when `count` is given) beside a body. A part that holds a table is `wide`: it runs to the sheet's end, past the measure prose keeps. */
const part = (id, label, body, { count, wide = false } = {}) => `<section data-part="part"${wide ? ' data-wide' : ''} aria-labelledby="site-${id}"><h2 data-part="label" class="ty t-label t-kicker" id="site-${id}">${esc(label)}${count === undefined ? '' : ` <span class="count">${count}</span>`}</h2><div data-part="body">${body}</div></section>`;
/** A table's part, counted by its rows; the two tables that always hold one row (accessibility, uses) carry no count. */
const ONE_ROW = ['a11y', 'uses'];
const tablePart = (tb, cells) => (tb.rows.length ? part(tb.id, TITLES[tb.id], tableHtml(tb, `site-${tb.id}`, cells), { count: ONE_ROW.includes(tb.id) ? undefined : tb.rows.length, wide: true }) : '');
const head = (kicker, name, summary) => `<header data-part="head"><p class="ty t-label t-kicker">${esc(kicker)}</p><h1 class="ty t-heading" id="site-title" tabindex="-1">${esc(name)}</h1><p data-part="summary">${esc(summary)}</p></header>`;
/** Markup shown as code, in the story recipe's code part: a scrolling pre, so it is focusable and named. */
const code = (text, name) => `<pre data-part="code" tabindex="0" aria-label="${esc(name)}">${esc(text)}</pre>`;
const codes = (name, list) => `<section class="story" aria-label="${esc(name)}">${list.map((c) => code(c.markup, c.title)).join('')}</section>`;

/** Specimens of one example at each size, or each example at one size: `div.specimens > figure[data-part=specimen] > figcaption + div.scope`. Returns the html and the markup of each specimen as written. */
function specimens(list) {
  const out = [];
  const figures = list.map(({ markup, size, caption, suffix }) => { const m = suffixIds(markup, suffix); out.push(m); return `<figure data-part="specimen"><figcaption>${esc(caption)}</figcaption><div class="scope" style="font-size: ${size}px" data-specimen>${m}<!--/specimen--></div></figure>`; });
  return { html: `<div class="specimens">${figures.join('')}</div>`, markup: out };
}
const atSizes = (markup, prefix) => SIZES.map((size) => ({ markup, size, caption: `${size}px`, suffix: `${prefix}${size}` }));
const others = (examples) => examples.map((e, i) => ({ markup: e.markup, size: 14, caption: `${e.title}, 14px`, suffix: `e${i + 1}` }));
const notesPart = (notes) => (notes?.length ? part('notes', 'Notes', `<ul>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`) : '');

/** A row's preview (block-index, kit/blocks/index): a template of the entry's live specimen at 14px text, then the Preview button for touch. Its scope names data-specimen after data-preview, so specimensIn and the figure rule do not read it as a specimen. */
export const PREVIEW_SIZE = 14;
const previewHtml = (markup, suffix) => (markup == null ? '' : `<template data-part="preview"><div class="scope" data-specimen data-preview style="font-size: ${PREVIEW_SIZE}px">${suffixIds(markup, suffix)}</div></template><ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button>`);
/** The index of entries inside block-index, with its search: each row's first cell is its link, its summary and its preview. */
function indexHtml(entries, label, { search = 'Filter' } = {}) {
  const tb = { id: 'index', columns: COLUMNS.index, rows: entries.map((e) => [`${e.name} ${e.summary}`, e.kind, e.status, ...e.counts.map(String)]) };
  const cells = entries.map((e, i) => [
    `<td><a href="#${e.path}"><code>${esc(e.name)}</code></a> <span data-part="summary">${esc(e.summary)}</span>${previewHtml(e.preview, `p${i + 1}`)}</td>`,
    `<td><span class="tag">${esc(e.kind)}</span></td>`,
    `<td>${e.status ? `<span class="status" data-status="${esc(e.status)}">${esc(e.status)}</span>` : ''}</td>`,
  ]);
  return { table: tb, html: `<block-index><ui-input data-part="search" type="search" aria-label="${esc(search)}" placeholder="Filter by name or summary"></ui-input>${tableHtml(tb, label, cells, { part: true })}<div class="preview" data-part="preview" popover="manual"></div></block-index>` };
}

const page = (path, title, kind, id, body, tbs, spec) => ({ path, title: `${title} · Affine UI`, kind, id, tables: tbs, specimens: spec, html: `<article class="sheet" aria-labelledby="site-title">${body}</article>` });

export function sitePagesFrom({ catalog, components, recipes, blocks, shells, tokens, version }) {
  const values = tokenValues(tokens);
  const byTag = new Map(catalog.components.map((c) => [c.tag, c]));
  const routes = [];
  const entries = []; // the Home index: one row per page but Home and Components

  for (const m of components) {
    const c = byTag.get(m.tag);
    if (!c) throw new Error(`the catalog has no ${m.tag}`);
    const tbs = tables('component', c, { manifest: m });
    const [first, ...rest] = c.examples;
    const live = specimens(atSizes(first.markup, 's')), more = rest.length ? specimens(others(rest)) : null;
    const use = `<p>${esc(c.use)}</p>${(c.avoid ?? []).length ? `<ul>${c.avoid.map((a) => `<li>Not when ${esc(a.when)}: use <code>${esc(a.instead)}</code>. ${esc(a.why)}</li>`).join('')}</ul>` : ''}`;
    const body = head(`Component · ${(c.kinds ?? []).join(', ')}`, m.tag, c.summary) + part('use', 'Use', use) + part('specimens', 'Specimens', live.html) + (more ? part('examples', 'Examples', more.html) : '') + tbs.map((tb) => tablePart(tb)).join('');
    routes.push(page(`/components/${m.id}`, m.tag, 'component', m.id, body, tbs, [...live.markup, ...(more?.markup ?? [])]));
    entries.push({ name: m.tag, path: `/components/${m.id}`, summary: c.summary, kind: 'component', status: c.status ?? '', counts: [c.props.length, c.children.length, (m.properties ?? []).length], preview: first.markup });
  }
  for (const r of recipes) {
    const tbs = tables('recipe', r);
    const all = [{ title: 'Example', markup: r.example }, ...(r.examples ?? [])];
    // A recipe on a native dialog is shown as code: its example is written open, and an open dialog sits over the page.
    const asCode = r.element === 'dialog';
    const live = asCode ? null : specimens(atSizes(r.example, 's')), more = !asCode && all.length > 1 ? specimens(others(all.slice(1))) : null;
    const shown = asCode ? part('example', 'Example', codes(`${r.selector}, the example`, all.map((e) => ({ markup: e.markup, title: `${e.title}, markup` })))) : part('specimens', 'Specimens', live.html) + (more ? part('examples', 'Examples', more.html) : '');
    const body = head(`Recipe · ${r.element}`, r.selector, r.summary) + shown + tbs.map((tb) => tablePart(tb)).join('') + notesPart(r.notes);
    routes.push(page(`/recipes/${r.id}`, r.selector, 'recipe', r.id, body, tbs, asCode ? [] : [...live.markup, ...(more?.markup ?? [])]));
    entries.push({ name: r.selector, path: `/recipes/${r.id}`, summary: r.summary, kind: 'recipe', status: '', counts: [0, r.children.length, r.properties.length], preview: asCode ? null : r.example });
  }
  for (const [kind, list, folder] of [['block', blocks, 'blocks'], ['shell', shells, 'shells']]) {
    for (const b of list) {
      const tbs = tables(kind, b);
      // A block is shown as code: block-jig holds one per page and looks its parts up by id in the document.
      const live = kind === 'shell' ? specimens(atSizes(b.example, 's')) : null;
      const shown = live ? part('specimens', 'Specimens', live.html) : part('example', 'Example', codes(`${b.tag}, the example`, [{ markup: b.example, title: 'Example, markup' }]));
      const body = head(`${kind === 'block' ? 'Block' : 'Shell'}${b.level ? ` · ${b.level}` : ''}`, b.tag, b.summary) + shown + tbs.map((tb) => tablePart(tb)).join('') + notesPart(b.notes);
      routes.push(page(`/${folder}/${b.id}`, b.tag, kind, b.id, body, tbs, live ? live.markup : []));
      entries.push({ name: b.tag, path: `/${folder}/${b.id}`, summary: b.summary, kind, status: b.status ?? '', counts: [b.props.length, b.regions.length, b.properties.length], preview: live ? b.example : null });
    }
  }
  for (const g of tokens) {
    const tbs = tables('tokens', g, { values });
    const body = head('Token group', g.title, g.summary) + tbs.map((tb) => tablePart(tb)).join('');
    routes.push(page(`/tokens/${g.id}`, g.title, 'tokens', g.id, body, tbs, []));
    entries.push({ name: g.title, path: `/tokens/${g.id}`, summary: g.summary, kind: 'token group', status: '', counts: [g.constants.length, 0, g.derived.length] });
  }

  // Home: the index of everything, sorted by name, then the story of the control group.
  entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const index = indexHtml(entries, 'site-index');
  const control = tokens.find((g) => g.id === 'control');
  const height = control?.derived.find((d) => d.name === '--control-height');
  const button = byTag.get('ui-button');
  let story = '', storySpecimens = [];
  if (control && height && button) {
    const fig = specimens(atSizes(button.examples[0].markup, 'h'));
    storySpecimens = fig.markup;
    const letter = /^(\w+) =/.exec(height.note ?? '')?.[1] ?? 'H';
    story = part('story', 'Story', `<section class="story" aria-label="${esc(control.title)}"><p data-part="lede">${esc(control.summary)}</p>${fig.html}<p data-part="figure">ui-button at ${SIZES.join(', ')}px text: one control height each</p><p data-part="formula">${esc(`${letter} = ${printLine(height.line)}`)}</p>${code(`${height.name}: ${height.formula};`, `${height.name}, the formula`)}</section>`);
  }
  const homeBody = head(`Affine UI ${version}`, 'Everything', 'Every component, recipe, block, shell and token group, each a page generated from its manifest.') + part('index', TITLES.index, index.html, { count: index.table.rows.length, wide: true }) + story;
  routes.unshift(page('/', 'Home', 'home', '', homeBody, [index.table], storySpecimens));

  // The components, as an index of their own inside block-index (it wires a table only), in registry order.
  const grid = indexHtml(entries.filter((e) => e.kind === 'component').sort((a, b) => components.findIndex((m) => m.tag === a.name) - components.findIndex((m) => m.tag === b.name)), 'site-grid');
  routes.splice(1, 0, page('/components', 'Components', 'grid', '', head(`Affine UI ${version}`, 'Components', `The ${components.length} components of the kit.`) + part('grid', 'All', grid.html, { count: components.length, wide: true }), [grid.table], []));
  return { routes };
}

/** Every page as a template, for site/index.html's PAGES mark. A route's template ends with a comment of its own, so a reader can cut the file per route without parsing it. */
export const templatesHtml = ({ routes }) => routes.map((r) => `<template data-route="${esc(r.path)}" data-title="${esc(r.title)}">${r.html}</template><!--/route-->`).join('\n');
