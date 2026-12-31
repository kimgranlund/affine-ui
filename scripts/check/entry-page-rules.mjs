// The rules of the entries' Markdown files (scripts/check/entry-pages.mjs runs them), pure: they read the text as a reader's Markdown parser would and compare it with the manifest, and call nothing of site/markdown.mjs.

const kebab = (name) => name.replace(/[A-Z]/g, (x) => `-${x.toLowerCase()}`);
const squash = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
/** Text with its Markdown marks gone, to compare with a manifest's sentence: backslashes before a mark, and the backticks. */
export const plain = (t) => squash(squash(t).replace(/\\([<>_*`~|\\])/g, '$1').replaceAll('`', ''));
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

const COUNTS = { many: ' Any number.', one: ' Exactly one.', optional: ' At most one.' }, ORDERS = { first: ' It comes first.', last: ' It comes last.' };
/** The name a choice's `use` or an `instead` gives: its tag, or the pattern a native element with a class is. */
const nameOf = (use) => { const n = /^a native <(\w+) class="([\w-]+)">$/.exec(use); return n ? `${n[1]}.${n[2]}` : use.split(' ')[0]; };
/**
 * What is wrong with one entry's file, from its manifest: `[sentence]`. `kind` is component, pattern, block or shell; `privates` its private components' manifests.
 * `world`: `{ choices, needs, urlOf(name), live, json }`, the choices of kit/choices.ts, the names it works inside (`consumes`), the address of an entry's file or undefined, whether it has a picker (`ways`), and the file's own two links.
 */
export function entryPageProblems(text, kind, m, privates, world) {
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

  // the other ways to write it, of an entry that has a picker (`world.ways`): each the example with a listener, as that framework writes one
  const at = (how, short) => tight(m.example.replace('>', ` ${how}>`).replace(/<(ui-icon[^>]*)><\/ui-icon>/g, short ? '<$1/>' : '$&'));
  lists('the other ways', [...part('Other ways to write it').lines.filter((l) => l.startsWith('**')).map((l) => /^\*\*(\w+)\*\*/.exec(l)?.[1]), ...part('Other ways to write it').code.map((c) => `${c.lang} ${tight(c.text)}`)],
    world.ways ? ['React', 'Vue', 'Svelte', 'JSX', `jsx ${at('onClick={run}', true)}`, `vue ${at('@click="run"')}`, `svelte ${at('onclick={run}')}`, `jsx ${at('onClick={run}', true)}`] : []);

  // its own links; an element another sentence names is linked to that element's file, itself to none
  for (const [what, line] of [['the catalog entry', world.json], ['Drawn live', world.live]]) if (!top.lines.some((l) => l.startsWith('- ') && l.endsWith(`: ${line}`))) say(`the head does not link ${what} at ${line}`);
  const me = m.selector ?? m.tag, linked = (use) => { const url = nameOf(use) === me ? undefined : world.urlOf(nameOf(use)), at = use.startsWith('a native ') ? ['a native ', use.slice(9)] : ['', use]; return url ? `[${at[0]}\`${at[1]}\`](${url})` : `${at[0]}\`${at[1]}\``; };
  const lines = (name) => part(name).lines;

  // when to use it, the rules, and each pair: a Do not, then its Do
  const pairs = m.counterExamples ?? [], shown = new Set(pairs.map((x) => x.breaks)), ruleOf = (x) => m.rules?.find((r) => r.id === x.breaks)?.text ?? '';
  const got = lines('Use').map((l) => l.trim()), notWhen = got.filter((l) => l.startsWith('- Not when: '));
  lists('use', got.filter((l) => l.startsWith('- Use: ')).map((l) => plain(l.slice(7))), m.use ? [said(m.use)] : []);
  lists('not when', notWhen.map((l, i) => (l.includes(` Use ${linked(m.avoid?.[i]?.instead ?? '')}. `) ? plain(l.slice(12).split(' Use ')[0]).replace(/\.$/, '') : `not to ${m.avoid?.[i]?.instead}`)), (m.avoid ?? []).map((a) => said(a.when).replace(/\.$/, '')));
  notWhen.forEach((l, i) => { if (!plain(l).endsWith(said(m.avoid?.[i]?.why))) say(`not when: ${i + 1} does not say why`); });
  lists('rules', got.filter((l) => l.startsWith('- Rule: ')).map((l) => plain(l.slice(8))), (m.rules ?? []).filter((r) => !shown.has(r.id)).map((r) => said(r.text)));
  lists('do and do not', part('Use').code.map((c) => tight(c.text)), pairs.flatMap((x) => [tight(x.markup), tight(x.fix)]));
  lists('the words over do and do not', got.filter((l) => !l.startsWith('- ')).map((l) => (l === 'Do:' ? l : plain(l))), pairs.flatMap((x) => [said(`**${/[.!?:]$/.test(x.title.trim()) ? x.title : `${x.title.trim()}.`}** ${ruleOf(x)} Do not:`), 'Do:']));
  lists('functions', lines('Functions').map((l) => plain(l.slice(2))), (m.exports ?? []).map((x) => said(`${x.signature}: ${x.what ?? ''}`)));
  lists('related', lines('Related').map((l) => l.replace(/^- .* Use (.*)$/, '$1')), world.choices.filter((c) => c.options.some((o) => nameOf(o.use) === me)).flatMap((c) => [`**${c.question}**`, ...c.options.map((o) => `${linked(o.use)}${nameOf(o.use) === me ? ' (this page)' : ''}.`)]));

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
  const children = [...m.children ?? [], ...privates.flatMap((p) => p.children)], nameIn = (c) => (c.tag ? `<${c.tag}>` : c.part);
  holds('parts', rows('Parts', /^(?:`data-part="([^"]+)"`|`(<[\w-]+>)`|\*\*Its children\*\*) \(written by the (page|element)\):(.*)$/).map((x) => [`${x[1] ?? x[2] ?? ''} by ${x[3]}`, x[4]]), children.map((c) => [`${nameIn(c)} by ${c.by === 'element' ? 'element' : 'page'}`, c.what, ...(c.by === 'element' ? [] : c.accepts ?? [])]));
  items('Parts').forEach((l, i) => { const c = children[i], end = `${COUNTS[c?.count] ?? ''}${ORDERS[c?.order] ?? ''}`; if (/((?: (?:Any number|Exactly one|At most one|It comes first|It comes last)\.)*)$/.exec(l)[1] !== end) say(`parts: ${nameIn(c ?? {})} does not end "${end.trim()}"`); });
  const inside = m.within?.length ? ['Sits only inside', m.within.map((w) => `\`${w}\``)] : world.needs.length ? ['Works only inside', world.needs.map(linked)] : null;
  lists('where it sits', lines('Parts').filter((l) => /^(?:Sits|Works) only inside /.test(l)), inside ? [`${inside[0]} ${inside[1].join(', ').replace(/, (?=[^,]*$)/, ' or ')}.`] : []);
  if (items('States and events').length !== (m.events ?? []).length + (m.states ?? []).length) say('a line of States and events is neither an event nor a state');
  if (items('Parts').length !== children.length) say('a line of Parts names no part');
  holds('style properties', rows('Style properties', /^`(--[\w-]+)`: (.*)$/).map((x) => [x[1], x[2]]), [m, ...privates].flatMap((x) => x.properties ?? []).map((p) => [p.name, p.default, p.note ?? '']));
  holds('keyboard', items('Keyboard and accessibility').filter((l) => !l.startsWith('**')).map((l, i) => [i, l]), m.a11y.keys.map((k, i) => [i, k]));
  lists('role, name and pattern', items('Keyboard and accessibility').filter((l) => l.startsWith('**')).map((l) => plain(l).replaceAll('*', '')), [`Role: ${m.a11y.role ?? 'none'}`, `Name: ${m.a11y.name}`, ...(m.a11y.apgPattern ? [`ARIA pattern: [${m.a11y.apgPattern.name}](${m.a11y.apgPattern.url})`] : [])].map((t) => said(t).replaceAll('*', '')));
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
    map: /<script type="importmap">(.*)<\/script>/.exec(page.text)?.[1] ?? '',
    all: [...sections.values()].flatMap((s) => s.code.filter((c) => c.lang === 'html').map((c) => c.text)).join('\n'), said: sections.get('Load it')?.lines ?? [],
  };
}
/**
 * What Load it misses. `makes` is the kit elements the scripts of the entry, and of what its example holds, make at run time; `order` every stylesheet of the catalog in its order; `online` the elements that fetch, by tag its host; `me` the entry's name. `styleOf(tag)` is an element's stylesheet in the kit package; `registers(file)` the tags a define file registers, its imports' too; `patterns` every pattern's `{ selector, css }`; `functions` what the entry's manifest exports, `openDialog from @affine-ui/kit/core/dialog.js`, or ''.
 */
export function loadProblems(text, { styleOf, registers, patterns, functions = '', makes = [], order, online, me, version }) {
  const { example, map, all, said: words, tags, cdn, bundler } = loadOf(text), out = [];
  if (JSON.stringify(cdn) !== JSON.stringify(bundler)) out.push('the two ways to load name different files');
  if (cdn.css.slice(0, 3).join() !== ['reset', 'geometry', 'color'].map((f) => `@affine-ui/tokens/${f}.css`).join()) out.push('the tokens do not come first');
  if (cdn.named.join() !== functions) out.push(`its functions are imported as "${cdn.named.join()}", not "${functions}"`);
  if (cdn.define.length + cdn.named.length && tight(map) !== `{"imports":{"@affine-ui/kit/":"https://cdn.jsdelivr.net/npm/@affine-ui/kit@${version}/"}}`) out.push(map ? `the import map is ${map}` : 'a script is loaded with no import map');
  const at = cdn.css.slice(3).map((f) => order.indexOf(f.replace('@affine-ui/kit/', '')));
  if (at.some((n, i) => n < 0 || n <= (at[i - 1] ?? -1))) out.push('the stylesheets are not in the catalog\'s order');
  for (const [tag, host] of online) if ((all.includes(`<${tag}`) || cdn.css.includes(`@affine-ui/kit/${styleOf(tag)}`)) && !words.some((l) => (tag === me || l.startsWith(`[\`${tag}\``)) && l.includes(`\`${host}\``))) out.push(`${tag} is shown and no line says it fetches from ${host}`);
  const have = new Set(cdn.define.flatMap(registers));
  for (const t of [...tags, ...makes]) { if (!cdn.css.includes(`@affine-ui/kit/${styleOf(t)}`)) out.push(`${t} is ${tags.includes(t) ? 'in the example' : 'made at run time'} and ${styleOf(t)} is not loaded`); if (!have.has(t)) out.push(`${t} is ${tags.includes(t) ? 'in the example' : 'made at run time'} and nothing loaded registers it`); }
  for (const { selector, css } of patterns) { const [el, name] = selector.split('.'); if (new RegExp(`<${el}\\b[^>]*\\sclass="(?:[^"]* )?${name}[" ]`).test(example) && !cdn.css.includes(`@affine-ui/kit/${css}`)) out.push(`${selector} is in the example and ${css} is not loaded`); }
  return out;
}
/** The files the folder holds against the registries' `[{ path }]`: one missing, one that belongs to nothing, one of `listed` llms.txt does not list. */
export const coverageProblems = (files, want, llms, base, listed = want) => [
  ...want.filter((p) => !files.includes(p)).map((p) => `${p} is missing`), ...files.filter((f) => !want.includes(f)).map((f) => `${f} belongs to no registry entry`),
  ...listed.filter((p) => llms.split(`](${base}${p}): `).length !== 2).map((p) => `llms.txt does not list ${p} once`),
];
/** Every address a Markdown text gives, in its text, links and code. */
export const addressesIn = (text) => [...new Set([...text.matchAll(/https?:\/\/[^\s"'`<>|)]+/g)].map((m) => m[0].replace(/[.,;:]+$/, '')))];
/** The markup a file gives as right: its Example, and the second of each pair in Use (a Do not, then its Do). */
export const goodMarkup = (text) => { const { sections } = readEntry(text); return [...sections.get('Example')?.code ?? [], ...(sections.get('Use')?.code ?? []).filter((_, i) => i % 2)].map((c) => c.text); };
