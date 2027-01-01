// The public folder (scripts/public-pages.mjs, D241) is whole: every file a published page links, imports or reads by a relative address is in it, from the page's own place, and nothing is addressed from the host's root, since Pages serves the folder under /affine-ui/.
// It needs the built files (npm run build); check builds them first. A request a script makes by a name it computes is not seen here: a browser walk of the folder is.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { outside } from '../check/entry-html-rules.mjs';
import { addressesIn } from '../check/entry-page-rules.mjs';
import { chatProxy, layPages, PUBLIC } from '../public-pages.mjs';
import { entryPaths } from '../build/entry-pages.mjs';
import { DESIGN_PAGES, MODEL_END, modelParts } from '../build/design-pages.mjs';
import { CREDIT, idsIn, wordsOf } from '../check/id-rules.mjs';
import { askedOf, facesOf, FAMILIES, fontHosts, licenceOf, movedFonts, ownFonts, sheetFor, TOLD } from '../site-fonts.mjs';
import { stripCss, stripJs } from '../strip.mjs';

let dir, list;
before(async () => { dir = await mkdtemp(join(tmpdir(), 'affine-pages-')); list = await layPages(dir, { proxy: 'https://chat.example.workers.dev' }); });
after(() => rm(dir, { recursive: true, force: true }));
const fileOf = (path) => (path === '' || path.endsWith('/') ? `${path}index.html` : path);

/** The addresses a file loads or links. A page built into one file holds its script inline, with markup in strings: only its own tags are read. */
const refs = (path, text) => {
  if (/\.m?js$/.test(path)) return [...stripJs(text).matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"'\n]+)["']/g)].map((m) => m[1]).filter((r) => r.startsWith('.') || r.startsWith('/'));
  if (path.endsWith('.css')) return [...stripCss(text).matchAll(/(?:@import\s+(?:url\(\s*)?|\burl\(\s*)["']?([^"')\s;]+)/g)].map((m) => m[1]);
  const bare = outside(text).replace(/<!--[\s\S]*?-->/g, ''), inline = [...bare.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*type="module"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((s) => s.length < 20000);
  const map = /<script type="importmap">([\s\S]*?)<\/script>/.exec(bare)?.[1], imports = map ? Object.entries(JSON.parse(map).imports) : [];
  const mods = inline.flatMap((s) => [...s.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"'\n]+)["']/g)].map((m) => m[1])).map((r) => { const hit = imports.find(([k]) => r.startsWith(k)); return hit ? hit[1] + r.slice(hit[0].length) : r; });
  // a specimen's link, on an entry's own page or inside a template, is the sheet's sample, not an address; the prototypes' list is the one template that links beside the site
  const own = bare.replace(/<script\b(?![^>]*\bsrc=)[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<template\b([^>]*)>([\s\S]*?)<\/template>/g, (m, attrs) => (attrs.includes('"/prototypes"') ? m : '')).replace(/\bdata-srcdoc="[^"]*"/g, '');
  return [...[...own.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => m[1]), ...mods];
};
/** Every address that does not resolve, from the pages inward. */
export async function missing(root, pages) {
  const seen = new Set(), out = [], todo = pages.map(fileOf);
  while (todo.length) {
    const file = todo.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    if (!/\.(html|m?js|css)$/.test(file)) continue;
    for (const ref of refs(file, await readFile(join(root, file), 'utf8'))) {
      if (ref === '' || /^(#|data:|https?:|mailto:|tel:)/.test(ref)) continue;
      if (ref.startsWith('/')) { out.push(`${file}: ${ref} is addressed from the root`); continue; }
      const clean = ref.replace(/[?#].*$/, '');
      let to = relative(root, join(root, dirname(file), clean));
      if (to.startsWith('..')) { out.push(`${file}: ${ref} leaves the folder`); continue; }
      if (existsSync(join(root, to)) && statSync(join(root, to)).isDirectory()) to = join(to, 'index.html');
      if (!existsSync(join(root, to))) out.push(`${file}: ${ref}`); else todo.push(to);
    }
  }
  return { out, files: seen.size };
}
/** What a script imports only as a command in Node, so no page asks for it. */
const NODE_ONLY = ['scripts/validate.mjs: ./lib.mjs'];
const entries = entryPaths();
const all = () => ['', 'pages/', ...list.map((p) => p.path), ...entries.map((e) => e.html)];

test('every published page and everything it loads is in the folder, at a relative address', async () => {
  const { out, files } = await missing(dir, all());
  assert.deepEqual(out.filter((x) => !NODE_ONLY.includes(x)), []);
  assert.ok(files > 100, `only ${files} files were reached`);
});
test('each page has its own address, and the index links every one', async () => {
  assert.equal(new Set(list.map((p) => p.path)).size, list.length);
  const index = await readFile(join(dir, 'pages/index.html'), 'utf8');
  for (const p of list) assert.ok(index.includes(`href="../${p.path}"`), p.path);
});
test('the token sources the token editor reads as text are in it: the registry, and each group\'s and theme\'s manifest', async () => {
  const names = async (file, form) => [...(await readFile(join(dir, file), 'utf8')).matchAll(form)].map((m) => m[1]);
  const groups = await names('tokens/registry.ts', /from '\.\/([^']+\.manifest\.ts)'/g), themes = await names('tokens/themes/registry.ts', /from '\.\/([^']+\.theme\.ts)'/g);
  assert.ok(groups.length > 5 && themes.length > 2, `${groups.length} groups, ${themes.length} themes`);
  for (const f of [...groups.map((g) => `tokens/${g}`), ...themes.map((t) => `tokens/themes/${t}`)]) assert.ok(existsSync(join(dir, f)), f);
});
test('the chat server\'s address is written into the one page that asks for it when set, and only a bare https address is taken', async () => {
  const tags = (await Promise.all(list.map(async (p) => /<meta name="chat-server" content="([^"]*)">/.exec(await readFile(join(dir, fileOf(p.path)), 'utf8'))?.[1]))).filter((t) => t !== undefined);
  assert.deepEqual(tags, ['https://chat.example.workers.dev/v1/messages']);
  assert.equal(chatProxy(''), '');
  assert.equal(chatProxy(undefined), '');
  for (const bad of ['http://chat.example', 'https://chat.example/v1/messages', 'https://chat.example/?key=x', 'https://me:key@chat.example', 'chat.example']) assert.throws(() => chatProxy(bad), undefined, bad);
});
/** Every address in the served Markdown and llms.txt that leads nowhere: a public one is a file of the folder or a route of its site, a package's is a file of dist/packages at this version. Another host's is not asked. */
async function lost(root) {
  const { version } = JSON.parse(await readFile('package.json', 'utf8')), site = await readFile(join(root, 'index.html'), 'utf8'), out = [];
  const files = (await readdir(root, { recursive: true })).filter((f) => f === 'llms.txt' || /^(?:components|patterns|blocks|shells)\/[^/]+\.md$/.test(f)); let read = 0;
  for (const file of files) for (const url of addressesIn(await readFile(join(root, file), 'utf8'))) {
    const pack = /^https:\/\/cdn\.jsdelivr\.net\/npm\/@affine-ui\/([\w-]+)@([^/]+)\/(.*)$/.exec(url);
    if (pack) { read += 1; const [, name, v, path] = pack; if (v !== version || !existsSync(join('dist/packages', name, path))) out.push(`${file}: ${url}`); continue; }
    if (!url.startsWith(PUBLIC)) continue;
    read += 1;
    const [path, route] = url.slice(PUBLIC.length).split('#');
    if (!existsSync(join(root, fileOf(path))) || (route && !site.includes(`<template data-route="${route}"`))) out.push(`${file}: ${url}`);
  }
  return { out, files: files.length, read };
}
test('every address in the entries\' Markdown files and in llms.txt leads somewhere, and one that does not is caught', async () => {
  const { out, files, read } = await lost(dir);
  assert.deepEqual(out, []);
  assert.ok(files > 50 && read > files * 5, `${files} files, ${read} addresses`);
  const file = join(dir, 'components/button.md'), text = await readFile(file, 'utf8');
  for (const [from, to] of [['components/tooltip.md', 'components/tooltips.md'], ['components/button.html', 'components/buttons.html'], ['button/button.css', 'button/buttons.css'], ['entries/ui-button.json', 'entries/button.json'], [/@affine-ui\/kit@[\d.]+\//, '@affine-ui/kit@0.0.1/']]) {
    await writeFile(file, text.replace(from, to));
    const { out: got } = await lost(dir);
    assert.equal(got.length, 1, `${from}: ${got.join('; ')}`);
  }
  await writeFile(file, text);
});
test('sitemap.xml lists every HTML page once, each at the address it is served at', async () => {
  const urls = [...(await readFile(join(dir, 'sitemap.xml'), 'utf8')).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual([...urls].sort(), all().filter((p) => p === '' || /(?:\/|\.html)$/.test(p)).map((p) => PUBLIC + p).sort());
  for (const u of urls) assert.ok(existsSync(join(dir, fileOf(u.slice(PUBLIC.length)))), u);
});
test('an entry\'s HTML page holds its words, its example and its tables without a script, and shares its script and styles', async () => {
  for (const { html } of entries) { const text = await readFile(join(dir, html), 'utf8'); assert.match(text, /<main id="page"[\s\S]*<h1[\s\S]*<pre data-part="code"[\s\S]*<table/, html); assert.ok(text.length < 200000, `${html} is ${text.length} characters`); }
});
test('the site names its one address, robots.txt names the sitemap there, and the shared picture is served', async () => {
  const home = await readFile(join(dir, 'index.html'), 'utf8'), head = home.split('</head>')[0];
  assert.deepEqual([...head.matchAll(/(?:rel="canonical" href|property="og:(?:url|image)" content)="([^"]*)"/g)].map((m) => m[1]).sort(), [PUBLIC, PUBLIC, `${PUBLIC}share.png`]);
  assert.equal((await readFile(join(dir, 'robots.txt'), 'utf8')).match(/^Sitemap: (.*)$/m)?.[1], `${PUBLIC}sitemap.xml`);
  const png = await readFile(join(dir, 'share.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 640]);
});
// The address the site had before D261. What keeps it: records of the past, the published pages' bytes until they are published again, and the chat server, which still answers pages at the old origin.
const OLD = 'kimgranlund.github.io', KEEPS = [/^docs\/(?:loops\/|decisions\.md|STATE\.md)/, /^artifacts\//, /^site\/news\.mjs$/, /^scripts\/proxy\//, /^scripts\/test\/(?:proxy|public-pages)\.test\.mjs$/, /^\.claude\/skills\/chat-server\//];
const heldIn = (files) => files.filter(([path, text]) => text.includes(OLD) && !KEEPS.some((k) => k.test(path))).map(([path]) => path);
test('the old address is in no tracked file but the records, and one put back is caught', async () => {
  const ls = spawnSync('git', ['grep', '-lIF', OLD], { encoding: 'utf8' });
  assert.ok(ls.status === 0 && ls.stdout, `git grep: ${ls.stderr}`); // the records name it, so a run that finds nothing did not look
  assert.deepEqual(heldIn(ls.stdout.trim().split('\n').map((f) => [f, OLD])), []);
  assert.deepEqual(heldIn([['README.md', `https://${OLD}/affine-ui/`], ['docs/decisions.md', OLD]]), ['README.md']);
  for (const f of ['index.html', 'llms.txt', 'sitemap.xml', 'components/button.md', 'components/button.html']) assert.ok(!(await readFile(join(dir, f), 'utf8')).includes(`https://${OLD}`), f); // the news says the old name in words
});
/** What is wrong with the fonts of a folder laid out (D263): a file that names a Google font host, an address in fonts/ with no file, an `@import` after a rule, which a browser drops. */
async function fontFaults(root) {
  const out = []; let files = 0, links = 0;
  for (const f of await readdir(root, { recursive: true })) {
    if (!/\.(?:html|css|m?js|json|svg)$/.test(f)) continue;
    files += 1;
    const text = await readFile(join(root, f), 'utf8');
    for (const h of fontHosts(text.replace(TOLD, ''))) out.push(`${f} names ${h}`);
    for (const [, to] of text.matchAll(/((?:\.\.\/)*fonts\/[\w-]+\.css)[?"']/g)) { links += 1; if (!existsSync(join(root, dirname(f), to))) out.push(`${f}: ${to} is not there`); }
    const sheets = f.endsWith('.css') ? [text] : f.endsWith('.html') ? [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]) : [];
    for (const css of sheets) if (/\{[\s\S]*@import/.test(stripCss(css))) out.push(`${f} has an @import after a rule`);
  }
  return { out, files, links };
}
test('no file of the folder names a Google font host, every page finds the folder\'s own faces, and a link put back is caught', async () => {
  const { out, files, links } = await fontFaults(dir);
  assert.deepEqual(out, []);
  assert.ok(files > 500 && links >= 8, `${files} files, ${links} links to fonts/`);
  for (const [name, text, want] of [
    ['a.html', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400&amp;display=swap">', /names/], ['a.css', '@import url(//FONTS.googleapis.com/css2?family=Inter);', /names/], ['a.js', 'load("https:\\/\\/fonts.gstatic.com\\/s\\/x.woff2")', /names/],
    ['a.html', '<link rel="stylesheet" href="fonts/none.css">', /not there/], ['a.css', 'a { color: red } @import "fonts/none.css";', /after a rule/],
  ]) {
    await writeFile(join(dir, name), text);
    const { out: got } = await fontFaults(dir);
    await rm(join(dir, name));
    assert.ok(got.some((x) => want.test(x)), `${text}: ${got.join('; ')}`);
  }
});
test('fonts/ holds each family once under its licence, in its weights and scripts, and every one is asked for', async () => {
  const names = await readdir(join(dir, 'fonts')), sheets = names.filter((f) => f.endsWith('.css')), faces = facesOf(await readFile('site/fonts/faces.css', 'utf8')), used = new Set();
  assert.deepEqual(Object.fromEntries(Object.keys(FAMILIES).map((f) => [f, [...new Set(faces.filter((x) => x.family === f).map((x) => x.set))]])), Object.fromEntries(Object.entries(FAMILIES).map(([f, { sets }]) => [f, sets.map((w) => w.join(';'))])));
  assert.ok(faces.every((f) => f.set.split(';').includes(String(f.weight))));
  for (const s of sheets) for (const { family, weight, rule } of facesOf(await readFile(join(dir, 'fonts', s), 'utf8'))) {
    const file = /url\(([^)]+)\) format\('woff2'\)/.exec(rule)?.[1];
    assert.match(rule, /font-display: swap/); assert.match(rule, /unicode-range: U\+/);
    assert.equal((await readFile(join(dir, 'fonts', file))).toString('latin1', 0, 4), 'wOF2', file);
    used.add(rule); used.add(file); assert.ok(faces.some((f) => f.family === family && f.weight === weight && f.rule === rule), rule);
  }
  assert.deepEqual(faces.filter((f) => !used.has(f.rule)).map((f) => `${f.family} ${f.set}`), [], 'held and never asked for: take it out of FAMILIES');
  assert.deepEqual(names.filter((f) => f.endsWith('.woff2') && !used.has(f)), []);
  for (const f of Object.keys(FAMILIES)) assert.match(await readFile(join(dir, 'fonts', licenceOf(f)), 'utf8'), /^Copyright [\s\S]*SIL Open Font License, Version 1\.1/i, f);
});
test('a request is answered with its own families and weights, moved in a page, a frame, a stylesheet and a module, and one the folder cannot answer stops the layout', async () => {
  const faces = facesOf(await readFile('site/fonts/faces.css', 'utf8')), sheet = (q) => sheetFor(askedOf(q), faces).name, G = 'https://fonts.googleapis.com/css2?', q = 'family=Inter+Tight:wght@600&family=IBM+Plex+Mono:wght@400;500&display=swap';
  assert.deepEqual([...new Set(facesOf(sheetFor(askedOf(q), faces).css).map((f) => `${f.family} ${f.weight}`))], ['Inter Tight 600', 'IBM Plex Mono 400', 'IBM Plex Mono 500']);
  const name = 'inter-tight-600_ibm-plex-mono-400-500.css', amp = q.replaceAll('&', '&amp;');
  assert.equal(movedFonts('a/b/x.html', `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="${G}${amp}"><i data-srcdoc="@import url(&quot;${G}${amp}&quot;);"></i>`, sheet), `<link rel="stylesheet" href="../../fonts/${name}?${amp}"><i data-srcdoc="@import url(&quot;../../fonts/${name}?${amp}&quot;);"></i>`);
  assert.equal(movedFonts('x.css', `@import url(${G}${q});a{}`, sheet), `@import url(fonts/${name}?${q});a{}`);
  for (const [f, text] of [['x.html', `<link href="${G}family=Lato:wght@400&display=swap">`], ['x.html', `<link href="${G}family=Inter:wght@700&display=swap">`], ['x.html', `<link href="${G}family=Inter:wght@400&display=swap">`], ['x.html', `<link href="${G}family=Inter:ital,wght@1,400&display=swap">`], ['x.html', `<link href="${G}family=Inter:wght@400">`], ['x.html', '<link href="https://fonts.googleapis.com/css?family=Inter">'], ['x.css', '@font-face { src: url(//fonts.gstatic.com/s/x.woff2) }'], ['x.js', `load('${G}${q}')`]]) assert.throws(() => movedFonts(f, text, sheet), undefined, text);
  const root = await mkdtemp(join(tmpdir(), 'affine-fonts-'));
  await mkdir(join(root, 'new'));
  await writeFile(join(root, 'new/index.html'), `<link rel="stylesheet" href="${G}${amp}">`);
  assert.deepEqual(await ownFonts(root), [name]);
  assert.deepEqual((await fontFaults(root)).out, []);
  await rm(root, { recursive: true, force: true });
  const { THEMES } = await import(pathToFileURL(join(dir, 'tokens/theme.data.js')).href), editorial = THEMES.find((t) => t.id === 'editorial').css;
  const at = /@import url\("(file:[^"?]*)\?family=Newsreader[^"]*"\);/.exec(editorial)?.[1];
  assert.ok(at?.endsWith('/fonts/newsreader-500-700_ibm-plex-mono-400-500.css') && existsSync(new URL(at)), at);
});
/** What is wrong with the design system's pages (D264): a link to a route the site does not have, a part or token group with no link, a choice left out, an id or a credit in the words. */
async function designFaults(root) {
  const site = await readFile(join(root, 'index.html'), 'utf8'), out = [], text = {};
  for (const { path } of DESIGN_PAGES) {
    const html = text[path] = await readFile(join(root, fileOf(path)), 'utf8'), words = wordsOf(html);
    for (const [, route] of html.matchAll(/href="\.\.\/#([^"]*)"/g)) if (!site.includes(`<template data-route="${route}"`)) out.push(`${path}: no route ${route}`);
    for (const id of [...idsIn(words), ...[...words.matchAll(CREDIT)].map((m) => m[0])]) out.push(`${path} says ${id}`);
  }
  const [home, geometry, choosing] = DESIGN_PAGES.map((p) => text[p.path]), groups = [...site.matchAll(/<template data-route="\/tokens\/([^"]+)"/g)].map((m) => m[1]);
  for (const { html } of entryPaths()) if (!home.includes(`href="../${html}"`)) out.push(`no link to ${html}`);
  for (const g of groups) if (!home.includes(`href="../#/tokens/${g}"`)) out.push(`no link to the ${g} tokens`);
  const { choices } = await import('../../kit/choices.ts');
  for (const c of choices) if (!choosing.includes(`<section id="${c.id}"`) || (choosing.split(`<section id="${c.id}"`)[1].split('</section>')[0].match(/<tr><td>/g) ?? []).length !== c.options.length) out.push(`the choice ${c.id} is not whole`);
  const heads = [...(await readFile('docs/model.md', 'utf8')).split(`\n## ${MODEL_END}`)[0].matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  for (const h of heads) if (!geometry.includes(`>${h}</h2>`)) out.push(`the geometry page lacks ${h}`);
  return { out, groups: groups.length, heads: heads.length };
}
test('the design system\'s pages link every part and token group, hold every choice and every part of the model, and say no id; a fault put in is caught', async () => {
  const { out, groups, heads } = await designFaults(dir);
  assert.deepEqual(out, []);
  assert.ok(groups > 10 && heads > 8, `${groups} token groups, ${heads} parts of the model`);
  for (const [path, from, to, want] of [['index.html', '../#/tokens/control', '../#/tokens/controls', /no route/], ['index.html', '../components/button.html', '../components/card.html', /no link to components\/button/], ['choosing.html', '<tr><td>', '<tr><th>', /not whole/], ['geometry.html', 'Nothing is rounded', 'Nothing is rounded (D82)', /says D82/]]) {
    const file = join(dir, 'design-system', path), text = await readFile(file, 'utf8');
    assert.ok(text.includes(from), from);
    await writeFile(file, text.replace(from, to));
    const { out: got } = await designFaults(dir);
    await writeFile(file, text);
    assert.ok(got.some((x) => want.test(x)), `${to}: ${got.join('; ')}`);
  }
  assert.throws(() => modelParts('# The model\n\nStatus: maintained.\n\nx'), /ends before it/);
  assert.throws(() => modelParts(`# The model\n\nStatus: maintained.\n\n## A\n\n| a | b |\n|---|---|\n| 1 |\n\n## ${MODEL_END}\n`), /more or fewer cells/);
});
test('no source, test or secret is in it', async () => {
  for (const f of ['kit/test', 'kit/registry.ts', 'kit/components/button/button.manifest.ts', '.env', 'demo/dist', 'node_modules']) assert.ok(!existsSync(join(dir, f)), f);
});
test('a folder that holds other files is refused, not emptied', async () => {
  const other = await mkdtemp(join(tmpdir(), 'affine-other-'));
  await writeFile(join(other, 'keep.txt'), 'kept');
  await assert.rejects(layPages(other), /holds other files/);
  assert.ok(existsSync(join(other, 'keep.txt')));
  await rm(other, { recursive: true, force: true });
});
test('a file taken away is caught', async () => {
  await rm(join(dir, 'kit/components/button/button.css'));
  const { out } = await missing(dir, all());
  assert.ok(out.some((x) => x.endsWith('button/button.css')), out.join('; '));
});
