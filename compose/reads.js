// @ts-check
/**
 * reads.js: the commands that read. Each is a row of the table spell.js reads, with `run(args, ctx) → { text, ids?, data? }`.
 * It imports document.js, print.js, gate.js and select.js. Nothing here makes a document: a read leaves the digest as it was.
 *
 *   READS                     the rows
 *   outline(doc, id?) / page(doc, screen, options, world) / changeSet(doc, world, note) / entryOf(catalog, name)
 *
 * `ctx` is `{ doc, world, handles, table, session }`: `table` every row (for `describe`), `session` `{ history, script, proposals }` as text sources.
 * `ids` is what a pipe hands to the next stage as `$_`, and what `--as=$name` keeps. A list is cut at 60 lines with a count of the rest,
 * so a large document never fills a model's context: narrow the read, or keep the set in a handle and act on the handle.
 * `world` gives the catalog (`describe <tag>`, `catalog`, `choose`, `check`), the constants and themes (`tokens`, `theme`), `version`.
 */
import { refuse, screenOf, owner, subtree, getPath } from './document.js';
import { moduleText } from './module.js';
import { print, resolve } from './print.js';
import { findings } from './gate.js';
import { targets } from './select.js';
import { word } from './spell.js';

/** @typedef {import('./document.js').Doc} Doc */
/** @typedef {import('./spell.js').Row & { summary: string, effect: 'read', needs?: string[], run: (a: any, ctx: any) => { text: string, ids?: string[], data?: any } }} Read   `data` is the read as plain data, whole where the text is capped; none where the text is the value (show, export, script) */

const CAP = 60;
/** @param {string[]} lines @param {string} [what] */
const capped = (lines, what = 'lines') => (lines.length > CAP ? [...lines.slice(0, CAP), `… and ${lines.length - CAP} more ${what}: narrow the read`] : lines).join('\n');
/** @param {Record<string, string | true>} attrs */
const attrText = (attrs) => Object.entries(attrs).map(([k, v]) => (v === true ? ` +${k}` : ` ${k}=${word(v)}`)).join('');
/** @param {string} s @param {number} n */
export const clip = (s, n = 72) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/** A screen or a node as an indented outline with every id. @param {Doc} doc @param {string} [id] @returns {string[]} */
export function outline(doc, id) {
  /** @type {string[]} */ const out = [];
  /** @param {string} n @param {number} depth */
  const node = (n, depth) => {
    const x = doc.nodes[n], pad = '  '.repeat(depth);
    if ('text' in x) { out.push(`${pad}@${n} ${JSON.stringify(clip(x.text))}`); return; }
    const b = x.bind ? ` {${[x.bind.each !== undefined ? `each=${x.bind.each}` : '', x.bind.text !== undefined ? `text=${x.bind.text}` : '', ...Object.entries(x.bind.attrs ?? {}).map(([k, v]) => `${k}=${v}`)].filter(Boolean).join(' ')}}` : '';
    out.push(`${pad}@${n} ${x.tag}${attrText(x.attrs)}${b}`);
    for (const c of x.children) node(c, depth + 1);
  };
  /** @param {import('./document.js').Screen} s */
  const screen = (s) => { out.push(`@${s.id} screen ${JSON.stringify(s.name)}${Object.keys(s.states).length ? ` states: ${Object.keys(s.states).join(', ')}` : ''}`); for (const c of s.children) node(c, 1); };
  if (id === undefined) { for (const s of doc.screens) screen(s); if (!doc.screens.length) out.push('no screen yet: screen add @home "Home"'); return out; }
  const s = screenOf(doc, id);
  if (s) screen(s); else if (Object.hasOwn(doc.nodes, id)) node(id, 0); else refuse('unknown-id', `@${id} is no screen or node of this document; tree lists them all`);
  return out;
}

/** A node with what is inside it, or a screen with its nodes, as plain data: what `outline` writes. @param {Doc} doc @param {string} id @returns {any} */
export function branch(doc, id) {
  const s = screenOf(doc, id), { children, ...own } = structuredClone(/** @type {any} */ (s ?? doc.nodes[id]));
  return s ? { ...own, children: s.children.map((c) => branch(doc, c)) } : { ...own, ...(children ? { children: children.map((/** @type {string} */ c) => branch(doc, c)) } : {}) };
}

/** The catalog's entry for a tag, a private component's tag, or a pattern (its selector or id). @param {any} catalog @param {string} name */
export function entryOf(catalog, name) {
  for (const layer of ['components', 'blocks', 'shells']) for (const e of catalog[layer] ?? []) { if (e.tag === name) return { layer, entry: e }; for (const p of e.private ?? []) if (p.tag === name) return { layer: 'private', entry: p }; }
  const p = (catalog.patterns ?? []).find((/** @type {any} */ x) => x.selector === name || x.id === name || `pattern-${x.id}` === name);
  return p ? { layer: 'patterns', entry: p } : null;
}
/** @param {any} catalog @param {string} name */
function describeTag(catalog, name) {
  const hit = entryOf(catalog, name);
  if (!hit) return null;
  const e = hit.entry, out = [`${e.tag ?? e.selector}: ${e.summary}`, `use: ${e.use}`];
  for (const a of e.avoid ?? []) out.push(`avoid when: ${a.when} → ${a.instead}`);
  if (e.status === 'experimental') out.push('status: experimental');
  if (e.props?.length) { out.push('props:'); for (const p of e.props) out.push(`  ${p.name}${p.required ? ' (required)' : ''}: ${p.type === 'enum' ? p.values.join(' | ') : p.type}${p.default !== undefined && p.default !== '' && p.default !== false ? `, default ${p.default}` : ''}${p.note ? `. ${clip(p.note, 140)}` : ''}`); }
  if (e.children?.length) { out.push('inside:'); for (const c of e.children) out.push(`  ${c.part === '' ? 'children' : `data-part=${c.part}`} (by the ${c.by}${c.count ? `, ${c.count}` : ''})${c.accepts ? ` accepts ${c.accepts.join(', ')}` : ''}: ${clip(c.what, 160)}`); }
  for (const r of e.regions ?? []) out.push(`  region data-part=${r.part}${r.required ? ' (required)' : ''}: ${clip(r.what, 160)}`);
  if (e.within?.length) out.push(`only within: ${e.within.join(', ')}`);
  for (const r of e.rules ?? []) out.push(`rule ${r.id}: ${r.text}`);
  const ex = e.examples?.[0]?.markup ?? e.example;
  if (ex) out.push(`example: ${ex}`);
  return out.join('\n');
}

/** The kit's files that tags and patterns need: `used` the tags, `classes` each `tag.class`. @param {any} catalog @param {Set<string>} used @param {Set<string>} classes */
function loads(catalog, used, classes) {
  /** @type {string[]} */ const css = [], defines = [], scripts = [];
  const load = (/** @type {any} */ e) => { for (const f of e.load?.css ?? []) if (!css.includes(f)) css.push(f); if (e.load?.define && !defines.includes(e.load.define)) defines.push(e.load.define); if (e.load?.script && !scripts.includes(e.load.script)) scripts.push(e.load.script); };
  for (const layer of ['components', 'blocks', 'shells']) for (const e of catalog[layer] ?? []) { if (used.has(e.tag)) load(e); for (const p of e.private ?? []) if (used.has(p.tag)) load(p); }
  for (const p of catalog.patterns ?? []) if (classes.has(p.selector)) load(p);
  return { css, defines, scripts };
}
/** Where the files are (D225): a world that names them (an installed package: specifiers to CDN addresses) says so; else the repo's paths under base. @param {any} world @param {string} base */
const places = (world, base) => {
  // From a clone an address is a folder: base=cdn is a word only the installed package knows, and joined to a path it names no file.
  if (!world.files && base && !base.endsWith('/')) refuse('parse', `base=${base} names no folder: give the address the files are served under, ending in / (base=cdn works only from the installed package)`, 'export @home base=/');
  return {
    tokenFiles: /** @type {(id: string) => string[]} */ (world.files?.tokens ?? ((/** @type {string} */ id) => ['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', ...(id === 'affine' ? [] : [`tokens/tokens.theme-${id}.css`]), 'tokens/reset.css'])),
    href: /** @type {(f: string) => string} */ (world.files?.href ?? ((/** @type {string} */ f) => base + f)),
  };
};
const rootOf = (/** @type {any} */ world, /** @type {string} */ theme) => world.themeAttributes?.[theme] ?? { 'data-affine-theme': theme };
/** A repo path as the published package's specifier; a specifier as it is. @param {string} f */
const specifier = (f) => (f.startsWith('@') ? f : `@affine-ui/${f.replace(/^tokens\/tokens\.theme-/, 'tokens/themes/').replace(/^tokens\/tokens\./, 'tokens/')}`);

/** A screen as a module that draws live data (module.js). It loads what any state may draw. Without `base` it imports the packages by name, for a bundler or an import map. @param {Doc} doc @param {string} screen @param {{ state?: string, base?: string }} options @param {any} world */
export function asModule(doc, screen, { state, base }, world) {
  const s = /** @type {import('./document.js').Screen} */ (screenOf(doc, screen)), used = new Set(), classes = new Set();
  const { tokenFiles, href } = places(world, base ?? '/'), name = base === undefined ? specifier : href;
  const see = (/** @type {string} */ id) => {
    const n = doc.nodes[id]; if (!('tag' in n)) return;
    used.add(n.tag); for (const c of [n.attrs.class, ...Object.values(s.states).map((st) => st.patches[id]?.attrs?.class)]) if (typeof c === 'string') for (const k of c.split(/\s+/)) classes.add(`${n.tag}.${k}`);
    n.children.forEach(see);
  };
  s.children.forEach(see);
  const { css, defines, scripts } = loads(world.catalog ?? {}, used, classes), shells = new Set((world.catalog?.shells ?? []).map((/** @type {any} */ e) => e.tag));
  return moduleText(doc, screen, { state, css: [...tokenFiles(doc.theme.id), ...css].map(name), defines: defines.map(name), scripts: scripts.map(name), html: name(world.files ? '@affine-ui/kit/core/html.js' : 'kit/core/html.js'),
    root: rootOf(world, doc.theme.id), version: world.version, framed: s.children.some((c) => { const n = doc.nodes[c]; return 'tag' in n && shells.has(n.tag); }) });
}

/** A screen in a state as a whole page: the token files, the theme, each used tag's stylesheet and define file, then the markup. A world with `files` ({ tokens(theme), href(path) }) names the token files and the address of each; without, the repo's paths under `base`. @param {Doc} doc @param {string} screen @param {{ state?: string, base?: string }} options @param {any} world */
export function page(doc, screen, { state = 'base', base = '/' } = {}, world) {
  const { markup, problems } = print(doc, screen, { state });
  if (problems.length) refuse('binding', `@${screen} does not print whole: ${problems[0].message}`);
  const s = /** @type {import('./document.js').Screen} */ (screenOf(doc, screen)), catalog = world.catalog ?? {};
  const used = new Set(), classes = new Set();
  const seen = (/** @type {string} */ html) => { for (const m of html.matchAll(/<([a-z][a-z0-9-]*)((?:\s+[^<>]*?)?)>/g)) { used.add(m[1]); const c = /\sclass="([^"]*)"/.exec(m[2]); if (c) for (const k of c[1].split(/\s+/)) classes.add(`${m[1]}.${k}`); } };
  seen(markup);
  const { css, defines, scripts } = loads(catalog, used, classes);
  // A shell is the frame of a page (kit/shells): a screen whose top-level node is one takes the whole viewport, so the page's body keeps no margin of
  // its own. A shell inside another element is a specimen, sized by what holds it.
  const { tree } = resolve(doc, screen, state);
  const shells = new Set((catalog.shells ?? []).map((/** @type {any} */ e) => e.tag)), framed = tree.some((n) => 'tag' in n && shells.has(n.tag));
  const esc = (/** @type {string} */ t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const theme = doc.theme.id, attrs = Object.entries(rootOf(world, theme)).map(([k, v]) => ` ${k}="${esc(String(v))}"`).join('');
  const { tokenFiles, href } = places(world, base);
  const tokens = Object.entries(doc.theme.tokens);
  return ['<!doctype html>', `<html lang="en"${attrs}>`, '<head>', '  <meta charset="utf-8">', '  <meta name="viewport" content="width=device-width, initial-scale=1">', `  <title>${esc(doc.name)}: ${esc(s.name)}${state === 'base' ? '' : `, ${esc(state)}`}</title>`,
    ...[...tokenFiles(theme), ...css].map((f) => `  <link rel="stylesheet" href="${esc(href(f))}">`),
    ...(framed ? ['  <style>body { margin: 0; }</style>'] : []),
    ...(tokens.length ? [`  <style>:root[data-affine-theme="${esc(theme)}"] { ${tokens.map(([k, v]) => `${k}: ${v.replace(/[;{}<]/g, '')};`).join(' ')} }</style>`] : []),
    ...defines.map((f) => `  <script type="module" src="${esc(href(f))}"></script>`),
    ...(scripts.length ? [`  <!-- pattern scripts a page's own code imports: ${scripts.join(', ')} -->`] : []),
    '</head>', '<body>', markup, '</body>', '</html>', ''].join('\n');
}

/** The document's changed constants as a jig change set (jig.changeset/1), which `affine-ui-theme` and the jig read. @param {Doc} doc @param {any} world @param {string} note */
export function changeSet(doc, world, note) {
  const own = world.themeConstants?.[doc.theme.id] ?? {};
  return { $schema: 'jig.changeset/1', kind: 'system', base: { system: 'affine-ui', version: world.version ?? null }, context: { theme: doc.theme.id },
    changes: Object.entries(doc.theme.tokens).map(([name, to]) => { const c = (world.constants ?? []).find((/** @type {any} */ x) => x.name === name); return { path: name, label: name, from: own[name] ?? c?.default, to, home: c ? `tokens/${c.group}/${c.group}.css ${name}` : null }; }),
    overrides: [], note };
}

/** A command's row in short, as `describe` gives it; registry.json holds it whole. @param {any} r */
const asData = ({ name, effect, summary, example }) => ({ name, effect, summary, example });

/** @type {Read[]} */
export const READS = [
  { name: 'tree', words: ['tree'], effect: 'read', summary: 'The document, a screen or a node as an outline: every id, tag, attribute and bind.',
    params: [{ name: 'id', kind: 'id', optional: true }], example: 'tree @checkout',
    run: (a, { doc }) => { const lines = outline(doc, a.id); return { text: capped(lines, 'nodes'), ids: a.id && Object.hasOwn(doc.nodes, a.id) ? subtree(doc, a.id) : undefined, data: a.id ? branch(doc, a.id) : doc.screens.map((s) => branch(doc, s.id)) }; } },
  { name: 'show', words: ['show'], effect: 'read', summary: 'A screen or a node as markup, in a state if said; --ids writes each id as data-node.',
    params: [{ name: 'id', kind: 'id' }], keys: { state: 'state' }, flags: { ids: 'boolean' }, example: 'show @checkout state=error',
    run(a, { doc }) {
      const s = screenOf(doc, a.id) ?? owner(doc, a.id) ?? refuse('unknown-id', `@${a.id} is no screen or node of this document`);
      const { markup, problems } = print(doc, s.id, { state: a.state ?? 'base', ids: a.ids === true, ...(s.id === a.id ? {} : { only: a.id }) });
      return { text: [markup, ...problems.map((p) => `problem: ${p.message}`)].join('\n') };
    } },
  { name: 'find', words: ['find'], effect: 'read', summary: 'The nodes a target names; --as=$name keeps the set under a name for later lines.',
    params: [{ name: 'targets', kind: 'target' }], flags: { as: 'handle' }, example: 'find @checkout >> ui-button[variant=primary] --as=$main',
    run(a, { doc, handles }) { const ids = targets(doc, a.targets, handles); return { text: capped([`${ids.length} node${ids.length === 1 ? '' : 's'}${a.as ? `, kept as $${a.as}` : ''}`, ...ids.map((id) => { const n = doc.nodes[id]; return `@${id} ${'text' in n ? JSON.stringify(clip(n.text)) : n.tag + attrText(n.attrs)}`; })], 'nodes'), ids, data: ids.map((id) => { const { children, ...n } = structuredClone(/** @type {any} */ (doc.nodes[id])); return n; }) }; } },
  { name: 'screens', words: ['screens'], effect: 'read', summary: 'Every screen: its id, name, states and how many nodes it holds.', example: 'screens',
    run: (a, { doc }) => ({ text: doc.screens.length ? doc.screens.map((s) => `@${s.id} ${JSON.stringify(s.name)}: ${s.children.flatMap((c) => subtree(doc, c)).length} nodes; states: base${Object.keys(s.states).map((n) => ', ' + n).join('')}`).join('\n') : 'no screen yet: screen add @home "Home"', data: doc.screens.map((s) => ({ id: s.id, name: s.name, states: ['base', ...Object.keys(s.states)], nodes: s.children.flatMap((c) => subtree(doc, c)).length })) }) },
  { name: 'states', words: ['states'], effect: 'read', summary: 'A screen\'s states: what each changes on which node, and its data.',
    params: [{ name: 'screen', kind: 'id' }], example: 'states @checkout',
    run(a, { doc }) {
      const s = screenOf(doc, a.screen) ?? refuse('unknown-id', `@${a.screen} is no screen of this document`);
      const out = ['base: the screen as built'];
      for (const [name, st] of Object.entries(s.states)) { out.push(`${name}:`); for (const [node, p] of Object.entries(st.patches)) out.push(`  @${node}${p.hidden ? ' hidden' : p.hidden === false ? ' shown' : ''}${p.text !== undefined ? ` text ${JSON.stringify(clip(p.text))}` : ''}${Object.entries(p.attrs ?? {}).map(([k, v]) => (v === null ? ` -${k}` : v === true ? ` +${k}` : ` ${k}=${word(v)}`)).join('')}`); if (Object.keys(st.data).length) out.push(`  data ${clip(JSON.stringify(st.data), 160)}`); }
      return { text: capped(out), data: structuredClone(s.states) };
    } },
  { name: 'flows', words: ['flows'], effect: 'read', summary: 'Every flow: from which node of which screen, on which event, to which screen and state.', example: 'flows',
    run: (a, { doc }) => ({ text: Object.keys(doc.flows).length ? capped(Object.values(doc.flows).map((f) => `@${f.id}: @${owner(doc, f.from)?.id} @${f.from} ${f.on} → @${f.to}${f.state ? ` (${f.state})` : ''}`), 'flows') : 'no flow yet: flow add from @node to @screen', data: Object.values(doc.flows).map((f) => ({ ...f, screen: owner(doc, f.from)?.id })) }) },
  { name: 'theme', words: ['theme'], effect: 'read', needs: ['tokens'], summary: 'The theme in use, the constants changed over it, and the themes there are.', example: 'theme',
    run: (a, { doc, world }) => ({ text: [`theme: ${doc.theme.id}`, ...Object.entries(doc.theme.tokens).map(([k, v]) => `  ${k}: ${v}`), `themes: ${(world.themes ?? []).join(', ')}`].join('\n'), data: { id: doc.theme.id, tokens: { ...doc.theme.tokens }, themes: [...(world.themes ?? [])] } }) },
  { name: 'theme export', words: ['theme', 'export'], effect: 'read', needs: ['tokens'], summary: 'The changed constants as a jig change set (JSON), which the jig and affine-ui-theme read; the text is its note.',
    params: [{ name: 'note', kind: 'text' }], example: 'theme export "A larger slot for the kiosk"',
    run(a, { doc, world }) { if (!Object.keys(doc.theme.tokens).length) refuse('theme', 'no constant is changed, so there is no change set: token set changes one'); if (!a.note.trim()) refuse('theme', 'a change set needs its note: the reason for the changes'); const set = changeSet(doc, world, a.note.trim()); return { text: JSON.stringify(set, null, 2), data: set }; } },
  { name: 'tokens', words: ['tokens'], effect: 'read', needs: ['tokens'], summary: 'The constants of the token system (the inputs a document may change), with their defaults; a word narrows the list.',
    params: [{ name: 'filter', kind: 'word', optional: true }], example: 'tokens radius',
    run(a, { doc, world }) { const list = (world.constants ?? []).filter((/** @type {any} */ c) => !a.filter || c.name.includes(a.filter) || c.group === a.filter); return { text: list.length ? capped(list.map((/** @type {any} */ c) => `${c.name.slice(2)}: ${Object.hasOwn(doc.theme.tokens, c.name) ? `${doc.theme.tokens[c.name]} (default ${c.default})` : c.default}${c.note ? `. ${clip(c.note, 110)}` : ''}`), 'constants') : `no constant matches ${a.filter}: the groups are ${[...new Set((world.constants ?? []).map((/** @type {any} */ c) => c.group))].join(', ')}`, data: list.map((/** @type {any} */ c) => ({ ...c, value: doc.theme.tokens[c.name] ?? c.default })) }; } },
  { name: 'data', words: ['data'], effect: 'read', summary: 'The sample data, whole or at a path.',
    params: [{ name: 'path', kind: 'word', optional: true }], example: 'data orders.0',
    run(a, { doc }) { const v = a.path === undefined ? doc.data : getPath(doc.data, a.path); if (v === undefined) refuse('path', `${a.path} is not in the data: its top keys are ${Object.keys(doc.data).join(', ') || 'none yet'}`, 'data set user.name "Ada"'); return { text: clip(JSON.stringify(v, null, 1), 4000), data: v }; } },
  { name: 'check', words: ['check'], effect: 'read', needs: ['catalog'], summary: 'What the kit\'s validator says of every screen in every state: errors with a fix, and advice.',
    params: [{ name: 'screen', kind: 'id', optional: true }], example: 'check @checkout',
    run(a, { doc, world }) {
      if (a.screen !== undefined && !screenOf(doc, a.screen)) refuse('unknown-id', `@${a.screen} is no screen of this document`);
      const all = findings(doc, world, a.screen ? { screens: [a.screen] } : {}), errors = all.filter((f) => f.severity === 'error');
      const out = all.flatMap((f) => [`${f.severity} ${f.code} ${f.node ? `@${f.node}` : ''} in @${f.screen}${f.state === 'base' ? '' : ` (${f.state})`}: ${f.message}`, ...f.fixes.slice(0, 1).map((x) => `  fix, ${x.title}: ${x.fix}`)]);
      return { text: capped([...out, `${errors.length} error${errors.length === 1 ? '' : 's'}, ${all.length - errors.length} advice`]), data: all };
    } },
  { name: 'export', words: ['export'], effect: 'read', needs: ['catalog'], summary: 'A screen in a state as a whole HTML page: token files, theme, each used element\'s files, then the markup. base= says where tokens/ and kit/ are served. as=module: a JavaScript module that draws every state from live data.',
    params: [{ name: 'screen', kind: 'id' }], keys: { state: 'state', base: 'base', as: 'as' }, example: 'export @checkout state=error base=/',
    run(a, { doc, world }) { if (!screenOf(doc, a.screen)) refuse('unknown-id', `@${a.screen} is no screen of this document`); if (a.as !== undefined && a.as !== 'module') refuse('parse', `export writes a page, or a module with as=module; it has no as=${a.as}`, 'export @checkout as=module'); const bad = findings(doc, world, { screens: [a.screen] }).filter((f) => f.severity === 'error' && (a.as === 'module' || f.state === (a.state ?? 'base'))); if (bad.length) refuse('invalid', `@${a.screen} has ${bad.length} error${bad.length === 1 ? '' : 's'}, so it is not exported: ${bad[0].message}; read them all with: check @${a.screen}`); return { text: (a.as === 'module' ? asModule : page)(doc, a.screen, { state: a.state, base: a.base }, world) }; } },
  { name: 'catalog', words: ['catalog'], effect: 'read', needs: ['catalog'], summary: 'What the kit has: every component, pattern, block and shell in a line; a word narrows by kind or name.',
    params: [{ name: 'filter', kind: 'word', optional: true }], example: 'catalog form-control',
    run(a, { world }) {
      const c = world.catalog, f = a.filter, keep = (/** @type {any} */ e) => !f || (e.kinds ?? []).includes(f) || (e.tag ?? e.selector).includes(f);
      const out = [...(c.components ?? []).filter(keep).map((/** @type {any} */ e) => `${e.tag}: ${clip(e.use, 110)}`), ...(c.patterns ?? []).filter(keep).map((/** @type {any} */ e) => `${e.selector} (pattern): ${clip(e.use, 100)}`), ...(c.blocks ?? []).filter(keep).map((/** @type {any} */ e) => `${e.tag} (block): ${clip(e.use, 100)}`), ...(c.shells ?? []).filter(keep).map((/** @type {any} */ e) => `${e.tag} (shell): ${clip(e.use, 100)}`)];
      return { text: out.length ? [...out, 'describe <tag> gives one in full'].join('\n') : `nothing matches ${f}: the kinds are ${(c.kinds ?? []).join(', ')}`,
        data: ['components', 'patterns', 'blocks', 'shells'].flatMap((layer) => (c[layer] ?? []).filter(keep).map((/** @type {any} */ e) => ({ name: e.tag ?? e.selector, layer, use: e.use }))) };
    } },
  { name: 'choose', words: ['choose'], effect: 'read', needs: ['catalog'], summary: 'Which element to use when: the kit\'s choices, each a question and its answers; a word narrows them.',
    params: [{ name: 'filter', kind: 'word', optional: true }], example: 'choose click',
    run(a, { world }) { const list = (world.catalog.choices ?? []).filter((/** @type {any} */ c) => !a.filter || c.id.includes(a.filter) || c.question.toLowerCase().includes(a.filter.toLowerCase())); return { text: list.length ? list.flatMap((/** @type {any} */ c) => [`${c.id}: ${c.question}`, ...c.options.map((/** @type {any} */ o) => `  ${o.when} → ${o.use}`)]).join('\n') : `no choice matches ${a.filter}: the choices are ${(world.catalog.choices ?? []).map((/** @type {any} */ c) => c.id).join(', ')}`, data: list }; } },
  { name: 'describe', words: ['describe'], effect: 'read', summary: 'With nothing: every command in a line. With a command: its spelling in full. With a tag: what the kit says of it.',
    params: [{ name: 'topic', kind: 'word', optional: true }, { name: 'more', kind: 'word', optional: true }], example: 'describe ui-button',
    run(a, { table, world, ops }) {
      if (a.topic === undefined) return { text: [...table.map((/** @type {any} */ r) => `${r.words.join(' ')}: ${r.summary}`), '', 'A line: words, @ids, key=value, +on, -off, "text", then -- and why. Several edits as one: a ; b. A set: find … | set $_ …', 'describe <command> spells one in full; describe <tag> reads the kit; catalog lists the kit; choose picks an element.'].join('\n'), data: table.map(asData) };
      const name = a.more === undefined ? a.topic : `${a.topic} ${a.more}`, rows = table.filter((/** @type {any} */ r) => r.name === name || (a.more === undefined && r.words[0] === a.topic));
      if (rows.length) return { text: rows.map((/** @type {any} */ r) => {
        const out = [`${r.words.join(' ')}: ${r.summary}`, `  line: ${[r.words.join(' '), ...(r.params ?? []).map((/** @type {any} */ p) => (p.optional ? `[${p.kind === 'id' ? '@' : ''}${p.name}]` : `<${p.kind === 'id' ? '@' : ''}${p.name}>`)), ...Object.entries(r.preps ?? {}).map(([w, p]) => `[${w} @${/** @type {any} */ (p).name}]`), ...Object.keys(r.keys ?? {}).map((k) => `[${k}=…]`), ...(r.rest ? ['[key=value +on -off …]'] : []), ...Object.entries(r.flags ?? {}).map(([k, v]) => (v === 'boolean' ? `[--${k}]` : `[--${k}=${v === 'handle' ? '$name' : 'value'}]`))].join(' ')}`, `  effect: ${r.effect}${r.needs?.length ? `; needs ${r.needs.join(', ')}` : ''}`];
        if (r.op) { const op = ops[r.op]; out.push(`  primitive step: ${r.op} ${JSON.stringify(op.args.properties ? Object.fromEntries(Object.entries(op.args.properties).map(([k, v]) => [k, /** @type {any} */ (v).type ?? 'any'])) : {})}${op.hints.destructive ? ', destructive' : ''}${op.hints.idempotent ? ', idempotent' : ''}${op.inverse ? `, taken back by ${op.inverse}` : ''}`); }
        out.push(`  example: ${r.example}`);
        return out.join('\n');
      }).join('\n'), data: rows.map(asData) };
      const tag = world.catalog ? describeTag(world.catalog, name) : null;
      if (tag) return { text: tag, data: entryOf(world.catalog, name)?.entry };
      return refuse('describe', `${name} is no command${world.catalog ? ' and nothing of the kit' : ''}: describe lists the commands${world.catalog ? ', catalog the kit' : ''}`, 'describe add');
    } },
];
