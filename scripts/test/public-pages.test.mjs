// The public folder (scripts/public-pages.mjs, D241) is whole: every file a published page links, imports or reads by a relative address is in it, from the page's own place, and nothing is addressed from the host's root, since Pages serves the folder under /affine-ui/.
// It needs the built files (npm run build); check builds them first. A request a script makes by a name it computes is not seen here: a browser walk of the folder is.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { outside } from '../check/entry-html-rules.mjs';
import { addressesIn } from '../check/entry-page-rules.mjs';
import { chatProxy, layPages, PUBLIC } from '../public-pages.mjs';
import { entryPaths } from '../build/entry-pages.mjs';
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
