// The site's check lines (site/CLAUDE.md), called from check.mjs: `siteStatic` in the static sections, `siteBrowser` once per engine inside its own bound.
// The static lines read site/dist/site.html as built and hold it to the manifests by a second derivation written here, not by site/pages.mjs, so a fault in the generator cannot pass for its own expectation.
// Held to the manifests: each route and its tables; per page the title, the kicker, the h1, the summary, a component's Use part, a recipe's, block's and shell's Notes, which example each specimen shows at which size, the grid's cells, the Home index's links, and every `#/` link. What no line derives (the markup around those, `site.css`, the order of the parts) rests on "is current" alone.
// `siteProblems` is the rule set: check runs it on the real site and on fixtures (a missing route, a dropped row, a swapped cell, a stale cell, a duplicate id, an invalid example, and seven faults of the generator's own), each of which must fail with its own problem. `assetProblems` holds that every registered stylesheet and define file is in the file.
import { read, siteData, sitePages, siteHtml, siteAssets, catalogFrom, elements, recipeItems } from './lib.mjs';
import { parse, validate } from './validate.mjs';

const kebab = (name) => name.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase());
const minus = (s) => String(s ?? '').replace(/ - /g, ' − ');
const squash = (s) => s.replace(/\s+/g, ' ').trim();

/** Each table's columns, written out here so a change in site/pages.mjs's COLUMNS is a change of the contract the recipe lanes read (docs/loops/pages/plan.md, L2). */
export const HEADS = {
  settings: ['Attribute', 'Type', 'Default', 'Role', 'Note'], parts: ['Part', 'By', 'Accepts', 'Count', 'Order', 'What'], events: ['Name', 'When', 'Detail'], states: ['Name', 'Means', 'Reach'],
  a11y: ['Role', 'Name', 'Keys'], properties: ['Name', 'Default', 'Note'], rules: ['Id', 'Text'], exports: ['Name', 'Signature', 'What'], regions: ['Part', 'Required', 'What'], uses: ['Components', 'Recipes'],
  constants: ['Name', 'Default', 'Note'], derived: ['Name', 'Formula', 'Line', '10', '14', '22'], index: ['Name', 'Kind', 'Status', 'Settings', 'Parts', 'Properties'],
};

/** The routes and tables the manifests call for, derived here a second time: `{ path: { tables: { id: rows } } }`. Figures (the derived 10, 14 and 22) are left out: the browser line probes them against the live tokens. */
export function expected({ catalog, components, recipes, blocks, shells, tokens, version }) {
  const out = {};
  const keep = (o) => Object.fromEntries(Object.entries(o).filter(([, rows]) => rows.length));
  const settings = (props) => props.map((p) => {
    let note = p.note ?? '';
    if (p.type === 'enum') note += ` Values: ${p.values.map((v) => (p.valueNotes && p.valueNotes[v] ? `${v} (${p.valueNotes[v]})` : v)).join('; ')}.`;
    const role = p.required ? (p.role ? `${p.role}, required` : 'required') : (p.role ?? '');
    return [p.attribute === false ? `${p.name} (property only)` : (p.attribute ? p.attribute : kebab(p.name)), p.type, `${p.default ?? ''}`, role, note.trim()];
  });
  const parts = (children) => children.map((c) => [c.part === '' ? '(unmarked)' : c.part, c.by, !c.accepts ? 'anything' : c.accepts.length ? c.accepts.join(', ') : 'nothing', c.count || '', c.order || '', c.what]);
  const events = (list) => list.map((e) => [e.name, e.value ? `${e.when} Value: ${e.value}.` : e.when, e.detail || '']);
  const states = (list) => list.map((s) => (typeof s === 'string' ? [s, '', ''] : [s.name, s.means, s.reach]));
  const a11y = (a) => (a ? [[a.role === null || a.role === undefined ? 'none' : a.role, a.name, a.keys.join('; ')]] : []);
  const props = (list) => (list || []).map((p) => [p.name, p.default, p.note || '']);
  const rules = (list) => (list || []).map((r, i) => (typeof r === 'string' ? [`${i + 1}`, r] : [r.id, r.text]));
  const index = [];
  const SIZES = [10, 14, 22];
  const atSizes = (markup) => SIZES.map((size) => ({ size, markup }));
  const others = (list) => list.map((e) => ({ size: 14, markup: e.markup }));
  const info = (title, kicker, name, summary, extra = {}) => ({ title: `${title} · Affine UI`, kicker, name, summary, specimens: [], ...extra });
  for (const m of components) {
    const c = catalog.components.find((x) => x.tag === m.tag);
    const page = info(m.tag, `Component · ${(c.kinds ?? []).join(', ')}`, m.tag, c.summary, { use: { text: c.use, avoid: (c.avoid ?? []).map((a) => `Not when ${a.when}: use ${a.instead}. ${a.why}`) }, specimens: [...atSizes(c.examples[0].markup), ...others(c.examples.slice(1))] });
    out[`/components/${m.id}`] = { page, tables: keep({ settings: settings(c.props), parts: parts(c.children), events: events(c.events), states: states(c.states), a11y: a11y(c.a11y), properties: props(m.properties), rules: rules(c.rules) }) };
    index.push([m.tag, c.summary, 'component', c.status || '', c.props.length, c.children.length, (m.properties || []).length, `/components/${m.id}`]);
  }
  for (const r of recipes) {
    const shown = r.element === 'dialog' ? [] : [...atSizes(r.example), ...others(r.examples ?? [])];
    const page = info(r.selector, `Recipe · ${r.element}`, r.selector, r.summary, { notes: r.notes ?? [], specimens: shown });
    out[`/recipes/${r.id}`] = { page, tables: keep({ parts: parts(r.children), exports: (r.exports || []).map((e) => [e.name, e.signature, e.what || '']), a11y: a11y(r.a11y), properties: props(r.properties) }) };
    index.push([r.selector, r.summary, 'recipe', '', 0, r.children.length, r.properties.length, `/recipes/${r.id}`]);
  }
  for (const [kind, folder, list] of [['block', 'blocks', blocks], ['shell', 'shells', shells]]) for (const b of list) {
    const page = info(b.tag, `${kind === 'block' ? 'Block' : 'Shell'}${b.level ? ` · ${b.level}` : ''}`, b.tag, b.summary, { notes: b.notes ?? [], specimens: kind === 'shell' ? atSizes(b.example) : [] });
    out[`/${folder}/${b.id}`] = { page, tables: keep({ settings: settings(b.props), regions: b.regions.map((r) => [r.part, r.required ? 'yes' : 'no', r.what]), uses: [[b.uses.components.join(', '), b.uses.recipes.join(', ')]], events: events(b.events), states: states(b.states), a11y: a11y(b.a11y), properties: props(b.properties), rules: rules(b.rules) }) };
    index.push([b.tag, b.summary, kind, b.status || '', b.props.length, b.regions.length, b.properties.length, `/${folder}/${b.id}`]);
  }
  for (const g of tokens) {
    out[`/tokens/${g.id}`] = { page: info(g.title, 'Token group', g.title, g.summary), tables: keep({ constants: g.constants.map((c) => [c.name, c.default, c.note || '']), derived: g.derived.map((d) => [d.name, d.formula, minus(d.line)]), rules: rules(g.rules) }) };
    index.push([g.title, g.summary, 'token group', '', g.constants.length, 0, g.derived.length, `/tokens/${g.id}`]);
  }
  index.sort((a, b) => a[0].localeCompare(b[0], 'en'));
  const height = tokens.find((g) => g.id === 'control')?.derived.find((d) => d.name === '--control-height');
  const button = catalog.components.find((c) => c.tag === 'ui-button');
  out['/'] = { page: info('Home', `Affine UI ${version}`, 'Everything', 'Every component, recipe, block, shell and token group, each a page generated from its manifest.', { specimens: height && button ? atSizes(button.examples[0].markup) : [], links: index.map((r) => [r[0], r[7]]) }), tables: { index: index.map(([n, s, ...rest]) => [`${n} ${s}`, ...rest.slice(0, 5).map(String)]) } };
  out['/components'] = { page: info('Components', `Affine UI ${version}`, 'Components', `The ${components.length} components of the kit.`, { grid: components.map((m) => [m.tag, catalog.components.find((x) => x.tag === m.tag).summary]) }), tables: {} };
  return out;
}

// ---- reading the built file ----
/** Each route's template, cut by the comment that ends it: `[{ path, title, html }]`. */
export const routesOf = (html) => [...html.matchAll(/<template data-route="([^"]*)" data-title="([^"]*)">([\s\S]*?)<\/template><!--\/route-->/g)].map((m) => ({ path: m[1], title: m[2], html: m[3] }));
const elementsIn = (nodes, out = []) => { for (const n of nodes) if (n.type === 'element') { out.push(n); elementsIn(n.children, out); } return out; };
const attr = (n, name) => n.attrs.find((a) => a.name === name)?.value;
const textOf = (n) => (n.type === 'text' ? n.text : n.type === 'element' ? n.children.map(textOf).join('') : '');
/** The tables of a route's markup: `{ id: { columns, rows } }`, each cell its text with white space collapsed. */
export function tablesIn(html) {
  const out = {};
  for (const t of elementsIn(parse(html).nodes).filter((n) => n.tag === 'table' && attr(n, 'data-table'))) {
    const rowsOf = (section) => elementsIn(t.children).filter((n) => n.tag === section).flatMap((s) => elementsIn(s.children).filter((n) => n.tag === 'tr')).map((tr) => tr.children.filter((c) => c.type === 'element' && (c.tag === 'td' || c.tag === 'th')).map((c) => squash(textOf(c))));
    out[attr(t, 'data-table')] = { columns: rowsOf('thead')[0] ?? [], rows: rowsOf('tbody') };
  }
  return out;
}
/** A route's specimens as written in the file: the markup inside each `div.scope[data-specimen]`, up to its end mark (an example may hold a figure of its own). */
export const specimensIn = (html) => [...html.matchAll(/<div class="scope" style="font-size: [\d.]+px" data-specimen>([\s\S]*?)<!--\/specimen--><\/div><\/figure>/g)].map((m) => m[1]);

const unesc = (s) => s.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const SUFFIX = /-(?:[sh](?:10|14|22)|e\d+)(?=["\s])/g;
/** The parts of one page held to the manifest by a derivation of its own: title, head, Use, Notes, specimens, grid and links. */
function pageProblems(r, w, out, routePaths) {
  const nodes = parse(r.html).nodes;
  const els = elementsIn(nodes);
  const say = (m) => out.push(`${r.path}: ${m}`);
  if (unesc(r.title) !== w.title) say(`title "${r.title}", expected "${w.title}"`);
  const head = els.find((n) => n.tag === 'header' && attr(n, 'data-part') === 'head');
  const inHead = head ? elementsIn(head.children) : [];
  const text = (n) => (n ? squash(textOf(n)) : null);
  const kicker = inHead.find((n) => n.tag === 'p' && n.attrs.every((a) => a.name !== 'data-part')), h1 = inHead.find((n) => n.tag === 'h1'), summary = inHead.find((n) => n.tag === 'p' && attr(n, 'data-part') === 'summary');
  if (text(kicker) !== squash(w.kicker)) say(`kicker "${text(kicker)}", expected "${w.kicker}"`);
  if (text(h1) !== squash(w.name)) say(`h1 "${text(h1)}", expected "${w.name}"`);
  if (text(summary) !== squash(w.summary)) say(`head summary "${(text(summary) ?? '').slice(0, 80)}", expected "${squash(w.summary).slice(0, 80)}"`);
  const partOf = (id) => els.find((n) => n.tag === 'section' && attr(n, 'data-part') === 'part' && attr(n, 'aria-labelledby') === `site-${id}`);
  const use = partOf('use');
  if (w.use) {
    if (!use) say('no Use part');
    else {
      const body = elementsIn(use.children);
      const lead = text(body.find((n) => n.tag === 'p')), avoid = body.filter((n) => n.tag === 'li').map(text);
      if (lead !== squash(w.use.text)) say(`Use text "${(lead ?? '').slice(0, 80)}", expected "${squash(w.use.text).slice(0, 80)}"`);
      if (JSON.stringify(avoid) !== JSON.stringify(w.use.avoid.map(squash))) say(`Use list ${JSON.stringify(avoid).slice(0, 120)}, expected ${JSON.stringify(w.use.avoid.map(squash)).slice(0, 120)}`);
    }
  } else if (use) say('a Use part no manifest calls for');
  const notes = partOf('notes');
  if (w.notes?.length) {
    const got = notes ? elementsIn(notes.children).filter((n) => n.tag === 'li').map(text) : null;
    if (!got) say('no Notes part');
    else if (JSON.stringify(got) !== JSON.stringify(w.notes.map(squash))) say(`notes ${JSON.stringify(got).slice(0, 120)}, expected ${JSON.stringify(w.notes.map(squash)).slice(0, 120)}`);
  } else if (notes) say('a Notes part no manifest calls for');
  const figures = [...r.html.matchAll(/<div class="scope" style="font-size: ([\d.]+)px" data-specimen>([\s\S]*?)<!--\/specimen--><\/div><\/figure>/g)].map((m) => ({ size: Number(m[1]), markup: m[2].replace(SUFFIX, '') }));
  if (figures.length !== w.specimens.length) say(`${figures.length} specimens, expected ${w.specimens.length}`);
  w.specimens.forEach((s, i) => { const g = figures[i]; if (g && (g.size !== s.size || g.markup !== s.markup)) say(`specimen ${i + 1} shows ${g.markup.slice(0, 70)} at ${g.size}px, expected ${s.markup.slice(0, 70)} at ${s.size}px`); });
  if (w.grid) {
    const cells = els.filter((n) => n.tag === 'li' && elementsIn(n.children).some((c) => c.tag === 'code')).map((li) => [text(elementsIn(li.children).find((c) => c.tag === 'code')), text(elementsIn(li.children).find((c) => attr(c, 'data-part') === 'summary'))]);
    if (JSON.stringify(cells) !== JSON.stringify(w.grid.map((c) => c.map(squash)))) say(`grid cells ${JSON.stringify(cells).slice(0, 120)}, expected ${JSON.stringify(w.grid).slice(0, 120)}`);
  }
  if (w.links) {
    const rows = els.filter((n) => n.tag === 'tr').map((tr) => elementsIn(tr.children).find((c) => c.tag === 'a')).filter(Boolean).map((a) => [text(a), attr(a, 'href')]);
    if (JSON.stringify(rows) !== JSON.stringify(w.links.map(([n, p]) => [n, `#${p}`]))) say(`index links ${JSON.stringify(rows).slice(0, 140)}, expected ${JSON.stringify(w.links.map(([n, p]) => [n, `#${p}`])).slice(0, 140)}`);
  }
  for (const m of r.html.matchAll(/href="(#\/[^"]*)"/g)) if (!routePaths.includes(m[1].slice(1))) say(`a link to ${m[1]}, which no page answers`);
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
    pageProblems(r, w.page, problems.parts, Object.keys(want));
    const got = tablesIn(r.html);
    for (const id of Object.keys(got)) if (!(id in w.tables)) problems.tables.push(`${r.path}: a ${id} table no manifest calls for`);
    for (const [id, rows] of Object.entries(w.tables)) {
      const g = got[id];
      if (!g) { problems.tables.push(`${r.path}: no ${id} table (${rows.length} rows expected)`); continue; }
      if (JSON.stringify(g.columns) !== JSON.stringify(HEADS[id])) problems.tables.push(`${r.path} ${id}: columns ${g.columns.join(', ')}, expected ${HEADS[id]?.join(', ')}`);
      if (g.rows.length !== rows.length) problems.tables.push(`${r.path} ${id}: ${g.rows.length} rows, expected ${rows.length}`);
      g.rows.forEach((cells, i) => { if (cells.length !== g.columns.length) problems.tables.push(`${r.path} ${id} row ${i + 1}: ${cells.length} cells under ${g.columns.length} columns`); });
      // a geometry group prints every derived figure; the browser line holds each to its token, so a blank one must not pass for unchecked
      if (id === 'derived' && !['/tokens/color', '/tokens/motion'].includes(r.path)) g.rows.forEach((cells) => { if (cells.slice(3).some((c) => c === '')) problems.tables.push(`${r.path} derived ${cells[0]}: a figure is blank (${cells.slice(3).join(' / ')}): tokenValues in site/pages.mjs cannot read its formula`); });
      rows.forEach((row, i) => {
        const cells = (g.rows[i] ?? []).slice(0, row.length);
        if (JSON.stringify(cells) !== JSON.stringify(row.map((c) => squash(String(c))))) problems.tables.push(`${r.path} ${id} row ${i + 1}: ${JSON.stringify(cells).slice(0, 160)}, expected ${JSON.stringify(row).slice(0, 160)}`);
      });
    }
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

/** The static lines: the file is current, and the rules hold on it and bite on each fixture. */
export async function siteStatic({ check }) {
  let data, built, fresh;
  try { data = await siteData(); fresh = await siteHtml(); } catch (error) { check(false, 'site/dist/site.html builds', error.message); return; }
  built = await read('site/dist/site.html').catch(() => '');
  check(built === fresh, 'site/dist/site.html is current', 'run `npm run build`');
  const p = siteProblems(built, data);
  const items = [];
  for (const e of await elements()) items.push({ name: e.key, tag: e.tag, css: await Promise.all(e.css.map(async (f) => (await read(f)).trimEnd())) });
  for (const r of await recipeItems()) items.push({ name: r.key, css: await Promise.all(r.css.map(async (f) => (await read(f)).trimEnd())) });
  const assets = assetProblems(built, items);
  check(!p.routes.length, `site: every registry entry has a page (${routesOf(built).length} pages)`, `${p.routes.join('; ')}: the generator is site/pages.mjs; a registry entry it skips has no page. Run \`npm run build\``);
  check(!p.tables.length, "site: each page's tables equal their manifests", `${p.tables.slice(0, 6).join('; ')}${p.tables.length > 6 ? `; and ${p.tables.length - 6} more` : ''}. The rows come from the manifests (kit/catalog.json for components); look at tables() in site/pages.mjs, then run \`npm run build\``);
  check(!p.parts.length, "site: each page's title, kicker, h1, summary, Use, Notes, specimens, grid and links equal their manifests, and every # link names a page", `${p.parts.slice(0, 6).join('; ')}${p.parts.length > 6 ? `; and ${p.parts.length - 6} more` : ''}. Look at the page's own function in site/pages.mjs (sitePagesFrom), then run \`npm run build\``);
  check(!assets.length, `site: every registered stylesheet and define file is in the file (${items.length} items)`, `${assets.slice(0, 6).join('; ')}. siteAssets in scripts/lib.mjs builds them from the registries; run \`npm run build\``);
  check(!p.specimens.length, 'site: every specimen passes validate and no id repeats on a page', `${p.specimens.slice(0, 6).join('; ')}: a specimen is a manifest example with its ids suffixed (suffixIds in site/pages.mjs); fix the example in its manifest, or the suffix`);

  // The fixtures: each fault must give its own problem, and the real site none (above).
  const faults = [];
  const button = routesOf(built).find((r) => r.path === '/components/button');
  if (!button) { check(false, 'site: the page rules catch each fault in their fixtures', 'the real site has no /components/button page to break: run `npm run build`'); return; }
  const swapIn = (path, edit) => built.replace(routesOf(built).find((r) => r.path === path).html, (h) => edit(h));
  const stale = structuredClone(data);
  stale.catalog.components.find((c) => c.tag === 'ui-button').props.find((x) => x.name === 'variant').default = 'quiet';
  const notesRecipe = data.recipes.find((r) => r.notes?.length && r.element !== 'dialog')?.id;
  const cut = (id) => new RegExp(`<section data-part="part" aria-labelledby="site-${id}">[\\s\\S]*?</section>`);
  const cases = [
    ['a missing route', built.replace(/<template data-route="\/components\/button"[\s\S]*?<\/template><!--\/route-->/, ''), data, 'routes', 'no page for /components/button'],
    ['a dropped row', swapIn('/components/button', (h) => h.replace(/(data-table="settings"[\s\S]*?<tbody>)<tr>[\s\S]*?<\/tr>/, '$1')), data, 'tables', '/components/button settings: '],
    ['a swapped cell', swapIn('/components/button', (h) => h.replace(/(data-table="settings"[\s\S]*?<tbody><tr>)(<td>[^<]*<\/td>)(<td>[^<]*<\/td>)/, '$1$3$2')), data, 'tables', '/components/button settings row 1'],
    ['a stale cell', built, stale, 'tables', '/components/button settings row'],
    ['a duplicate id', swapIn('/components/button', (h) => h.replace('<div data-part="body">', '<div data-part="body"><span id="site-title"></span>')), data, 'specimens', 'the id site-title is held 2 times'],
    ['an invalid example', swapIn('/components/button', (h) => h.replace(/(data-specimen>)/, '$1<ui-button variant="huge">x</ui-button>')), data, 'specimens', 'enum-value'],
    ['the head summary replaced by the use text', swapIn('/components/button', (h) => h.replace(/(<p data-part="summary">)[^<]*/, '$1Use it for an action.')), data, 'parts', '/components/button: head summary'],
    ['the Use part dropped', swapIn('/components/button', (h) => h.replace(cut('use'), '')), data, 'parts', '/components/button: no Use part'],
    ['a specimen showing another example', swapIn('/components/button', (h) => h.replace(/(data-specimen>)[\s\S]*?(<!--\/specimen--><\/div><\/figure>)/, '$1<ui-badge>x</ui-badge>$2')), data, 'parts', '/components/button: specimen 1 shows'],
    ['an index link to #/nowhere', built.replace('href="#/components/button"', 'href="#/nowhere/button"'), data, 'parts', 'a link to #/nowhere/button'],
    ['the kicker without its kinds', swapIn('/components/button', (h) => h.replace(/(<header data-part="head"><p[^>]*>)[^<]*/, '$1Component')), data, 'parts', '/components/button: kicker'],
    ['a recipe without its notes', notesRecipe ? swapIn(`/recipes/${notesRecipe}`, (h) => h.replace(cut('notes'), '')) : built, data, 'parts', `/recipes/${notesRecipe}: no Notes part`],
    ['every title X', built.replace(/data-title="[^"]*"/g, 'data-title="X"').replace(/(<h1[^>]*>)[^<]*/g, '$1X'), data, 'parts', '/components/button: title "X"'],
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
  check(!faults.length, 'site: the page rules catch each fault in their fixtures (a missing route, a dropped row, a swapped cell, a stale cell, a duplicate id, an invalid example, the head summary replaced by use, the Use part dropped, another example in a specimen, an index link to #/nowhere, the kicker without its kinds, a recipe without its notes, every title X; a missing stylesheet and a missing define file), and suffixIds suffixes every id and reference', faults.join('; '));
}

// ---- the browser lines ----
/** The heavy fixture: the repo's site with 30 more components, clones of ui-select (so its size is the registry's plus 30), one of them with 40 settings rows, a 60-word summary, 26 properties and a very long default. */
export async function heavySite() {
  const data = await siteData();
  const select = data.components.find((m) => m.id === 'select');
  const clones = Array.from({ length: 30 }, (_, i) => ({ ...structuredClone(select), id: `select-${i + 1}`, tag: `ui-select-${i + 1}` })); // a tag of its own: pages look a component's catalog entry up by tag
  const heavy = clones[0];
  heavy.summary = Array.from({ length: 60 }, (_, i) => ['choose', 'one', 'value', 'from', 'a', 'list', 'of', 'options'][i % 8]).join(' ') + '.';
  heavy.props = [...select.props, ...Array.from({ length: Math.max(0, 40 - select.props.length) }, (_, i) => ({ name: `setting${i + 1}`, type: 'string', default: i === 0 ? 'calc(' + 'var(--control-height)+'.repeat(16) + '0px)' : '', role: 'config', note: 'A fixture setting.' }))];
  heavy.properties = Array.from({ length: 26 }, (_, i) => ({ name: `--select-fixture-property-${i + 1}`, default: `var(--control-height, 2.375em)`, note: 'A fixture property.' }));
  const comps = [...data.components, ...clones];
  const { KINDS } = await import('../kit/manifest.ts');
  const catalog = catalogFrom({ components: comps, choices: data.catalog.choices, kinds: KINDS, version: data.version, css: () => '' });
  const { sitePagesFrom } = await import('../site/pages.mjs');
  const pages = sitePagesFrom({ ...data, components: comps, catalog });
  return { html: await siteHtml({ pages, assets: await siteAssets() }), pages, heavy: `/components/${heavy.id}`, counts: { components: comps.length, settings: heavy.props.length, words: heavy.summary.split(' ').length, properties: heavy.properties.length } };
}

/** Walks every route of the open site page, in the page: per route its title, undefined tags, h1 focus, tables and (for a geometry token group) a probe of each derived token at 10, 14 and 22. */
const walk = (opts) => async ({ paths, probe, size }) => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  if (size) document.documentElement.style.fontSize = `${size}px`;
  const out = [];
  for (const path of paths) {
    location.hash = `#${path}`;
    await frame();
    const main = document.getElementById('page');
    await Promise.all([...main.querySelectorAll('*')].map((e) => e.settled));
    await frame();
    const tpl = [...document.querySelectorAll('template[data-route]')].find((t) => t.dataset.route === path);
    const r = { path, ok: !!tpl, rendered: !!main.querySelector('article.sheet h1'), title: document.title === tpl?.dataset.title, focused: document.activeElement === main.querySelector('h1'), undefinedTags: [...new Set([...main.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t) && !customElements.get(t)))] };
    r.tables = Object.fromEntries([...main.querySelectorAll('table[data-table]')].map((t) => [t.dataset.table, { columns: [...t.querySelectorAll('thead th')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()), rows: [...t.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent.replace(/\s+/g, ' ').trim())) }]));
    const html = document.documentElement;
    r.width = html.scrollWidth; r.client = html.clientWidth;
    // what sticks out: elements past the edge with no ancestor that clips them (text that overflows its box shows as its box, so look inside the first one named)
    const clipped = (e) => { for (let a = e.parentElement; a && a !== main; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') return true; return false; };
    if (r.width > r.client) r.wide = [...main.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > r.client + 0.5 && !clipped(e)).slice(0, 3).map((e) => `${e.localName}${e.className ? '.' + String(e.className).split(' ')[0] : ''}${e.dataset.part ? `[data-part=${e.dataset.part}]` : ''} to ${Math.round(e.getBoundingClientRect().right)}`);
    if (probe && path.startsWith('/tokens/') && r.tables.derived) {
      r.probes = [];
      for (const [i, F] of [10, 14, 22].entries()) {
        const scope = Object.assign(document.createElement('div'), { className: 'scope' });
        scope.style.fontSize = `${F}px`;
        const el = document.createElement('div');
        scope.append(el); document.body.append(scope);
        for (const row of r.tables.derived.rows) {
          const fig = row[3 + i];
          if (fig === '') continue;
          const read = (v) => { el.style.marginLeft = v; return parseFloat(getComputedStyle(el).marginLeft); };
          const a = read(`var(${row[0]})`), b = read(`calc(var(${row[0]}) * 1px)`);
          const v = a !== 0 ? a : b;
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

export async function siteBrowser({ context, base, name, check }) {
  const { routes } = await sitePages();
  const paths = routes.map((r) => r.path);
  // a page may ask for its own document and the answered icon and font hosts, nothing else: a link into site/ is a request the single file must not make
  const allowedFor = (own) => (u) => u.split('#')[0] === own || /^https:\/\/cdn\.jsdelivr\.net\//.test(u) || /^https?:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u) || u.startsWith('data:');
  const open = async (url) => {
    const page = await context.newPage();
    const errors = [], requests = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    const allowed = allowedFor(url.split('#')[0]);
    page.on('request', (r) => { if (!allowed(r.url())) requests.push(r.url()); });
    await page.goto(url);
    await page.waitForFunction(() => customElements.get('shell-app'), null, { timeout: 15000 }).catch(() => {});
    return { page, errors, requests };
  };

  // 1. every page loads clean
  const site = await open(`${base}/site/dist/site.html`);
  const walked = await site.page.evaluate(walk(), { paths, probe: true });
  const loadBad = [...walked.flatMap((r) => [!r.ok && `${r.path}: no template`, !r.rendered && `${r.path}: nothing rendered in main#page`, !r.title && `${r.path}: the title is not the template's`, !r.focused && r.path !== '/' && `${r.path}: the h1 is not focused after the navigation`, r.undefinedTags.length && `${r.path}: not defined: ${r.undefinedTags.join(', ')}`].filter(Boolean)), ...site.errors.map((e) => `error: ${e}`), ...site.requests.map((u) => `requested ${u}`)];
  check(!loadBad.length, `${name}: site loads every page clean, every tag defined (${walked.length} pages; no request but icons and fonts, both answered)`, `${loadBad.slice(0, 8).join(' | ')}. The router is site/site.js; a tag's define file comes into the bundle from its registry (siteAssets in scripts/lib.mjs)`);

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
  check(!hashBad.length, `${name}: the site loaded at a hash that is not a route (#p2, #/nowhere) shows Home`, `${hashBad.join(' | ')}. The router is site/site.js: its first call shows Home for any hash`);

  // 2. the tables as rendered are the model, and each printed figure is its token
  const tableBad = [];
  for (const r of walked) {
    const model = routes.find((x) => x.path === r.path);
    const want = Object.fromEntries(model.tables.filter((t) => t.rows.length).map((t) => [t.id, { columns: t.columns, rows: t.rows.map((row) => row.map((c) => String(c).replace(/\s+/g, ' ').trim())) }]));
    if (JSON.stringify(want) !== JSON.stringify(r.tables)) {
      const ids = [...new Set([...Object.keys(want), ...Object.keys(r.tables)])].filter((id) => JSON.stringify(want[id]) !== JSON.stringify(r.tables[id]));
      tableBad.push(`${r.path}: ${ids.map((id) => `${id} ${r.tables[id] ? `${r.tables[id].rows.length} rows` : 'missing'}, model ${want[id] ? `${want[id].rows.length} rows` : 'none'}`).join(', ')}`);
    }
    tableBad.push(...(r.probes ?? []).map((p) => `${r.path}: ${p}`));
  }
  check(!tableBad.length, `${name}: site tables render as their model, and each derived figure is its token in a .scope at 10, 14 and 22`, `${tableBad.slice(0, 6).join(' | ')}. A figure is computed by tokenValues in site/pages.mjs from the formulas; a table that renders otherwise than the model was changed after the build or by a script`);

  // 3. at 380px nothing scrolls sideways, at 14 and 22px text
  await site.page.setViewportSize({ width: 380, height: 800 });
  const narrowBad = [];
  for (const size of [14, 22]) for (const r of await site.page.evaluate(walk(), { paths, size })) if (!r.rendered) narrowBad.push(`${r.path} at ${size}px: nothing rendered`); else if (r.width > r.client) narrowBad.push(`${r.path} at ${size}px: ${r.width}px wide in ${r.client}${r.wide?.length ? ` (${r.wide.join(', ')})` : ''}`);
  check(!narrowBad.length, `${name}: no site page scrolls sideways at 380px at 14 and 22px text`, `${narrowBad.slice(0, 6).join(' | ')}. Whatever is wider than the page belongs in a sheet part's body, which scrolls inside itself (kit/recipes/sheet)`);
  await site.page.close();

  // 4. the heavy fixture, served from memory
  const heavy = await heavySite();
  await context.route(`${base}/site/heavy.html`, (r) => r.fulfill({ contentType: 'text/html', body: heavy.html }));
  const h = await open(`${base}/site/heavy.html`);
  await h.page.setViewportSize({ width: 380, height: 800 });
  const heavyBad = [];
  for (const r of await h.page.evaluate(walk(), { paths: heavy.pages.routes.map((x) => x.path), size: 22 })) if (!r.rendered) heavyBad.push(`${r.path}: nothing rendered`); else if (r.width > r.client) heavyBad.push(`${r.path}: ${r.width}px wide in ${r.client}${r.wide?.length ? ` (${r.wide.join(', ')})` : ''}`);
  // the load is on the page, not only in the data: count it in the DOM
  const counted = await h.page.evaluate(async (path) => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    location.hash = '#/components'; await frame();
    const li = document.querySelectorAll('#page ul.grid > li').length;
    location.hash = `#${path}`; await frame();
    const rows = (id) => document.querySelectorAll(`#page table[data-table="${id}"] tbody tr`).length;
    return { components: li, settings: rows('settings'), properties: rows('properties'), words: document.querySelector('#page [data-part="head"] [data-part="summary"]')?.textContent.trim().split(/\s+/).length ?? 0 };
  }, heavy.heavy);
  if (JSON.stringify(counted) !== JSON.stringify({ components: heavy.counts.components, settings: heavy.counts.settings, properties: heavy.counts.properties, words: heavy.counts.words })) heavyBad.push(`the heavy page holds ${JSON.stringify(counted)}, expected ${heavy.counts.components} grid cells, ${heavy.counts.settings} settings rows, ${heavy.counts.properties} property rows and a ${heavy.counts.words}-word summary`);
  heavyBad.push(...h.errors.map((e) => `error: ${e}`));
  check(!heavyBad.length, `${name}: the heavy fixture site does not scroll sideways at 380px at 22px text (${heavy.counts.components} components, ${heavy.counts.settings} settings rows, a ${heavy.counts.words}-word summary, ${heavy.counts.properties} properties, a very long default)`, `${heavyBad.slice(0, 6).join(' | ')}. heavySite() in scripts/site-check.mjs builds it`);
  await h.page.close();
  await context.unroute(`${base}/site/heavy.html`);
}
