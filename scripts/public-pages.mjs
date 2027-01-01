// The public pages (D241): everything this repo publishes to GitHub Pages, as one list, and the folder it is served from. `node scripts/public-pages.mjs [folder]` writes it (default _pages), after `npm run build`.
// .github/workflows/pages.yml runs it on a release tag; the site's palette (Mod+K) and the index at pages/ read the same list, so a page added here is found in both.
// The folder keeps the repo's own layout under the site: a page served from its source (a demo, an example, a trial) finds kit/, tokens/ and the packages at the relative address it has in the repo. Every address is relative, so the folder works at a domain's root, under a path and on a disk.
// Left out: the live Runs board (kind `live` in docs/registry.ts), whose data is in its claude.ai artifact.
import { cp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { at, read, root } from './fs.mjs';
import { PROTOTYPES, prototypes } from './build/registries.mjs';
import { ownFonts } from './site-fonts.mjs';

/** The public site's address (D261), GitHub Pages behind a domain of its own: named here alone, and every canonical link, sitemap line, share tag and Markdown address is made from it. The domain is set in the repository's Settings, Pages, not by a file: a workflow's deployment ignores a CNAME file. */
export const PUBLIC = 'https://affine.nonoun.io/';
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const titleOf = async (file) => { const t = /<title>([^<]*)<\/title>/.exec(await read(file))?.[1]?.trim(); if (!t) throw new Error(`${file} has no <title>`); return t; };

/** The pages beside the site: `{ group, title, what, path, from }`, `path` where it is served (a folder ends in /) and `from` the file in the repo. @returns {Promise<{ group: string, title: string, what: string, path: string, from: string }[]>} */
export async function publicPages() {
  const { pages } = (await import('../docs/registry.ts')).default;
  const id = (p) => basename(dirname(p.local));
  const examples = (await readdir(at('examples/pages'))).filter((f) => f.endsWith('.html')).sort();
  const { DESIGN_PAGES } = await import('./build/design-pages.mjs'); // it reads this module too
  return [
    ...DESIGN_PAGES.map((p) => ({ group: 'Design system', title: p.title, what: p.what, path: p.path, from: `site/dist/design-system/${p.file}` })),
    { group: 'For agents', title: 'llms.txt', what: 'Where an agent starts: how to load the kit, and every element with its page as Markdown.', path: 'llms.txt', from: 'site/dist/llms.txt' },
    { group: 'Demos', title: 'Components demo', what: 'Every component on one page, wired as an app would.', path: 'demo/', from: 'demo/dist/demo.html' },
    { group: 'Demos', title: 'Agent chat demo', what: 'A chat built only from the catalog, with a scripted reply.', path: 'demo/chat.html', from: 'demo/chat.html' },
    { group: 'Demos', title: 'App Shell demo', what: 'A page frame with a sidebar that docks and overlays.', path: 'demo/shell.html', from: 'demo/shell.html' },
    { group: 'Demos', title: 'Geometry jig', what: 'Tune the constants on live components and copy the change.', path: 'jig/', from: 'jig/dist/jig.html' },
    ...await Promise.all(examples.map(async (f) => ({ group: 'Example pages', title: await titleOf(`examples/pages/${f}`), what: `A whole ${basename(f, '.html')} page in plain HTML.`, path: `examples/pages/${f}`, from: `examples/pages/${f}` }))),
    ...(await prototypes()).map((p) => ({ group: 'Prototypes', title: p.name, what: p.summary, path: p.href, from: `${PROTOTYPES}/${p.id}/index.html` })),
    ...pages.filter((p) => p.source?.startsWith('docs/dist/')).map((p) => ({ group: 'Records', title: p.title, what: 'Written from the repo at each release.', path: `${id(p)}/`, from: p.source })),
    ...pages.filter((p) => p.kind === 'snapshot').map((p) => ({ group: 'Records', title: p.title, what: `A design round, as it was on ${p.asOf}.`, path: `${id(p)}/`, from: p.local })),
  ];
}

/** The index at pages/: the list, by group, drawn with the kit. @param {Awaited<ReturnType<typeof publicPages>>} list @param {string} version */
export const indexHtml = (list, version) => {
  const groups = [...new Set(list.map((p) => p.group))];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Affine UI pages</title>
${['tokens/reset.css', 'tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'kit/patterns/item/item.css'].map((f) => `<link rel="stylesheet" href="../${f}">`).join('\n')}
<style>
  body { margin: 0; }
  main { display: grid; gap: var(--page-margin); max-inline-size: var(--layout-measure); margin-inline: auto; padding: var(--page-margin); }
  section { display: grid; gap: var(--control-margin); }
  h1, h2, p { margin: 0; }
  a { color: var(--color-accent-11); }
</style>
</head>
<body>
<main>
  <header>
    <h1 class="ty t-heading">Affine UI pages</h1>
    <p>Everything published with version ${esc(version)}. <a href="../">The site</a> has a page for each component, pattern, block and token.</p>
  </header>
${groups.map((g) => `  <section aria-label="${esc(g)}">
    <h2 class="ty t-title">${esc(g)}</h2>
${list.filter((p) => p.group === g).map((p) => `    <div class="item"><div data-part="content"><a data-part="title" href="../${esc(p.path)}">${esc(p.title)}</a><p data-part="description">${esc(p.what)}</p></div></div>`).join('\n')}
  </section>`).join('\n')}
</main>
</body>
</html>
`;
};

/** sitemap.xml: the address of every HTML page, for a search engine. @param {string[]} paths */
export const sitemap = (paths) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${esc(PUBLIC + p)}</loc></url>`).join('\n')}\n</urlset>\n`;

/** robots.txt: every page may be read, and where the sitemap is. A crawler asks for it at a domain's root alone. */
export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${PUBLIC}sitemap.xml\n`;
/** The picture a link to the site is shown with (1280 by 640), beside the pages. */
const SHARE = 'share.png';
const SHARE_ALT = 'Affine UI, shown by its own components';
/** What a chat, a search engine or a social site shows for a link to `path`: the page's one address, its sentence and its picture. @param {{ title: string, summary: string, path?: string }} page */
export const shareHead = ({ title, summary, path = '' }) => [['name', 'description', summary], ['property', 'og:type', 'website'], ['property', 'og:site_name', 'Affine UI'], ['property', 'og:title', title], ['property', 'og:description', summary], ['property', 'og:url', PUBLIC + path], ['property', 'og:image', PUBLIC + SHARE], ['property', 'og:image:width', '1280'], ['property', 'og:image:height', '640'], ['property', 'og:image:alt', SHARE_ALT], ['name', 'twitter:card', 'summary_large_image']]
  .map(([key, name, value]) => `<meta ${key}="${name}" content="${esc(value)}">`).join('\n') + `\n<link rel="canonical" href="${esc(PUBLIC + path)}">`;

/** What a page served from its source loads: folders of the repo, by the file kinds a browser asks for. */
const RUNTIME = ['kit', 'tokens', 'compose', 'dist/packages/kit', 'dist/packages/tokens', 'demo', PROTOTYPES, 'examples/pages'];
const SERVED = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.png', '.woff2']);
const SKIP = new Set(['test', 'node_modules']);
/** The token editor reads the constants, their notes and the themes from the token sources as text, by names it computes: tokens/ alone keeps its `.ts` files. */
const served = (dir, ext) => SERVED.has(ext) || (dir === 'tokens' && ext === '.ts');
/** The public chat's server (scripts/proxy/, D253): the address a page posts to, or '' when none is set. @param {string | undefined} url */
export const chatProxy = (url) => {
  if (!url) return '';
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.pathname !== '/' || u.search || u.hash || u.username) throw new Error(`AFFINE_CHAT_PROXY is ${url}: give the Worker's https address alone, with no path`);
  return `${u.origin}/v1/messages`;
};

/** Writes the whole folder anew at `out`, with the chat server's address if one is given. @param {string} out an absolute path outside every folder it copies @param {{ proxy?: string }} [opts] */
export async function layPages(out, { proxy = process.env.AFFINE_CHAT_PROXY } = {}) {
  const chat = chatProxy(proxy), blank = '<meta name="chat-server" content="">'; // a page that can chat holds the tag, empty in the repo
  if (root.startsWith(join(out, '/')) || resolve(out) === resolve(root)) throw new Error(`${out} holds the repo: name a folder of its own`);
  const there = await readdir(out).catch(() => []);
  if (there.length && !there.includes('.nojekyll')) throw new Error(`${out} holds other files: name an empty folder, or one this script wrote`);
  const list = await publicPages();
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const dir of RUNTIME) await cp(at(dir), join(out, dir), { recursive: true, filter: (f) => { const name = basename(f), ext = extname(name); return !SKIP.has(name) && !(dir === 'demo' && name === 'dist') && (!ext || served(dir, ext)) && !name.startsWith('.'); } });
  for (const f of ['scripts/validate.mjs']) await cp(at(f), join(out, f)); // the one exception of D215 loads it
  const put = async (from, path) => { const to = join(out, path.endsWith('/') || !path ? `${path}index.html` : path); await mkdir(dirname(to), { recursive: true }); await cp(at(from), to); if (chat && from.endsWith('.html')) { const html = await read(from); if (html.includes(blank)) await writeFile(to, html.replace(blank, blank.replace('"">', `"${chat}">`))); } };
  await put('site/dist/site.html', '');
  for (const p of list) await put(p.from, p.path);
  // each entry's page as Markdown (D258) and as HTML (D260), with the files the HTML ones share, at the address the site and llms.txt give it; never over a file already laid
  const { ENTRY_DIR, entryPaths, SHARED } = await import('./build/entry-pages.mjs');
  for (const path of [...entryPaths().flatMap((e) => [e.path, e.html]), ...SHARED]) { if (existsSync(join(out, path))) throw new Error(`${path} is taken: an entry's file would replace it`); await put(`${ENTRY_DIR}/${path}`, path); }
  await mkdir(join(out, 'pages'), { recursive: true });
  await writeFile(join(out, 'pages/index.html'), indexHtml(list, JSON.parse(await read('package.json')).version));
  await writeFile(join(out, 'sitemap.xml'), sitemap(['', 'pages/', ...list.map((p) => p.path).filter((p) => p.endsWith('/') || p.endsWith('.html')), ...entryPaths().map((e) => e.html)]));
  await writeFile(join(out, 'robots.txt'), robots());
  await put(`site/${SHARE}`, SHARE);
  await ownFonts(out); // last: every file is laid (D263)
  await writeFile(join(out, '.nojekyll'), '');
  return list;
}

async function main() {
  const { readFile } = await import('node:fs/promises');
  const { pageHash } = await import('./build/outputs.mjs');
  const out = resolve(process.argv[2] ?? '_pages'), list = await layPages(out);
  // each page's hash as it was built, to compare with docs/registry.ts and the batch: laying it out moves its fonts and names the chat's server
  for (const p of [{ path: '', from: 'site/dist/site.html' }, ...list, { path: 'pages/', from: '' }]) console.log(`${pageHash(await readFile(p.from ? at(p.from) : join(out, 'pages/index.html')))} /${p.path}`);
}
// Not awaited: outputs.mjs reaches this module again through the site's build, and a top-level await in that circle never settles.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e); process.exitCode = 1; });
