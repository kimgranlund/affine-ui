// paint-jig: does the jig paint and behave as it did before it became <block-jig>?
//   node docs/loops/jig-block/paint-jig.mjs --save-base=<file>   writes the page the current sources build (jigHtml()) to <file>: run it on the tree before the move
//   node docs/loops/jig-block/paint-jig.mjs --base-file=<file>   compares that page with the one the work tree builds, in Chromium, Firefox and WebKit, light and dark
// Adapted from docs/loops/token-blocks/paint.mjs: its whole-body snapshot fails by count on the added <block-jig>, so this one snapshots the panel
// (aside.jig, the panel region) and the stage (main.stage, the stage region) apart, each root's own box and longhands too, and compares the change set
// (createdAt left out) and the base, at load and after one ArrowUp on the first dial,
// and the panel fields' values. A second pass on the work tree moves a dial and types into the note and the label, takes <block-jig> out and puts it back,
// and must again equal the base: a reconnect restarts from the base. Both pages come from jigHtml() in memory, never from jig/dist; `check` proves jig/dist equals it.
// Exit 0: no difference. Exit 1: a difference, a page error, an engine that could not run. Exit 2: bad arguments.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { jigHtml } from '../../../scripts/lib.mjs';

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
if (arg('save-base')) { await writeFile(arg('save-base'), await jigHtml()); console.log(`saved the page the sources build to ${arg('save-base')}`); process.exit(0); }
if (!arg('base-file')) { console.log('usage: --save-base=<file> on the tree before the move, then --base-file=<file> on the work tree'); process.exit(2); }

const pagesOf = { base: await readFile(arg('base-file'), 'utf8'), head: await jigHtml() };
const server = createServer((req, res) => {
  const m = /^\/(base|head)\/jig\.html$/.exec(new URL(req.url ?? '/', 'http://x').pathname);
  if (m) { res.writeHead(200, { 'content-type': 'text/html' }); res.end(pagesOf[m[1]]); return; }
  if (req.url === '/cases.js') { readFile(new URL('../../../kit/test/cases.js', import.meta.url)).then((b) => { res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(b); }); return; }
  res.writeHead(404); res.end('not found');
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

/** Differences between two snapshots (cases.js snapshot shape), as lines. */
function diff(a, b, label) {
  const out = [];
  if (a.names.join() !== b.names.join()) out.push(`${label}: the engines listed different longhands for the two pages`);
  if (a.items.length !== b.items.length) { out.push(`${label}: ${a.items.length} elements before, ${b.items.length} after`); return out; }
  a.items.forEach((x, i) => {
    const y = b.items[i];
    if (x.at.replace(/#\d+/, '') !== y.at.replace(/#\d+/, '')) { out.push(`${label} ${x.at} before is ${y.at} after`); return; }
    x.box.forEach((v, j) => { if (v !== y.box[j]) out.push(`${label} ${x.at} box[${['x', 'y', 'width', 'height'][j]}]: ${v} -> ${y.box[j]}`); });
    x.values.forEach((v, j) => { if (v !== y.values[j]) out.push(`${label} ${x.at} ${a.names[j]}: ${v} -> ${y.values[j]}`); });
    for (const p of new Set([...Object.keys(x.pseudo ?? {}), ...Object.keys(y.pseudo ?? {})])) {
      const px = x.pseudo?.[p], py = y.pseudo?.[p];
      if (!px || !py) { out.push(`${label} ${x.at}${p}: only ${px ? 'before' : 'after'}`); continue; }
      px.forEach((v, j) => { if (v !== py[j]) out.push(`${label} ${x.at}${p} ${a.names[j]}: ${v} -> ${py[j]}`); });
    }
  });
  return out;
}

let pw;
for (const from of ['playwright', '/opt/npm-tools/node_modules/playwright/index.js']) { try { pw = await import(from); break; } catch { /* next */ } }
const engines = pw?.default ?? pw;
if (!engines) { console.log('cannot run: Playwright is not installed (npm ci)'); process.exit(2); }

let bad = 0, checked = 0;
const report = (ok, text, lines = []) => {
  console.log(`${ok ? 'pass' : 'FAIL'}  ${text}`);
  for (const l of lines.slice(0, 8)) console.log(`        ${l}`);
  if (lines.length > 8) console.log(`        and ${lines.length - 8} more`);
  checked++; if (!ok) bad++;
};
const stub = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M32,32H224V224H32Z"/></svg>';
for (const name of ['chromium', 'firefox', 'webkit']) {
  let browser;
  try { browser = await engines[name].launch(); } catch (e) { report(false, `${name}  cannot be launched: ${String(e.message ?? e).split('\n')[0]}`); continue; }
  try {
    for (const scheme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: scheme });
      await context.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.googleapis\.com\//i, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
      await context.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.gstatic\.com\//i, (r) => r.abort());
      await context.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: stub }));
      const got = {};
      const errors = [];
      for (const tree of ['base', 'head', 'again']) {
        const page = await context.newPage();
        page.on('pageerror', (e) => errors.push(`${tree}: ${e.message}`));
        await page.goto(`${origin}/${tree === 'base' ? 'base' : 'head'}/jig.html`);
        await page.waitForFunction(() => window.jig, null, { timeout: 15000 }).catch(() => {});
        // again: the work tree's page, one dial moved, then <block-jig> is taken out of the document and put back, which restarts the jig from its base
        if (tree === 'again') { // one dial change first, so a restart from the base is told apart from a jig that kept its state
          await page.evaluate(() => document.querySelector('[data-jig-constant]')?.focus());
          await page.keyboard.press('ArrowUp');
          const n = await page.evaluate(() => window.jig.changeSet().changes.length);
          if (n !== 1) errors.push(`again: ArrowUp on the first dial made ${n} changes, expected 1, so the reconnect was not tried from a changed state`);
          for (const id of ['note', 'c-label']) { await page.click(`#${id} [data-part="text"]`); await page.keyboard.type('typed'); }
          const typed = await page.evaluate(() => [document.getElementById('note').value, document.getElementById('c-label').value]);
          if (!typed.every((v) => v.includes('typed'))) errors.push(`again: typing reached the note and the label as ${JSON.stringify(typed)}, so the reconnect was not tried with typed fields`);
        }
        if (tree === 'again') await page.evaluate(async () => { const b = document.querySelector('block-jig'); const at = b.parentNode, next = b.nextSibling; b.remove(); await new Promise((r) => setTimeout(r, 50)); window.jig = null; at.insertBefore(b, next); });
        await page.waitForTimeout(1500);
        got[tree] = await page.evaluate(async () => {
          const paint = await import('/cases.js');
          for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0));
          const own = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); const v = {}; for (let i = 0; i < s.length; i++) if (!s[i].startsWith('--')) v[s[i]] = s.getPropertyValue(s[i]); return { box: [r.left, r.top, r.width, r.height], v }; };
          const panel = document.querySelector('aside.jig'), stage = document.querySelector('main.stage');
          const set = window.jig ? window.jig.changeSet() : null;
          if (set) delete set.createdAt;
          const fields = Object.fromEntries(['note', 'c-label', 'c-f', 'c-zoom', 's-target', 's-value'].map((id) => [id, document.getElementById(id)?.value ?? null]));
          return { fields: JSON.stringify(fields), panel: panel && paint.snapshot(panel), stage: stage && paint.snapshot(stage), own: { panel: own(panel), stage: own(stage), body: own(document.body) }, set: JSON.stringify(set) };
        });
        // one dial moved by ArrowUp, on every page, so a change (its home, from the homes part, and its base) is compared too
        await page.evaluate(() => document.querySelector('[data-jig-constant]')?.focus());
        await page.keyboard.press('ArrowUp');
        got[tree].moved = await page.evaluate(() => { const s = window.jig?.changeSet(); if (s) delete s.createdAt; return JSON.stringify(s); });
        await page.close();
      }
      const lines = [...errors];
      for (const [label, b] of [['', got.head], ['after a reconnect: ', got.again]]) {
      const a = got.base, at0 = lines.length;
      if (!a.panel || !b.panel || !a.stage || !b.stage) lines.push('a page has no aside.jig or no main.stage');
      else lines.push(...diff(a.panel, b.panel, 'panel'), ...diff(a.stage, b.stage, 'stage'));
      for (const k of ['panel', 'stage', 'body']) {
        const x = a.own[k], y = b.own[k];
        if (!x || !y) continue;
        x.box.forEach((v, j) => { if (v !== y.box[j]) lines.push(`${k} itself box[${j}]: ${v} -> ${y.box[j]}`); });
        for (const p of new Set([...Object.keys(x.v), ...Object.keys(y.v)])) if (x.v[p] !== y.v[p]) lines.push(`${k} itself ${p}: ${x.v[p]} -> ${y.v[p]}`);
      }
      if (a.set !== b.set) lines.push(`change set: ${a.set} -> ${b.set}`);
      if (a.moved !== b.moved) lines.push(`change set after ArrowUp on the first dial: ${a.moved} -> ${b.moved}`);
      if (a.fields !== b.fields) lines.push(`panel field values: ${a.fields} -> ${b.fields}`);
      for (let i = at0; i < lines.length; i++) lines[i] = label + lines[i];
      }
      report(!lines.length, `${name}  ${scheme}  (panel ${got.head.panel?.items.length ?? 0} elements, stage ${got.head.stage?.items.length ?? 0}; as loaded and after a reconnect; ${lines.length} differences)`, lines);
      await context.close();
    }
  } catch (e) { report(false, `${name}  the run stopped: ${String(e.message ?? e).split('\n')[0]}`); }
  await browser.close().catch(() => {});
}
server.close();
console.log(`${bad ? 'FAIL' : 'pass'}  ${checked} lines, ${bad} failed`);
process.exit(bad ? 1 : 0);
