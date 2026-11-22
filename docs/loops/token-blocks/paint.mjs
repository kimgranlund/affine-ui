// paint: does the work tree paint as the base commit does?   node docs/loops/token-blocks/paint.mjs [ids…] [--pages] [--base=<rev>]
// It extracts the base commit (git archive, into the OS temp dir), serves it as /base/ and the work tree as /head/ from one server, and renders
// every case of kit/test/cases.js in both, in Chromium, Firefox and WebKit, in eight frames (tokens at F = 10, 14, 16 and 22; a Brand tier
// at 14; dark; reduced motion; and no tokens at 16). It compares every computed longhand and box, exactly, and prints pass or FAIL per engine
// and component with the first 6 differences. Exit 0: none. Exit 1: a difference, a driver that did not produce its state, an engine that
// could not be launched or died, or a page error. --pages also compares demo/ (its "Recent builds" section removed in both trees) and
// jig/dist/jig.html, and fails when that file is not what the work tree's sources build (jigHtml() of scripts/lib.mjs, as `check` asks).
// Build first: `npm run build`.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { components, cssFiles, jigHtml, read } from '../../../scripts/lib.mjs';

const BASE_REV = (process.argv.find((a) => a.startsWith('--base=')) ?? '--base=187d255').slice(7);
const pages = process.argv.includes('--pages');
const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const head = fileURLToPath(new URL('../../../', import.meta.url));

const FRAMES = [
  { key: 'F10', size: 10 }, { key: 'F14', size: 14 }, { key: 'F16', size: 16 }, { key: 'F22', size: 22 },
  { key: 'brand', size: 14, tier: 'brand' }, { key: 'dark', size: 14, scheme: 'dark' }, { key: 'reduced', size: 14, motion: 'reduce' },
  { key: 'bare', size: 16, tokens: false },
];

const list = (await components()).filter((c) => !ids.length || ids.includes(c.id));
if (ids.length && list.length !== ids.length) { console.log(`unknown component: ${ids.filter((i) => !list.some((c) => c.id === i)).join(', ')}`); process.exit(2); }
const all = await components();
const manifests = all.map((c) => ({ id: c.id, tag: c.tag, example: c.example, props: c.props, states: c.states }));
const cssOrder = [...new Set(all.flatMap((c) => cssFiles(c)))];

// ---- the base commit, extracted to a scratch directory ----
const scratch = mkdtempSync(join(tmpdir(), 'paint-'));
const baseDir = join(scratch, 'base');
mkdirSync(baseDir);
const archive = execFileSync('git', ['archive', BASE_REV], { cwd: head, maxBuffer: 1 << 30 });
execFileSync('tar', ['-x', '-C', baseDir], { input: archive });
const roots = { base: baseDir, head };

// ---- the server: /base/…, /head/…, and /frame, the page one frame of one tree is rendered in ----
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const frameHtml = (tree, f) => {
  const T = '/' + tree;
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
window.runComponent = async (manifest) => {
  const host = document.getElementById('host');
  const out = [];
  for (const c of paint.cases(manifest)) {
    host.parentElement.querySelectorAll('[data-paint]').forEach((n) => n.remove());
    document.activeElement?.blur?.();
    host.innerHTML = c.html;
    const root = host.querySelector(c.root);
    for (const [k, v] of Object.entries(c.attrs)) root.setAttribute(k, v);
    try {
      await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled));
      for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0));
      await paint.apply(c, root, { drive: window.drive, host });
      out.push({ name: c.name, snap: paint.snapshot(host) });
    } catch (e) { out.push({ name: c.name, driver: String(e.message ?? e) }); }
  }
  host.innerHTML = '';
  host.parentElement.querySelectorAll('[data-paint]').forEach((n) => n.remove());
  return out;
};
window.paintReady = true;
</script>`;
};
const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path === '/frame') {
    const f = FRAMES.find((x) => x.key === url.searchParams.get('frame'));
    res.writeHead(200, { 'content-type': 'text/html' }); res.end(frameHtml(url.searchParams.get('tree'), f)); return;
  }
  const m = /^\/(base|head)(\/.*)?$/.exec(path);
  if (!m) { res.writeHead(404); res.end('not found'); return; }
  const rel = m[2] ?? '/';
  const file = join(roots[m[1]], rel.endsWith('/') ? rel + 'index.html' : rel);
  let body;
  try { body = await readFile(file); } catch { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- comparison ----
/** Differences between two snapshots, as lines. */
function diff(a, b) {
  const out = [];
  if (a.names.join() !== b.names.join()) out.push('the engines listed different longhands for the two trees');
  if (a.items.length !== b.items.length) { out.push(`${a.items.length} elements in the base, ${b.items.length} in the work tree`); return out; }
  a.items.forEach((x, i) => {
    const y = b.items[i];
    if (x.at.replace(/#\d+/, '') !== y.at.replace(/#\d+/, '')) { out.push(`${x.at} in the base is ${y.at} in the work tree`); return; }
    x.box.forEach((v, j) => { if (v !== y.box[j]) out.push(`${x.at} box[${['x', 'y', 'width', 'height'][j]}]: ${v} -> ${y.box[j]}`); });
    x.values.forEach((v, j) => { if (v !== y.values[j]) out.push(`${x.at} ${a.names[j]}: ${v} -> ${y.values[j]}`); });
    for (const p of new Set([...Object.keys(x.pseudo ?? {}), ...Object.keys(y.pseudo ?? {})])) {
      const px = x.pseudo?.[p], py = y.pseudo?.[p];
      if (!px || !py) { out.push(`${x.at}${p}: ${px ? 'only in the base' : 'only in the work tree'}`); continue; }
      px.forEach((v, j) => { if (v !== py[j]) out.push(`${x.at}${p} ${a.names[j]}: ${v} -> ${py[j]}`); });
    }
  });
  return out;
}

let bad = 0, checked = 0;
const report = (ok, text, lines = []) => {
  console.log(`${ok ? 'pass' : 'FAIL'}  ${text}`);
  for (const l of lines.slice(0, 6)) console.log(`        ${l}`);
  if (lines.length > 6) console.log(`        and ${lines.length - 6} more`);
  if (!ok) bad++;
};

// ---- the engines ----
let pw;
for (const from of ['playwright', '/opt/npm-tools/node_modules/playwright/index.js']) { try { pw = await import(from); break; } catch { /* next */ } }
const engines = pw?.default ?? pw;
if (!engines) { console.log('cannot run: Playwright is not installed (npm ci)'); process.exit(2); }

const stub = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M32,32H224V224H32Z"/></svg>';
if (pages) {
  let current = false;
  try { current = (await read('jig/dist/jig.html').catch(() => '')) === await jigHtml(); } catch (e) { console.log(`        jigHtml() threw: ${e.message}`); }
  if (!current) report(false, 'jig  jig/dist/jig.html is not what the work tree\'s sources build (stale or missing): run `npm run build`; --pages would compare an old page');
}
let ran = 0;
for (const name of ['chromium', 'firefox', 'webkit']) {
  let browser;
  try { browser = await engines[name].launch(); } catch (e) { report(false, `${name}  cannot be launched: ${String(e.message ?? e).split('\n')[0]}`); continue; }
  ran++;
  try {
  const started = Date.now();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.googleapis\.com\//i, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await context.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.gstatic\.com\//i, (r) => r.abort());
  await context.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: stub }));
  const page = await context.newPage();
  const errors = [];
  const debug = !!process.env.PAINT_DEBUG; // PAINT_DEBUG=1 prints page errors, console lines and failed requests as they happen
  page.on('pageerror', (e) => { errors.push(e.message); if (debug) console.log('pageerror', e.message); });
  page.on('console', (m) => { if (debug) console.log('console', m.text()); });
  page.on('requestfailed', (r) => { if (debug) console.log('failed', r.url()); });
  await page.exposeFunction('drive', async (steps) => { for (const s of steps) { if ('type' in s) await page.keyboard.type(s.type); else if ('press' in s) await page.keyboard.press(s.press); else throw new Error(`drive: unknown step ${JSON.stringify(s)}`); } });

  // per component: [frame][tree] -> results
  const found = new Map(list.map((c) => [c.id, { cases: 0, lines: [], drivers: [] }]));
  for (const f of FRAMES) {
    await page.emulateMedia({ colorScheme: f.scheme ?? 'light', reducedMotion: f.motion ?? 'no-preference' });
    const got = {};
    for (const tree of ['base', 'head']) {
      await page.goto(`${origin}/frame?tree=${tree}&frame=${f.key}`);
      await page.waitForFunction(() => window.paintReady, null, { timeout: 30000 });
      got[tree] = {};
      for (const c of list) got[tree][c.id] = await page.evaluate((m) => window.runComponent(m), manifests.find((m) => m.id === c.id));
    }
    for (const c of list) {
      const r = found.get(c.id);
      const a = got.base[c.id], b = got.head[c.id];
      if (a.length !== b.length) r.lines.push(`${f.key}: ${a.length} cases in the base, ${b.length} in the work tree`);
      a.forEach((x, i) => {
        const y = b[i];
        r.cases++;
        for (const [tree, z] of [['base', x], ['work tree', y]]) if (z.driver) r.drivers.push(`${f.key} ${z.name} (${tree}): ${z.driver}`);
        if (x.snap && y?.snap) for (const d of diff(x.snap, y.snap)) r.lines.push(`${f.key} · ${x.name} · ${d}`);
      });
    }
  }
  for (const c of list) {
    const r = found.get(c.id);
    checked++;
    const problems = [...r.drivers.map((d) => 'driver: ' + d), ...r.lines];
    report(!problems.length, `${name}  ${c.id}  (${r.cases} cases, ${FRAMES.length} frames, ${r.lines.length} differences, ${r.drivers.length} drivers failed)`, problems);
  }

  if (pages) {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
    const targets = [['demo', '/demo/'], ['jig', '/jig/dist/jig.html']];
    for (const [label, path] of targets) {
      const snaps = {};
      for (const tree of ['base', 'head']) {
        await page.goto(`${origin}/${tree}${path}`);
        if (label === 'demo') await page.waitForFunction(() => customElements.get('demo-rating'), null, { timeout: 30000 });
        await page.waitForTimeout(1500);
        snaps[tree] = await page.evaluate(async ([isDemo]) => {
          const paint = await import('/head/kit/test/cases.js');
          if (isDemo) for (const s of document.querySelectorAll('section')) if (s.querySelector('h2')?.textContent.trim() === 'Recent builds') s.remove();
          for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0));
          return paint.snapshot(document.body);
        }, [label === 'demo']);
      }
      const d = diff(snaps.base, snaps.head);
      checked++;
      report(!d.length, `${name}  ${label}  (${snaps.head.items.length} elements, ${d.length} differences)`, d);
    }
  }
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`time  ${name}  ${seconds}s`);
  if (errors.length) report(false, `${name}  ${errors.length} page errors`, errors);
  } catch (e) {
    report(false, `${name}  the run stopped: ${String(e.message ?? e).split('\n')[0]}`);
  }
  await browser.close().catch(() => {});
}
server.close();
rmSync(scratch, { recursive: true, force: true });
if (!ran) { console.log('cannot run: no browser installed'); process.exit(2); }
console.log(`${bad ? 'FAIL' : 'pass'}  ${list.length} components, ${ran} of 3 engines, ${bad} lines failed of ${checked}`);
process.exit(bad ? 1 : 0);
