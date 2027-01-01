// The fonts of the folder GitHub Pages serves (D263), in a browser: each page of it, in its own theme and in Editorial, which brings faces of its own, asks no Google font host and loads its faces from the folder.
// The folder is laid once for the three engines and served by its own small server, which lets any origin read a file, as GitHub Pages does (a sandboxed frame loads a font as another origin).
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { layPages } from '../public-pages.mjs';
import { entryPaths } from '../build/entry-pages.mjs';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
/** Pages the folder does not hold, to see the line go red: a link to Google put back, and a stylesheet that is not there. */
const PLANTS = {
  '/plant-link.html': '<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap"><p>x',
  '/plant-gone.html': '<!doctype html><link rel="stylesheet" href="fonts/none.css"><p style="font-family: Inter">x',
};
let laid, users = 0;
const lay = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'affine-public-fonts-')), list = await layPages(dir, { proxy: '' });
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.endsWith('/') ? `${path}index.html` : path;
    const body = PLANTS[path] ?? await readFile(join(dir, file)).catch(() => null);
    res.writeHead(body === null ? 404 : 200, { 'content-type': TYPES[extname(file)] ?? 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' });
    res.end(body ?? '');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { list, base: `http://127.0.0.1:${server.address().port}`, close: async () => { server.closeAllConnections(); server.close(); await rm(dir, { recursive: true, force: true }); } };
};
const SITE = ['Inter', 'Inter Tight', 'IBM Plex Mono'];
/** The families a page draws with, by its path; the rest ask for none. */
const FACES = { '': SITE, 'design-system/': ['Inter', 'Inter Tight'], 'design-system/geometry.html': SITE, 'design-system/choosing.html': SITE, 'components/button.html': SITE, 'jig/': ['IBM Plex Mono', 'IBM Plex Sans', 'IBM Plex Serif'], 'page-structure/': SITE, 'prototypes/token-editor/': ['Inter', 'IBM Plex Mono'], 'prototypes/social-preview/': SITE };
/** The families loaded in a page or a frame, once those wanted are, or after 10 s. */
const loadedIn = (frame, want) => frame.evaluate(async (names) => {
  const have = () => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/^["']|["']$/g, '')))].sort();
  for (const end = Date.now() + 10000; Date.now() < end && !names.every((n) => have().includes(n));) await new Promise((r) => setTimeout(r, 50));
  await document.fonts.ready;
  return have();
}, want);
/** Asks a document for Editorial's serif where no text of it is drawn in one: `[]`, or why it is not there. */
const serifIn = (frame, where) => frame.evaluate(async () => (await document.fonts.load('700 16px Newsreader')).length).then((n) => (n ? [] : [`${where} finds no Newsreader`]), (e) => [`${where} cannot load Newsreader: ${String(e.message).split('\n')[0]}`]);
const lacks = (have, want) => want.filter((f) => !have.includes(f));

/** The two lines of one engine. `routes` answers the font and icon hosts, as the rest of the check does. */
export async function publicFontLines({ browser, name, check, routes }) {
  users += 1;
  const { list, base, close } = await (laid ??= lay());
  const context = await browser.newContext({ viewport: { width: 1300, height: 900 } });
  try {
    await routes(context);
    let asked = [], failed = [], served = 0;
    context.on('request', (r) => { if (/^https?:\/\/fonts\.(?:googleapis|gstatic)\.com\//i.test(r.url())) asked.push(r.url().slice(0, 60)); });
    context.on('response', (r) => { if (r.url().startsWith(`${base}/fonts/`)) { served += 1; if (r.status() !== 200) failed.push(`${r.url().slice(base.length, base.length + 70)}: ${r.status()}`); } });
    const page = await context.newPage(), bad = [];
    /** Opens a page, looks, and says what is wrong. */
    const walk = async (path, want, then) => {
      asked = []; failed = [];
      await page.goto('about:blank');
      await page.goto(`${base}/${path}`, { waitUntil: 'load' });
      const have = await loadedIn(page, want), own = lacks(have, want);
      const more = await then?.() ?? [];
      return [...asked.map((u) => `asks ${u}`), ...failed, ...(own.length ? [`does not load ${own.join(', ')}`] : []), ...(want.length ? [] : have.map((f) => `loads ${f}, which it never asked for`)), ...more].map((x) => `/${path} ${x}`);
    };
    const editorial = (want) => async () => { await page.evaluate(() => document.documentElement.setAttribute('data-affine-theme', 'editorial')); const no = lacks(await loadedIn(page, want), want); return no.length ? [`in Editorial does not load ${no.join(', ')}`] : []; };
    const paths = ['', 'pages/', 'frames/trigger.html', ...['components', 'patterns', 'blocks', 'shells'].map((l) => entryPaths().find((e) => e.html.startsWith(`${l}/`)).html), ...Object.keys(FACES), ...list.map((p) => p.path)].filter((p, i, all) => all.indexOf(p) === i && (p === '' || /(?:\/|\.html)$/.test(p)));
    const entry = (p) => /^(?:components|patterns|blocks|shells)\//.test(p);
    for (const p of paths) bad.push(...await walk(p, FACES[p] ?? (entry(p) ? SITE : []), p === '' || entry(p) ? editorial(['Newsreader']) : undefined));
    // the Themes tab's frame resolves its addresses against the page that holds it
    bad.push(...await walk('#/themes', SITE, async () => {
      const el = await page.waitForSelector('iframe[data-frame="themes"][srcdoc]'), frame = await el.contentFrame();
      await frame.waitForLoadState('load');
      await frame.evaluate(() => document.documentElement.setAttribute('data-affine-theme', 'editorial'));
      return serifIn(frame, 'its frame');
    }));
    // the token editor reads a theme's stylesheet as text: the page draws with the folder's faces, and what a reader takes away asks Google, since a project has no such folder
    bad.push(...await walk('prototypes/token-editor/', FACES['prototypes/token-editor/'], async () => {
      // the editor listens once every item is drawn, later in one engine than another: the choice is made again until its stylesheet answers
      await page.waitForFunction(() => {
        const t = document.getElementById('ed-theme'), v = document.getElementById('ed-views');
        t.value = 'editorial'; t.dispatchEvent(new Event('input', { bubbles: true })); v.value = 'tokens'; v.dispatchEvent(new Event('change', { bubbles: true }));
        return String(document.getElementById('ed-css-text').value).includes('Newsreader');
      }, undefined, { timeout: 15000, polling: 200 }).catch(() => {}); // what is missing is said below
      const no = await serifIn(page, 'the page'), css = await page.evaluate(() => String(document.getElementById('ed-css-text').value));
      return [...no, ...(css.includes('@import url("https://fonts.googleapis.com/css2?family=Newsreader:wght@500;700&family=IBM+Plex+Mono:wght@400;500&display=swap");') ? [] : [`gives a stylesheet whose faces are ${/@import[^\n]*/.exec(css)?.[0] ?? 'gone'}`])];
    }));
    check(!bad.length && served > 30, `${name}: public pages: none of the ${paths.length} pages asks a Google font host, and each loads its faces from the folder, in Editorial, in the Themes frame and in the token editor too (${served} files of fonts/ answered)`, bad.slice(0, 8).join('; ') || `only ${served} files of fonts/ were answered`);
    const link = await walk('plant-link.html', []), gone = await walk('plant-gone.html', []);
    check(link.some((x) => x.includes('asks https://fonts.googleapis.com')) && gone.some((x) => x.includes('none.css: 404')), `${name}: public pages: a link to Google put back and a stylesheet that is not there are caught, on fixtures`, JSON.stringify([link, gone]));
  } finally {
    await context.close().catch(() => {});
    users -= 1;
    if (!users) { laid = undefined; await close(); }
  }
}
