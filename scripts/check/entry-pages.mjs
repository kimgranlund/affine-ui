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
import { cellsOf, coverageProblems, entryPageProblems, goodMarkup, loadProblems, readEntry } from './entry-page-rules.mjs'; // the rules, pure

export default async function run(S) {
// ---- entry pages: a Markdown file for each component, pattern, block and shell, and the llms.txt that leads to them (D258) ----
section('entry pages');
const DIR = 'site/dist', KIT = 'dist/packages/kit', { list, layerData } = S, catalog = S.derived.cat;
const some = (l) => `${l.slice(0, 8).join('; ')}${l.length > 8 ? `; and ${l.length - 8} more` : ''}`;
const entries = [['component', 'components', list], ['pattern', 'patterns', layerData.patterns], ['block', 'blocks', layerData.blocks], ['shell', 'shells', layerData.shells]]
  .flatMap(([kind, layer, ms]) => ms.map((m) => ({ kind, m, path: `${layer}/${m.id}.md`, own: layerData.private.filter((x) => x.layer === layer && x.owner === m.id).flatMap((x) => x.list ?? []) })));
const folders = (await readdir(at(DIR), { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);
const files = (await Promise.all(folders.map(async (d) => (await readdir(at(DIR, d))).map((f) => `${d}/${f}`)))).flat().sort();
const llms = await read(`${DIR}/llms.txt`), want = entries.map((e) => e.path);
{
  const bad = coverageProblems(files, want, llms, PUBLIC);
  if (!llms.startsWith((await read('llms.txt')).trimEnd())) bad.push('the served llms.txt does not begin with the repo\'s');
  check(!bad.length && want.length > 0, `entry pages: each of the ${want.length} registry entries has one Markdown file, no file belongs to nothing, and the served llms.txt is the repo's with a line for each`, some(bad) || 'no registry entry was read');
  const got = [coverageProblems(files.slice(1), want, llms, PUBLIC), coverageProblems([...files, 'components/gone.md'], want, llms, PUBLIC), coverageProblems(files, want, llms.replace(`${PUBLIC}${want[0]}`, PUBLIC), PUBLIC)].map((p) => p.join());
  check(got[0] === `${files[0]} is missing` && got[1] === 'components/gone.md belongs to no registry entry' && got[2] === `llms.txt does not list ${want[0]} once`, 'entry pages: a missing file, a file of no entry and an entry llms.txt leaves out are each caught, on fixtures (3)', got.join(' | '));
  const dir = await mkdtemp(join(tmpdir(), 'affine-entries-'));
  await mkdir(join(dir, 'components'));
  for (const f of ['button.md', 'gone.md', 'gone.html']) await writeFile(join(dir, 'components', f), '');
  await pruneEntryPages(dir);
  const left = (await readdir(join(dir, 'components'))).sort().join();
  await rm(dir, { recursive: true, force: true });
  check(left === 'button.md,gone.html', 'entry pages: the build removes the Markdown file of an entry that is gone, and no other file, on a fixture folder', `left ${left}`);
}
const texts = new Map(await Promise.all(entries.map(async (e) => [e.path, files.includes(e.path) ? await read(`${DIR}/${e.path}`) : ''])));
const have = entries.filter((e) => texts.get(e.path));
{
  const bad = have.flatMap((e) => entryPageProblems(texts.get(e.path), e.kind, e.m, e.own).map((p) => `${e.path}: ${p}`));
  check(!bad.length && have.length > 0, 'entry pages: read as Markdown, each file\'s settings, values, events, states, parts, keys and style properties are its manifest\'s, its example the manifest\'s, and every row of a table has the head\'s cells', `${some(bad)}. site/markdown.mjs writes them`);
  const find = (path) => { const e = entries.find((x) => x.path === path); return { e, text: texts.get(path) }; };
  const cases = [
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
    ['another example', 'patterns/separator.md', (t) => t.replace('<hr class="separator">', '<hr>'), 'its example is not'],
  ];
  const miss = cases.flatMap(([name, path, edit, wanted]) => { const { e, text } = find(path), bent = edit(text); if (bent === text) return [`${name}: the fixture changed nothing`]; const got = entryPageProblems(bent, e.kind, e.m, e.own); return got.some((p) => p.includes(wanted)) ? [] : [`${name}: ${got.join(', ') || 'passed'}`]; });
  check(!miss.length, `entry pages: a setting, value, event, state, part or style property lost or changed, a bare bar, an open code block and another example are each caught, on fixtures (${cases.length})`, miss.join('; '));
}
{
  // what no manifest may hold today: the marks Markdown acts on, in a cell, in code and in a sample
  const said = 'One | two,\nthree \\ `a | b` <b> *c* _d_.', sample = '<pre class="x">```\na | b\n````</pre>';
  const m = { tag: 'ui-x', summary: said, status: 'stable', example: sample, props: [{ name: 'fooBar', type: 'enum', values: ['a|b', 'c`d'], default: 'a|b', note: said, valueNotes: { 'a|b': said, 'c`d': 'Two.' } }], events: [{ name: 'x', when: said, detail: 'a `b` | c' }], states: [], children: [{ part: '', by: 'author', what: said }], properties: [{ name: '--x', default: 'a', note: said }], a11y: { role: null, name: said, keys: [said] } };
  const text = entryMarkdown({ kind: 'component', entry: { ...m, use: said, examples: [{ title: 'A', markup: sample }] }, manifest: m, load: { css: [], define: [] }, choices: [], pages: [{ kind: 'component', key: 'ui-x', name: 'ui-x', path: 'components/x.md', summary: said }], version: '0.0.0', base: PUBLIC });
  const bad = entryPageProblems(text, 'component', m), row = cellsOf(readEntry(text).sections.get('Settings')?.tables[0]?.[2] ?? ''), code = readEntry(text).sections.get('Example')?.code[0]?.text;
  if (row[1] !== '`a\\|b`, ``c`d``') bad.push(`the type cell is ${row[1]}`);
  if (code !== sample) bad.push(`the sample is ${JSON.stringify(code)}`);
  if (!text.includes('\\<b> \\*c\\* \\_d\\_')) bad.push('a tag, a star or an underscore of a sentence is left to act as Markdown');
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
  const how = { styleOf: (t) => styles.get(t), registers: (f) => registers(f), patterns };
  const functionsOf = (m) => (m.exports?.length ? `${m.exports.map((x) => x.name).join(', ')} from ${m.script.replace(/^kit\//, '@affine-ui/kit/')}` : '');
  const bad = have.flatMap((e) => loadProblems(texts.get(e.path), { ...how, functions: functionsOf(e.m) }).map((p) => `${e.path}: ${p}`));
  check(!bad.length && have.length > 0, 'entry pages: Load it names, from the CDN and from a bundler alike, the stylesheet of every element and pattern in the example, a file that registers each element, and a pattern\'s functions', some(bad));
  const drop = (path, form) => { const t = texts.get(path), b = t.replaceAll(form, ''); return b === t ? 'the fixture changed nothing' : loadProblems(b, { ...how, functions: functionsOf(entries.find((x) => x.path === path).m) }).join(); };
  const got = [drop('components/button.md', /^.*icon\/icon\.define\.js.*\n/gm), drop('components/button.md', /^.*icon\/icon\.css.*\n/gm), drop('patterns/table.md', /^.*badge\/badge\.css.*\n/gm), drop('components/button.md', /^import '.*icon\/icon\.css.*\n/gm), drop('patterns/prose.md', /^ *import \{.*\n/gm), drop('patterns/prose.md', /^<script type="importmap">.*\n/gm)];
  check(got[0].includes('nothing loaded registers it') && got[1].includes('components/icon/icon.css is not loaded') && got[2].includes('patterns/badge/badge.css is not loaded') && got[3].includes('name different files') && got[4].includes('its functions are imported as ""') && got[5].includes('no import map'), 'entry pages: an example\'s element with no define file, one with no stylesheet, a pattern with none, two ways to load that differ, a pattern\'s functions not imported and a script with no import map are caught, on fixtures (6)', got.join(' | '));
}
}
