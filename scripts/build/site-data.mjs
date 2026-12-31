// The site (site/dist/site.html): the data its pages are made from, the assets and frames it inlines and the file itself.
import { PUBLIC, publicPages, shareHead } from '../public-pages.mjs';
import { readdir } from 'node:fs/promises';
import { themeAttributes, themeFromDesign, themeFromSetCss } from '../theme.mjs';
import { at, read, root } from '../fs.mjs';
import { blocks, components, elements, index, patternItems, patterns, privateComponents, prototypes, shells } from './registries.mjs';
import { catalog } from './catalog.mjs';
import { tokenFile, tokenGroups } from './tokens.mjs';
import { colorSource, paletteFile } from './colour.mjs';
import { THEMES, themeData, themeFile } from './themes.mjs';
import { work } from './work.mjs';
import { esbuild, kitCss } from './bundles.mjs';
import { jigHtml, registeredOnly } from './pages.mjs';
import { composeApiText, composeRegistry } from './compose-api.mjs';

/** Everything the site's pages are made from, read from the registries (`idx` and `cat`, an index and a catalog already made, are taken as they are); the catalog is built in memory, so a manifest change reaches the site on the same build. `index` is the index (`index()`), from whose items the pages' indexes take their entries (L-020); site-check.mjs never derives from it. */
export async function siteData({ idx, cat } = {}) {
  const { news } = await import('../../site/news.mjs');
  const { stories } = await import('../../site/stories/registry.mjs');
  const { MATERIALS, RELIEFS } = await import(at('tokens/manifest.ts'));
  // L-064: the Materials and Themes tabs read the closed lists of materials and reliefs, every theme with the attributes a page sets for it, and the Theme type's own text
  const ix = idx ?? await index(), ca = cat ?? await catalog({ idx: ix });
  return { base: PUBLIC, index: ix, catalog: ca, components: await components(), patterns: await patterns(), blocks: await blocks(), shells: await shells(), private: (await privateComponents()).flatMap((x) => x.list ?? []), tokens: await tokenGroups(), version: JSON.parse(await read('package.json')).version, news, stories, prototypes: await prototypes(), palettes: await colorSource(),
    materials: [...MATERIALS], reliefs: [...RELIEFS], themes: THEMES.map((t) => ({ ...t, attrs: themeAttributes(t) })), themeType: await read('tokens/themes/theme.ts'), compose: { ...composeRegistry(JSON.parse(await read('package.json')).version), types: [await read('compose/document.js'), await read('compose/session.js')], example: await composeExample(ca) }, functions: await functionsData(ca) };
}
/** The Compose page's example (COMPOSE_EXAMPLE in site/copy.mjs), run through a session over this repo and `cat`, the site's own catalog (a world that made or read its own would derive a third in a clean tree, or read a stale kit/catalog.json): the lines, the document they make and the first screen in its first state as markup. Ids a command mints come from a fixed sequence, so the build is the same each time (D63); a refused line throws. */
async function composeExample(cat) {
  const { COMPOSE_EXAMPLE } = await import('../../site/copy.mjs');
  const { createSession } = await import('../../compose/session.js');
  const { loadWorld } = await import('../../compose/doors/world.mjs');
  let seed = 1;
  const session = createSession({ world: await loadWorld({ cat }), random: () => ((seed = (seed * 16807) % 2147483647) / 2147483647) });
  for (const line of COMPOSE_EXAMPLE) { const [r] = session.run(line); if (!r.ok) throw new Error(`site/copy.mjs COMPOSE_EXAMPLE: ${line}: ${r.error?.message ?? r.kind}`); }
  const doc = session.doc, screen = doc.screens[0], state = Object.keys(screen.states)[0];
  const [shown] = session.run(`show @${screen.id}${state ? ` state=${state}` : ''}`);
  return { lines: [...COMPOSE_EXAMPLE], document: doc, show: { line: shown.line, markup: shown.text } };
}
/** What the Functions page is made from (site/functions.mjs): its words, the text of each module it names, the tools the kit and Compose give a model, and each payload run for real over `cat`, so no output is typed by hand. Ids come from a fixed sequence, as the example's above. */
async function functionsData(cat) {
  const { FUNCTIONS_WAYS, COMMANDS, FUNCTION_GROUPS, FUNCTIONS_LEFT_OUT, FORMATS, PAYLOADS, ROADMAP, ROADMAP_LEDE } = await import('../../site/functions.mjs');
  const [{ createSession, TOOLS }, { loadWorld }, { createMcp }, { agentTools }, { createA2ui }, { a2uiJson }] = await Promise.all(['../../compose/session.js', '../../compose/doors/world.mjs', '../../compose/doors/mcp.mjs', '../../kit/core/agent.js', '../../kit/core/a2ui.js', './package-schemas.mjs'].map((f) => import(f)));
  const sources = {}, version = JSON.parse(await read('package.json')).version;
  for (const f of new Set([...FUNCTION_GROUPS.flatMap((g) => g.modules.map((m) => m.src)), ...(await readdir(at('kit/core'))).filter((f) => f.endsWith('.js')).map((f) => `kit/core/${f}`)])) sources[f] = f === 'compose/api.js' ? composeApiText(composeRegistry(version)) : await read(f); // api.js is generated: a clean clone has none, and one on disk may be stale
  let seed = 1;
  const session = createSession({ world: await loadWorld({ cat }), random: () => ((seed = (seed * 16807) % 2147483647) / 2147483647) });
  const results = PAYLOADS.lines.map((line) => session.run(line)[0]), refused = session.run(PAYLOADS.refused)[0], bad = results.find((r) => !r.ok);
  if (bad || refused.ok) throw new Error(`site/functions.mjs PAYLOADS: ${bad ? `${bad.line}: ${bad.error?.message}` : `${refused.line} was not refused`}`);
  const reply = createMcp({ version, call: (tool, input) => session.dispatch(tool, input) }).handle(PAYLOADS.call);
  const set = { ...PAYLOADS.changeSet, base: { version: 'VERSION' } }; // the page names no version but the bar's
  const css = themeFromSetCss({ ...set, base: { version } }, { id: 'mine', version, data: themeData(await tokenGroups()) }).replaceAll(version, 'VERSION');
  const { designConstants, designSystem } = await (await import('./packages.mjs')).designModule();
  const sys = designSystem({ constants: designConstants(await tokenGroups()), palettes: await paletteFile(), themes: [] });
  const made = themeFromDesign(PAYLOADS.design, { id: 'mine', version: 'VERSION', system: () => sys }).split('\n').slice(0, 12).join('\n');
  const { markup } = createA2ui(await a2uiJson()).toMarkup('root', PAYLOADS.a2ui);
  const json = (v) => JSON.stringify(v, null, 2), L = PAYLOADS.ledes;
  return { ways: FUNCTIONS_WAYS, commands: COMMANDS, groups: FUNCTION_GROUPS, leftOut: FUNCTIONS_LEFT_OUT, formats: FORMATS, roadmap: ROADMAP, roadmapLede: ROADMAP_LEDE, sources,
    usage: [await read('compose/doors/cli.mjs'), await read('scripts/validate.mjs'), await read('scripts/theme.mjs')].join('\n'),
    tools: [...TOOLS.map((t) => ({ ...t, by: 'Compose, over MCP' })), ...agentTools.map((t) => ({ ...t, by: '`agentTools`, on a page' }))],
    payloads: [
      { lede: L.applied, texts: [{ name: 'A result, applied', text: json(results.at(-1)) }] },
      { lede: L.refused, texts: [{ name: 'A result, refused', text: json(refused) }] },
      { lede: L.call, texts: [{ name: 'An MCP call', text: json(PAYLOADS.call) }, { name: 'Its reply', text: json(reply) }] },
      { lede: L.design, texts: [{ name: 'A design', text: json(PAYLOADS.design) }, { name: 'The start of its theme', text: made }] },
      { lede: L.changeSet, texts: [{ name: 'A jig change set', text: json(set) }, { name: 'The theme it makes', text: css }] },
      { lede: L.a2ui, texts: [{ name: 'A2UI components', text: json(PAYLOADS.a2ui) }, { name: 'The markup', text: markup }] },
    ] };
}
/** The site's pages as data and HTML: `{ routes }` (site/pages.mjs). */
export async function sitePages(data) {
  const { sitePagesFrom } = await import('../../site/pages.mjs');
  return sitePagesFrom(data ?? await siteData());
}
/** The parts of site.html that do not depend on the pages: the styles, each its own <style> in cascade order (the token files, fonts.css, reset.css, every kit stylesheet, site.css), and the entry: site/icons.js, every define file of every layer and site/site.js, bundled. */
export async function siteAssets() {
  work.siteAssets++;
  const es = await esbuild();
  if (!es) throw new Error('esbuild is not installed: run `npm install`');
  const els = await elements();
  // package.json's sideEffects does not list site/, so esbuild would drop icons.js, which comes before every element, site.js and its consent.js as free of effects: each is marked as having them.
  const own = { name: 'site-own', setup: (b) => { b.onResolve({ filter: /^\.\/site\/(icons|site|styled)\.js$/ }, ({ path }) => ({ path: at(path), sideEffects: true })); b.onResolve({ filter: /^\.\/consent\.js$/ }, ({ importer }) => (importer === at('site/site.js') ? { path: at('site/consent.js'), sideEffects: true } : undefined)); } };
  const contents = ["import './site/styled.js';", "import './site/icons.js';", ...els.map((e) => `import './${e.define}';`), "import './site/site.js';"].join('\n');
  const result = await es.build({ plugins: [own], stdin: { contents, resolveDir: root, sourcefile: 'site-entry.js' }, define: { AFFINE_PUBLIC: JSON.stringify(PUBLIC) }, bundle: true, format: 'esm', minify: true, target: 'es2022', write: false, logLevel: 'silent' });
  const entry = result.outputFiles[0].text.trim();
  if (entry.includes('</script')) throw new Error('the site bundle contains </script and cannot be inlined');
  const sheets = [];
  for (const kind of ['geometry', 'color', 'motion']) sheets.push([`tokens/tokens.${kind}.css`, await tokenFile(kind)]);
  sheets.push(...await themeSheets()); // L-064: Settings' Theme sets data-affine-theme on the root, so every theme's file is in the page
  for (const f of ['tokens/fonts.css', 'tokens/reset.css']) sheets.push([f, await read(f)]);
  sheets.push(['kit', await kitCss([...els.map((e) => e.key), ...(await patternItems()).map((r) => r.key)])]);
  sheets.push(['jig/drawing.css', await read('jig/drawing.css')]); // the jig's drawing, which an entry's Geometry part draws with (D260)
  for (const f of ['site/site.css', 'site/consent.css']) sheets.push([f, await read(f)]);
  for (const [f, css] of sheets) if (css.includes('</style')) throw new Error(`${f} contains </style and cannot be inlined`);
  // the entries' own pages link the same script and styles as two files (entryHtml); an @import counts only at the head of a file, and its address may hold a semicolon
  const imports = /^@import .*;$/gm, text = sheets.map(([, css]) => css.trimEnd()).join('\n');
  const joined = [...(text.match(imports) ?? []), text.replace(imports, '')].join('\n');
  const sheet = (await es.transform(joined, { loader: 'css', minifyWhitespace: true, legalComments: 'none' })).code; // served to a reader: no comment of the source is in it
  return { entry, sheet, styles: sheets.map(([, css]) => `<style>\n${css.trimEnd()}\n</style>`).join('\n'), jig: await siteJig(), frames: await siteFrames() };
}
/** Every theme's built file, to inline after the token files: `[path, css]`. A theme's faces are copied into its file (L-067), so an inlined file carries them. */
export async function themeSheets() {
  const out = [];
  for (const t of THEMES) {
    const css = await themeFile(t);
    out.push([`tokens/tokens.theme-${t.id}.css`, css]);
  }
  return out;
}
/** Escapes a document for an attribute (a srcdoc carried in data-srcdoc). */
const forAttr = (html) => html.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
/**
 * The documents of the blocks the site shows live in a frame (FRAMED in site/copy.mjs, L-056), by id, escaped for an attribute: each its example as the body, with the token files, reset.css, the stylesheets of
 * every element its define file brings and that define file bundled, as the site carries them. The jig is not here: its frame is the built jig, the document Tune already carries (`__JIG__`), so the file holds it once.
 */
export async function siteFrames() {
  const { FRAMED } = await import('../../site/copy.mjs');
  const es = await esbuild();
  if (!es) throw new Error('esbuild is not installed: run `npm install`');
  const els = await elements(), out = {};
  for (const id of Object.keys(FRAMED).filter((x) => x !== 'jig')) {
    const b = els.find((e) => e.layer === 'blocks' && e.id === id);
    if (!b) throw new Error(`site/copy.mjs FRAMED names ${id}, which is no block`);
    const result = await es.build({ entryPoints: [at(b.define)], bundle: true, format: 'esm', minify: true, target: 'es2022', write: false, logLevel: 'silent', metafile: true, absWorkingDir: root });
    const paths = new Set(Object.values(result.metafile.outputs).flatMap((o) => Object.entries(o.inputs).filter(([, v]) => v.bytesInOutput > 0).map(([k]) => k.replaceAll('\\', '/'))));
    const keys = els.filter((e) => paths.has(e.define)).map((e) => e.key);
    const script = result.outputFiles[0].text.trim();
    const css = [await tokenFile('geometry'), await tokenFile('color'), await tokenFile('motion'), await read('tokens/reset.css'), await kitCss(keys)];
    if (script.includes('</script') || css.some((c) => c.includes('</style'))) throw new Error(`the frame of ${b.tag} cannot be inlined`);
    const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${b.tag}, live</title>\n${css.map((c) => `<style>\n${c.trimEnd()}\n</style>`).join('\n')}\n</head>\n<body>\n${b.m.example}\n<script type="module">${script}</script>\n</body>\n</html>\n`;
    out[id] = forAttr(html);
  }
  out.themes = forAttr(await themesFrame(els));
  return out;
}
/** The path data site/icons.js registers for these icon names, by weight: the one home of the site's icons, read from its registerIcons calls. @param {string[]} names @returns {Promise<Record<string, Record<string, string>>>} */
export async function siteIcons(names) {
  const out = {};
  const src = await read('site/icons.js');
  for (const [, set, weight] of src.matchAll(/^registerIcons\((\{\n[\s\S]*?\n\}), '(\w+)'\);$/gm)) {
    const all = new Function(`return ${set}`)();
    out[weight] = Object.fromEntries([...new Set(names)].map((n) => { if (!all[n]) throw new Error(`site/icons.js registers no ${weight} "${n}", which a frame draws`); return [n, all[n]]; }));
  }
  if (Object.keys(out).length !== 3) throw new Error('site/icons.js does not register three weights');
  return out;
}
/**
 * The Themes tab's document (L-064): the bento of BENTO (site/copy.mjs), each first example in a cell of site/frame.css's grid, with the token files, every theme's file (themeSheets), reset.css,
 * the stylesheets of every element and pattern the bento holds and their define files bundled; nothing linked. A theme applies on a root only (L-063), so site/site.js gives each frame this document with its theme's attributes on the root.
 */
export async function themesFrame(els) {
  const { BENTO } = await import('../../site/copy.mjs');
  const es = await esbuild();
  if (!es) throw new Error('esbuild is not installed: run `npm install`');
  els ??= await elements();
  const pats = await patternItems();
  const markup = [];
  for (const [layer, id] of BENTO) {
    const m = layer === 'components' ? (await components()).find((x) => x.id === id) : (await patterns()).find((x) => x.id === id);
    if (!m) throw new Error(`site/copy.mjs BENTO names ${layer}/${id}, which is no entry`);
    markup.push(`<div class="site-bento-cell">${m.example}</div>`);
  }
  const body = markup.join('\n');
  const tags = new Set([...body.matchAll(/<((?:ui|block|shell)-[a-z-]+)/g)].map((x) => x[1]));
  const used = els.filter((e) => tags.has(e.tag));
  const classes = new Set([...body.matchAll(/class="([^"]*)"/g)].flatMap((x) => x[1].split(/\s+/)));
  const patKeys = pats.filter((r) => classes.has(/\.([\w-]+)$/.exec(r.m.selector ?? '')?.[1])).map((r) => r.key);
  // The icons come first, before a define file upgrades an element: a frame in a published page may fetch nothing, so it draws only what is registered (D71).
  const icons = await siteIcons([...body.matchAll(/<ui-icon\b[^>]*\bname="([^"]+)"/g)].map((x) => x[1]));
  const first = { name: 'frame-icons', setup: (b) => {
    b.onResolve({ filter: /^frame-icons$/ }, () => ({ path: 'frame-icons', namespace: 'frame-icons' }));
    b.onLoad({ filter: /.*/, namespace: 'frame-icons' }, () => ({ resolveDir: root, contents: `import { registerIcons, setIconSource } from './kit/components/icon/icon.js';\n${Object.entries(icons).map(([w, set]) => `registerIcons(${JSON.stringify(set)}, '${w}');`).join('\n')}\nsetIconSource(null);` }));
  } };
  const result = await es.build({ plugins: [first], stdin: { contents: ["import 'frame-icons';", ...used.map((e) => `import './${e.define}';`)].join('\n'), resolveDir: root, sourcefile: 'themes-frame.js' }, bundle: true, format: 'esm', minify: true, target: 'es2022', write: false, logLevel: 'silent' });
  const script = result.outputFiles[0].text.trim();
  const css = [await tokenFile('geometry'), await tokenFile('color'), await tokenFile('motion'), ...(await themeSheets()).map(([, c]) => c), await read('tokens/reset.css'), await kitCss([...used.map((e) => e.key), ...patKeys]), await read('site/frame.css')];
  if (script.includes('</script') || css.some((c) => c.includes('</style'))) throw new Error('the themes frame cannot be inlined');
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Themes, live</title>\n${css.map((c) => `<style>\n${c.trimEnd()}\n</style>`).join('\n')}\n</head>\n<body class="site-bento">\n${body}\n<script type="module">${script}</script>\n</body>\n</html>\n`;
}
/** The jig for the site's Tune dialog (docs/loops/pages/plan.md, DESIGN 12): jigHtml() without its Google Fonts links, so the site makes no request, escaped for an attribute. site.js assigns it to the iframe's srcdoc on the first open. */
export async function siteJig() {
  const fonts = /<link\b[^>]*\bhref="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/g;
  const html = (await jigHtml()).replace(fonts, '');
  if (/https:\/\/fonts\./.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) throw new Error('the jig still links a font host outside its script');
  return html.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
/** A material's name as Settings prints it: its id, hyphens as spaces, the first letter capital (`liquid-glass` is "Liquid glass"). */
export const materialLabel = (id) => id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
/** The `type` of an opening script tag as the HTML parser reads it: the first `type` attribute wins (a later one is dropped), names are case-insensitive, a value is quoted or bare, and what follows a `;` is a parameter, not the type. null when there is none. */
export function scriptType(tag) {
  const body = tag.replace(/^<script\b/i, '').replace(/\/?>$/, '');
  // HTML's white space is ASCII only (tab, line feed, form feed, carriage return, space): a no-break space or any other JS `\s` is part of a name, so `x&nbsp;type` is one attribute, not `x` and `type`.
  const re = /([^ \t\n\f\r"'<>\/=]+)(?:[ \t\n\f\r]*=[ \t\n\f\r]*(?:"([^"]*)"|'([^']*)'|([^ \t\n\f\r"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(body))) if (m[1].toLowerCase() === 'type') return (m[2] ?? m[3] ?? m[4] ?? '').split(';')[0].replace(/^[ \t\n\f\r]+|[ \t\n\f\r]+$/g, '').toLowerCase();
  return null;
}
/** Why the site's page templates cannot be inlined, or ''. A page may show a JSON data script (ui-locale's phrases, L-230, L-251): it never runs, and its own </script closes it inside its template. A script of any other type, or a </script with no opening tag, is refused. */
export function pageScriptProblem(templates) {
  const open = templates.match(/<script\b[^>]*>/gi) ?? [];
  const runs = open.find((t) => scriptType(t) !== 'application/json');
  if (runs) return `a page holds ${runs} and cannot be inlined`;
  if ((templates.match(/<\/script/gi) ?? []).length !== open.length) return 'a page holds a </script with no script of its own and cannot be inlined';
  return '';
}
/** site/index.html with its marks filled: the frame of the site and of an entry's own page. `marks` is each mark's text; an own page leaves out what is between SITE marks (what only the whole site has: the other pages, the modal index, Tune). */
async function shellHtml(p, { marks, own = null, version, registered }) {
  const { tabsHtml, paletteHtml } = await import('../../site/pages.mjs');
  const { MATERIALS } = await import(at('tokens/manifest.ts'));
  const attrEsc = (t) => String(t).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  let out = await read('site/index.html');
  if (own) out = out.replace(/\s*<!--SITE-->[\s\S]*?<!--\/SITE-->/g, '').replace(/ data-site="(here|list)"([^>]*) hidden>/g, ' data-site="$1"$2>').replace('<main id="page">', `<main id="page" data-path="${attrEsc(own.path)}">`);
  else out = out.replace(/<!--\/?SITE-->\n?/g, '');
  // Settings' Theme and Material (L-064): an option per theme of tokens/themes/registry.ts, carrying the material it draws in, and one per material of MATERIALS
  const all = { TABS: tabsHtml(), PALETTE: paletteHtml(p, [...await besidePages(), { group: 'Records', title: 'All published pages', path: 'pages/' }], PUBLIC), PAGE: '', PARTS: '',
    'THEME-OPTIONS': THEMES.map((t) => `<ui-option value="${attrEsc(t.id)}" data-material="${attrEsc(t.material)}">${attrEsc(t.name)}</ui-option>`).join(''), 'MATERIAL-OPTIONS': MATERIALS.map((m) => `<ui-option value="${m}">${materialLabel(m)}</ui-option>`).join(''), ...marks };
  // __VERSION__ first: a page's own text is never read for a mark
  out = out.replace('__VERSION__', version ?? JSON.parse(await read('package.json')).version);
  for (const [mark, value] of Object.entries(all)) { const m = `<!--${mark}-->`; if (!out.includes(m)) throw new Error(`site/index.html has no ${m}`); out = out.split(m).join(value); }
  if (registered) out = registeredOnly(out, 'site/index.html');
  return out.replace(/^(<!doctype html>\s*\n)/i, '$1<!-- GENERATED by scripts/build.mjs from site/, tokens/, kit/ and jig/. Do not edit. -->\n');
}
let beside;
const besidePages = () => (beside ??= publicPages());
/** site/dist/site.html: site/index.html with its marks filled. `pages` defaults to the repo's; check builds a fixture site through the same function with its own pages. */
export async function siteHtml({ pages, assets, version, registered = false } = {}) {
  const { templatesHtml, entryListHtml } = await import('../../site/pages.mjs');
  const { entry, styles, jig, frames } = assets ?? await siteAssets();
  const p = pages ?? await sitePages(), templates = templatesHtml(p);
  const bad = pageScriptProblem(templates);
  if (bad) throw new Error(bad);
  const out = await shellHtml(p, { version, registered, marks: { HEAD: shareHead({ title: 'Affine UI', summary: JSON.parse(await read('package.json')).description }), STYLES: styles, LIST: entryListHtml(p), PAGES: templates, FRAMES: Object.entries(frames ?? {}).map(([id, doc]) => `<template data-frame-doc="${id}" data-srcdoc="${doc}"></template>`).join('\n'), SCRIPT: `<script type="module">${entry}</script>` } });
  return out.replace('__JIG__', () => jig ?? '');
}
/** Where a block's live frame is loaded from on an entry's own page: the jig's public page, or a file of its own beside the pages. */
export const framePath = (id) => (id === 'jig' ? 'jig/' : `frames/${id}.html`);
/**
 * An entry's page of its own, `<layer>/<id>.html` on the public site (D260): the site's frame around the route's own markup, no second rendering, with every address moved by ownPage (site/pages.mjs) and the site's script and styles linked as two files the pages share.
 */
export async function entryHtml({ pages: p, route, version, registered = true }) {
  const { entryListHtml, htmlPath, markdownPath, ownPage } = await import('../../site/pages.mjs');
  const [, layer, id] = route.path.split('/'), text = (t) => String(t).replaceAll('`', '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  const bad = pageScriptProblem(route.html);
  if (bad) throw new Error(`${route.path}: ${bad}`);
  const head = [`<title>${text(route.title)}</title>`, shareHead({ title: route.title.replaceAll('`', ''), summary: route.summary.replaceAll('`', ''), path: htmlPath(layer, id) }), `<link rel="alternate" type="text/markdown" href="${PUBLIC}${markdownPath(layer, id)}">`].join('\n');
  const html = await shellHtml(p, { own: route, version, registered, marks: { HEAD: '', STYLES: '<link rel="stylesheet" href="../site.css">', LIST: entryListHtml(p, route), PAGE: route.html.replace(/<iframe data-frame="([\w-]+)"/g, (all, f) => `${all} src="../${framePath(f)}" loading="lazy"`), PARTS: route.sections, SCRIPT: '<script type="module" src="../site.js"></script>' } });
  const [top, ...body] = ownPage(html.replace(/<title>[^<]*<\/title>\n/, ''), route, PUBLIC).split('</head>');
  return `${top}${head}\n</head>${body.join('</head>')}`;
}
