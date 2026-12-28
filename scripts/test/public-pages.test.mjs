// The public folder (scripts/public-pages.mjs, D241) is whole: every file a published page links, imports or reads by a relative address is in it, from the page's own place, and nothing is addressed from the host's root, since Pages serves the folder under /affine-ui/.
// It needs the built files (npm run build); check builds them first. A request a script makes by a name it computes is not seen here: a browser walk of the folder is.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { chatProxy, layPages } from '../public-pages.mjs';
import { stripCss, stripJs } from '../strip.mjs';

let dir, list;
before(async () => { dir = await mkdtemp(join(tmpdir(), 'affine-pages-')); list = await layPages(dir, { proxy: 'https://chat.example.workers.dev' }); });
after(() => rm(dir, { recursive: true, force: true }));
const fileOf = (path) => (path === '' || path.endsWith('/') ? `${path}index.html` : path);

/** The addresses a file loads or links. A page built into one file holds its script inline, with markup in strings: only its own tags are read. */
const refs = (path, text) => {
  if (/\.m?js$/.test(path)) return [...stripJs(text).matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"'\n]+)["']/g)].map((m) => m[1]).filter((r) => r.startsWith('.') || r.startsWith('/'));
  if (path.endsWith('.css')) return [...stripCss(text).matchAll(/(?:@import\s+(?:url\(\s*)?|\burl\(\s*)["']?([^"')\s;]+)/g)].map((m) => m[1]);
  const bare = text.replace(/<!--[\s\S]*?-->/g, ''), inline = [...bare.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*type="module"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((s) => s.length < 20000);
  const map = /<script type="importmap">([\s\S]*?)<\/script>/.exec(bare)?.[1], imports = map ? Object.entries(JSON.parse(map).imports) : [];
  const mods = inline.flatMap((s) => [...s.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"'\n]+)["']/g)].map((m) => m[1])).map((r) => { const hit = imports.find(([k]) => r.startsWith(k)); return hit ? hit[1] + r.slice(hit[0].length) : r; });
  // a specimen's link inside a template is the sheet's sample, not an address; the prototypes' list is the one template that links beside the site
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
const all = () => ['', 'pages/', ...list.map((p) => p.path)];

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
