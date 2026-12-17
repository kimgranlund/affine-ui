// Rules of the examples section: what the README says against the packages, the examples and the manifests.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAW_PREFIX, agentSection, markdownBlocks, toCdnText } from '../build/readme.mjs';
import { stripCss } from '../strip.mjs';
import { REPO_URL, resolveExport } from './package-rules.mjs';
import { PACKAGES, packageName } from '../build/package-paths.mjs';

/** What an example's address starts with where it is served from this repo; the README shows the CDN in its place. */
export const EXAMPLE_LOCAL = '../../dist/packages/';
/** The one folder of examples with no README block (L-442): whole pages by kind, each file's path named in the README's prose, which the rule below holds. */
export const PAGES_FOLDER = 'pages';
/** The H2 headings of the README, in order. */
export const README_HEADINGS = ['For coding agents', 'Getting started', 'Theming', 'Reference', 'Browser support', 'Changelog', 'Credits', 'License'];
/**
 * What is wrong with the README's blocks against the example files. `files` maps a repo path to its text, `ran` a path to what the validator prints for it, `folders` the example folders.
 * A `file` block equals its file (a `cdn` one with the local address replaced by the CDN's at `version`, and the file must hold the local address); a `run` block equals the printed output; each marker is followed by a fence; each folder has a block.
 */
export function exampleProblems(readme, { files, ran, folders, version }) {
  const { blocks, orphans, unclosed } = markdownBlocks(readme), problems = [];
  if (unclosed) problems.push(`README line ${unclosed}: a code fence never closes`);
  for (const l of orphans) problems.push(`README line ${l}: a marker comment is not followed by a code fence`);
  for (const b of blocks) {
    if (!b.marker) continue;
    const { kind, path, cdn: toCdn } = b.marker, where = `README line ${b.line} (${path})`;
    let want;
    if (kind === 'file') {
      if (files[path] === undefined) { problems.push(`${where}: no such example file`); continue; }
      if (toCdn && !files[path].includes(EXAMPLE_LOCAL)) { problems.push(`${where}: marked cdn, but the file has no ${EXAMPLE_LOCAL} address to replace`); continue; }
      want = toCdn ? toCdnText(files[path], version) : files[path];
    } else {
      if (ran[path] === undefined) { problems.push(`${where}: the validator was not run on it`); continue; }
      want = ran[path];
    }
    const got = b.body.replace(/\s+$/, ''), exp = want.replace(/\s+$/, '');
    if (got !== exp) {
      const a = got.split('\n'), c = exp.split('\n'), i = a.findIndex((x, k) => x !== c[k]);
      const k = i < 0 ? Math.min(a.length, c.length) : i;
      problems.push(`${where}: the block differs from ${kind === 'run' ? 'the validator\'s output' : 'the file'} at its line ${k + 1} (block: ${JSON.stringify(a[k] ?? '(ends)')}, expected: ${JSON.stringify(c[k] ?? '(ends)')})`);
    }
  }
  for (const f of folders) if (f !== PAGES_FOLDER && !blocks.some((b) => b.marker?.path.startsWith(`examples/${f}/`))) problems.push(`examples/${f}/ has no block in the README`); // the pages are whole documents named one by one in the README's prose, below, not a block each (L-442)
  // every example file is a block's file, or the README names its whole path outside a fence (a dropped marker leaves a file the README no longer holds equal)
  const prose = markdownBlocks(readme).outside.map((l) => l.text).join('\n');
  for (const path of Object.keys(files)) if (path.startsWith('examples/') && !blocks.some((b) => b.marker?.path === path) && !prose.includes(path)) problems.push(`${path} is in no block of the README and its path is named nowhere in it: restore its marker, or name the file`);
  return problems;
}
/**
 * The README's blocks with no marker that import from the kit: each imported name must be exported by the built file it comes from, and each name the block calls must be one it imported.
 * `exportsOf(specifier)` returns the names a built file exports (`default` for a default export), or null when the file does not exist.
 */
export function snippetProblems(readme, exportsOf) {
  const problems = [];
  for (const b of markdownBlocks(readme).blocks) {
    if (b.marker || !/^(js|javascript|html)$/.test(b.lang)) continue;
    const imports = [...b.body.matchAll(/import\s+(?:(\w+)|\{([^}]*)\})\s+from\s+['"](@affine-ui\/[^'"]+)['"]/g)];
    if (!imports.length) continue;
    const local = new Set();
    for (const [, def, named, spec] of imports) {
      const have = exportsOf(spec);
      if (!have) { problems.push(`README line ${b.line}: ${spec} is not a file of the built package`); continue; }
      if (def) { local.add(def); if (!have.includes('default')) problems.push(`README line ${b.line}: ${spec} has no default export`); }
      for (const n of (named ?? '').split(',').map((s) => s.trim()).filter(Boolean)) { local.add(n.split(/\s+as\s+/).pop()); if (!have.includes(n.split(/\s+as\s+/)[0])) problems.push(`README line ${b.line}: ${spec} does not export ${n}`); }
    }
    const code = b.body.replace(/^\s*import[^;]*;/gm, '');
    for (const m of code.matchAll(/(?<![\w.$])([A-Za-z_$][\w$]*)\s*\(/g)) if (!local.has(m[1]) && !/^(if|for|while|switch|catch|function)$/.test(m[1])) problems.push(`README line ${b.line}: it calls ${m[1]}(), which it does not import`);
  }
  return problems;
}
/**
 * The commands the README shows that run a tool: a line of a code fence, or a code span, that starts \`npx\` or \`npm run\` (after an optional \`cat <file> |\`) and names validate, esbuild or affine-ui-compose (D225).
 * Each is `{ cmd, tool, mode }`: mode is `alias` when it points esbuild at the built packages, `fetch` for \`npx -p\`, `clone` for \`npm run validate\`, else `project`.
 */
export function toolCommands(readme) {
  const found = new Set();
  for (const b of markdownBlocks(readme).blocks) for (const l of b.body.split('\n')) { const s = l.trim(); if (/^(?:cat \S+ \| )?(npx|npm run) .*(validat|esbuild|affine-ui-compose)/.test(s)) found.add(s); }
  for (const l of markdownBlocks(readme).outside) for (const m of l.text.matchAll(/`((?:cat \S+ \| )?(?:npx|npm run) [^`]*(?:validat|esbuild|affine-ui-compose)[^`]*)`/g)) found.add(m[1]);
  return [...found].map((cmd) => ({ cmd, tool: /affine-ui-compose/.test(cmd) ? 'compose' : /esbuild/.test(cmd) ? 'esbuild' : 'validate', mode: /^npm run /.test(cmd) ? 'clone' : /--alias:/.test(cmd) ? 'alias' : /^npx -p /.test(cmd) ? 'fetch' : 'project' }));
}
/** The stylesheets an example's \`styles.css\` imports (in order) against what the catalog's \`load.css\` lists ask of each tag the app uses. \`tags\` come from the app's source. */
export function styleCoverageProblems(stylesCss, appSource, catalog) {
  const problems = [], imported = [...stylesCss.matchAll(/@import\s+(?:url\()?['"]([^'"]+)['"]/g)].map((m) => m[1]);
  for (const need of ['reset.css', 'geometry.css', 'color.css']) if (!imported.includes(`@affine-ui/tokens/${need}`)) problems.push(`styles.css does not import @affine-ui/tokens/${need}`);
  const tags = [...new Set([...appSource.matchAll(/<(ui-[a-z0-9-]+)/g)].map((m) => m[1]))];
  if (!tags.length) problems.push('the app uses no ui- tag');
  for (const tag of tags) {
    const entry = (catalog.components ?? []).find((c) => c.tag === tag);
    if (!entry) { problems.push(`${tag} is not in the catalog`); continue; }
    for (const css of entry.load?.css ?? []) if (!imported.includes(css)) problems.push(`styles.css does not import ${css}, which ${tag} needs`);
  }
  return problems;
}
/** The README's shape: length, one H1, the H2s in order, no hand-written counts, the first line of the agent section, the one-liner. */
export function readmeShapeProblems(readme, description) {
  const problems = [], { outside } = markdownBlocks(readme), n = readme.replace(/\n$/, '').split('\n').length;
  if (n < 250 || n > 400) problems.push(`the README is ${n} lines; it is held to 250 to 400: move reference to a link`);
  if (outside.filter((l) => /^# /.test(l.text)).length !== 1 || outside[0]?.text !== '# Affine UI') problems.push('the README has one H1, "# Affine UI", first');
  const h2 = outside.filter((l) => /^## /.test(l.text)).map((l) => l.text.slice(3));
  if (h2.join('|') !== README_HEADINGS.join('|')) problems.push(`the README's H2 headings are ${h2.join(', ') || 'none'}; they must be ${README_HEADINGS.join(', ')}`);
  for (const l of outside) { const m = /\b\d[\d,]*\s+(components?|patterns?|blocks?|shells?|tokens?|themes?|families|elements|tags|files|groups)\b/i.exec(l.text); if (m) problems.push(`README line ${l.line}: a hand-written count ("${m[0]}"): counts live in generated files`); }
  const section = agentSection(readme), first = section.slice(1).find((l) => l.trim());
  if (!first || !first.includes('`AGENTS.md` is for changing Affine itself')) problems.push('the first line of "For coding agents" must say that `AGENTS.md` is for changing Affine itself');
  if (!section.join('\n').includes(RAW_PREFIX)) problems.push(`"For coding agents" must give the raw prefix ${RAW_PREFIX}`);
  const one = outside.find((l) => /^Affine UI is /.test(l.text))?.text ?? '';
  if (!description || !one.toLowerCase().includes(description.toLowerCase())) problems.push('the README\'s "Affine UI is …" line must hold package.json\'s description');
  return problems;
}
/** Relative links of a markdown text (outside fences) that name nothing, or a generated file or folder. `exists(path)` and `generated(path)` are the caller's. */
export function readmeLinkProblems(readme, { exists, generated }) {
  const problems = [];
  for (const { text, line } of markdownBlocks(readme).outside) for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const target = m[1].split('#')[0];
    if (!target || /^(https?:|mailto:)/i.test(target)) continue;
    if (!exists(target)) problems.push(`README line ${line}: the link ${target} names no file`);
    else if (generated(target)) problems.push(`README line ${line}: the link ${target} is a generated file, not in git: name it in a code span`);
  }
  return problems;
}
/**
 * Every CDN address and every package specifier the README names must be a file of the built package: `built` maps a package name to `{ pkg, disk }` (its package.json and its files).
 * The version in a CDN address is the root package's. A path is a file, a folder, or an export that resolves to a file.
 */
export function cdnProblems(readme, version, built) {
  const problems = [], seen = new Set();
  const land = (name, path) => {
    const b = built[name];
    if (!b) return `no built package ${name}`;
    if (path === '') return null;
    if (path.endsWith('/')) return b.disk.some((p) => p.startsWith(path)) ? null : `${name} has no folder ${path}`;
    if (b.disk.includes(path)) return null;
    const to = resolveExport(b.pkg, `./${path}`);
    return to && b.disk.includes(to) ? null : `${name} has no file or export ${path}`;
  };
  for (const m of readme.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/@affine-ui\/([\w-]+)@([^/\s"'`)<>]+)\/([^\s"'`)<>]*)/g)) {
    const [url, name, v, path] = m;
    if (seen.has(url)) continue; seen.add(url);
    if (v !== version) problems.push(`${url}: the version is ${v}, package.json says ${version}`);
    const why = land(name, path); if (why) problems.push(`${url}: ${why}`);
  }
  for (const m of readme.matchAll(/(?<![\w/@.:-])@affine-ui\/([\w-]+)\/([\w./-]*[\w])/g)) {
    const [spec, name, path] = m;
    if (seen.has(spec)) continue; seen.add(spec);
    const why = land(name, path); if (why) problems.push(`${spec}: ${why}`);
  }
  return problems;
}
/**
 * What is wrong with a package's llms.txt (L-463, agent-affordances A4), what a reader who opens the package's CDN root finds first: `text` as built ('' when there is none), `ctx` { name, version, built }.
 * It opens with `# @affine-ui/<name>` and a `> ` summary line, names the catalog's index.json at the version as the place to start, links each other package's llms.txt at the version,
 * and every CDN address in it is a file of a built package at that version; it writes no node_modules path. Each rule has a message of its own.
 */
export function packageLlmsProblems(text, { name, version, built }) {
  if (!text) return [`@affine-ui/${name} has no llms.txt at its root: a reader of its CDN folder finds no start`];
  const out = [], cdn = (pkg, path) => `https://cdn.jsdelivr.net/npm/@affine-ui/${pkg}@${version}/${path}`, lines = text.split('\n');
  if (lines[0] !== `# @affine-ui/${name}`) out.push(`its first line is not "# @affine-ui/${name}"`);
  if (!lines.some((l) => /^> \S/.test(l))) out.push('it has no "> " line that says what the package is');
  if (!text.includes(`(${cdn('catalog', 'index.json')})`)) out.push(`it does not link ${cdn('catalog', 'index.json')}, the place to start`);
  for (const other of PACKAGES.filter((n) => n !== name)) if (!text.includes(`(${cdn(other, 'llms.txt')})`)) out.push(`it does not link ${cdn(other, 'llms.txt')}`);
  for (const p of cdnProblems(text, version, built)) out.push(p);
  for (const m of text.matchAll(/node_modules\/@affine-ui\/[\w./-]*/g)) out.push(`it writes the path ${m[0]}: write its CDN address`);
  return out;
}
/** A word of the old names a package README must not use: the unpublished `affine-ui` and `affine-ui-catalog` packages, the old token file names, a spelled count of packages. */
const STALE_README = [[/\baffine-ui-catalog\b/, 'the old package name affine-ui-catalog'], [/(?<![@\w.-])affine-ui\/(?:kit|tokens|catalog)\b/, 'a path of the old unscoped package affine-ui'], [/\btokens\.(?:geometry|color|motion|palettes|theme)\b/, 'an old token file name (tokens.geometry.css is geometry.css)'], [/\b(?:two|three|four|five|six|both|\d+) (?:npm )?packages\b/i, 'a spelled count of packages (name them, or read PACKAGES: the count changes when one is added)'], [/\bFrom 0\.39\.0\b/, 'the "From 0.39.0" list, which lives in the CHANGELOG']];
/** Files a package README need not name: the package's own metadata and licence. */
const README_EXEMPT = ['package.json', 'README.md', 'LICENSE'];
/**
 * What is wrong with one of the package READMEs (L-304, D141, L-310), the text as built (`text`, `__VERSION__` filled) and its template (`template`):
 * the template holds no literal version; every version in the text outside a CDN address is `version`; each `@affine-ui/...` specifier and CDN address names a file or export of a built package, no `node_modules/@affine-ui/...` path is written (a page reads the CDN, a bundler the specifier), and each
 * `@affine-ui/<name>` outside an install line is one of the packages; the first cell of a table row names a file or a folder the package holds (`<x>` matches one name, `*` any text, a file's cell the whole name, a folder's what lies under it);
 * every top-level file and folder of the package is named by a code span outside a fence that is no specifier, address or `node_modules` path; an install line names only the packages and the README installs its own; it links the repository and,
 * apart, the root README; no stale wording; and per package: the catalog names each key of its `catalog.json` and says its `load` names exactly the packages the catalog's entries do, the tokens README names each face `fonts.css` imports and the
 * rows for `themes/<id>.css` and `groups/<id>.css` list exactly the registered ids. Each rule has a message of its own, so a fixture can name one.
 * `ctx`: { name, version, template, built (a package name to { pkg, disk }), catalogKeys, loadPackages (the package names every `load` holds), fontFamilies, themeIds, groupIds }.
 */
export function packageReadmeProblems(text, ctx) {
  const { name, version, template, built, catalogKeys = [], loadPackages = [], fontFamilies = [], themeIds = [], groupIds = [] } = ctx, out = [], disk = built[name].disk;
  const { blocks, outside } = markdownBlocks(text);
  const cdn = /https:\/\/cdn\.jsdelivr\.net\/npm\/@affine-ui\/\S+/g;
  if (/\b\d+\.\d+\.\d+\b/.test(template)) out.push(`the template holds a literal version (${/\b\d+\.\d+\.\d+\b/.exec(template)[0]}): write __VERSION__, which the build fills`);
  for (const m of text.replace(cdn, '').matchAll(/(?<![\d.])v?\d+\.\d+\.\d+(?!\d)/g)) if (m[0] !== version) { out.push(`the version ${m[0]} is not package.json's ${version}`); break; }
  for (const p of cdnProblems(text, version, built)) out.push(p);
  for (const m of text.matchAll(/node_modules\/@affine-ui\/[\w./-]*/g)) out.push(`it writes the path ${m[0]}: a page reads the CDN (https://cdn.jsdelivr.net/npm/@affine-ui/<package>@<version>/) and a bundler the bare specifier, never a folder of the reader's project`);
  for (const l of text.split('\n').filter((x) => !/npm install/.test(x))) for (const m of l.replace(cdn, '').matchAll(/@affine-ui\/([\w-]+)/g)) if (!PACKAGES.includes(m[1])) out.push(`it names @affine-ui/${m[1]}, which is not one of the packages`);
  const glob = (pat) => new RegExp(`^${pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/<[^>]+>/g, '[^/]+').replace(/\*/g, '.*')}${pat.endsWith('/') ? '' : '$'}`);
  const rows = outside.filter((l) => /^\|\s*`/.test(l.text));
  for (const { text: row } of rows) for (const m of (row.split('|')[1] ?? '').matchAll(/`([^`]+)`/g)) {
    const path = m[1].trim(); if (!/[./]/.test(path) || /\s/.test(path) || path.startsWith('<')) continue;
    const re = glob(path); if (!disk.some((p) => re.test(p))) out.push(`the table names \`${path}\`, which the built package does not hold`);
  }
  // a name counts as named by a code span of the prose or a table (a span that holds a specifier, an address or a node_modules path starts with none of a package's top-level names)
  const spans = outside.flatMap((l) => [...l.text.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()));
  const tops = [...new Set(disk.filter((p) => !README_EXEMPT.includes(p)).map((p) => (p.includes('/') ? `${p.split('/')[0]}/` : p)))];
  for (const t of tops) if (!spans.some((s) => (t.endsWith('/') ? s.startsWith(t) : s === t))) out.push(`the package holds ${t} and its README does not name it`);
  // a table cell after the first names files too: each is a file the package holds, by its path or its last part (`text-field.css` is components/text-field/text-field.css)
  for (const { text: row } of rows) for (const cell of row.split('|').slice(2)) for (const m of cell.matchAll(/`([^`]+)`/g)) {
    const path = m[1].trim(); if (!/\.(?:css|m?js|json|ts|md|html)$/.test(path) || /\s|[<*:]/.test(path) || /@affine-ui\/|node_modules\//.test(path) || path.startsWith('/')) continue;
    if (!disk.some((p) => p === path || p.endsWith(`/${path}`))) out.push(`a table cell after the first names \`${path}\`, which the built package does not hold`);
  }
  // a name a sentence says a file exports is one it exports: a file span followed by (`a`, `b`), or a row whose first cell is one file and a parenthesis in the row
  {
    const exportsOf = (rel) => { const b = built[name]; if (!b?.dir || !b.disk.includes(rel) || !/\.m?js$/.test(rel)) return null; const src = readFileSync(join(b.dir, rel), 'utf8'); return new Set([...src.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/g)].map((m) => m[1]).concat([...src.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/).pop()).filter(Boolean)))); };
    const ids = (group) => [...group.matchAll(/`([A-Za-z_$][\w$]*)`/g)].map((m) => m[1]);
    const check = (file, group, folder, where) => {
      const cands = disk.filter((p) => (p === file || p.endsWith(`/${file}`)) && (!folder || p.startsWith(folder)));
      if (!cands.length) return;
      for (const id of ids(group)) if (!cands.some((c) => exportsOf(c)?.has(id))) out.push(`${where} says ${file} exports ${id}, which it does not`);
    };
    for (const { text: l, line } of outside) {
      const first = l.startsWith('|') ? [...(l.split('|')[1] ?? '').matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()) : [], folder = first.length === 1 && first[0].endsWith('/') ? first[0] : '';
      for (const m of l.matchAll(/`([\w./-]+\.m?js)`\s*\(([^)]*)\)/g)) check(m[1], m[2], folder, `README line ${line}`);
      if (first.length === 1 && /^[\w./-]+\.m?js$/.test(first[0])) for (const g of l.split('|').slice(2).join('|').matchAll(/\(([^)]*)\)/g)) check(first[0], g[1], '', `README line ${line}`);
    }
  }
  // a JSX import source names a package with a jsx-runtime export
  for (const m of text.matchAll(/jsxImportSource:\s*"@affine-ui\/([\w-]+)"/g)) { const b = built[m[1]]; if (b && !(resolveExport(b.pkg, './jsx-runtime') && b.disk.includes(resolveExport(b.pkg, './jsx-runtime')))) out.push(`jsxImportSource names @affine-ui/${m[1]}, which has no jsx-runtime export`); }
  // a quick start that imports a component's stylesheet imports the three token files its size depends on (a ui-button is 30px at 14px text with them; 38px without geometry.css)
  for (const b of blocks) { if (b.marker || !/^(js|javascript)$/.test(b.lang) || !/@affine-ui\/kit\/components\/[\w-]+\/[\w-]+\.css/.test(b.body)) continue; for (const f of ['reset', 'geometry', 'color']) if (!b.body.includes(`@affine-ui/tokens/${f}.css`)) out.push(`the quick start at README line ${b.line} imports a component stylesheet and not @affine-ui/tokens/${f}.css`); }
  for (const m of text.matchAll(/npm install\s+(?:-\w+\s+)*([^\n`]+)/g)) for (const spec of m[1].trim().split(/\s+/).filter((x) => x.startsWith('@affine-ui/'))) if (!PACKAGES.some((n) => packageName(n) === spec)) out.push(`an install line names ${spec}, which is not one of the packages`);
  for (const m of text.matchAll(/npm install\s+(?:-\w+\s+)*([^\n`]+)/g)) for (const spec of m[1].trim().split(/\s+/).filter((x) => /^affine-ui(?:-[\w-]+)?(?:@\S*)?$/.test(x))) out.push(`an install line names ${spec}, the old unscoped package`);
  if (!new RegExp(`npm install[^\\n]*${packageName(name).replace('/', '\\/')}(?![\\w/-])`).test(text)) out.push(`no install line names ${packageName(name)}`);
  if (!text.includes(`(${REPO_URL})`)) out.push(`it does not link the repository (${REPO_URL})`);
  if (!text.includes(`(${REPO_URL}#readme)`)) out.push(`it does not link the root README (${REPO_URL}#readme)`);
  for (const [re, what] of STALE_README) if (re.test(text)) out.push(`stale wording: ${what}`);
  /** The ids a table row's second cell lists, in backticks. */
  const listed = (first) => { const row = rows.find((l) => l.text.startsWith(`| \`${first}`))?.text; return row ? [...(row.split('|')[2] ?? '').matchAll(/`([a-z][\w-]*)`/g)].map((m) => m[1]).sort() : null; };
  if (name === 'catalog') {
    for (const k of catalogKeys) if (!new RegExp(`\`${k}\``).test(text)) out.push(`catalog.json has the key ${k} and the README does not name it`);
    const line = text.split('\n').find((l) => /`load`/.test(l)) ?? '', said = [...new Set([...line.matchAll(/@affine-ui\/(\w+)/g)].map((m) => m[1]))].sort(), want = [...loadPackages].sort();
    if (said.join() !== want.join()) out.push(`the README says a \`load\` names ${said.join(', ') || 'no package'}, and the entries' names ${want.join(', ')}`);
  }
  if (name === 'tokens') {
    const at = text.split('\n').filter((l) => /`fonts\.css`/.test(l)).join(' '); let rest = at; for (const f of [...fontFamilies].sort((x, y) => y.length - x.length)) { if (!rest.includes(f)) out.push(`fonts.css imports ${f} and the README does not name it beside fonts.css`); rest = rest.replaceAll(f, ''); }
    for (const [first, ids, what] of [['themes/<id>.css', themeIds, 'themes'], ['groups/<id>.css', groupIds, 'token groups']]) {
      const got = listed(first), want = [...ids].sort();
      if (!got) out.push(`the table has no row for ${first}`);
      else if (got.join() !== want.join()) out.push(`the ${first} row lists the ${what} ${got.join(', ')}, and the registered ones are ${want.join(', ')}`);
    }
  }
  return out;
}
/** The theming example: each name its `:root` block sets is a token the built stylesheets declare, and the theme page names a registered theme, its file, and its attribute. */
export function themingProblems(pageHtml, themeHtml, { tokenText, themeIds, themeFileFor }) {
  const problems = [];
  const style = /<style>([\s\S]*?)<\/style>/i.exec(pageHtml)?.[1] ?? '';
  const root = /:root\s*\{([^}]*)\}/.exec(style)?.[1];
  const names = [...(root ?? '').matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]);
  if (!names.length) problems.push('the page has no `:root { --name: … }` block of overrides');
  for (const n of names) if (!new RegExp(`(^|[\\s;{])${n.replace(/[-]/g, '\\-')}\\s*:`).test(tokenText)) problems.push(`${n} is overridden but no built token stylesheet declares it`);
  const id = /<html[^>]*\sdata-affine-theme="([^"]+)"/i.exec(themeHtml)?.[1];
  if (!id) problems.push('the theme page has no data-affine-theme on <html>');
  else {
    if (!themeIds.includes(id)) problems.push(`the theme page names "${id}", which is not a registered theme`);
    if (!themeHtml.includes(themeFileFor(id))) problems.push(`the theme page does not link ${themeFileFor(id)}`);
  }
  return problems;
}
/**
 * What keeps a built package from pointing at the entry point (D217): its README's first paragraph under the title names `@affine-ui/catalog/index.json` with the CDN address at the package's version,
 * and its npm description starts by naming it. `readme` and `pkg` are the built package's README text and package.json object.
 */
export function entryPointProblems(name, readme, pkg) {
  const out = [], first = (readme.split('\n').slice(1).find((l) => l.trim()) ?? '');
  const cdn = `https://cdn.jsdelivr.net/npm/@affine-ui/catalog@${pkg.version}/index.json`;
  if (!first.includes('@affine-ui/catalog/index.json') || !first.includes(cdn)) out.push(`${name}: the README's first paragraph does not name @affine-ui/catalog/index.json and ${cdn}`);
  if (!String(pkg.description ?? '').startsWith('Start at @affine-ui/catalog/index.json.')) out.push(`${name}: the npm description does not start "Start at @affine-ui/catalog/index.json."`);
  return out;
}

/** The lengths a page's own layout may not write (L-442, P7): a number with a CSS length unit, in any case and spaced from it, a percentage, a `*` beside a number, or a media query. A page's layout reads var() of a token and nothing else. */
const LENGTH_LITERAL = /(?:^|[^\w.-])[+-]?(?:\d+\.?\d*|\.\d+)\s*(?:%|(?:px|em|rem|ex|ch|vw|vh|vmin|vmax|vi|vb|cm|mm|q|in|pt|pc|cqw|cqh|cqi|cqb|svw|svh|dvw|dvh|lvw|lvh)(?![\w-]))|\*\s*[+-]?[\d.]|[\d.]\s*\*|@media|@container/i;
/** The tags only these pages may hold: ui-icon fetches its glyph from a CDN at run time, so a page of the set that does not need one holds none (P5). */
export const ICON_PAGES = ['app'];
/** The parts of a document's head that load the kit: the import map, the stylesheet links and the loader module script, as written, in order. */
export const loaderParts = (html) => {
  const head = /<head>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? '';
  return [...head.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>|<link\b[^>]*>/gi)].map((m) => m[0]);
};
/** The CSS a page writes: each `<style>` block and each `style` attribute, without comments. */
export const pageCss = (html) => [...[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => stripCss(m[1])), ...[...html.matchAll(/\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => m[1] ?? m[2])];
/**
 * What is wrong with the example pages of `examples/pages/` (L-442): an example page is a whole document, one for each example kind (a form, a settings page, a dashboard, a report, an app frame), its kind the file's name. `files` maps a path in that folder (no folder part: `form.html`) to its text; `loader` is examples/plain-html/loader.html's text; `adviceOf(html)` is the validator's advice
 * ids and messages for the page read as a document, errors first. Each page: the folder holds only `<kind>.html` with a lower-case kind; a `<title>`; the import map, links and loader script of the plain HTML loader example, byte for byte and in order;
 * no length, multiplier or media query in its layout CSS (it reads tokens); `ui-icon` only on ICON_PAGES; no error and exactly the advice a document of its tags draws: the three `parse` lines (html, head, body) and one `experimental` line for each experimental component tag it uses (`experimental` is the set of those tags in the catalog, `expectedAdvice`), and no other (no accepts, order or stray-part).
 */
/** One advice as a key: `parse html`, `experimental ui-tabs`, or its id alone (`order`). */
export const adviceKey = (id, message) => id === 'parse' ? `parse ${message.match(/^<(\w+)>/)?.[1]}` : id === 'experimental' ? `experimental ${message.split(' ')[0]}` : id;
/** The advice keys a document draws when it is as it should be: the three parse lines and an experimental line for each experimental component tag the page uses, sorted. */
export const expectedAdvice = (html, experimental) => ['parse html', 'parse head', 'parse body', ...new Set([...html.matchAll(/<(ui-[a-z0-9-]+)/gi)].map((m) => m[1].toLowerCase()).filter((t) => experimental.has(t))).values()].map((k) => k.startsWith('parse') ? k : `experimental ${k}`).sort();
export function examplePageProblems(files, loader, adviceOf, experimental) {
  const out = [], want = loaderParts(loader);
  for (const [name, html] of Object.entries(files)) {
    const kind = name.replace(/\.html$/, '');
    if (!/^[a-z]+(-[a-z]+)*\.html$/.test(name)) { out.push(`${name}: a page of the folder is <kind>.html, a kind in lower-case words with hyphens (it becomes examples/<kind>.html in the catalog package)`); continue; }
    if (!/<title>\s*\S[\s\S]*?<\/title>/i.test(html)) out.push(`${name}: no <title> with text`);
    const got = loaderParts(html);
    if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`${name}: its head's import map, links and loader script are not examples/plain-html/loader.html's, byte for byte and in order (${got.length} parts, expected ${want.length})`);
    for (const css of pageCss(html)) { const m = LENGTH_LITERAL.exec(css); if (m) out.push(`${name}: its CSS writes \`${m[0].trim()}\`: a page reads lengths from tokens (var(--page-margin), var(--layout-measure), var(--control-row-gap)), with no unit, multiplier or media query`); }
    if (/<ui-icon\b/i.test(html) && !ICON_PAGES.includes(kind)) out.push(`${name}: it holds a ui-icon, which only ${ICON_PAGES.join(', ')} may (an icon is fetched from a CDN at run time)`);
    const { errors, advice } = adviceOf(html);
    for (const e of errors) out.push(`${name}: validator error ${e}`);
    const lines = advice.map((a) => adviceKey(a.id, a.message)).sort(), want2 = expectedAdvice(html, experimental);
    if (JSON.stringify(lines) !== JSON.stringify(want2)) out.push(`${name}: as a document it draws advice ${JSON.stringify(lines)}, not exactly the parse lines for html, head and body and one experimental line for each experimental component it uses (${JSON.stringify(want2)})`);
  }
  return out;
}
