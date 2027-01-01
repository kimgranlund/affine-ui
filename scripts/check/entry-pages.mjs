// check.mjs's section "entry pages": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { pruneEntryPages } from '../build/entry-pages.mjs';
import { at, read } from '../fs.mjs';
import { PUBLIC } from '../public-pages.mjs';
import { validate } from '../validate.mjs';
import { section, check } from './shared.mjs';
import { entryMarkdown } from '../../site/markdown.mjs';
import { PICKERS } from '../../site/pickers.mjs';
import { elementsMade } from './schema-rules.mjs';
import { publicPages } from '../public-pages.mjs';
import { SHARED } from '../build/entry-pages.mjs';
import { routesOf } from '../site-check.mjs';
import { entryHtmlProblems } from './entry-html-rules.mjs';
import { cellsOf, coverageProblems, entryPageProblems, goodMarkup, loadProblems, readEntry } from './entry-page-rules.mjs'; // the rules, pure

export default async function run(S) {
// ---- entry pages: a Markdown file for each component, pattern, block and shell, and the llms.txt that leads to them (D258) ----
section('entry pages');
// design-system/ is no entry's: scripts/test/public-pages.test.mjs holds its three pages (D264)
const DIR = 'site/dist', KIT = 'dist/packages/kit', { list, layerData } = S, catalog = S.derived.cat;
const some = (l) => `${l.slice(0, 8).join('; ')}${l.length > 8 ? `; and ${l.length - 8} more` : ''}`;
const entries = [['component', 'components', list], ['pattern', 'patterns', layerData.patterns], ['block', 'blocks', layerData.blocks], ['shell', 'shells', layerData.shells]]
  .flatMap(([kind, layer, ms]) => ms.map((m) => ({ kind, m, path: `${layer}/${m.id}.md`, own: layerData.private.filter((x) => x.layer === layer && x.owner === m.id).flatMap((x) => x.list ?? []) })));
const folders = (await readdir(at(DIR), { withFileTypes: true })).filter((e) => e.isDirectory() && e.name !== 'design-system').map((e) => e.name);
const files = (await Promise.all(folders.map(async (d) => (await readdir(at(DIR, d))).map((f) => `${d}/${f}`)))).flat().sort().filter((f) => !SHARED.includes(f));
const llms = await read(`${DIR}/llms.txt`), md = entries.map((e) => e.path), want = md.flatMap((p) => [p, p.replace(/\.md$/, '.html')]);
{
  const bad = coverageProblems(files, want, llms, PUBLIC, md);
  if (!llms.startsWith((await read('llms.txt')).trimEnd())) bad.push('the served llms.txt does not begin with the repo\'s');
  check(!bad.length && want.length > 0, `entry pages: each of the ${md.length} registry entries has one Markdown file and one HTML page, no file belongs to nothing, and the served llms.txt is the repo's with a line for each`, some(bad) || 'no registry entry was read');
  const got = [coverageProblems(files.slice(1), want, llms, PUBLIC, md), coverageProblems([...files, 'components/gone.html'], want, llms, PUBLIC, md), coverageProblems(files, want, llms.replace(`${PUBLIC}${want[0]}`, PUBLIC), PUBLIC, md)].map((p) => p.join());
  check(got[0] === `${files[0]} is missing` && got[1] === 'components/gone.html belongs to no registry entry' && got[2] === `llms.txt does not list ${want[0]} once`, 'entry pages: a missing file, a file of no entry and an entry llms.txt leaves out are each caught, on fixtures (3)', got.join(' | '));
  const dir = await mkdtemp(join(tmpdir(), 'affine-entries-'));
  await mkdir(join(dir, 'components'));
  for (const f of ['button.md', 'button.html', 'gone.md', 'gone.html', 'gone.txt']) await writeFile(join(dir, 'components', f), '');
  await pruneEntryPages(dir);
  const left = (await readdir(join(dir, 'components'))).sort().join();
  await rm(dir, { recursive: true, force: true });
  check(left === 'button.html,button.md,gone.txt', 'entry pages: the build removes the Markdown file and the HTML page of an entry that is gone, and no other file, on a fixture folder', `left ${left}`);
}
const urls = new Map(entries.map((e) => [e.m.selector ?? e.m.tag, `${PUBLIC}${e.path}`])), needs = new Map(catalog.components.map((c) => [c.tag, c.needs.flatMap((n) => n.from)]));
const worldOf = (e) => ({ choices: catalog.choices, needs: needs.get(e.m.tag) ?? [], urlOf: (name) => urls.get(name), ways: `/${e.path.slice(0, -3)}` in PICKERS, live: `${PUBLIC}${e.path.slice(0, -3)}.html`, json: `https://cdn.jsdelivr.net/npm/@affine-ui/catalog@${catalog.version}/entries/${e.kind === 'pattern' ? `pattern-${e.m.id}` : e.m.tag}.json` });
const problemsOf = (text, e) => entryPageProblems(text, e.kind, e.m, e.own, worldOf(e));
const texts = new Map(await Promise.all(entries.map(async (e) => [e.path, files.includes(e.path) ? await read(`${DIR}/${e.path}`) : ''])));
const have = entries.filter((e) => texts.get(e.path));
{
  const bad = have.flatMap((e) => problemsOf(texts.get(e.path), e).map((p) => `${e.path}: ${p}`));
  check(!bad.length && have.length > 0, 'entry pages: read as Markdown, each file\'s own links, use, pairs, settings, values, functions, events, states, keys, role, name, parts and style properties are its manifest\'s, its example the manifest\'s, what it is related to the choices\', and every row of a table has the head\'s cells', `${some(bad)}. site/markdown.mjs writes them`);
  const find = (path) => { const e = entries.find((x) => x.path === path); return { e, text: texts.get(path) }; };
  const cases = [
    ['another way to write it dropped', 'components/button.md', (t) => t.replace(/^\*\*Svelte\*\*.*\n\n```svelte\n[\s\S]*?\n```\n/m, ''), 'the other ways: '],
    ['a way with another framework\'s listener', 'components/button.md', (t) => t.replace('@click="run"', 'onClick={run}'), 'the other ways: '],
    ['a setting dropped', 'components/button.md', (t) => t.replace(/^\| `name` \|.*\n/m, ''), 'settings: '],
    ['a default changed', 'components/button.md', (t) => t.replace('| boolean | `false` |', '| boolean | `true` |'), 'settings: '],
    ['a value\'s use lost', 'components/button.md', (t) => t.replace(/^(\| `primary` \|).*$/m, '$1 |'), 'values: '],
    ['an event renamed', 'components/button.md', (t) => t.replace('- `click` (event)', '- `press` (event)'), 'events: '],
    ['a state dropped', 'components/button.md', (t) => t.replace(/^- `icon-only` \(state\).*\n/m, ''), 'states: '],
    ['a state\'s sentence cut', 'components/button.md', (t) => t.replace(/^(- `disabled` \(state\): ).*$/m, '$1Dimmed.'), 'states: disabled does not say'],
    ['a part dropped', 'components/select.md', (t) => t.replace(/^- `data-part="list"`.*\n/m, ''), 'parts: '],
    ['a part given to the wrong writer', 'components/select.md', (t) => t.replace('`data-part="chevron"` (written by the element)', '`data-part="chevron"` (written by the page)'), 'parts: '],
    ['a private component\'s part dropped', 'shells/app.md', (t) => t.replace(/^- `data-part="foot"`.*\n/m, ''), 'parts: '],
    ['a style property dropped', 'patterns/table.md', (t) => t.replace(/^- `--pattern-table-[\w-]+`:.*\n/m, ''), 'style properties: '],
    ['a bar left bare in a cell', 'components/button.md', (t) => t.replace(/^(\| `name` \| string \|  \| )/m, '$1a | b '), 'Settings: row 3 has 5 cells, not 4'],
    ['a code block left open', 'patterns/table.md', (t) => t.replace('</table>\n```', '</table>'), 'its example is not'],
    ['a Do and a Do not swapped', 'components/button.md', (t) => t.replace(/(Do not:\n\n)(```html\n[\s\S]*?\n```)(\n\nDo:\n\n)(```html\n[\s\S]*?\n```)/, '$1$4$3$2'), 'do and do not: '],
    ['the labels of the two swapped', 'components/button.md', (t) => t.replace('Do not:\n', 'Do so:\n'), 'the words over'],
    ['the use dropped', 'components/button.md', (t) => t.replace(/^- Use: .*\n/m, ''), 'use: '],
    ['a Not when dropped', 'components/select.md', (t) => t.replace(/^- Not when: .*\n/m, ''), 'not when: '],
    ['a Not when to another element', 'components/select.md', (t) => t.replace('Use [`ui-radio-group`](', 'Use [`ui-list`]('), 'not when: '],
    ['a Not when linked to another file', 'components/select.md', (t) => t.replace('components/radio-group.md', 'components/radio.md'), 'not when: '],
    ['a related question dropped', 'components/select.md', (t) => t.replace(/^\*\*A button opens a list.*\n/m, ''), 'related: '],
    ['a related element linked to another file', 'components/button.md', (t) => t.replace(/(## Related[\s\S]*)components\/tooltip\.md/, '$1components/toast.md'), 'related: '],
    ['a function dropped', 'patterns/dialog.md', (t) => t.replace(/^- `openDialog\(.*\n/m, ''), 'functions: '],
    ['the role dropped', 'components/button.md', (t) => t.replace(/^- \*\*Role:\*\*.*\n/m, ''), 'role, name'], ['the name changed', 'components/button.md', (t) => t.replace(/^(- \*\*Name:\*\*).*$/m, '$1 None.'), 'role, name'],
    ['where it sits dropped', 'components/option.md', (t) => t.replace(/^Sits only inside .*\n/m, ''), 'where it sits: '],
    ['a count dropped', 'components/select.md', (t) => t.replace(' At most one.', ''), 'does not end'], ['an order dropped', 'components/select.md', (t) => t.replace(' It comes first.', ''), 'does not end'],
    ['an element given as an attribute', 'shells/app.md', (t) => t.replace('- `<header>`', '- `data-part="header"`'), 'parts: '],
    ['a private component\'s style property dropped', 'shells/app.md', (t) => t.replace(/^- `--shell-app-sidebar-gap`.*\n/m, ''), 'style properties: '],
    ['the head\'s catalog link to another entry', 'components/button.md', (t) => t.replace('entries/ui-button.json', 'entries/ui-badge.json'), 'the catalog entry'], ['the head\'s live link to another page', 'components/button.md', (t) => t.replace('components/button.html', 'components/card.html'), 'Drawn live'],
    ['another example', 'patterns/separator.md', (t) => t.replace('<hr class="separator">', '<hr>'), 'its example is not'],
  ];
  const miss = cases.flatMap(([name, path, edit, wanted]) => { const { e, text } = find(path), bent = edit(text); if (bent === text) return [`${name}: the fixture changed nothing`]; const got = problemsOf(bent, e); return got.some((p) => p.includes(wanted)) ? [] : [`${name}: ${got.join(', ') || 'passed'}`]; });
  check(!miss.length, `entry pages: a line of each section lost, changed or pointed at another element, a Do and a Do not swapped, a bare bar, an open code block and another example are each caught, on fixtures (${cases.length})`, miss.join('; '));
}
{
  // what no manifest may hold today: the marks Markdown acts on, in a cell, in code and in a sample
  const said = 'One | two,\nthree \\ `a | b` <b> *c* _d_ ~~e~~.', sample = '<pre class="x">```\na | b\n````</pre>';
  const m = { tag: 'ui-x', summary: said, status: 'stable', example: sample, props: [{ name: 'fooBar', type: 'enum', values: ['a|b', 'c`d'], default: 'a|b', note: said, valueNotes: { 'a|b': said, 'c`d': 'Two.' } }], events: [{ name: 'x', when: said, detail: 'a `b` | c' }], states: [], children: [{ part: '', by: 'author', what: said }], properties: [{ name: '--x', default: 'a', note: said }], a11y: { role: null, name: said, keys: [said] } };
  const text = entryMarkdown({ kind: 'component', entry: { ...m, use: said, examples: [{ title: 'A', markup: sample }] }, manifest: m, load: { css: [], define: [] }, choices: [], pages: [{ kind: 'component', key: 'ui-x', name: 'ui-x', path: 'components/x.md', summary: said }], version: '0.0.0', base: PUBLIC });
  const bad = entryPageProblems(text, 'component', { ...m, use: said }, [], { choices: [], needs: [], urlOf: () => undefined, live: `${PUBLIC}components/x.html`, json: 'https://cdn.jsdelivr.net/npm/@affine-ui/catalog@0.0.0/entries/ui-x.json' }), row = cellsOf(readEntry(text).sections.get('Settings')?.tables[0]?.[2] ?? ''), code = readEntry(text).sections.get('Example')?.code[0]?.text;
  if (row[1] !== '`a\\|b`, ``c`d``') bad.push(`the type cell is ${row[1]}`);
  if (code !== sample) bad.push(`the sample is ${JSON.stringify(code)}`);
  if (!text.includes('\\<b> \\*c\\* \\_d\\_ \\~\\~e')) bad.push('a tag, a star, an underscore or a tilde of a sentence is left to act as Markdown');
  check(!bad.length, 'entry pages: a bar, a line break, a backtick, a tag and a fence in a manifest reach the reader as written, in a cell, in code and in a sample, on a made-up entry', bad.join('; '));
}
{
  const marks = have.flatMap((e) => goodMarkup(texts.get(e.path)).map((markup) => ({ path: e.path, markup }))), wrong = (markup) => validate(markup, catalog, { fragment: true }).errors.map((x) => x.message ?? x.rule ?? String(x));
  const bad = marks.flatMap(({ path, markup }) => wrong(markup).map((p) => `${path}: ${p}`));
  check(!bad.length && marks.length > have.length, `entry pages: the example and every Do of each file pass the validator (${marks.length} samples)`, some(bad) || 'too few samples were read');
  const text = texts.get('components/button.md'), bent = goodMarkup(text.replace('variant="primary"', 'variant="huge"')), swapped = goodMarkup(text.replace('<ui-button aria-label="Delete">', '<ui-button>'));
  check(bent.some((x) => wrong(x).length) && swapped.some((x) => wrong(x).length), 'entry pages: an example with a value the kit has not, and a Do that is no fix, are caught, on fixtures (2)', 'the validator passed one');
}
{
  const all = [...list.map((m) => [m.tag, `components/${m.id}/${m.css}`]), ...['blocks', 'shells'].flatMap((l) => layerData[l].map((m) => [m.tag, `${l}/${m.id}/${m.css}`])), ...layerData.private.flatMap((x) => (x.list ?? []).map((m) => [m.tag, `${x.dir.slice('kit/'.length)}/${m.id}/${m.css}`]))];
  const styles = new Map(all), patterns = layerData.patterns.map((m) => ({ selector: m.selector, css: `patterns/${m.id}/${m.css}` }));
  const registers = (spec, seen = new Set()) => {
    const file = spec.replace('@affine-ui/kit/', `${KIT}/`);
    if (seen.has(file) || !existsSync(at(file))) return [];
    seen.add(file);
    const code = readFileSync(at(file), 'utf8');
    return [...[...code.matchAll(/^define\('([\w-]+)'/gm)].map((m) => m[1]), ...[...code.matchAll(/^import '(\.[^']+\.define\.js)';/gm)].flatMap((m) => registers(posix.join(posix.dirname(file), m[1]), seen))];
  };
  const order = [...new Set([...catalog.components, ...catalog.patterns, ...[...catalog.blocks, ...catalog.shells].flatMap((b) => [...b.private, b])].flatMap((x) => x.load.css.map((f) => f.replace(/^kit\//, ''))))];
  // read from the scripts here, not from `creates` or the catalog: what an entry's script, or that of an element its example holds, makes
  const scripts = new Map(await Promise.all(entries.map(async ({ m, kind, path }) => { const dir = `kit/${path.split('/')[0]}/${m.id}`; const own = kind === 'pattern' ? (m.script ? [m.script] : []) : (await readdir(at(dir))).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js')).map((f) => `${dir}/${f}`); return [m.selector ?? m.tag, [...new Set((await Promise.all(own.map((f) => read(f)))).flatMap(elementsMade))]]; })));
  const makesOf = (e) => [...new Set([e.m.selector ?? e.m.tag, ...[...e.m.example.matchAll(/<((?:ui|block|shell)-[\w-]+)/g)].map((x) => x[1])].flatMap((n) => scripts.get(n) ?? []))];
  const how = { order, version: catalog.version, online: catalog.components.flatMap((c) => (c.requires?.network ?? []).map((n) => [c.tag, n.host])), styleOf: (t) => styles.get(t), registers: (f) => registers(f), patterns };
  const functionsOf = (m) => (m.exports?.length ? `${m.exports.map((x) => x.name).join(', ')} from ${m.script.replace(/^kit\//, '@affine-ui/kit/')}` : '');
  const howFor = (e) => ({ ...how, me: e.m.selector ?? e.m.tag, makes: makesOf(e), functions: functionsOf(e.m) });
  const bad = have.flatMap((e) => loadProblems(texts.get(e.path), howFor(e)).map((p) => `${e.path}: ${p}`));
  check(!bad.length && have.length > 0, 'entry pages: Load it names, from the CDN and from a bundler alike, the stylesheet of every element and pattern in the example, and of each element a script of theirs makes, in the catalog\'s order, a file that registers each element, a pattern\'s functions, and the host an element shown fetches from', some(bad));
  const drop = (path, form, to = '') => { const t = texts.get(path), b = t.replaceAll(form, to); return b === t ? 'the fixture changed nothing' : loadProblems(b, howFor(entries.find((x) => x.path === path))).join(); };
  const more = [
    ['a stylesheet of an element made at run time', drop('components/date-picker.md', /^.*calendar\/calendar\.css.*\n/gm), 'ui-calendar is made at run time and components/calendar/calendar.css is not loaded'],
    ['the define file of one', drop('components/date-picker.md', /^.*calendar\/calendar\.define\.js.*\n/gm), 'ui-calendar is made at run time and nothing loaded registers it'],
    ['one a pattern\'s function makes', drop('patterns/prose.md', /^.*button\/button\.define\.js.*\n/gm), 'ui-button is made at run time'],
    ['the import map\'s key', drop('components/button.md', '"@affine-ui/kit/":', '"@affine-ui/kit":'), 'the import map is'],
    ['two stylesheets out of order', drop('components/button.md', /^(.*icon\/icon\.css.*\n)(.*button\/button\.css.*\n)/gm, '$2$1'), 'not in the catalog\'s order'],
    ['the network line', drop('components/button.md', /^\[`ui-icon`\].*\n/gm), 'no line says it fetches'],
  ].filter(([, text, wanted]) => !text.includes(wanted)).map(([n, text]) => `${n}: ${text || 'passed'}`);
  check(!more.length, 'entry pages: a file missing for an element made at run time, by a class or by a pattern\'s function, an import map with another key, stylesheets out of the catalog\'s order and no line for an element that fetches are caught, on fixtures (6)', more.join('; '));
  const got = [drop('components/button.md', /^.*icon\/icon\.define\.js.*\n/gm), drop('components/button.md', /^.*icon\/icon\.css.*\n/gm), drop('patterns/table.md', /^.*badge\/badge\.css.*\n/gm), drop('components/button.md', /^import '.*icon\/icon\.css.*\n/gm), drop('patterns/prose.md', /^ *import \{.*\n/gm), drop('patterns/prose.md', /^<script type="importmap">.*\n/gm)];
  check(got[0].includes('nothing loaded registers it') && got[1].includes('components/icon/icon.css is not loaded') && got[2].includes('patterns/badge/badge.css is not loaded') && got[3].includes('name different files') && got[4].includes('its functions are imported as ""') && got[5].includes('no import map'), 'entry pages: an example\'s element with no define file, one with no stylesheet, a pattern with none, two ways to load that differ, a pattern\'s functions not imported and a script with no import map are caught, on fixtures (6)', got.join(' | '));
}
// ---- the entries' HTML pages: the site's own page of the entry, under its own head and addresses (D260) ----
{
  const templates = routesOf(await read(`${DIR}/site.html`)).map((r) => { const toc = /^<ul class="site-sections">[\s\S]*?<\/ul>/.exec(r.html)?.[0] ?? ''; return { ...r, html: r.html.slice(toc.length), parts: [...toc.matchAll(/href="#[^"]*\/([a-z]+)"/g)].map((m) => m[1]) }; });
  const base = { base: PUBLIC, routes: new Set(templates.map((r) => r.path)), parts: new Map(templates.filter((r) => r.parts.length).map((r) => [r.path, r.parts])), files: new Set(['', 'pages/', ...(await publicPages()).map((p) => p.path), ...files, ...SHARED]) };
  const page = async (e) => { const path = e.path.replace(/\.md$/, '.html'), route = templates.find((r) => `${r.path}.html` === `/${path}`); return { path, html: await read(`${DIR}/${path}`).catch(() => ''), world: { ...base, route: route ?? { path: '', title: '', html: '' }, summary: e.m.summary } }; };
  const pages = await Promise.all(entries.map(page)), bad = pages.flatMap((p) => entryHtmlProblems(p.html, p.path, p.world).map((x) => `${p.path}: ${x}`));
  check(!bad.length && pages.length === md.length, `entry pages: each of the ${pages.length} HTML pages is the site's page of its entry, mark for mark, under a title, a description, its own address and its Markdown file's; it links the shared script and styles, its list marks it, every address on it is served and every part answers, another entry's is its page and not the site's, its headings are in order under one h1 and each nav has its own name`, `${some(bad)}. entryHtml in scripts/build/site-data.mjs and ownPage in site/pages.mjs write them`);
  const of = (path) => pages.find((p) => p.path === path), button = of('components/button.html'), jig = of('blocks/jig.html');
  const cases = [
    ['another title', button, (t) => t.replace(/<title>[^<]*/, '<title>Affine UI'), 'the title is'], ['no description', button, (t) => t.replace(/<meta name="description"[^>]*>/, ''), 'the description is'],
    ['the canonical address of another page', button, (t) => t.replace('button.html">\n<link rel="alternate"', 'card.html">\n<link rel="alternate"'), 'the canonical address is'], ['no link to the Markdown file', button, (t) => t.replace(/<link rel="alternate"[^>]*>/, ''), 'the Markdown address is'],
    ['a stylesheet inlined', button, (t) => t.replace('</head>', '<style>a{}</style></head>'), 'a stylesheet of its own'], ['a second script', button, (t) => t.replace('</body>', '<script>1</script></body>'), 'its scripts are'],
    ['a cell changed', button, (t) => t.replace('<span data-token>false</span>', '<span data-token>true</span>'), "differs from the site's page"], ['a sentence dropped', button, (t) => t.replace(/<li>Not when[\s\S]*?<\/li>/, ''), "differs from the site's page"],
    ['a part cut', button, (t) => t.replace(/<section data-part="part" data-section="notes"[\s\S]*?<\/section>/, ''), 'no part answers #notes'], ['a part under another id', button, (t) => t.replace(' id="settings"', ' id="setting"'), 'no part answers #settings'],
    ['a page of the site linked as a file', button, (t) => t.replace('href="../#/tokens"', 'href="../tokens.html"'), '../tokens.html is not served'], ['a route that is not there', button, (t) => t.replace('href="../#/tokens"', 'href="../#/token"'), '../#/token leads to no page'],
    ['another entry\'s page that is gone', button, (t) => t.replace('href="../components/icon.html"', 'href="../components/icons.html"'), '../components/icons.html is not served'], ['an entry linked on the site', button, (t) => t.replace('href="../components/icon.html"', 'href="../#/components/icon"'), '../#/components/icon leads to the site'], ['a second h1', button, (t) => t.replace('</article>', '<h1>x</h1></article>'), 'its headings begin'],
    ['a heading in the list, before the h1', button, (t) => t.replace(/(<nav class="site-list[^>]*>)/, '$1<h2>x</h2>'), 'its headings begin'], ['a level passed over', button, (t) => t.replace(/<h3\b([^>]*)>([\s\S]*?)<\/h3>/, '<h4$1>$2</h4>'), 'an h4 follows an h2'], ['a landmark with no name', button, (t) => t.replace(' aria-label="Components, patterns, blocks and shells"', ''), 'its landmarks are named'],
    ['the list marking another page', button, (t) => t.replace(/(href="\.\.\/components\/)button(\.html" aria-current)/, '$1icon$2'), 'the list marks'],
    ['a part left out of the popover', button, (t) => t.replace(/(<ui-popover class="site-parts[\s\S]*?)<li>[\s\S]*?<\/li>/, '$1'), '"On this page" links the parts'], ['a frame that is not served', jig, (t) => t.replace('src="../jig/"', 'src="../jigs/"'), '../jigs/ is not served'],
  ];
  const missed = cases.map(([what, p, edit, wanted]) => { const html = edit(p.html), got = entryHtmlProblems(html, p.path, p.world); return html === p.html ? `${what}: the fixture changed nothing` : got.some((x) => x.includes(wanted)) ? '' : `${what}: ${got.slice(0, 2).join(' | ') || 'passed'}`; }).filter(Boolean);
  check(!missed.length, `entry pages: another title, description, address, stylesheet or script, a fact changed or dropped, a part cut or renamed, an address that leads nowhere or to the site, a heading out of order, a nav with no name and a list that marks another page are each caught, on fixtures (${cases.length})`, missed.join('; '));
}
}
