// census: which kit style rules does any paint case exercise, and where does each driver leave the page?
//   node census.mjs <worktree> [engine=chromium] [frames=F14,reduced]
// It serves the work tree as /head/, builds the same frame page paint.mjs builds (tokens, sheets, cases.js, define files), runs every
// case of kit/test/cases.js through apply(), and then asks every style rule of kit/components/**.css whether it matches any element
// under the host (pseudo-elements stripped from the selector; an @media rule counts only when its query matches).
// Prints: per rule, the number of cases that matched it (0 = no case renders that rule: a change to it gets past paint's component run);
// per state case, where focus is, and whether the list is open.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const head = resolve(process.argv[2] ?? '.');
const engine = process.argv[3] ?? 'chromium';
const frames = (process.argv[4] ?? 'F14,reduced').split(',');
const lib = await import(pathToFileURL(join(head, 'scripts/lib.mjs')).href);
const all = await lib.components();
const manifests = all.map((c) => ({ id: c.id, tag: c.tag, example: c.example, props: c.props, states: c.states }));
const cssOrder = [...new Set(all.flatMap((c) => lib.cssFiles(c)))];
const FRAMES = { F14: { size: 14 }, reduced: { size: 14, motion: 'reduce' }, dark: { size: 14, scheme: 'dark' }, brand: { size: 14, tier: 'brand' }, bare: { size: 16, tokens: false } };

const frameHtml = (f) => {
  const T = '/head';
  const tokens = f.tokens === false ? '' : ['geometry', 'color', 'motion'].map((n) => `<link rel="stylesheet" href="${T}/tokens/tokens.${n}.css">`).join('') + `<link rel="stylesheet" href="${T}/tokens/reset.css">`;
  const sheets = cssOrder.map((c) => `<link rel="stylesheet" href="${T}/kit/components/${c}">`).join('');
  const inner = f.tokens === false
    ? `<div style="font-size:${f.size}px"><div id="host" style="font-family:system-ui,sans-serif;line-height:1.5em"></div></div>`
    : `<div class="scope" style="font-size:${f.size}px">${f.tier ? `<div class="scope tier-${f.tier}">` : ''}<div id="host" style="font-family:system-ui,sans-serif;line-height:var(--line-body)"></div>${f.tier ? '</div>' : ''}</div>`;
  return `<!doctype html><meta charset="utf-8">${tokens}${sheets}<style>body { margin: 0; width: 600px; }</style><body>${inner}
<script type="module">
import * as paint from '/head/kit/test/cases.js';
const icon = await import('${T}/kit/components/icon/icon.js');
icon.setIconSource(null);
icon.registerIcons(paint.standIns(${JSON.stringify(manifests)}));
for (const id of ${JSON.stringify(all.map((c) => c.id))}) await import('${T}/kit/components/' + id + '/' + id + '.define.js');
const rules = [];
const walk = (list, file, media) => { for (const r of list) {
  if (r.selectorText !== undefined) rules.push({ file, media, selector: r.selectorText, strip: r.selectorText.replace(/::(before|after)/g, ''), hits: 0, by: new Set() });
  if (r.cssRules && r.selectorText === undefined) walk(r.cssRules, file, r.media ? r.conditionText : media);
} };
for (const s of document.styleSheets) if (s.href && s.href.includes('/kit/components/')) walk(s.cssRules, s.href.split('/kit/components/')[1], '');
const describe = (e) => !e ? 'none' : e === document.body ? 'body' : '<' + e.localName + (e.dataset.part ? ' data-part=' + e.dataset.part : '') + (e.hasAttribute('data-paint') ? ' data-paint' : '') + '>';
window.census = async () => {
  const host = document.getElementById('host');
  const states = [];
  for (const manifest of ${JSON.stringify(manifests)}) for (const c of paint.cases(manifest)) {
    host.parentElement.querySelectorAll('[data-paint]').forEach((n) => n.remove());
    document.activeElement?.blur?.();
    host.innerHTML = c.html;
    const root = host.querySelector(c.root);
    for (const [k, v] of Object.entries(c.attrs)) root.setAttribute(k, v);
    let driver = '';
    try {
      await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled));
      for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0));
      await paint.apply(c, root, { drive: window.drive, host });
    } catch (e) { driver = String(e.message ?? e); }
    const els = [...host.querySelectorAll('*')];
    for (const r of rules) {
      if (r.media && !matchMedia(r.media).matches) continue;
      let hit = false;
      try { hit = els.some((e) => e.matches(r.strip)); } catch { r.bad = true; }
      if (hit) { r.hits++; r.by.add(manifest.id); }
    }
    if (c.state) {
      const a = document.activeElement;
      states.push(manifest.id + ' · ' + c.name + ': focus on ' + describe(a) + (a && a !== document.body ? (root.contains(a) ? ' (in root)' : host.contains(a) ? ' (in host, outside root)' : ' (outside host)') : '')
        + '; root :focus-visible ' + root.matches(':focus-visible') + ', :focus-within ' + root.matches(':focus-within')
        + '; lists open ' + host.querySelectorAll('[data-part="list"]:popover-open').length
        + (driver ? '; DRIVER ' + driver : ''));
    }
  }
  return { rules: rules.map((r) => ({ file: r.file, media: r.media, selector: r.selector, hits: r.hits, by: [...r.by], bad: !!r.bad })), states };
};
window.paintReady = true;
</script>`;
};
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const path = normalize(decodeURIComponent(url.pathname));
  if (path === '/frame') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(frameHtml(FRAMES[url.searchParams.get('frame')])); return; }
  const m = /^\/head(\/.*)$/.exec(path);
  if (!m) { res.writeHead(404); res.end(); return; }
  try { const body = await readFile(join(head, m[1])); res.writeHead(200, { 'content-type': types[extname(m[1])] ?? 'application/octet-stream' }); res.end(body); } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const pw = (await import(pathToFileURL(join(head, 'node_modules/playwright/index.mjs')).href));
const browser = await (pw.default ?? pw)[engine].launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.exposeFunction('drive', async (steps) => { for (const s of steps) { if ('type' in s) await page.keyboard.type(s.type); else if ('press' in s) await page.keyboard.press(s.press); } });
const total = new Map();
for (const key of frames) {
  const f = FRAMES[key];
  await page.emulateMedia({ colorScheme: f.scheme ?? 'light', reducedMotion: f.motion ?? 'no-preference' });
  await page.goto(`${origin}/frame?frame=${key}`);
  await page.waitForFunction(() => window.paintReady, null, { timeout: 30000 });
  const out = await page.evaluate(() => window.census());
  for (const r of out.rules) { const k = `${r.file} | ${r.media ? '@media ' + r.media + ' ' : ''}${r.selector}`; const t = total.get(k) ?? { hits: 0, by: new Set(), bad: r.bad }; t.hits += r.hits; r.by.forEach((b) => t.by.add(b)); total.set(k, t); }
  if (key === frames[0]) { console.log(`---- ${engine}, frame ${key}: where each state case leaves the page`); for (const s of out.states) console.log(s); }
}
console.log(`---- ${engine}, frames ${frames.join('+')}: cases matching each rule`);
for (const [k, t] of total) console.log(`${t.hits === 0 ? 'NEVER' : String(t.hits).padStart(5)}  ${k}${t.bad ? '  (selector could not be tested)' : ''}${t.hits ? '   [' + [...t.by].join(',') + ']' : ''}`);
await browser.close();
server.close();
