// Rules of the packages section: the set of packages, their ceilings, their `exports` and manifests, and the JSON Schemas.
import { SCALE_FILES, THEME_BIN, THEME_FILES } from '../build/packages.mjs';
import { dtcgFiles } from '../build/dtcg.mjs';
import { packageName } from '../build/package-paths.mjs';
import { weightList } from '../build/icons.mjs';
import { stripJs } from '../strip.mjs';

/** What a package-by-package expectation holds for `name`: `branches[name]`, and a throw for a name it has no key for, so a package added to PACKAGES never falls into the last branch of a ternary. */
export function byPackage(name, branches) {
  if (!Object.hasOwn(branches, name)) throw new Error(`no branch for the package ${name}`);
  return branches[name];
}
/** The problems of a publish workflow's text: its loop runs over a variable the step sets from `PACKAGES` of scripts/build/package-paths.mjs (so the order and the set have one home), never over a literal list. */
export function publishWorkflowProblems(text) {
  const loop = /\bfor\s+\w+\s+in\s+([^;\n]*?)\s*;\s*do\b/.exec(text);
  if (!loop) return ['no `for <p> in …; do` loop publishes the packages'];
  const v = /^"?\$\{?(\w+)\}?"?$/.exec(loop[1]);
  if (!v) return [`the loop runs over ${loop[1]}, not over a variable read from PACKAGES: a package added to scripts/build/package-paths.mjs would not be published`];
  if (!new RegExp(`^\\s*${v[1]}="?\\$\\(.*scripts/build/package-paths\\.mjs.*\\bPACKAGES\\b`, 'm').test(text)) return [`the loop runs over $${v[1]}, which is not set from PACKAGES of scripts/build/package-paths.mjs`];
  return [];
}

/** The problems of `value` against `schema`, for the keywords `entrySchema` emits: type (one name), enum, const, properties, required, patternProperties, additionalProperties (false), items. Not a general validator. Empty list: it conforms. */
export function jsonSchemaProblems(schema, value, path = '$') {
  const out = [], type = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
  if ('const' in schema && value !== schema.const) out.push(`${path}: not ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) out.push(`${path}: ${JSON.stringify(value)} is not one of ${schema.enum.join(', ')}`);
  if (schema.type && !(schema.type === 'number' ? type(value) === 'number' : type(value) === schema.type)) { out.push(`${path}: a ${type(value)}, not a ${schema.type}`); return out; }
  if (schema.type === 'object') {
    for (const k of schema.required ?? []) if (!(k in value)) out.push(`${path}: ${k} is required`);
    for (const [k, v] of Object.entries(value)) {
      const own = schema.properties?.[k], pat = Object.entries(schema.patternProperties ?? {}).find(([re]) => new RegExp(re).test(k));
      if (own) out.push(...jsonSchemaProblems(own, v, `${path}.${k}`));
      else if (pat) out.push(...jsonSchemaProblems(pat[1], v, `${path}.${k}`));
      else if (schema.additionalProperties === false) out.push(`${path}: ${k} is not allowed`);
    }
  }
  if (schema.type === 'array' && schema.items) value.forEach((v, i) => out.push(...jsonSchemaProblems(schema.items, v, `${path}[${i}]`)));
  return out;
}
/** The files the icons package may hold (D223): one module per weight and icon, `<weight>/<name>.js` with the weights of icon.js's WEIGHTS and a name of lower-case words with hyphens, and its six package files. */
export const ICONS_FILES = ['llms.txt', 'registry.json', 'LICENSE', 'README.md', 'CHANGELOG.md', 'package.json'];
export const iconFileProblem = (p, weights = weightList()) => (ICONS_FILES.includes(p) || new RegExp(`^(?:${weights.join('|')})/[a-z0-9]+(?:-[a-z0-9]+)*\\.js$`).test(p) ? null : `${p}: the icons package holds <weight>/<name>.js for the weights ${weights.join(', ')}, llms.txt, registry.json, LICENSE, README.md, CHANGELOG.md and package.json, and nothing else`);
export function packageSetProblems(name, paths) {
  const out = [], KIT_TYPES = ['elements.d.ts', 'react.d.ts'];
  if (name === 'icons') { for (const p of paths) { const why = iconFileProblem(p); if (why) out.push(why); } return out; }
  for (const p of paths) {
    if (/(^|\/)(test|tests|source|node_modules)\//.test(p) || /^(prototypes|docs|site|jig|demo|dist|packages)\//.test(p)) out.push(`${p}: a test, prototype, doc, page, colour source or dependency folder is not published`);
    else if (/(^|\/)(CLAUDE|AGENTS|INDEX|CONTEXT)\.md$/.test(p) || /\.test\.js$/.test(p)) out.push(`${p}: a guide or a test is not published`);
    else if (name === 'compose') { if (!/^[\w-]+\.js$|^doors\/(cli|mcp|store|world|preview|chat|model)\.mjs$|^doors\/preview\.html$|^(world\.json|registry\.json|llms\.txt|CHANGELOG\.md|README\.md|package\.json|LICENSE)$/.test(p)) out.push(`${p}: the compose package holds the kernel's .js files at its root, doors/cli.mjs, mcp.mjs, store.mjs, preview.mjs, preview.html, chat.mjs, model.mjs and the generated world.mjs, world.json, registry.json, llms.txt and CHANGELOG.md (D225)`); }
    else if (/^scripts\//.test(p) || (/(^|\/)[^/]+\.mjs$/.test(p) && !(name === 'catalog' && p === 'bin/validate.mjs') && !(name === 'tokens' && p === THEME_BIN))) out.push(`${p}: the only scripts the packages hold are the catalog's bin/validate.mjs and the tokens' ${THEME_BIN} (D171)`);
    else if (name === 'catalog' && /\.ts$/.test(p) && p !== 'jsx.d.ts') out.push(`${p}: the catalog package ships JSON, not .ts (Node refuses a .ts under node_modules and a browser cannot import one); its one type file is the generated jsx.d.ts`);
    else if (/\.json$/.test(p) && !(p === 'package.json' || ((name === 'kit' || name === 'tokens') && p === 'registry.json') || (name === 'tokens' && dtcgFiles().includes(p)) || (name === 'catalog' && (['catalog.json', 'index.json', 'a2ui.json'].includes(p) || /^entries\/[^/]+\.json$/.test(p) || /^schemas\/[^/]+\.schema\.json$/.test(p))))) out.push(`${p}: a source JSON is not published (only package.json, the kit's and the tokens' generated registry.json, in the tokens the two DTCG files, and in the catalog catalog.json, index.json, a2ui.json, entries/ and schemas/)`);
    else if (name === 'tokens' && !/^(LICENSE|README\.md|CHANGELOG\.md|llms\.txt|package\.json|registry\.json)$/.test(p) && p !== THEME_BIN && !dtcgFiles().includes(p) && !SCALE_FILES.includes(p) && !THEME_FILES.includes(p) && !/\.css$/.test(p)) out.push(`${p}: the tokens package holds stylesheets, the one bin ${THEME_BIN}, the scale function ${SCALE_FILES.join(' and ')}, the theme and value functions ${THEME_FILES.join(', ')}, the two DTCG files ${dtcgFiles().join(' and ')} and its generated registry.json and llms.txt (D220, L-463; no other script, type file or JSON)`);
    else if (name === 'tokens' && /\.css$/.test(p) && !/^(reset|fonts|geometry|color|color\.srgb|motion|palettes|all)\.css$|^themes\/[\w-]+\.css$|^groups\/[\w-]+\.css$/.test(p)) out.push(`${p}: the tokens package holds reset, fonts, geometry, color, color.srgb, motion, palettes and all at its root, and themes/ and groups/`);
    else if (name === 'kit' && /\.(ts|md|json)$/.test(p) && !['README.md', 'CHANGELOG.md', 'package.json', 'registry.json', ...KIT_TYPES].includes(p)) out.push(`${p}: the kit holds no manifest, catalog or guide, no JSON but its generated registry.json (D217), and no type file but ${KIT_TYPES.join(' and ')}`);
    else if (name === 'kit' && /^(catalog\.|bin\/)/.test(p)) out.push(`${p}: the catalog and the validator are in @affine-ui/catalog`);
    else if (name === 'kit' && /\.css$/.test(p) && !/^(components|patterns|blocks|shells)\//.test(p)) out.push(`${p}: a token stylesheet is in @affine-ui/tokens`);
    else if (/\.html$/.test(p) && !(name === 'catalog' && /^examples\/[a-z]+(-[a-z]+)*\.html$/.test(p))) out.push(`${p}: the only pages the packages hold are the catalog's examples/<kind>.html (a kind is lower-case words with hyphens), published as source text (L-442)`);
    else if (name === 'catalog' && /\.(css|js)$/.test(p)) out.push(`${p}: the catalog package holds no stylesheet or script besides bin/validate.mjs`);
    else if (name === 'catalog' && /\.md$/.test(p) && !['README.md', 'catalog.md', 'CHANGELOG.md'].includes(p)) out.push(`${p}: a guide is not published`);
  }
  return out;
}
/**
 * The ceiling of a package's file set (L-212): every file it holds is named by `expected` (derived from the sources, not from the plan) or by `allowed`, a short explicit list of [path or prefix ending in /, reason]. A file in neither is a problem, so a scratch file, a retired theme file or a stray manifest cannot ship because a glob took it; kit/core is named by imports and an explicit list, not as a folder.
 */
export function packageCeilingProblems(disk, expected, allowed) {
  const out = [];
  for (const [path, why] of allowed) if (!why || !String(why).trim()) out.push(`allowance ${path} has no reason`);
  for (const p of disk) {
    if (expected.has(p) || allowed.some(([a]) => (a.endsWith('/') ? p.startsWith(a) : p === a))) continue;
    out.push(`${p}: no source names it and no allowance covers it`);
  }
  return out;
}
const globRe = (g) => new RegExp('^' + g.replace(/^\.\//, '').replace(/[.+^${}()|[\]\\?]/g, '\\$&').replace(/\*\*\//g, '\0').replace(/\*/g, '[^/]*').replace(/\0/g, '(?:.*/)?') + '$');
/** A subpath export's target for `spec` (`./components/button/button.css`), by Node's rule: an exact key, else the longest key with one `*`, the star standing for the rest. Null when no key matches. */
export function resolveExport(pkg, spec) {
  const map = pkg.exports ?? {};
  if (typeof map[spec] === 'string') return map[spec].replace(/^\.\//, '');
  let best = null;
  for (const [key, target] of Object.entries(map)) {
    const i = key.indexOf('*'); if (i < 0 || typeof target !== 'string') continue;
    const head = key.slice(0, i), tail = key.slice(i + 1);
    if (spec.startsWith(head) && spec.endsWith(tail) && spec.length >= key.length - 1 && (!best || head.length > best.head.length)) best = { head, target, mid: spec.slice(head.length, spec.length - tail.length) };
  }
  return best ? best.target.replace('*', best.mid).replace(/^\.\//, '') : null;
}
/** Every `exports` target and `sideEffects` entry of a package.json that names no file in `paths`; a sideEffects glob that reaches a file other than a stylesheet or a define file. */
export function packageExportProblems(pkg, paths) {
  const out = [], has = (g) => { const re = new RegExp('^' + g.replace(/^\.\//, '').replace(/[.+^${}()|[\]\\?]/g, '\\$&').replace(/\*/g, '.+') + '$'); return paths.some((p) => re.test(p)); };
  for (const [key, target] of Object.entries(pkg.exports ?? {})) if (typeof target !== 'string' || !has(target)) out.push(`exports "${key}" names ${JSON.stringify(target)}, which is no file in the package`);
  const effects = pkg.sideEffects;
  if (effects !== undefined && effects !== false && !Array.isArray(effects)) out.push('sideEffects is not a list');
  else for (const g of (Array.isArray(effects) ? effects : [])) {
    const re = globRe(g), hit = paths.filter((p) => re.test(p));
    if (!hit.length) out.push(`sideEffects ${g} matches no file in the package`);
    for (const p of hit) if (!/\.css$|\.define\.js$/.test(p)) out.push(`sideEffects ${g} reaches ${p}: only a stylesheet or a define file has an effect`);
  }
  for (const f of pkg.files ?? []) if (!has(f) && !paths.some((p) => p.startsWith(f.replace(/\/$/, '') + '/'))) out.push(`files "${f}" matches nothing in the package`);
  for (const [k, t] of Object.entries(pkg.bin ?? {})) if (!paths.includes(String(t).replace(/^\.\//, ''))) out.push(`bin ${k} names ${t}, which is no file in the package`);
  return out;
}
/**
 * The exports a package may name other than by their file's path (D137: an export's name is its file's path, so a bundler, an import map and a CDN read one specifier). Only the two the compilers force: a JSX compiler appends
 * `/jsx-runtime` and `/jsx-dev-runtime` to `jsxImportSource` with no extension, so these keys must exist; each also has its own path-named key, which is what a page that imports the file writes.
 */
export const EXPORT_ALIASES = { kit: { './jsx-runtime': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js' } };
/** Every `exports` key whose name is not the path of its target, and not a listed alias of this package (`aliases`, `EXPORT_ALIASES[folder]`); a listed alias with no path-named key beside it. A wildcard key names the pattern of its target (`./core/*` for `./core/*`). */
export function exportPathProblems(pkg, aliases = {}) {
  const out = [], map = pkg.exports ?? {}, strip = (s) => String(s).replace(/^\.\//, '');
  for (const [key, target] of Object.entries(map)) {
    if (typeof target !== 'string') { out.push(`exports "${key}" is not a plain path`); continue; }
    if (strip(key) === strip(target)) continue;
    if (aliases[key] === target) { if (!(`./${strip(target)}` in map)) out.push(`exports "${key}" is a listed alias of ${target}, but ${target} has no key of its own`); continue; }
    out.push(`exports "${key}" points at ${target}: an export's name must be its file's path (D137), so a bundler, an import map and a CDN read one specifier`);
  }
  for (const k of Object.keys(aliases)) if (!(k in map)) out.push(`the alias ${k} is listed but not exported`);
  return out;
}
/** A built package.json held to the repo's: its npm name (`@affine-ui/<folder>`), the repo's version, a licence, module type, public access; the kit's exact dependency on the tokens; the catalog's optional peer on the kit at the same version. */
/** The repository every package names, as npm's provenance check compares it with the publishing workflow's (D139). */
export const REPO_URL = 'https://github.com/kimgranlund/affine-ui';
export const REPO_GIT_URL = 'git+https://github.com/kimgranlund/affine-ui.git';
export function packageManifestProblems(pkg, folder, version) {
  const out = [], name = packageName(folder);
  if (pkg.name !== name) out.push(`name is ${pkg.name}, not ${name}`);
  if (pkg.version !== version) out.push(`version is ${pkg.version}, not the repo's ${version}`);
  if (pkg.type !== 'module') out.push('type is not module');
  if (!pkg.license) out.push('no license');
  if (pkg.author !== 'Kim Granlund') out.push(`author is ${JSON.stringify(pkg.author)}, not "Kim Granlund" (D135)`);
  if (!pkg.description) out.push('no description');
  if (pkg.repository?.url !== REPO_GIT_URL || pkg.repository?.directory !== `packages/${folder}`) out.push(`repository is ${JSON.stringify(pkg.repository)}, not { url: ${REPO_GIT_URL}, directory: packages/${folder} }: npm refuses a provenance publish whose repository is not the workflow's (E422)`);
  if (pkg.private) out.push('is private: it could not be released');
  if (pkg.publishConfig?.access !== 'public') out.push('publishConfig.access is not "public": npm treats a scoped package as restricted otherwise');
  if (folder === 'kit' && pkg.dependencies?.[packageName('tokens')] !== version) out.push(`dependencies.${packageName('tokens')} is ${pkg.dependencies?.[packageName('tokens')]}, not exactly ${version}`);
  if (folder === 'kit' && pkg.peerDependencies?.[packageName('icons')] !== version) out.push(`peerDependencies.${packageName('icons')} is ${pkg.peerDependencies?.[packageName('icons')]}, not exactly ${version}`);
  if (folder === 'kit' && pkg.peerDependenciesMeta?.[packageName('icons')]?.optional !== true) out.push(`peerDependenciesMeta.${packageName('icons')}.optional is not true: the kit draws with no icon module, and a page without them must install nothing extra`);
  if (folder === 'icons' && pkg.sideEffects !== false) out.push('sideEffects is not false: every module is data with no effect, and a bundler may drop an import it does not use');
  if (folder === 'icons' && (pkg.dependencies || pkg.peerDependencies)) out.push('icons depends on nothing: the kit points at it, never the other way');
  if (folder === 'catalog' && pkg.peerDependencies?.[packageName('kit')] !== version) out.push(`peerDependencies.${packageName('kit')} is ${pkg.peerDependencies?.[packageName('kit')]}, not ${version}`);
  if (folder === 'catalog' && pkg.peerDependenciesMeta?.[packageName('kit')]?.optional !== true) out.push(`peerDependenciesMeta.${packageName('kit')}.optional is not true: the validator imports nothing of the kit`);
  if (folder === 'kit' && pkg.peerDependenciesMeta?.['@types/react']?.optional !== true) out.push('peerDependenciesMeta.@types/react.optional is not true: react.d.ts is read only where React is installed, and a page without it must install nothing extra');
  if (folder === 'kit' && !pkg.peerDependencies?.['@types/react']) out.push('no peerDependencies for @types/react, which react.d.ts needs');
  if (folder === 'kit' && !pkg.sideEffects) out.push('no sideEffects: a bundler would drop the define files');
  if (folder === 'tokens' && !(Array.isArray(pkg.sideEffects) && pkg.sideEffects.some((g) => /\*\.css$/.test(g)))) out.push('sideEffects does not keep the stylesheets: a bundler would drop `import "@affine-ui/tokens/reset.css"`');
  out.push(...exportPathProblems(pkg, EXPORT_ALIASES[folder] ?? {}));
  return out;
}
/** The most `npm pack --json` may print: it lists every file of a package, and a package of thousands of files outgrows the default 1 MiB. */
export const PACK_BUFFER = 64 * 1024 * 1024;
/** `npm pack --dry-run --json` in `dir`: { ok, size (gzipped tarball), unpacked, count, files, error }. */
export async function packDry(dir) {
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: dir, encoding: 'utf8', maxBuffer: PACK_BUFFER });
  try { const j = JSON.parse(r.stdout)[0]; return { ok: r.status === 0, size: j.size, unpacked: j.unpackedSize, count: j.entryCount, files: j.files.map((f) => f.path).sort() }; }
  catch { return { ok: false, error: (r.stderr || r.stdout || 'no output').split('\n').find((l) => l.trim()) ?? 'no output' }; }
}

/** The root package's `allowScripts` (npm 11's install-script allowlist, advisory there and enforced from npm 12) against `package-lock.json`: each package the lock marks `hasInstallScript` has one entry `<name>@<version>` at its locked version, with true or false, and no entry names a package or version the lock does not hold, because a bumped dependency would otherwise run (or, enforced, lose) its script unreviewed. */
export function allowScriptsProblems(pkg, lock) {
  const out = [], allow = pkg.allowScripts ?? {}, want = new Map();
  for (const [path, p] of Object.entries(lock.packages ?? {})) if (p.hasInstallScript && path) want.set(`${path.slice(path.lastIndexOf('node_modules/') + 13)}@${p.version}`, path);
  for (const key of want.keys()) if (!(key in allow)) out.push(`${key} has an install script not covered by allowScripts in package.json`);
  for (const [key, v] of Object.entries(allow)) {
    if (!want.has(key)) out.push(`allowScripts names ${key}, which package-lock.json does not hold with an install script`);
    if (typeof v !== 'boolean') out.push(`allowScripts["${key}"] is ${JSON.stringify(v)}, not true or false`);
  }
  return out;
}

/** The one form of dynamic import ui-icon may hold: a bundler must neither follow it nor resolve it, so both its magic comments sit before a plain identifier. */
const IMPORT_FORM = /\bimport\(\s*\/\*\s*@vite-ignore\s*\*\/\s*\/\*\s*webpackIgnore:\s*true\s*\*\/\s*([A-Za-z_$][\w$]*)\s*\)/g;
/**
 * The problems of the built components/icon/icon.js as text: import.meta only inside a try { … } catch with no brace in its block (the jig bundles the file as an IIFE, where it is empty, D231), and every dynamic import( is
 * import(/* @vite-ignore *\/ /* webpackIgnore: true *\/ <identifier>), so no bundler resolves it and no template literal or string builds a path a bundler would glob.
 * A form inside a comment does not count: the good form is marked before the comments go, and only a marked import( passes.
 */
export const iconImportProblems = (text) => {
  const code = stripJs(text.replace(IMPORT_FORM, 'import(\u0001$1)'));
  const out = [];
  // import.meta only inside a try whose block holds no brace (D231): an IIFE bundle leaves it empty, so a read of it there must be caught, never stop the bundle.
  if (/\bimport\s*\.\s*meta\b/.test(code.replace(/\btry\s*\{[^{}]*\}\s*catch\b/g, 'try{}catch'))) out.push('import.meta outside a try');
  const total = [...code.matchAll(/\bimport\s*\(/g)].length, good = [...code.matchAll(/\bimport\(\u0001[A-Za-z_$][\w$]*\)/g)].length;
  if (total !== good) out.push(`${total - good} import( that is not import(/* @vite-ignore */ /* webpackIgnore: true */ <identifier>)`);
  return out;
};
