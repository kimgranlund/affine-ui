// What the npm packages hold (D123): their names, where each file comes from and the rows `buildPackages` writes.
import { readdirSync, existsSync } from 'node:fs';
import { at, read, root } from '../fs.mjs';
import { PACKAGES, PACKAGES_DIR, packageLanding, packageName, withSpecifiers } from './package-paths.mjs';
import { dtcgFiles, dtcgText } from './dtcg.mjs';
import { allCss, tokenGroupFile, tokenGroupIds, tokenGroupSheets, tokenGroups } from './tokens.mjs';
import { THEMES, themeData, themeFile, themeInputsTable } from './themes.mjs';
import { tokensRegistry } from './tokens-registry.mjs';
import { esbuild } from './bundles.mjs';
import { paletteFile, scaleDataFile } from './colour.mjs';
import { catalog } from './catalog.mjs';
import { a2uiJson, kitRegistry, loaderTable, packageEntries, packageIndex, packageSchemas } from './package-schemas.mjs';
import { toCdnText } from './readme.mjs';
import { iconsRegistry, licenceText, moduleAt, modulePaths, sourceLicence } from './icons.mjs';
/** The example page index.json carries as `page` (D217), its local addresses made the CDN's at the version. */
export const PAGE_EXAMPLE = 'examples/plain-html/loader.html';
/** The folder of whole example pages by kind (L-442): `examples/pages/<kind>.html`, each published in the catalog package as `examples/<kind>.html`. The folder is the list; the build names no kind (the check's ICON_PAGES names the one page that may hold a ui-icon, and the prose that lists the kinds is kept by hand). */
export const EXAMPLE_PAGES = 'examples/pages';
/** The kinds of the example pages, read from the folder at once (a name without `.html` is no page; check refuses any other file there), sorted. */
export const exampleKinds = () => readdirSync(at(EXAMPLE_PAGES)).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).sort();
import { elementTypes, jsxTypes, reactTypes } from './package-types.mjs';
import { catalogText } from './catalog-text.mjs';

/** Every repo path (posix, from the root) a package may take a file from: all of kit/, tokens/ and compose/, and the validator. Nothing else can land in a package. Read at once, so `outputs()` can list the package files without waiting. */
export function packageSourcesSync() {
  const out = ['scripts/validate.mjs', 'LICENSE'];
  for (const dir of ['kit', 'tokens', 'compose']) for (const f of readdirSync(at(dir), { recursive: true })) { const p = `${dir}/${f.split('\\').join('/')}`; if (/\.[a-z0-9]+$/i.test(p) && !p.endsWith('.DS_Store')) out.push(p); }
  return out.sort();
}
export const packageSources = async () => packageSourcesSync();
/**
 * Which repo file lands where in a package, `[from, to]` each, pure over `files` (the repo paths of packageSources(), with the built token files); the landing of each is `packageLanding`.
 * tokens: reset.css, fonts.css and the built token files (geometry, color, color.srgb, motion, palettes at the root, themes in themes/); the generated all.css, groups/ and CHANGELOG.md are in packageGenerated.
 * kit: kit/**.js and .css less kit/test, as core/, components/, patterns/, blocks/ and shells/ (the `kit/` dropped, so every relative import keeps its target).
 * catalog: scripts/validate.mjs as bin/validate.mjs; the rest of it is generated (packageGenerated).
 * icons: no repo file lands there; its modules, registry.json and LICENSE (the repo's text and Phosphor's notice) are generated from @phosphor-icons/core (packageGenerated).
 * compose (D225): compose/*.js and the generated compose/registry.json at the root, compose/doors/cli.mjs, mcp.mjs, store.mjs, preview.mjs, preview.html, chat.mjs and model.mjs in doors/; its world.mjs and world.json are generated.
 */
export function packagePlan(name, files) {
  if (name === 'icons') return []; // everything in it is generated, its LICENSE too
  const licence = files.includes('LICENSE') ? [['LICENSE', 'LICENSE']] : []; // the root's MIT text (D135): npm packs a LICENSE file from the package folder by itself
  if (name === 'tokens' || name === 'kit' || name === 'compose') return [...licence, ...files.map((f) => [f, packageLanding(f)]).filter(([, l]) => l && l[0] === name).map(([f, l]) => [f, l[1]])];
  if (name === 'catalog') {
    // No .ts (L-208): Node refuses one under node_modules and a browser cannot import it. What the catalog package holds besides the validator is generated JSON and Markdown, from packageGenerated().
    return [['scripts/validate.mjs', 'bin/validate.mjs']].filter(([f]) => files.includes(f)).concat(licence);
  }
  throw new Error(`no package named ${name}`);
}
/** The keys of every entry the catalog package gets a file for, from the manifest folders (synchronously, so `outputs()` can list the paths): a component `ui-<id>`, a block `block-<id>`, a shell `shell-<id>`, a pattern `pattern-<id>`; all but a pattern also have a schema. check holds the list against the index. */
export function agentKeys() {
  const out = [];
  for (const [dir, prefix, schema] of [['kit/components', 'ui-', true], ['kit/patterns', 'pattern-', false], ['kit/blocks', 'block-', true], ['kit/shells', 'shell-', true]])
    for (const e of readdirSync(at(dir), { withFileTypes: true })) if (e.isDirectory() && existsSync(at(dir, e.name, `${e.name}.manifest.ts`))) out.push({ key: `${prefix}${e.name}`, schema });
  return out;
}
/** What the build writes into a package besides copies and the two templates, as paths from the package root. The tokens' all.css and one file per group; the kit's loader table, JSX runtimes and element types; the catalog's catalog, index, A2UI table and one entry file per key and one schema per component, block and shell; a CHANGELOG.md and an llms.txt in each. */
export function packageGenerated(name) {
  if (name === 'tokens') return ['llms.txt', 'registry.json', 'all.css', 'CHANGELOG.md', 'design.js', 'bin/theme.mjs', ...dtcgFiles(), ...tokenGroupIds().map((id) => `groups/${id}.css`)];
  if (name === 'kit') return ['llms.txt', 'registry.json', 'core/loader.data.js', 'jsx-runtime.js', 'jsx-dev-runtime.js', 'elements.d.ts', 'react.d.ts', 'CHANGELOG.md'];
  if (name === 'icons') return ['llms.txt', 'registry.json', 'LICENSE', 'CHANGELOG.md', ...modulePaths()];
  if (name === 'catalog') return ['llms.txt', 'catalog.json', 'catalog.md', 'index.json', 'a2ui.json', 'jsx.d.ts', 'CHANGELOG.md', ...exampleKinds().map((k) => `examples/${k}.html`), ...agentKeys().map((k) => `entries/${k.key}.json`), ...agentKeys().filter((k) => k.schema).map((k) => `schemas/${k.key}.schema.json`)];
  if (name === 'compose') return ['llms.txt', 'CHANGELOG.md', 'doors/world.mjs', 'world.js', 'world.json'];
  throw new Error(`no package named ${name}`);
}
/** The text of a package's own package.json or README, from packages/<folder>/ with the repo's version in place of __VERSION__. */
export async function packageTemplate(name, file, version) {
  const text = (await read('packages', name, file)).replaceAll('__VERSION__', version);
  return name === 'tokens' && file === 'README.md' ? text.replace('__THEME_INPUTS__', themeInputsTable(await tokenGroups())) : text;
}
/** tokens/scale.data.js is generated and a clone has none yet, so a bundle made by the build takes its text from the generator, never from disk. */
const scaleData = () => ({ name: 'scale-data', setup(b) {
  b.onResolve({ filter: /scale\.data\.js$/ }, () => ({ path: at('tokens/scale.data.js') }));
  b.onLoad({ filter: /[\\/]tokens[\\/]scale\.data\.js$/ }, async () => ({ contents: await scaleDataFile(), loader: 'js' }));
} });
/** tokens/design.js as a module the build itself can run (an import from disk would need the generated scale.data.js). */
export async function designModule() {
  const r = await (await esbuild()).build({ entryPoints: [at('tokens/design.js')], bundle: true, format: 'esm', write: false, legalComments: 'none', plugins: [scaleData()] });
  return import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`);
}
/** tokens/theme.data.js: what tokens/theme.js reads, as data, since a page has no file system: the constants a design may set, the lines of the palettes that hold a step (a design takes no tonal ramp), each theme's stylesheet, the version its header names, and for tokens/values.js the formula of every length and of each factor that is worked out (a color, a shadow and a material have none). */
export async function themeDataFile() {
  const { NOT_SET, designConstants } = await designModule(), { version } = JSON.parse(await read('package.json'));
  const families = (await paletteFile()).split('\n').filter((l) => /^\s*--[a-z]+-a?\d{1,2}: light-dark\(/.test(l)).map((l) => l.trim()).join('\n');
  const themes = await Promise.all(THEMES.map(async (t) => ({ id: t.id, css: await themeFile(t) })));
  const groups = await tokenGroups(), given = designConstants(groups), named = new Set(given.map((c) => c.name));
  const formulas = Object.fromEntries(groups.filter((g) => !NOT_SET.includes(g.id)).flatMap((g) => [...g.constants.filter((c) => !named.has(c.name)).map((c) => [c.name, c.default]), ...(g.id === 'elevation' ? [] : g.derived.map((d) => [d.name, d.formula]))]));
  const linked = Object.fromEntries(groups.flatMap((g) => g.derived.filter((d) => d.linked).map((d) => [d.name, d.linked])));
  const list = (rows) => `[\n${rows.map((r) => `  ${JSON.stringify(r)},\n`).join('')}]`;
  return `// GENERATED by scripts/build.mjs from the token groups, the color families and tokens/themes/. Do not edit: run \`npm run build\`.\nexport const VERSION = ${JSON.stringify(version)};\nexport const CONSTANTS = ${list(given)};\nexport const LINKED = ${JSON.stringify(linked, null, 2)};\nexport const FORMULAS = ${JSON.stringify(formulas, null, 2)};\nexport const THEMES = ${list(themes)};\nexport const FAMILIES = \`${families}\`;\n`;
}
/** The text of the package's `design.js`: tokens/design.js with the casts in it, for theme.js and values.js, which the package copies as they are; `scale.js` stays an import. */
export async function designModuleText() {
  const es = await esbuild();
  if (!es) throw new Error('design.js cannot be built: esbuild is not installed');
  const r = await es.build({ entryPoints: [at('tokens/design.js')], bundle: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none', banner: { js: '// GENERATED by the affine-ui build from tokens/design.js. Do not edit. What theme.js and values.js share; import those.' },
    plugins: [{ name: 'package-files', setup(b) { b.onResolve({ filter: /^\.\/scale\.js$/ }, (a) => ({ path: a.path, external: true })); } }] });
  return r.outputFiles[0].text;
}
/** The text of `bin/theme.mjs` in the tokens package: the bin's entry bundled with scripts/theme.mjs and the token schema's `themeProblems`, the groups as data, `tokens/design.js` for a design, a shebang first; it reads the package's own palettes and themes; plain JS that imports only `node:fs`. */
export async function themeBinText() {
  const es = await esbuild();
  if (!es) throw new Error('bin/theme.mjs cannot be built: esbuild is not installed');
  const entry = [
    "import { readFileSync } from 'node:fs';",
    "import { themeCli } from './scripts/theme.mjs';",
    "import { designConstants, designSystem } from './tokens/design.js';",
    `const data = ${JSON.stringify(themeData(await tokenGroups()))};`,
    `const themes = ${JSON.stringify(THEMES.map((t) => t.id))};`,
    "const own = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');",
    "const { version } = JSON.parse(own('package.json'));",
    "const system = () => designSystem({ constants: designConstants(data.groups), palettes: own('palettes.css'), themes: themes.map((id) => ({ id, css: own(`themes/${id}.css`) })) });",
    "process.exitCode = themeCli(process.argv.slice(2), { data, version, system, readText: (f) => readFileSync(f, 'utf8'), out: (t) => process.stdout.write(t), err: (t) => process.stderr.write(t) });",
  ].join('\n');
  const r = await es.build({ stdin: { contents: entry, resolveDir: root, sourcefile: 'theme-bin.js' }, bundle: true, format: 'esm', platform: 'node', target: 'node18', write: false, legalComments: 'none', plugins: [scaleData()], banner: { js: '#!/usr/bin/env node\n// GENERATED by the affine-ui build from scripts/theme.mjs and the token groups. Do not edit.' } });
  return r.outputFiles[0].text;
}
/** CHANGELOG.md of a package (D137), from site/news.mjs: one heading per version, newest first, each entry's sentence as written; a line says the versions before 0.40.0 were never published. */
export async function changelogText(name) {
  const { news } = await import('../../site/news.mjs');
  return `# Changelog of ${packageName(name)}

GENERATED by the affine-ui build from site/news.mjs, the same for every package (they share one version). Do not edit.
${name === 'icons' || name === 'compose' ? `@affine-ui/${name} is first published with 0.46.0; the earlier entries are the history of the repository and of the other packages.` : '0.40.0 is the first version published to npm; the earlier entries are the history of the repository.'}

${news.map((n) => `## ${n.version}\n\n${n.what}\n`).join('\n')}`;
}
/** What each package's llms.txt lists of its own files (L-463): `[path, what]`, each a file of the built package. */
export const LLMS_FILES = {
  catalog: [['index.json', 'every component, pattern, block and shell: its use, props, parts and example, the files it loads, what it needs at run time; the registries, a whole page with no bundler and example pages by kind'], ['README.md', 'which file is for what, and the validator'], ['catalog.md', 'the whole catalog as one Markdown document, with the choices and the token guidance'], ['bin/validate.mjs', 'the markup validator: npx -p @affine-ui/catalog affine-ui-validate page.html'], ['CHANGELOG.md', 'what changed in each version']],
  kit: [['README.md', 'the quick start from the CDN with the loader, and which file is for what'], ['registry.json', 'every part this package ships, with its kind, status, the files it loads and what it needs at run time'], ['core/loader.js', 'the loader: startLoader(table, { patterns: true }) links and imports each part as it first appears'], ['CHANGELOG.md', 'what changed in each version']],
  compose: [['README.md', 'the CLI, the MCP server, the typed API and which file is for what'], ['api.js', 'createCompose: one function per command, each its compose line, for a program in Node or a page'], ['registry.json', 'every command and primitive step as data: its words, arguments, summary and example, from the table the CLI and the MCP server read'], ['doors/cli.mjs', 'the bin: npx affine-ui-compose describe lists every command; npx affine-ui-compose design.json mcp serves an agent'], ['session.js', 'createSession, the kernel a program drives'], ['CHANGELOG.md', 'what changed in each version']],
  icons: [['README.md', 'the import map that serves ui-icon from modules under a strict CSP, and which file is for what'], ['registry.json', 'every icon name, the weight each size draws and its module path'], ['regular/user.js', 'the user icon at the medium size: each icon and weight is a module like it'], ['CHANGELOG.md', 'what changed in each version']],
  tokens: [['README.md', 'the one-link start (all.css), the themes, and which file is for what'], ['registry.json', 'every token group and token: its value or formula, what it is for, when not to use it, and every theme with its root attributes'], ['all.css', 'every token and the page base in one stylesheet'], ['scale.js', 'colorScale: a twelve-step scale with its alphas, light and dark, from one colour; scaleCss writes it as the tokens the kit reads'], ['theme.js', 'themeCss: the same theme file as the command, from JavaScript; themeAttributes gives what the root carries for it'], ['values.js', 'tokenValues: every length in px as a number at a font size, with no browser'], ['bin/theme.mjs', 'the command affine-ui-theme: a theme as CSS from a design in JSON (font size, colours, spacing, curvature, any constant) or a jig change set; the README lists the keys'], ['light.tokens.json', 'the tokens in the W3C Design Tokens format, light; dark.tokens.json the dark'], ['CHANGELOG.md', 'what changed in each version']],
};
/** The text of a package's llms.txt (L-463, llmstxt.org's shape): what a reader of its CDN root finds first; pure over the package's name, the version and its package.json description. */
export function llmsText(name, version, description) {
  const cdn = (pkg, path) => `https://cdn.jsdelivr.net/npm/@affine-ui/${pkg}@${version}/${path}`;
  return `# @affine-ui/${name}

> ${description.replace(/^Start at @affine-ui\/catalog\/index\.json\.\s*/, '')}

Start at [@affine-ui/catalog/index.json](${cdn('catalog', 'index.json')}): every component, pattern, block and shell, when to use it, the files it loads and what it needs at run time, with a whole page that loads any of them with no bundler. Validate what you write with \`npx -p @affine-ui/catalog affine-ui-validate page.html\`.

## This package

${LLMS_FILES[name].map(([path, what]) => `- [${path}](${cdn(name, path)}): ${what}`).join('\n')}

## The other packages

${PACKAGES.filter((n) => n !== name).map((n) => `- [@affine-ui/${n}](${cdn(n, 'llms.txt')})`).join('\n')}
`;
}
/** The data of an installed @affine-ui/compose's world (D225): what compose/doors/world.mjs reads from the repo, less what the catalog and the kit packages carry (the catalog, the validator, the A2UI adapter). */
export async function composeWorldData(version) {
  const { tokenGroups: groups } = await import('../../tokens/registry.ts');
  const { themes } = await import('../../tokens/themes/registry.ts');
  const a2 = await import('../../kit/a2ui.ts');
  const { themeAttributes } = await import('../theme.mjs');
  return {
    version,
    constants: groups.flatMap((g) => g.constants.map((c) => ({ name: c.name, default: c.default, group: g.id, note: c.note ?? '' }))),
    themes: themes.map((t) => t.id),
    themeAttributes: Object.fromEntries(themes.map((t) => [t.id, themeAttributes(t)])),
    themeConstants: Object.fromEntries(themes.map((t) => [t.id, Object.fromEntries(Object.entries({ ...t.constants, ...t.elevation }).map(([k, v]) => [k, v.value]))])),
    a2ui: { components: a2.a2uiBasicCatalog, icons: a2.materialToPhosphor },
  };
}
/**
 * The text of @affine-ui/compose's world.js (the Compose pure-function API spec, step 5): the same world as doors/world.mjs for a runtime with fetch and no file system, a page
 * whose import map (or a bundler) resolves @affine-ui/catalog/ and @affine-ui/kit/: world.json beside it and the catalog's catalog.json are fetched, the validator and the A2UI
 * adapter imported. Each field is the Node world's; `files` is the same function text.
 */
export const composeBrowserWorldText = () => `// @ts-check
// GENERATED by the affine-ui build: the world of @affine-ui/compose where there is fetch and no file system (a page with an import map, a bundler). doors/world.mjs is its
// twin for Node. It fetches world.json beside it and @affine-ui/catalog's catalog.json, and imports the validator and the A2UI adapter. Do not edit.
//   loadWorld({ fetch?, catalog? }) → world, for createCompose({ world }) (api.js)
import { validate, parse } from '@affine-ui/catalog/bin/validate.mjs';
import { createA2ui } from '@affine-ui/kit/core/a2ui.js';

/** @param {{ fetch?: typeof fetch, catalog?: string | URL }} [options] catalog: where catalog.json is, when import.meta.resolve cannot find @affine-ui/catalog */
export async function loadWorld({ fetch: get = globalThis.fetch, catalog: at } = {}) {
  const json = async (/** @type {string | URL} */ u) => { const r = await get(u); if (!r.ok) throw new Error(\`\${u}: \${r.status}\`); return r.json(); };
  const data = await json(new URL('./world.json', import.meta.url));
  const cdn = (/** @type {string} */ pkg, /** @type {string} */ path) => \`https://cdn.jsdelivr.net/npm/@affine-ui/\${pkg}@\${data.version}/\${path}\`;
  return {
    catalog: await json(at ?? import.meta.resolve('@affine-ui/catalog/catalog.json')), validate, parse, version: data.version,
${WORLD_FIELDS}
  };
}
`;
/** The fields both worlds take from world.json, as code: one text, so the Node world and the browser world cannot differ. */
const WORLD_FIELDS = `    a2ui: createA2ui(data.a2ui),
    constants: data.constants, themes: data.themes, themeAttributes: data.themeAttributes, themeConstants: data.themeConstants,
    files: {
      tokens: (/** @type {string} */ theme) => ['geometry.css', 'color.css', 'motion.css', ...(theme === 'affine' ? [] : [\`themes/\${theme}.css\`]), 'reset.css'].map((f) => \`@affine-ui/tokens/\${f}\`),
      href: (/** @type {string} */ spec) => { const m = /^@affine-ui\\/([\\w-]+)\\/(.+)$/.exec(spec); return m ? cdn(m[1], m[2]) : spec; },
    },`;
/** The text of an installed @affine-ui/compose's doors/world.mjs (D225): the world from the catalog and kit packages and world.json, and `files`, which makes an export's addresses the packages' files on jsDelivr at the version. */
export const composeWorldText = () => `// @ts-check
// GENERATED by the affine-ui build (D225): the world of an installed @affine-ui/compose. compose/doors/world.mjs reads the repository; this reads the published packages:
// the catalog and the validator from @affine-ui/catalog, the A2UI adapter from @affine-ui/kit (both at this version), and world.json beside it. Do not edit.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { validate, parse } from '@affine-ui/catalog/bin/validate.mjs';
import { createA2ui } from '@affine-ui/kit/core/a2ui.js';

const require = createRequire(import.meta.url);
const json = (/** @type {string | URL} */ file) => JSON.parse(readFileSync(file, 'utf8'));

export async function loadWorld() {
  const data = json(new URL('../world.json', import.meta.url));
  const cdn = (/** @type {string} */ pkg, /** @type {string} */ path) => \`https://cdn.jsdelivr.net/npm/@affine-ui/\${pkg}@\${data.version}/\${path}\`;
  return {
    catalog: json(require.resolve('@affine-ui/catalog/catalog.json')), validate, parse, version: data.version,
${WORLD_FIELDS}
  };
}
`;
/** The rows of `outputs()` for the packages: one per file, `[dist/packages/<folder>/<path>, its text]`. `known` is the paths of the rows before them (the built token files and the catalog may not be on disk yet when the list is made), and each row reads its source when it runs, so it comes after the file it copies. */
export function packageRows(known, cat = catalog) {
  const files = [...new Set([...packageSourcesSync(), ...known.filter((p) => /^(kit|tokens|compose)\//.test(p))])].sort();
  const rows = [];
  let data, sheets; const made = async () => (data ??= (async () => {
    const c = await cat(), plain = withSpecifiers(c);
    return { c, cat: plain, index: packageIndex(plain, { table: loaderTable(c), page: { from: PAGE_EXAMPLE, html: toCdnText(await read(PAGE_EXAMPLE), plain.version) }, examples: await Promise.all(exampleKinds().map(async (kind) => ({ kind, html: toCdnText(await read(EXAMPLE_PAGES, `${kind}.html`), plain.version) }))) }), registry: kitRegistry(plain, loaderTable(c)), entries: packageEntries(plain), schemas: packageSchemas(c), a2ui: await a2uiJson(), jsx: jsxTypes(plain), loader: loaderTable(c), md: await catalogText(plain, undefined, { packaged: true }) };
  })());
  const groupSheets = () => (sheets ??= tokenGroupSheets());
  const json = (v) => JSON.stringify(v, null, 2) + '\n';
  const text = {
    tokens: { 'registry.json': async () => json(tokensRegistry(await tokenGroups(), THEMES, JSON.parse(await read('package.json')).version)), 'all.css': () => allCss(), 'design.js': () => designModuleText(), 'bin/theme.mjs': () => themeBinText(), ...Object.fromEntries(dtcgFiles().map((f) => [f, () => dtcgText(f.slice(0, f.indexOf('.')))])), ...Object.fromEntries(tokenGroupIds().map((id) => [`groups/${id}.css`, async () => tokenGroupFile(id, await groupSheets())])) },
    kit: {
      'core/loader.data.js': async () => `// GENERATED by the affine-ui build from each catalog entry's \`load\`: the table kit/core/loader.js takes, by tag, and by selector for a pattern. Paths are from the package root. Do not edit.\nexport default ${JSON.stringify((await made()).loader, null, 1)};\n`,
      'registry.json': async () => json((await made()).registry),
      'jsx-runtime.js': async () => `// GENERATED by the affine-ui build. The automatic JSX runtime a compiler reads for \`jsxImportSource: "@affine-ui/kit"\`: it appends /jsx-runtime to the source, and the package's exports name that path. Do not edit.\nexport { Fragment, jsx, jsxs } from './core/jsx-runtime.js';\n`,
      'jsx-dev-runtime.js': async () => `// GENERATED by the affine-ui build. The development runtime (esbuild's jsxDev, Vite's dev mode, TypeScript's react-jsxdev): jsxDEV is jsx, which ignores the arguments after the key. Do not edit.\nexport { Fragment, jsx as jsxDEV } from './core/jsx-runtime.js';\n`,
      'elements.d.ts': async () => elementTypes((await made()).c),
      'react.d.ts': async () => reactTypes((await made()).c),
    },
    icons: { 'registry.json': async () => json(iconsRegistry(JSON.parse(await read('package.json')).version)), LICENSE: async () => licenceText(await read('LICENSE'), sourceLicence()), ...Object.fromEntries(modulePaths().map((p) => [p, () => moduleAt(p)])) },
    compose: { 'doors/world.mjs': async () => composeWorldText(), 'world.js': async () => composeBrowserWorldText(), 'world.json': async () => json(await composeWorldData(JSON.parse(await read('package.json')).version)) },
    catalog: {
      'catalog.json': async () => json((await made()).cat), 'catalog.md': async () => (await made()).md, 'index.json': async () => JSON.stringify((await made()).index) + '\n', 'a2ui.json': async () => json((await made()).a2ui), 'jsx.d.ts': async () => (await made()).jsx,
      ...Object.fromEntries(exampleKinds().map((kind) => [`examples/${kind}.html`, async () => toCdnText(await read(EXAMPLE_PAGES, `${kind}.html`), (await made()).cat.version)])),
      ...Object.fromEntries(agentKeys().map(({ key, schema }) => [`entries/${key}.json`, async () => { const e = (await made()).entries.get(key); if (!e) throw new Error(`no catalog entry ${key}: its manifest folder is not in a registry`); return json(e); }])),
      ...Object.fromEntries(agentKeys().filter((k) => k.schema).map(({ key }) => [`schemas/${key}.schema.json`, async () => { const s = (await made()).schemas.get(key); if (!s) throw new Error(`no schema ${key}`); return json(s); }])),
    },
  };
  for (const name of PACKAGES) {
    for (const [from, to] of packagePlan(name, files)) rows.push([`${PACKAGES_DIR}/${name}/${to}`, () => read(from)]);
    for (const [to, fn] of Object.entries(text[name] ?? {})) rows.push([`${PACKAGES_DIR}/${name}/${to}`, fn]);
    rows.push([`${PACKAGES_DIR}/${name}/CHANGELOG.md`, () => changelogText(name)]);
    rows.push([`${PACKAGES_DIR}/${name}/llms.txt`, async () => { const v = JSON.parse(await read('package.json')).version; return llmsText(name, v, JSON.parse(await packageTemplate(name, 'package.json', v)).description); }]);
    for (const f of ['package.json', 'README.md']) rows.push([`${PACKAGES_DIR}/${name}/${f}`, async () => packageTemplate(name, f, JSON.parse(await read('package.json')).version)]);
  }
  return rows;
}
/** What a built package may not hold, by its paths (posix, from the package root): a test, a prototype, a script outside the validator, a guide, a source JSON or a built page; the tokens also no script, type file or JSON; the kit also no manifest, registry or catalog, and `.ts` only in elements.d.ts and react.d.ts; the catalog also no stylesheet or script beside its bin. Each problem names the path and the rule. */
/** The tokens package's one script (D171, amending D137): the bin `affine-ui-theme`. */
export const THEME_BIN = 'bin/theme.mjs';
/** The module that makes a scale from one color, and the data it reads. */
export const SCALE_FILES = ['scale.js', 'scale.data.js'];
/** The modules that write a design as a theme's stylesheet (`theme.js`) and give the lengths as numbers (`values.js`), and what they read; `design.js` is generated, the rest copied. */
export const THEME_FILES = ['theme.js', 'values.js', 'theme.data.js', 'calc.js', 'design.js'];
