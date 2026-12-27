// What the sections share that reads the repo: a file source (disk or a fixture's map), esbuild over one, the layer, link, entry-file and negative-margin rules (L-323).
// Moved from scripts/check/tokens.mjs byte for byte; the section's own tokens, comment stripper and block rule come in as `dep`, so a layer that changes one of these rules edits this file and not a section's.
import { readFile, readdir, mkdtemp, realpath } from 'node:fs/promises';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { at, read, root } from '../fs.mjs';
import { esbuild } from '../build/bundles.mjs';
import { elementsFrom, patternItemsFrom } from '../build/registries.mjs';
import { same, diff } from './shared.mjs';

/** Builds the helpers once, over what the tokens section reads: `dep` is { allTokens, stripComments, squash, cssRules, varCalls, isTokenRead, blockProblems }. Returns what a later section reads through S. */
export async function layerHelpers({ allTokens, stripComments, squash, cssRules, varCalls, isTokenRead, blockProblems }) {
const line1 = (e) => String(e?.message ?? e).split('\n')[0];
// ---- the layers above components (kit/patterns, kit/blocks, kit/shells; docs/loops/layers/plan.md, L1): each rule reads through a file source, so the disk and a fixture go through the same code ----
/** The repo on disk: `read` a file (null if none), `dirs` and `files` of a folder ('' is the root); a symbolic link is neither, so node_modules is never entered. */
const diskFs = {
  read: (p) => readFile(at(p), 'utf8').catch(() => null),
  dirs: async (p) => (await readdir(at(p || '.'), { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name).sort(),
  files: async (p) => (await readdir(at(p || '.'), { withFileTypes: true }).catch(() => [])).filter((d) => d.isFile()).map((d) => d.name).sort(),
};
/** A fixture: the same three over a map of path to text. */
const memoryFs = (map) => {
  const under = (p) => Object.keys(map).filter((k) => !p || k.startsWith(p + '/')).map((k) => (p ? k.slice(p.length + 1) : k).split('/'));
  return { read: async (p) => map[p] ?? null, dirs: async (p) => [...new Set(under(p).filter((s) => s.length > 1).map((s) => s[0]))].sort(), files: async (p) => under(p).filter((s) => s.length === 1).map((s) => s[0]).sort() };
};
const pkgExports = JSON.parse(await read('package.json')).exports ?? {};
/** Where a specifier written in `importer` lands, from the root: ./ and ../ from its folder, /x from the root, @affine-ui/kit/… through package.json `exports`; null for a package, a URL or node:, false when it is no path. */
function landsAt(importer, spec) {
  const norm = (s, base) => { try { return decodeURIComponent(new URL(s, base).pathname).slice(1); } catch { return false; } };
  if (spec.startsWith('./') || spec.startsWith('../')) return norm(spec, `file:///${importer}`);
  if (spec.startsWith('/') && !spec.startsWith('//')) return norm(spec, 'file:///');
  for (const [key, target] of Object.entries(pkgExports)) {
    const k = key.replace(/^\.\//, ''), t = String(target).replace(/^\.\//, '');
    if (k.endsWith('*') ? spec.startsWith(`@affine-ui/kit/${k.slice(0, -1)}`) : spec === `@affine-ui/kit/${k}`) return norm('/' + (k.endsWith('*') ? t.slice(0, -1) + spec.slice(`@affine-ui/kit/${k.slice(0, -1)}`.length) : t), 'file:///');
  }
  return null;
}
const esb = await esbuild();
/** esbuild over a file source: every import resolved by `landsAt` and loaded from `fs`; what is not ours stays external. */
const fsPlugin = (fs) => ({ name: 'fs', setup(b) {
  b.onResolve({ filter: /.*/ }, (a) => {
    const path = a.kind === 'entry-point' ? a.path : landsAt(a.importer, a.path);
    return typeof path === 'string' ? { path, namespace: 'fs' } : { path: a.path, external: true };
  });
  b.onLoad({ filter: /.*/, namespace: 'fs' }, async (a) => {
    const contents = await fs.read(a.path);
    return contents === null ? { errors: [{ text: `${a.path} does not exist` }] } : { contents, loader: a.path.endsWith('.ts') ? 'ts' : 'js' };
  });
} });
/** One entry bundled from a file source: the files that put code in the output, and what the entry exports. esbuild parses, so a comment or a string imports nothing. */
async function bundled(fs, entry) {
  if (!esb) throw new Error('esbuild is not installed: run `npm install`');
  const r = await esb.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', metafile: true, logLevel: 'silent', outdir: 'out', absWorkingDir: root, plugins: [fsPlugin(fs)] })
    .catch((e) => { throw new Error((e.errors ?? []).map((x) => `${x.location ? `${x.location.file}:${x.location.line}: ` : ''}${x.text}`).join('; ') || line1(e)); });
  const outs = Object.values(r.metafile.outputs);
  return { inputs: new Set(outs.flatMap((o) => Object.entries(o.inputs).filter(([, v]) => v.bytesInOutput > 0).map(([k]) => k.replace(/^fs:/, '')))), exports: outs.flatMap((o) => o.exports) };
}
let emptyDir = null;
/** The specifiers a script imports, statically or by a literal import(), read by esbuild. Only the script's own: a template import() makes esbuild read the files it matches, and their imports reach the plugin too. */
async function specifiersOf(code, file) {
  if (!esb) throw new Error('esbuild is not installed: run `npm install`');
  const seen = [];
  if (!emptyDir) { emptyDir = await realpath(await mkdtemp(join(tmpdir(), 'affine-specs-'))); process.on('exit', () => rmSync(emptyDir, { recursive: true, force: true })); } // a template import() is matched against the files of resolveDir: an empty one matches none
  await esb.build({ stdin: { contents: code, sourcefile: file, loader: 'js', resolveDir: emptyDir }, bundle: true, write: false, logLevel: 'silent', format: 'esm', plugins: [{ name: 'specs', setup(b) { b.onResolve({ filter: /.*/ }, (a) => { if (a.importer === join(emptyDir, file)) seen.push(a.path); return { path: a.path, external: true }; }); } }] })
    .catch((e) => { throw new Error(`${file}: ${(e.errors ?? [])[0]?.text ?? line1(e)}`); });
  return seen;
}
/**
 * The text of every string literal and every static piece of a template literal in a script, read from esbuild's output (comments gone, quotes settled, and with minifySyntax adjacent literals
 * joined: "<ui-" + "button>" is one string). A small tokenizer walks it: strings, templates with their ${} holes (walked as code), regular expressions (after an operator or a keyword), code.
 */
async function stringsOf(code) {
  if (!esb) throw new Error('esbuild is not installed: run `npm install`');
  const out = (await esb.transform(code, { minifyWhitespace: true, minifySyntax: true, legalComments: 'none', format: 'esm', loader: 'js' })).code;
  const strings = [];
  let i = 0, prev = '';
  const regexAfter = (p) => p === '' || /[(,=:[!&|?{};+\-*%<>~^]$/.test(p) || /(?:^|[^\w$])(?:return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/.test(p);
  const quoted = (q) => { let t = ''; i++; while (i < out.length && out[i] !== q) { if (out[i] === '\\') { t += out[i + 1]; i += 2; } else t += out[i++]; } i++; return t; };
  const template = () => {
    let t = ''; i++;
    while (i < out.length && out[i] !== '`') {
      if (out[i] === '\\') { t += out[i + 1]; i += 2; }
      else if (out[i] === '$' && out[i + 1] === '{') { strings.push(t); t = ''; i += 2; code_(1); }
      else t += out[i++];
    }
    i++; strings.push(t);
  };
  function code_(depth) {
    while (i < out.length) {
      const ch = out[i];
      if (ch === '"' || ch === "'") { strings.push(quoted(ch)); prev = 'x'; }
      else if (ch === '`') { template(); prev = 'x'; }
      else if (ch === '/' && regexAfter(prev)) { i++; let cls = false; while (i < out.length && (cls || out[i] !== '/')) { if (out[i] === '\\') i++; else if (out[i] === '[') cls = true; else if (out[i] === ']') cls = false; i++; } i++; while (/[a-z]/i.test(out[i] ?? '')) i++; prev = 'x'; }
      else if (ch === '{') { depth && depth++; prev += ch; i++; }
      else if (ch === '}') { if (depth && --depth === 0) { i++; return; } prev += ch; i++; }
      else { if (!/\s/.test(ch)) prev = (prev + ch).slice(-12); i++; }
    }
  }
  code_(0);
  return strings;
}
/** The script as esbuild prints it (comments gone, quotes settled, adjacent literals joined): what a call is looked for in. */
const minifiedOf = async (code) => { if (!esb) throw new Error('esbuild is not installed: run `npm install`'); return (await esb.transform(code, { minifyWhitespace: true, minifySyntax: true, legalComments: 'none', format: 'esm', loader: 'js' })).code; };
/** The ui-, block- and shell- tags a script writes as markup: an opening `<tag` inside one of its strings, or the literal tag handed to h(, createElement( or createElementNS( (its second argument; J2, D128). A selector string ('#x ui-button') writes nothing. */
const tagsWritten = async (code) => {
  const TAG = '(?:ui|block|shell)-[a-z][a-z0-9-]*', Q = '(["\'`])', min = await minifiedOf(code);
  const calls = [/(?<![\w$.])h\(\s*/, /\bcreateElement\(\s*/, /\bcreateElementNS\(\s*[^,()]*,\s*/].flatMap((head) => [...min.matchAll(new RegExp(`${head.source}${Q}(${TAG})\\1`, 'gi'))].map((m) => m[2]));
  return [...new Set([...(await stringsOf(code)).flatMap((t) => [...t.matchAll(/<((?:ui|block|shell)-[a-z][a-z0-9-]*)/gi)].map((m) => m[1])), ...calls].map((t) => t.toLowerCase()))].sort();
};
/** The script elements of a page, its comments removed first: any case, any spacing around `=`, any quotes. */
function scriptsOf(html) {
  const out = [];
  for (const m of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const attrs = Object.fromEntries([...m[1].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].map((a) => [a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? '']));
    const type = (attrs.type ?? '').trim().toLowerCase();
    // The browser runs a script whose type is empty or a JavaScript MIME type as a classic script; any other type (application/json, importmap, text/template) is data.
    const classic = type === '' || /^(?:text|application)\/(?:x-)?(?:java|ecma)script$|^text\/(?:jscript|livescript)$|^text\/javascript1\.[0-5]$/.test(type);
    out.push({ src: attrs.src ?? null, module: type === 'module', classic, body: m[2] });
  }
  return out;
}
/** The stylesheet links of a page, comments removed, each href from the root; a link for print alone (`media="print"`) styles no screen, so it is no link here. */
const linksOf = (page, html) => [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<link\b([^>]*)>/gi)].map((m) => Object.fromEntries([...m[1].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].map((a) => [a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? ''])))
  .filter((a) => a.rel?.toLowerCase().split(/\s+/).includes('stylesheet') && a.href && a.media?.trim().toLowerCase() !== 'print').map((a) => landsAt(page, a.href.startsWith('/') || /^\w+:/.test(a.href) ? a.href : './' + a.href.replace(/^\.\//, ''))).filter((p) => typeof p === 'string');
/** Folder entry files (D230): a folder's INDEX.md (what is in it) and CONTEXT.md (how to use and change it). Only the root holds CLAUDE.md and AGENTS.md. */
const FOLDER_ENTRIES = ['INDEX.md', 'CONTEXT.md'], ROOT_ENTRIES = ['AGENTS.md', 'CLAUDE.md'];
/** The folders a walk of the repo's entry files enters: not node_modules, .git, dist or .claude/worktrees, where other checkouts live. */
const skipEntryDir = (p) => /(^|\/)(node_modules|\.git|dist)$/.test(p) || p === '.claude/worktrees';
/** Every file of `names` in a folder below the root, by path, walked as entryFiles walks. */
async function folderFiles(fs, names) {
  const out = [];
  const walk = async (dir) => {
    if (dir) for (const f of await fs.files(dir)) if (names.includes(f)) out.push(`${dir}/${f}`);
    for (const d of await fs.dirs(dir)) { const p = dir ? `${dir}/${d}` : d; if (!skipEntryDir(p)) await walk(p); }
  };
  await walk('');
  return out;
}
/** What breaks the entry layout (D230), from the files: a CLAUDE.md or AGENTS.md below the root; a folder with one of INDEX.md and CONTEXT.md but not the other;
 *  a CONTEXT.md or INDEX.md the root AGENTS.md (`agents`, its text) does not name in backticks on a table row, so nothing routes an agent to it. */
async function entryLayoutProblems(fs, agents) {
  const out = [];
  for (const f of await folderFiles(fs, ROOT_ENTRIES)) out.push(`${f}: only the root holds ${f.split('/').pop()}; a folder's guide is its INDEX.md and CONTEXT.md`);
  const found = await folderFiles(fs, FOLDER_ENTRIES), dirs = new Set(found.map((f) => f.slice(0, f.lastIndexOf('/'))));
  const rows = (agents ?? '').split('\n').filter((l) => /^\|/.test(l)).join('\n');
  for (const d of dirs) for (const n of FOLDER_ENTRIES) {
    const f = `${d}/${n}`;
    if (!found.includes(f)) out.push(`${d}/ holds ${FOLDER_ENTRIES.find((x) => x !== n)} and no ${n}`);
    else if (!rows.includes('`' + f + '`')) out.push(`${f} has no row in the root AGENTS.md table ("Where things are"), so nothing routes an agent to it`);
  }
  return out;
}
/** Every entry file inside the budget: the root AGENTS.md and CLAUDE.md, every folder INDEX.md and CONTEXT.md at any depth (not under node_modules, .git, dist or .claude/worktrees), each agent, each skill's
 *  SKILL.md and the other .md files beside it (the build-loop's briefs.md), and docs/loops/README.md, which every lane reads. */
async function entryFiles(fs) {
  const here = await fs.files('');
  const out = [...ROOT_ENTRIES.filter((f) => here.includes(f)), ...(await folderFiles(fs, FOLDER_ENTRIES))];
  out.push(...(await fs.files('.claude/agents')).map((f) => `.claude/agents/${f}`));
  for (const s of await fs.dirs('.claude/skills')) { const here = await fs.files(`.claude/skills/${s}`); if (here.includes('SKILL.md')) out.push(...['SKILL.md', ...here.filter((f) => f.endsWith('.md') && f !== 'SKILL.md')].map((f) => `.claude/skills/${s}/${f}`)); }
  if ((await fs.files('docs/loops')).includes('README.md')) out.push('docs/loops/README.md');
  return out;
}
/** Each entry file against the budget: `{ file, ok, what, detail }`. */
async function budgetLines(fs, maxLines, maxWords) {
  const out = [];
  for (const file of await entryFiles(fs)) {
    const text = await fs.read(file);
    if (text === null) continue;
    const lines = text.split('\n').filter((l) => l.trim());
    const long = lines.filter((l) => l.trim().split(/\s+/).length > maxWords);
    out.push({ file, ok: lines.length <= maxLines && !long.length, what: `${file}: ${lines.length} of ${maxLines} lines`,
      detail: lines.length > maxLines ? `${lines.length - maxLines} over: delete or merge a line before adding one (AGENTS.md, Learning)` : `${long.length} line(s) over ${maxWords} words, starting "${long[0]?.trim().slice(0, 50)}"` });
  }
  return out;
}

/** Every negative margin in the files given ({ file, text }): a margin declaration whose value has a negative number, a product or quotient by one,
 *  or reads, as a whole component or through a chain of var() fallbacks, a custom property declared with one. CSS from stylesheets, <style> blocks and
 *  style attributes (also inside a script's strings); comments stripped. A subtraction (`calc(a - b)`) is not read: no text can say it is negative. */
function negativeMarginProblems(files) {
  const css = [];
  for (const { file, text } of files) {
    if (file.endsWith('.css')) css.push({ file, text: stripComments(text) });
    if (/\.(html|m?js)$/.test(file)) {
      for (const m of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) css.push({ file, text: stripComments(m[1]) });
      for (const m of text.matchAll(/\bstyle\s*=\s*\\?(["'])([\s\S]*?)\\?\1/gi)) css.push({ file, text: `x{${m[2]}}` });
    }
  }
  const decls = [];
  for (const { file, text } of css) for (const m of text.matchAll(/(?<![\w-])(--[\w-]+|margin(?:-[a-z]+)*)\s*:\s*([^;{}]*)/gi)) decls.push({ file, name: m[1].startsWith('--') ? m[1] : m[1].toLowerCase(), value: m[2].trim().replace(/\s*!important$/i, '') });
  const negative = (v) => /(^|[\s(,])-(\d|\.\d)/.test(v) || /[*/]\s*-\s*(\d|\.\d|var\(|calc\()/i.test(v) || /(^|[\s(,*/])-(var|calc)\(/i.test(v);
  const byName = new Map();
  for (const d of decls) if (d.name.startsWith('--')) { if (!byName.has(d.name)) byName.set(d.name, []); byName.get(d.name).push(d); }
  /** Whether a value is negative itself or through the aliases it is: `var(--a, fallback)` as a whole is --a's declarations or the fallback. */
  const reaches = (value, seen = new Set()) => {
    if (negative(value)) return value;
    const alias = /^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]*))?\)$/i.exec(value.trim());
    if (!alias) return null;
    const [, name, fallback] = alias;
    if (!seen.has(name)) { seen.add(name); for (const d of byName.get(name) ?? []) { const r = reaches(d.value, seen); if (r) return `${name}: ${r}`; } }
    return fallback ? reaches(fallback, seen) : null;
  };
  /** A value's top-level components (a shorthand's lengths). */
  const parts = (v) => { const out = []; let d = 0, s = ''; for (const ch of v) { if (ch === '(') d++; else if (ch === ')') d--; if (/\s/.test(ch) && !d) { if (s) out.push(s); s = ''; } else s += ch; } if (s) out.push(s); return out; };
  const problems = [];
  for (const d of decls) {
    if (d.name.startsWith('--')) continue;
    for (const p of parts(d.value)) { const r = reaches(p); if (r) { problems.push(`${d.file}: \`${d.name}: ${d.value}\` is negative${r === p ? '' : ` (${r})`}`); break; } }
  }
  return problems;
}

/** What is wrong with a layer stylesheet's shape: a rule outside `@layer kit`, a selector that does not start at `start`, a px above 2 (any case). Comments are stripped first.
 *  One selector may start at the root: `:root:has(<start>:modal)`, the page behind an open modal, whose overflow only the root holds. */
function sheetShapeProblems(file, raw, start) {
  const text = stripComments(raw), problems = [];
  let depth = 0, prelude = '';
  for (const ch of text) {
    if (depth) { if (ch === '{') depth++; else if (ch === '}') depth--; continue; }
    if (ch === '{') { if (!/^@layer\s+kit$/i.test(prelude.trim())) problems.push(`${file}: \`${squash(prelude) || '{'}\` is outside @layer kit: every rule sits inside \`@layer kit { … }\``); prelude = ''; depth = 1; }
    else if (ch === ';') { if (prelude.trim()) problems.push(`${file}: \`${squash(prelude)};\` is outside @layer kit`); prelude = ''; }
    else prelude += ch;
  }
  if (prelude.trim()) problems.push(`${file}: \`${squash(prelude).slice(0, 40)}\` is outside @layer kit`);
  const startsHere = (sel) => sel === `:root:has(${start}:modal)` || sel.startsWith(start) && !/^[\w-]/.test(sel.slice(start.length));
  for (const r of cssRules(text)) {
    if (/^(from|to|[\d.]+%)(\s*,\s*(from|to|[\d.]+%))*$/i.test(r.selector)) continue; // a keyframe
    const parts = []; let d = 0, s = 0;
    for (let k = 0; k <= r.selector.length; k++) { const ch = r.selector[k]; if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if ((ch === ',' && !d) || k === r.selector.length) { parts.push(r.selector.slice(s, k).trim()); s = k + 1; } }
    for (const sel of parts) if (!startsHere(sel)) problems.push(`${file}: the selector \`${sel}\` does not start at ${start}`);
  }
  for (const m of text.matchAll(/(?<![\w.-])(\d*\.?\d+)px\b/gi)) if (Number(m[1]) > 2) problems.push(`${file}: a ${m[0]} literal: lengths come from tokens`);
  return problems;
}
/**
 * Code rubric L4: a pattern declares the components its stylesheet styles. The ui- tags its selectors name (comments, attribute values and declarations are not selectors; a type selector is read in any case)
 * equal `uses.components` (ids, as a block's); `uses` is optional, and its absence declares none. Returns one sentence per difference.
 */
function patternUsesProblems(m, css, components) {
  const problems = [], styled = new Set();
  if (m.uses !== undefined && !(m.uses && Array.isArray(m.uses.components) && Object.keys(m.uses).length === 1 && m.uses.components.every((x) => typeof x === 'string'))) return ['uses must be { components: [ids] }: a pattern bundles no script of another, so it has no uses.patterns'];
  for (const r of cssRules(stripComments(css))) for (const t of r.selector.replace(/\[[^\]]*\]/g, '').matchAll(/(?<![\w-])ui-[a-z][a-z0-9-]*/gi)) styled.add(t[0].toLowerCase());
  const declared = m.uses?.components ?? [];
  for (const tag of styled) {
    const c = components.find((x) => x.tag === tag);
    if (!c) problems.push(`${m.css} styles <${tag}>, which kit/components/registry.ts does not hold`);
    else if (!declared.includes(c.id)) problems.push(`${m.css} styles <${tag}> and uses.components does not name ${c.id}: add it (code rubric L4)`);
  }
  for (const id of declared) if (!components.some((x) => x.id === id && styled.has(x.tag))) problems.push(`uses.components names ${id}, which ${m.css} styles in no selector: drop it`);
  return problems;
}
/** The token rules every layer stylesheet keeps, as a component's do: tokens and colours read equal the manifest's; properties listed, then a token block on `start` with the stem's names (blockProblems), else no token read. */
async function sheetTokenProblems(fs, { m, stem, start, own, base, ids, all, foreign }) {
  const problems = [];
  const raw = await fs.read(own);
  if (raw === null) return [`${own} does not exist`];
  const baseRaws = [];
  for (const f of base) baseRaws.push({ file: f, raw: (await fs.read(f)) ?? '' });
  const text = [...baseRaws.map((b) => stripComments(b.raw)), stripComments(raw)].join('\n');
  const used = [...new Set(varCalls(text).map((v) => v.name).filter((n) => n.startsWith('--')))];
  const isFill = (n) => /^--color-fill(-up|-down)?$/.test(n); // a fill and the ring are tokens of the manifest's tokens list, as before D185 (they were not named --color-*)
  const geometry = used.filter((n) => allTokens.has(n) && (!n.startsWith('--color-') || isFill(n)) && !n.startsWith('--type-font-') && n !== '--color-focus-ring');
  const colors = used.filter((n) => n.startsWith('--color-') && !isFill(n) && n !== '--color-focus-ring');
  if (!Array.isArray(m.tokens) || !same(geometry, m.tokens)) problems.push(`tokens: ${diff(geometry, m.tokens ?? [])} (first: the stylesheet; second: the manifest)`);
  if (!Array.isArray(m.colors) || !same(colors, m.colors)) problems.push(`colors: ${diff(colors, m.colors ?? [])} (first: the stylesheet; second: the manifest)`);
  if (!Array.isArray(m.properties)) problems.push('the manifest has no `properties` field: list its own properties, an empty list if its stylesheet reads no token');
  else if (!m.properties.length) { const reads = [...new Set(varCalls(stripComments(raw)).map((v) => v.name).filter(isTokenRead))]; if (reads.length) problems.push(`${own} reads tokens (${reads.join(', ')}) and the manifest lists no properties: list them, named --${stem}-<role>`); }
  else if (!raw.includes('/* tokens */')) problems.push(`${own} has no \`/* tokens */\` block: a manifest that lists properties opens its stylesheet with one, on ${start}, names --${stem}-<role> and --_${stem}-<role>`);
  else problems.push(...blockProblems({ c: { id: stem, tag: start, properties: m.properties }, ids, own: [{ file: own, raw }], base: baseRaws, all, foreign }));
  return problems;
}
/** The exact define file of a block, a shell or a private component (a block's and a shell's also import what it uses and its private components, in the manifest's order). */
function defineText(e) {
  const m = e.m;
  if (e.layer === 'private') return `// @ts-check\n/** Registers <${m.tag}>. */\nimport { define } from '../../../../core/element.js';\nimport { ${m.class} } from './${m.file}';\ndefine('${m.tag}', ${m.class});\n`;
  const uses = (m.uses?.components ?? []).map((id) => `import '../../components/${id}/${id}.define.js';\n`).join('');
  const own = (m.private ?? []).map((id) => `import './components/${id}/${id}.define.js';\n`).join('');
  return `// @ts-check\n/** Registers <${m.tag}>. */\nimport { define } from '../../core/element.js';\n${uses}${own}import { ${m.class} } from './${m.file}';\ndefine('${m.tag}', ${m.class});\n`;
}
/**
 * Every layer of a world: `data` holds the registries as read ({ components, patterns, blocks, shells, private }), `fs` the files. Returns the lines to print, `{ ok, what, detail }`.
 * The rules: every registry lists every folder; tags, define files, classes and stylesheets of blocks, shells and private components; patterns and their scripts; `uses` against the bundle; no page imports a private folder.
 */
async function layerLines(fs, data) {
  const lines = [], line = (ok, what, problems) => lines.push({ ok, what, detail: problems.join('; ') });
  const items = elementsFrom(data).filter((e) => e.layer !== 'components');
  const patternList = patternItemsFrom(data.patterns);
  const componentIds = data.components.map((c) => c.id);
  // the registries
  {
    const problems = [];
    // A folder in a layer without its manifest is no item the rules see (no tag, no stylesheet, no define file read), so it fails on its own.
    const folders = async (dir) => { const out = []; for (const d of await fs.dirs(dir)) if ((await fs.files(`${dir}/${d}`)).includes(`${d}.manifest.ts`)) out.push(d); else problems.push(`${dir}/${d} has no ${d}.manifest.ts: every folder under kit/patterns, kit/blocks, kit/shells and their components/ is an item, and no rule reads one without its manifest; add the manifest and list it in ${dir}/registry.ts, or move the folder out of the kit`); return out; };
    const noDefault = (path) => `${path} has no default export: a list exported only by name reads as empty; end it with \`export default <list>;\``;
    for (const [layer, list] of [['patterns', data.patterns], ['blocks', data.blocks], ['shells', data.shells]]) {
      const have = await folders(`kit/${layer}`);
      if ((data.noDefault ?? []).includes(`kit/${layer}/registry.ts`)) problems.push(noDefault(`kit/${layer}/registry.ts`));
      else if (!same(list.map((m) => m.id), have)) problems.push(`kit/${layer}/registry.ts and its folders differ: ${diff(list.map((m) => m.id), have)} (first: the registry; second: the folders)`);
    }
    for (const layer of ['blocks', 'shells']) for (const owner of await fs.dirs(`kit/${layer}`)) {
      const dir = `kit/${layer}/${owner}/components`;
      const have = await folders(dir), p = data.private.find((x) => x.layer === layer && x.owner === owner), m = data[layer].find((b) => b.id === owner);
      if (!have.length && !p) continue;
      if (!p || p.list === null) { problems.push(`${dir} has no registry.ts: list its components there`); continue; }
      if (p.noDefault) { problems.push(noDefault(`${dir}/registry.ts`)); continue; }
      if (!same(p.list.map((c) => c.id), have)) problems.push(`${dir}/registry.ts and its folders differ: ${diff(p.list.map((c) => c.id), have)} (first: the registry; second: the folders)`);
      if (m && !same(m.private ?? [], p.list.map((c) => c.id))) problems.push(`kit/${layer}/${owner}: the manifest's private and ${dir}/registry.ts differ: ${diff(m.private ?? [], p.list.map((c) => c.id))}`);
    }
    line(!problems.length, 'kit/patterns, kit/blocks and kit/shells: each registry, and each private components/registry.ts, lists every folder', problems);
  }
  const stems = [...items.map((e) => e.tag), ...patternList.map((r) => r.key)];
  const foreign = data.components.map((c) => ({ tag: c.tag, names: new Set((c.properties ?? []).map((p) => p.name)) }));
  const all = [];
  for (const x of [...elementsFrom(data).filter((e) => e.layer === 'components'), ...items, ...patternList]) all.push({ file: x.css.at(-1), raw: (await fs.read(x.css.at(-1))) ?? '' });
  // blocks, shells and their private components
  for (const e of items) {
    const m = e.m, problems = [];
    const want = e.layer === 'private' ? `${e.owner.split('/')[0].slice(0, -1)}-${e.owner.split('/')[1]}-${m.id}` : `${e.layer.slice(0, -1)}-${m.id}`;
    if (m.tag !== want) problems.push(`tag is ${m.tag}, expected ${want}: ${e.layer === 'private' ? 'a private component is <block|shell>-<owner>-<id>' : `a ${e.layer.slice(0, -1)} is ${e.layer.slice(0, -1)}-<id>`}`);
    const source = ((await fs.read(e.file)) ?? '') + (m.base === 'UIToggleElement' ? (await fs.read('kit/components/toggle/toggle.js')) ?? '' : m.base === 'UITextElement' ? (await fs.read('kit/components/text-field/text-field.js')) ?? '' : '');
    if ((await fs.read(e.file)) === null) problems.push(`${e.file} does not exist`);
    if (/(?<![\w.])define\(|customElements\.define/.test(source)) problems.push(`${m.file} or its base registers a tag: that belongs in ${m.id}.define.js`);
    if ((await fs.read(e.define)) !== defineText(e)) problems.push(`${e.define} is missing or is not exactly: ${JSON.stringify(defineText(e))}`);
    if (/attachShadow|shadowRoot|adoptedStyleSheets|<slot[\s>]/i.test(source)) problems.push('uses a shadow root or a slot: every layer is light DOM');
    if (e.layer !== 'blocks') {
      if (varCalls(stripComments(source)).some((v) => v.name.startsWith('--'))) problems.push(`${m.file} reads a token in script: the look belongs in ${m.css} (a block may: it reads and prints token values)`);
      for (const x of source.matchAll(/(?<![\w.-])(\d*\.?\d+)px\b/gi)) if (Number(x[1]) > 2) problems.push(`a ${x[0]} literal in ${m.file}: lengths come from tokens`);
    }
    if (e.layer !== 'private') {
      if (!Array.isArray(m.regions) || m.regions.some((r) => typeof r.part !== 'string' || typeof r.required !== 'boolean' || typeof r.what !== 'string')) problems.push('regions must be a list of { part, required, what }');
      if (!Array.isArray(m.uses?.components) || !Array.isArray(m.uses?.patterns)) problems.push('uses must be { components: [], patterns: [] }');
      if (!Array.isArray(m.private)) problems.push('private must be a list of ids');
      for (const id of m.uses?.components ?? []) if (!componentIds.includes(id)) problems.push(`uses names the component ${id}, which kit/components/registry.ts does not hold`);
      for (const id of m.uses?.patterns ?? []) if (!patternList.some((r) => r.id === id)) problems.push(`uses names the pattern ${id}, which kit/patterns/registry.ts does not hold`);
    }
    problems.push(...sheetShapeProblems(e.css.at(-1), (await fs.read(e.css.at(-1))) ?? '', m.tag));
    problems.push(...await sheetTokenProblems(fs, { m, stem: m.tag, start: m.tag, own: e.css.at(-1), base: e.css.slice(0, -1), ids: stems, all: all.filter((f) => f.file !== e.css.at(-1)), foreign }));
    line(!problems.length, `${e.dir}: the manifest matches ${m.file}, ${m.id}.define.js and ${m.css}`, problems);
    if (e.layer === 'private') continue;
    // uses, against what the define file bundles: each component's define file, each private one, each pattern's script
    const usesBad = [];
    const callsOf = async (r) => {
      const names = (r.m.exports ?? []).map((x) => x.name), found = new Set();
      for (const path of [e.file, ...(typeof m.view === 'string' ? [`${e.dir}/${m.view}`] : [])]) { const code = stripComments((await fs.read(path)) ?? ''); for (const n of names) if (new RegExp(`(?<![\\w.$])${n}\\s*\\(`).test(code)) found.add(`${path.split('/').pop()} (${n})`); }
      return [...found];
    };
    try {
      const { inputs } = await bundled(fs, e.define);
      const got = componentIds.filter((id) => inputs.has(`kit/components/${id}/${id}.define.js`));
      if (!same(got, m.uses?.components ?? [])) usesBad.push(`uses.components: ${diff(got, m.uses?.components ?? [])} (first: what ${e.define} bundles; second: the manifest)`);
      const privGot = items.filter((p) => p.owner === `${e.layer}/${m.id}` && inputs.has(p.define)).map((p) => p.id);
      if (!same(privGot, m.private ?? [])) usesBad.push(`private: ${diff(privGot, m.private ?? [])} (first: what ${e.define} bundles; second: the manifest)`);
      for (const r of patternList.filter((r) => r.script)) {
        const named = (m.uses?.patterns ?? []).includes(r.id), there = inputs.has(r.script);
        // D188: a block may name a pattern for its CSS alone; its script is asked for only where the block's own script calls one of its exports.
        const calls = named && !there ? await callsOf(r) : [];
        if (!named && there) usesBad.push(`${e.define} bundles ${r.script}, the script of the pattern ${r.id}, and uses does not name it`);
        else if (calls.length) usesBad.push(`uses names the pattern ${r.id} and ${e.define} does not bundle its script ${r.script}, which ${calls.join(', ')} calls (import it, or drop the call: a pattern named for its CSS alone needs no script)`);
      }
    } catch (error) { usesBad.push(`${e.define} does not bundle: ${line1(error)}`); }
    line(!usesBad.length, `${e.dir}: uses and private equal what ${m.id}.define.js bundles`, usesBad);
    // the tags its class writes as markup: each is in uses, or one of its private components, or itself. A tag built from a variable is seen only by the browser line on a page that runs it.
    {
      const bad = [];
      const allowed = new Set([m.tag, ...(m.uses?.components ?? []).map((id) => data.components.find((c) => c.id === id)?.tag).filter(Boolean), ...items.filter((p) => p.owner === `${e.layer}/${m.id}`).map((p) => p.tag)]);
      try { for (const [fileName, path] of [[m.file, e.file], ...(typeof m.view === 'string' ? [[m.view, `${e.dir}/${m.view}`]] : [])]) for (const t of await tagsWritten((await fs.read(path)) ?? '')) if (!allowed.has(t)) bad.push(`${fileName} writes <${t}>, which is not in uses.components${(m.private ?? []).length ? ' or private' : ''}: add its id to uses and its define file to ${m.id}.define.js`); }
      catch (error) { bad.push(`could not read ${e.file}: ${line1(error)}`); }
      line(!bad.length, `${e.dir}: every ui- tag ${m.file} and its view write as markup is in uses (a tag joined from a variable is seen only in the browser)`, bad);
    }
  }
  // patterns
  for (const r of patternList) {
    const m = r.m, problems = [];
    if (typeof m.selector !== 'string' || !(m.selector === m.element || m.selector.startsWith(m.element + '.') || m.selector.startsWith(m.element + '['))) problems.push(`selector ${m.selector} does not start at its element ${m.element}`);
    if ((m.children ?? []).some((c) => c.by !== 'author')) problems.push('a pattern makes nothing: every child is by "author"');
    if (m.script) {
      try { const { exports } = await bundled(fs, m.script); for (const x of m.exports ?? []) if (!exports.includes(x.name)) problems.push(`${m.script} does not export ${x.name}, which the manifest declares`); }
      catch (error) { problems.push(`${m.script} does not bundle: ${line1(error)}`); }
    } else if ((m.exports ?? []).length) problems.push('exports are declared and script is null');
    problems.push(...sheetShapeProblems(r.css[0], (await fs.read(r.css[0])) ?? '', m.selector));
    problems.push(...patternUsesProblems(m, (await fs.read(r.css[0])) ?? '', data.components));
    problems.push(...await sheetTokenProblems(fs, { m, stem: r.key, start: m.selector, own: r.css[0], base: [], ids: stems, all: all.filter((f) => f.file !== r.css[0]), foreign }));
    line(!problems.length, `${r.dir}: the manifest matches ${m.css}${m.script ? ` and ${m.script}` : ''}`, problems);
  }
  // pages may not import a private components/ folder: every .js and .mjs under demo, jig and kit/test, and each page's scripts (src, and the body of a module script)
  {
    const problems = [];
    const pageFiles = [];
    const walk = async (dir) => { for (const f of await fs.files(dir)) if (/\.(html|m?js)$/.test(f)) pageFiles.push(`${dir}/${f}`); for (const d of await fs.dirs(dir)) if (d !== 'dist' && d !== 'node_modules') await walk(`${dir}/${d}`); };
    for (const dir of ['demo', 'jig', 'kit/test', 'site']) await walk(dir);
    const privateAt = (p) => /^kit\/(blocks|shells)\/[^/]+\/components\//.test(p ?? '');
    for (const f of pageFiles) {
      const text = (await fs.read(f)) ?? '';
      try {
        const specs = [];
        // An src is a URL: a bare name is relative to the page, as ./ is. An import specifier is not (a bare name is a package).
        const url = (src) => (src.startsWith('/') || src.startsWith('.') || /^\w+:/.test(src) ? src : './' + src);
        if (f.endsWith('.html')) for (const s of scriptsOf(text)) { if (s.src) specs.push([s.src, url(s.src)]); if ((s.module || s.classic) && !s.src) for (const x of await specifiersOf(s.body, f)) specs.push([x, x]); }
        else for (const x of await specifiersOf(text, f)) specs.push([x, x]);
        for (const [shown, spec] of specs) { const to = landsAt(f, spec); if (privateAt(to)) problems.push(`${f} imports ${shown}, a private component of kit/${to.split('/').slice(1, 3).join('/')}: import its owner's define file`); }
      } catch (error) { problems.push(`could not read ${f}: ${line1(error)}`); }
    }
    line(!problems.length, 'no page imports a block\'s or shell\'s private components (every script and module script under demo, jig, kit/test and site)', problems);
  }
  return lines;
}

/**
 * The page-links rule: each page links the CSS of every element and pattern it uses, once, each base's file before its own; a block or a shell also needs the CSS of what it uses and of its private components, before its own.
 * `pages` is [[page, sources]]: sources null means every component (kit/test/index.html); else the texts searched for tags and pattern selectors.
 */
async function linkProblems(fs, pages, data) {
  const els = elementsFrom(data), patternList = patternItemsFrom(data.patterns), problems = [];
  const patternUsed = (r, text) => {
    const [, el = '', classes = ''] = /^([a-z][\w-]*)?((?:\.[\w-]+)*)/i.exec(r.m.selector) ?? [];
    const cls = classes.split('.').filter(Boolean);
    return [...text.matchAll(new RegExp(`<${el || '[a-z][\\w-]*'}\\b([^>]*)>`, 'gi'))].some((m) => cls.every((c) => new RegExp(`\\bclass\\s*=\\s*["']?[^"'>]*(?<![\\w-])${c}(?![\\w-])`, 'i').test(m[1])));
  };
  for (const [page, sources] of pages) {
    const html = (await fs.read(page)) ?? '';
    const sheets = linksOf(page, html);
    const linked = sheets.filter((p) => /^kit\/(components|patterns|blocks|shells)\//.test(p));
    const base = ['geometry', 'color', 'motion'].map((k) => `tokens/tokens.${k}.css`).concat('tokens/reset.css');
    if (base.some((f) => sheets.includes(f))) {
      const pos = base.map((f) => sheets.indexOf(f));
      for (const f of base) if (!sheets.includes(f)) problems.push(`${page} links a token file and not ${f}`);
      if (!pos.includes(-1) && pos.some((n, i) => i && n < pos[i - 1])) problems.push(`${page} does not link geometry, color, motion, reset in that order`);
      const firstOther = sheets.findIndex((p) => linked.includes(p));
      if (firstOther !== -1 && pos.some((n) => n > firstOther)) problems.push(`${page} links a component before the token files`);
    }
    const text = sources ? (await Promise.all(sources.map((s) => fs.read(s)))).map((t) => t ?? '').join('\n') : null;
    const usedEls = els.filter((e) => (text === null ? e.layer === 'components' : new RegExp(`(?<![\\w-])${e.tag}(?![\\w-])`).test(text)));
    const usedPatterns = text === null ? [] : patternList.filter((r) => patternUsed(r, text));
    const need = (files, own, what) => {
      for (const f of files) if (!linked.includes(f)) problems.push(`${page} uses ${what} and does not link ${f}`);
      for (const f of files) if (f !== own && linked.includes(f) && linked.includes(own) && linked.indexOf(f) > linked.indexOf(own)) problems.push(`${page} links ${f} after ${own}`);
    };
    for (const e of usedEls) {
      const files = [...e.css];
      if (e.layer === 'blocks' || e.layer === 'shells') {
        const deps = [...(e.m.uses?.components ?? []).flatMap((id) => els.find((c) => c.layer === 'components' && c.id === id)?.css ?? []), ...(e.m.uses?.patterns ?? []).flatMap((id) => patternList.find((r) => r.id === id)?.css ?? []), ...els.filter((p) => p.owner === `${e.layer}/${e.id}`).flatMap((p) => p.css)];
        files.unshift(...deps);
      }
      need([...new Set(files)], e.css.at(-1), e.tag);
    }
    for (const r of usedPatterns) need(r.css, r.css[0], `the pattern ${r.m.selector}`);
    for (const f of new Set(linked)) if (linked.indexOf(f) !== linked.lastIndexOf(f)) problems.push(`${page} links ${f} twice`);
  }
  return [...new Set(problems)];
}
/** The pages the links rule reads: kit/test/index.html (every component), kit/test/parse.html, and every demo/*.html with the local scripts it loads. */
async function linkPages(fs) {
  const pages = [['kit/test/index.html', null], ['kit/test/parse.html', ['kit/test/parse.html']]];
  for (const f of (await fs.files('demo')).filter((f) => f.endsWith('.html'))) {
    const page = `demo/${f}`, html = (await fs.read(page)) ?? '';
    const local = scriptsOf(html).filter((s) => s.src).map((s) => landsAt(page, s.src.startsWith('/') || /^\w+:/.test(s.src) ? s.src : './' + s.src.replace(/^\.\//, ''))).filter((p) => typeof p === 'string' && p.startsWith('demo/'));
    pages.push([page, [page, ...local]]);
  }
  return pages;
}
  return { line1, esb, diskFs, memoryFs, specifiersOf, stringsOf, minifiedOf, tagsWritten, entryFiles, entryLayoutProblems, budgetLines, negativeMarginProblems, layerLines, linkProblems, linkPages };
}
