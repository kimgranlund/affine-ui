// The rules of the entries' Markdown files (scripts/check/entry-pages.mjs runs them), pure: they read the text as a reader's Markdown parser would and compare it with the manifest, and call nothing of site/markdown.mjs.

const kebab = (name) => name.replace(/[A-Z]/g, (x) => `-${x.toLowerCase()}`);
const squash = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
/** Text with its Markdown marks gone, to compare with a manifest's sentence: backslashes before a mark, and the backticks. */
export const plain = (t) => squash(squash(t).replace(/\\([<>_*`|\\])/g, '$1').replaceAll('`', ''));
const said = (t) => plain(squash(t).replaceAll('\\', '\\\\'));
const tight = (t) => t.replace(/\s+/g, '');

/** The cells of a table's row: a bar splits unless a backslash stands before it. */
export const cellsOf = (row) => row.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim());
/** `{ title, summary, status, sections: Map(name → { lines, code, tables }) }`, code blocks read apart from the text. */
export function readEntry(text) {
  const sections = new Map(), top = { lines: [], code: [], tables: [] };
  let now = top, open = null, table = null;
  for (const line of text.split('\n')) {
    const mark = /^(`{3,})(\w*)$/.exec(line);
    if (open) { if (line === open.mark) { now.code.push({ lang: open.lang, text: open.lines.join('\n') }); open = null; } else open.lines.push(line); continue; }
    if (mark) { open = { mark: mark[1], lang: mark[2], lines: [] }; continue; }
    const head = /^## (.+)$/.exec(line);
    if (head) { now = { lines: [], code: [], tables: [] }; sections.set(head[1], now); table = null; continue; }
    if (line.startsWith('|')) { if (!table) now.tables.push(table = []); table.push(line); continue; }
    table = null;
    if (line.trim()) now.lines.push(line);
  }
  return { title: /^# (.+)$/m.exec(text)?.[1] ?? '', top, sections, unclosed: Boolean(open) };
}

/** What is wrong with one entry's file, from its manifest: `[sentence]`. `kind` is component, pattern, block or shell. */
export function entryPageProblems(text, kind, m, privates = []) {
  const { title, top, sections, unclosed } = readEntry(text), out = [], say = (t) => out.push(t);
  const part = (name) => sections.get(name) ?? { lines: [], code: [], tables: [] };
  const lists = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { const i = Math.max(0, want.findIndex((w, k) => JSON.stringify(w) !== JSON.stringify(got[k]))); say(`${what}: ${got.length} for ${want.length}; number ${i + 1} is ${JSON.stringify(got[i])?.slice(0, 160) ?? 'missing'}, the manifest's ${JSON.stringify(want[i])?.slice(0, 160) ?? 'none'}`); } };
  if (unclosed) say('a code block is not closed');
  if (title !== (m.selector ?? m.tag)) say(`its title is "${title}"`);
  if (plain(top.lines.find((l) => l.startsWith('> '))?.slice(2)) !== said(m.summary)) say('its summary is not the manifest\'s');
  if (!top.lines.some((l) => l.endsWith(` · ${m.status} · ${kind}`))) say(`no line gives ${m.status} and ${kind}`);
  for (const [name, s] of [['the head', top], ...sections]) for (const t of s.tables) {
    const n = cellsOf(t[0]).length;
    if (!/^\|(?:---\|)+$/.test(t[1] ?? '') || cellsOf(t[1]).length !== n) say(`${name}: a table's second row does not rule its ${n} columns`);
    t.forEach((r, i) => { if (cellsOf(r).length !== n) say(`${name}: row ${i + 1} has ${cellsOf(r).length} cells, not ${n}`); });
  }
  const example = part('Example').code[0]?.text ?? '';
  if (tight(example) !== tight(m.example)) say('its example is not the manifest\'s');

  // settings, then each enum value and what it is for
  const props = m.props ?? [], enumOf = (p) => (p.type === 'enum' ? p.values : null);
  lists('settings', (part('Settings').tables[0] ?? []).slice(2).map((r) => cellsOf(r)).map(([a, t, d, note]) => [plain(a), plain(t), plain(d), plain((note ?? '').replace(/ ?See Values\.$/, ''))]),
    props.map((p) => [p.attribute === false ? `${p.name} (property only)` : p.attribute || kebab(p.name), said(enumOf(p)?.join(', ') ?? p.type), said(p.default), said(`${p.required ? 'Required. ' : ''}${p.note ?? ''}`)]));
  lists('values', part('Values').tables.map((t) => [plain(cellsOf(t[0])[0]), ...t.slice(2).map((r) => cellsOf(r).map(plain).join(': '))]),
    props.filter((p) => enumOf(p)?.some((v) => p.valueNotes?.[v])).map((p) => [p.attribute || kebab(p.name), ...p.values.map((v) => `${said(v)}${v === p.default ? ' (default)' : ''}: ${said(p.valueNotes?.[v])}`)]));

  // events, states and parts, a line each; what a line says holds the manifest's sentence
  const items = (name) => part(name).lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2));
  const rows = (name, form) => items(name).map((l) => form.exec(l)).filter(Boolean);
  const holds = (what, got, want) => { lists(what, got.map(([n]) => n), want.map(([n]) => n)); want.forEach(([n, ...texts], i) => { for (const t of texts) if (got[i]?.[0] === n && !plain(got[i][1]).includes(said(t))) say(`${what}: ${n} does not say "${squash(t).slice(0, 80)}"`); }); };
  holds('events', rows('States and events', /^`([^`]+)` \(event\)(.*)$/).map((x) => [x[1], x[2]]), (m.events ?? []).map((e) => [e.name, e.when, e.detail ?? '', e.value ?? '']));
  holds('states', rows('States and events', /^`([^`]+)` \(state\)(.*)$/).map((x) => [x[1], x[2]]), (m.states ?? []).map((s) => (typeof s === 'string' ? [s] : [s.name, s.means ?? '', s.reach ?? ''])));
  const children = [...m.children ?? [], ...privates.flatMap((p) => p.children)];
  holds('parts', rows('Parts', /^(?:`data-part="([^"]+)"`|\*\*Its children\*\*) \(written by the (page|element)\):(.*)$/).map((x) => [`${x[1] ?? ''} by ${x[2]}`, x[3]]), children.map((c) => [`${c.part} by ${c.by === 'element' ? 'element' : 'page'}`, c.what, ...(c.by === 'element' ? [] : c.accepts ?? [])]));
  if (items('States and events').length !== (m.events ?? []).length + (m.states ?? []).length) say('a line of States and events is neither an event nor a state');
  if (items('Parts').length !== children.length) say('a line of Parts names no part');
  holds('style properties', rows('Style properties', /^`(--[\w-]+)`: (.*)$/).map((x) => [x[1], x[2]]), (m.properties ?? []).map((p) => [p.name, p.default, p.note ?? '']));
  holds('keyboard', items('Keyboard and accessibility').filter((l) => !l.startsWith('**')).map((l, i) => [i, l]), m.a11y.keys.map((k, i) => [i, k]));
  return out;
}
/** The elements a markup holds that the kit registers, and the files its Load it part names for each form: `{ tags, cdn: { css, define, named }, bundler: { css, define, named }, map }`, as `@affine-ui/<package>/<path>`. */
export function loadOf(text) {
  const { sections } = readEntry(text), example = sections.get('Example')?.code[0]?.text ?? '', [page = { text: '' }, js = { text: '' }] = sections.get('Load it')?.code ?? [];
  const spec = (url) => url.replace(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(@affine-ui\/\w+)@[^/]+\//, '$1/');
  const imports = [...js.text.matchAll(/^import '([^']+)';$/gm)].map((m) => m[1]), named = (code) => [...code.matchAll(/^ *import \{ ([^}]+) \} from '([^']+)';$/gm)].map((m) => `${m[1]} from ${m[2]}`);
  return {
    example,
    tags: [...new Set([...example.matchAll(/<((?:ui|block|shell)-[\w-]+)/g)].map((m) => m[1]))],
    cdn: { css: [...page.text.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => spec(m[1])), define: [...page.text.matchAll(/^ {2}import '([^']+)';$/gm)].map((m) => m[1]), named: named(page.text) },
    bundler: { css: imports.filter((f) => f.endsWith('.css')), define: imports.filter((f) => !f.endsWith('.css')), named: named(js.text) },
    map: page.text.includes('<script type="importmap">'),
  };
}
/** What Load it misses. `styleOf(tag)` is an element's stylesheet in the kit package; `registers(file)` the tags a define file registers, its imports' too; `patterns` every pattern's `{ selector, css }`; `functions` what the entry's manifest exports, `openDialog from @affine-ui/kit/core/dialog.js`, or ''. */
export function loadProblems(text, { styleOf, registers, patterns, functions = '' }) {
  const { example, map, tags, cdn, bundler } = loadOf(text), out = [];
  if (JSON.stringify(cdn) !== JSON.stringify(bundler)) out.push('the two ways to load name different files');
  if (cdn.css.slice(0, 3).join() !== ['reset', 'geometry', 'color'].map((f) => `@affine-ui/tokens/${f}.css`).join()) out.push('the tokens do not come first');
  if (cdn.named.join() !== functions) out.push(`its functions are imported as "${cdn.named.join()}", not "${functions}"`);
  if (!map && cdn.define.length + cdn.named.length) out.push('a script is loaded with no import map');
  const have = new Set(cdn.define.flatMap(registers));
  for (const t of tags) { if (!cdn.css.includes(`@affine-ui/kit/${styleOf(t)}`)) out.push(`${t} is in the example and ${styleOf(t)} is not loaded`); if (!have.has(t)) out.push(`${t} is in the example and nothing loaded registers it`); }
  for (const { selector, css } of patterns) { const [el, name] = selector.split('.'); if (new RegExp(`<${el}\\b[^>]*\\sclass="(?:[^"]* )?${name}[" ]`).test(example) && !cdn.css.includes(`@affine-ui/kit/${css}`)) out.push(`${selector} is in the example and ${css} is not loaded`); }
  return out;
}
/** The files the folder holds against the registries' `[{ path }]`: one missing, one that belongs to nothing, one llms.txt does not list. */
export const coverageProblems = (files, want, llms, base) => [
  ...want.filter((p) => !files.includes(p)).map((p) => `${p} is missing`), ...files.filter((f) => !want.includes(f)).map((f) => `${f} belongs to no registry entry`),
  ...want.filter((p) => llms.split(`](${base}${p}): `).length !== 2).map((p) => `llms.txt does not list ${p} once`),
];
/** Every address a Markdown text gives, in its text, links and code. */
export const addressesIn = (text) => [...new Set([...text.matchAll(/https?:\/\/[^\s"'`<>|)]+/g)].map((m) => m[0].replace(/[.,;:]+$/, '')))];
/** The markup a file gives as right: its Example, and the second of each pair in Use (a Do not, then its Do). */
export const goodMarkup = (text) => { const { sections } = readEntry(text); return [...sections.get('Example')?.code ?? [], ...(sections.get('Use')?.code ?? []).filter((_, i) => i % 2)].map((c) => c.text); };
