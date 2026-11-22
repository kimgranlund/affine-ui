// S4 review 1 probe: the button's 32 names against its manifest, and the base commit against the work tree.
//   node matrix.mjs <worktree> [--base=a867184] [--engines=chromium,firefox,webkit] [--part=A,B,C,D] [--order=base,head]
// A  nothing overridden: base vs work tree on the full cross (variant x pressed x size x disabled, each also focused by Tab) and on compound
//    fixtures paint does not draw (joins, a small button in an input, icon sizes, a button that is a scope, a fieldset), in seven frames.
// B  work tree only: each of the 32 names, set inline, on a wrapper, on :root and by an unlayered tag rule, must change exactly the cells the
//    manifest names (the table EXPECT below, written from button.manifest.ts and the plan's contract), and nothing in any other cell.
// C  the 12 old names set inline and by a tag rule: where the base commit and the work tree now differ.
// D  single sentences of button.manifest.ts, icon.manifest.ts and kit/CLAUDE.md, each measured at F14.
// It reads the worktree and writes nothing into it; the base commit is extracted with git archive into the OS temp dir.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const head = resolve(args.find((a) => !a.startsWith('--')) ?? '');
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).slice(k.length + 3);
const BASE_REV = opt('base', 'a867184');
const ENGINES = opt('engines', 'chromium,firefox,webkit').split(',');
const PARTS = opt('part', 'A,B,C,D').split(',');
const ORDER = opt('order', 'base,head').split(','); // which tree part A loads first
const { components, cssFiles } = await import(pathToFileURL(join(head, 'scripts/lib.mjs')).href);
const pw = createRequire(join(head, 'package.json'))('playwright');

const all = await components();
const ids = all.map((c) => c.id);
const cssOrder = [...new Set(all.flatMap((c) => cssFiles(c)))];
const scratch = mkdtempSync(join(tmpdir(), 'matrix-'));
const baseDir = join(scratch, 'base');
mkdirSync(baseDir);
execFileSync('tar', ['-x', '-C', baseDir], { input: execFileSync('git', ['archive', BASE_REV], { cwd: head, maxBuffer: 1 << 30 }) });
const roots = { base: baseDir, head };

const FRAMES = [
  { key: 'F10', size: 10 }, { key: 'F14', size: 14 }, { key: 'F16', size: 16 }, { key: 'F22', size: 22 },
  { key: 'brand', size: 14, tier: 'brand' }, { key: 'dark', size: 14, scheme: 'dark' }, { key: 'bare', size: 16, tokens: false },
];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const frameHtml = (tree, f) => {
  const T = '/' + tree;
  const tokens = f.tokens === false ? '' : ['geometry', 'color', 'motion'].map((n) => `<link rel="stylesheet" href="${T}/tokens/tokens.${n}.css">`).join('') + `<link rel="stylesheet" href="${T}/tokens/reset.css">`;
  const sheets = cssOrder.map((c) => `<link rel="stylesheet" href="${T}/kit/components/${c}">`).join('');
  const inner = f.tokens === false
    ? `<div style="font-size:${f.size}px"><span tabindex="0" id="before"></span><div id="host" style="font-family:system-ui,sans-serif;line-height:1.5em"></div></div>`
    : `<div class="scope" style="font-size:${f.size}px">${f.tier ? `<div class="scope tier-${f.tier}">` : ''}<span tabindex="0" id="before"></span><div id="host" style="font-family:system-ui,sans-serif;line-height:var(--line-body)"></div>${f.tier ? '</div>' : ''}</div>`;
  return `<!doctype html><meta charset="utf-8">${tokens}${sheets}<style>body { margin: 0; width: 900px; } .cell { padding: 4px; }</style><body>${inner}
<script type="module">
import * as paint from '/head/kit/test/cases.js';
const icon = await import('${T}/kit/components/icon/icon.js');
icon.setIconSource(null);
icon.registerIcons({ plus: 'M32,32H224V224H32Z' });
for (const id of ${JSON.stringify(ids)}) await import('${T}/kit/components/' + id + '/' + id + '.define.js');
const host = document.getElementById('host');
const settle = async () => { await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled)); for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0)); };
const flat = (s) => { const out = {}; for (const it of s.items) { s.names.forEach((n, j) => { out[it.at + ' ' + n] = it.values[j]; }); ['x', 'y', 'w', 'h'].forEach((k, j) => { out[it.at + ' box.' + k] = String(it.box[j]); }); for (const [p, vals] of Object.entries(it.pseudo ?? {})) s.names.forEach((n, j) => { out[it.at + p + ' ' + n] = vals[j]; }); } return out; };
const same = (k, x, y) => x === y || (k.includes(' box.') && Math.abs(Number(x) - Number(y)) < 0.02); // Firefox: a box relative to its cell moves by 1e-5 when the cell moves
const delta = (a, b) => { const out = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(k, a[k], b[k])) out.push(k + '=' + b[k]); return out; };
const snapCell = (cell) => flat(paint.snapshot(cell));
const idx = (c) => Number(c.dataset.i);
window.setup = async (cells) => { document.getElementById('before').focus(); host.innerHTML = cells.map((c, i) => '<div class="cell" data-i="' + i + '">' + c + '</div>').join(''); await settle(); await settle(); return host.children.length; };
window.baseline = () => [...host.children].map(snapCell);
window.focusBefore = () => { document.getElementById('before').focus(); };
window.focused = (withSnap) => { const a = document.activeElement; if (!a || !host.contains(a)) return null; const cell = a.closest('.cell'); return { i: idx(cell), k: [...host.querySelectorAll('*')].indexOf(a), tag: a.localName, part: a.dataset.part ?? '', fv: a.matches(':focus-visible'), snap: withSnap ? snapCell(cell) : null }; };
const setters = {
  inline: (n, v) => { const els = [...host.querySelectorAll('ui-button')]; els.forEach((e) => e.style.setProperty(n, v)); return () => els.forEach((e) => e.style.removeProperty(n)); },
  wrap: (n, v) => { host.style.setProperty(n, v); return () => host.style.removeProperty(n); },
  root: (n, v) => { document.documentElement.style.setProperty(n, v); return () => document.documentElement.style.removeProperty(n); },
  tag: (n, v) => { const s = document.createElement('style'); s.textContent = 'ui-button { ' + n + ': ' + v + ' }'; document.head.append(s); return () => s.remove(); },
};
window.deltas = (names, modes, only) => {
  const cells = [...host.children].filter((c) => only == null || idx(c) === only);
  const base = new Map(cells.map((c) => [idx(c), snapCell(c)]));
  const out = {};
  for (const { name, value } of names) for (const mode of modes) {
    const undo = setters[mode](name, value);
    for (const c of cells) { const d = delta(base.get(idx(c)), snapCell(c)); if (d.length) (((out[name] ??= {})[mode] ??= {})[idx(c)] = d); }
    undo();
  }
  const moved = cells.filter((c) => delta(base.get(idx(c)), snapCell(c)).length).map(idx);
  return { out, moved };
};
window.ready = true;
</script>`;
};
const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path === '/frame') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(frameHtml(url.searchParams.get('tree'), FRAMES.find((x) => x.key === url.searchParams.get('frame')))); return; }
  const m = /^\/(base|head)(\/.*)?$/.exec(path);
  if (!m) { res.writeHead(404); res.end('not found'); return; }
  let body;
  try { body = await readFile(join(roots[m[1]], m[2] ?? '/')); } catch { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': types[extname(m[2] ?? '')] ?? 'application/octet-stream' });
  res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- cells ----
const cross = [];
for (const variant of ['default', 'primary', 'quiet']) for (const pressed of [false, true]) for (const size of ['md', 'sm']) for (const disabled of [false, true]) {
  cross.push({ key: `${variant}${pressed ? '+pressed' : ''}+${size}${disabled ? '+disabled' : ''}`, variant, pressed, size, disabled,
    html: `<ui-button${variant !== 'default' ? ` variant="${variant}"` : ''}${pressed ? ' aria-pressed="true"' : ''}${size === 'sm' ? ' size="sm"' : ''}${disabled ? ' disabled' : ''}><ui-icon name="plus"></ui-icon>Label</ui-button>` });
}
const ic = (a = '') => `<ui-icon name="plus"${a}></ui-icon>`;
const extras = [
  ['text only md', '<ui-button>Label</ui-button>'], ['text only sm', '<ui-button size="sm">Label</ui-button>'],
  ['icon only md', `<ui-button aria-label="Add">${ic()}</ui-button>`], ['icon only sm', `<ui-button size="sm" aria-label="Add">${ic()}</ui-button>`],
  ['icon after text sm', `<ui-button size="sm">Label${ic()}</ui-button>`], ['icon both sides md', `<ui-button>${ic()}Label${ic()}</ui-button>`],
  ['md, icon size sm', `<ui-button>${ic(' size="sm"')}Label</ui-button>`], ['md, icon size lg', `<ui-button>${ic(' size="lg"')}Label</ui-button>`],
  ['sm, icon size sm', `<ui-button size="sm">${ic(' size="sm"')}Label</ui-button>`], ['sm, icon size lg', `<ui-button size="sm">${ic(' size="lg"')}Label</ui-button>`],
  ['join md x3', '<ui-join><ui-button>A</ui-button><ui-button variant="primary">B</ui-button><ui-button aria-pressed="true">C</ui-button></ui-join>'],
  ['join sm x3', '<ui-join><ui-button size="sm">A</ui-button><ui-button size="sm">B</ui-button><ui-button size="sm">C</ui-button></ui-join>'],
  ['join input + button', '<ui-join><ui-input aria-label="Email"></ui-input><ui-button>Invite</ui-button></ui-join>'],
  ['join single', '<ui-join><ui-button>Only</ui-button></ui-join>'],
  ['input > sm icon button', `<ui-input aria-label="Search"><span data-part="text"></span><ui-button size="sm" aria-label="Go">${ic()}</ui-button></ui-input>`],
  ['input > sm primary text button', '<ui-input aria-label="Search"><span data-part="text"></span><ui-button size="sm" variant="primary">Go</ui-button></ui-input>'],
  ['input > sm quiet pressed', `<ui-input aria-label="Search"><span data-part="text"></span><ui-button size="sm" variant="quiet" aria-pressed="true" aria-label="Pin">${ic()}</ui-button></ui-input>`],
  ['fieldset disabled', `<form><fieldset disabled><ui-button>Off</ui-button><ui-button variant="primary" size="sm">${ic()}Off</ui-button></fieldset></form>`],
  ['submit', '<form><ui-button type="submit" variant="primary">Send</ui-button></form>'],
  ['hidden', '<ui-button hidden>Gone</ui-button>'],
  ['button is a scope, md', `<ui-button class="scope" style="font-size:20px">${ic()}Big</ui-button>`],
  ['button is a scope, sm', `<ui-button class="scope" size="sm" style="font-size:20px">${ic()}Big</ui-button>`],
  ['tokens set on the button', `<ui-button style="--control-height: 50px; --color-ink: red; --margin: 9px">${ic()}Tall</ui-button>`],
  ['tokens set on a sm button', `<ui-button size="sm" style="--nested-height: 31px; --text-label: 19px; --nested-radius: 6px">${ic()}Tall</ui-button>`],
  ['in a card', `<ui-card><div data-part="footer"><ui-button variant="primary">${ic()}Save</ui-button><ui-button variant="quiet">Cancel</ui-button></div></ui-card>`],
].map(([key, html]) => ({ key, html }));
// What the plan lists as changed on purpose (not part of A's zero): the icon of a small button no longer takes the button's --slot / --icon-*.
const known = [
  ['KNOWN sm, icon is a scope', `<ui-button size="sm">${ic(' class="scope" style="font-size:20px"')}Label</ui-button>`],
  ['KNOWN sm, --icon-box-size inline on the icon', `<ui-button size="sm">${ic(' style="--icon-box-size: 40px"')}Label</ui-button>`],
  ['KNOWN sm, --icon-glyph-size inline on the icon', `<ui-button size="sm">${ic(' style="--icon-glyph-size: 9px"')}Label</ui-button>`],
  ['KNOWN sm, --slot inline on the icon', `<ui-button size="sm">${ic(' style="--slot: 40px"')}Label</ui-button>`],
  ['KNOWN sm, --nested-height inline on the icon', `<ui-button size="sm">${ic(' style="--nested-height: 40px"')}Label</ui-button>`],
  ['CONTROL md, --icon-box-size inline on the icon', `<ui-button>${ic(' style="--icon-box-size: 40px"')}Label</ui-button>`],
].map(([key, html]) => ({ key, html }));

// ---- B: what each name does, from the manifest's notes and the plan's contract ----
const C = 'rgb(1, 2, 3)', L = '37px';
const BTN = '<ui-button>', ICON = '<ui-icon>', SVG = '<svg>';
const sides = (el, pre, post, v) => ['top', 'right', 'bottom', 'left'].map((s) => [el, `${pre}-${s}${post}`, v]);
const corners = (v) => ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((s) => [BTN, `border-${s}-radius`, v]);
const md = (c) => c.size === 'md', sm = (c) => c.size === 'sm', every = () => true;
const EXPECT = {
  '--button-height': { v: L, where: md, want: [[BTN, 'height', L]] },
  '--button-padding-inline': { v: L, where: md, want: [[BTN, 'padding-left', L], [BTN, 'padding-right', L]] },
  '--button-gap': { v: L, where: md, want: [[BTN, 'column-gap', L]] },
  '--button-icon-margin': { v: L, where: md, want: [[ICON, 'margin-left', L], [ICON, 'margin-right', L]] },
  '--button-radius': { v: L, where: md, want: corners(L) },
  '--button-border-width': { v: '5px', where: every, want: sides(BTN, 'border', '-width', '5px') },
  '--button-border-color': { v: C, where: (c) => c.variant === 'default' && !c.pressed, want: sides(BTN, 'border', '-color', C) },
  '--button-bg': { v: C, where: (c) => c.variant === 'default' && !c.pressed, want: [[BTN, 'background-color', C]] },
  '--button-fg': { v: C, where: (c) => c.variant !== 'primary' && !(c.variant === 'quiet' && c.pressed), want: [[BTN, 'color', C]] },
  '--button-focus-ring': { v: `3px dotted ${C}`, where: (c) => c.focus, want: [[BTN, 'outline-style', 'dotted'], [BTN, 'outline-width', '3px'], [BTN, 'outline-color', C]] },
  '--button-sm-min-width': { v: '137px', where: sm, want: [[BTN, 'min-width', '137px']] },
  '--button-sm-font-size': { v: L, where: sm, want: [[BTN, 'font-size', L]] },
  '--button-primary-bg': { v: C, where: (c) => c.variant === 'primary' && !c.pressed, want: [[BTN, 'background-color', C]] },
  '--button-primary-border-color': { v: C, where: (c) => c.variant === 'primary' && !c.pressed, want: sides(BTN, 'border', '-color', C) },
  '--button-primary-fg': { v: C, where: (c) => c.variant === 'primary', want: [[BTN, 'color', C]] },
  '--button-quiet-bg': { v: C, where: (c) => c.variant === 'quiet' && !c.pressed, want: [[BTN, 'background-color', C]] },
  '--button-quiet-border-color': { v: C, where: (c) => c.variant === 'quiet' && !c.pressed, want: sides(BTN, 'border', '-color', C) },
  '--button-pressed-bg': { v: C, where: (c) => c.pressed && c.variant !== 'quiet', want: [[BTN, 'background-color', C]] },
  '--button-pressed-border-color': { v: C, where: (c) => c.pressed, want: sides(BTN, 'border', '-color', C) },
  '--button-quiet-pressed-bg': { v: C, where: (c) => c.variant === 'quiet' && c.pressed, want: [[BTN, 'background-color', C]] },
  '--button-quiet-pressed-fg': { v: C, where: (c) => c.variant === 'quiet' && c.pressed, want: [[BTN, 'color', C]] },
  '--button-sm-height': { v: L, where: sm, want: [[BTN, 'height', L]] },
  '--button-sm-padding-inline': { v: L, where: sm, want: [[BTN, 'padding-left', L], [BTN, 'padding-right', L]] },
  '--button-sm-gap': { v: L, where: sm, want: [[BTN, 'column-gap', L]] },
  '--button-sm-radius': { v: L, where: sm, want: corners(L) },
  '--button-sm-icon-margin': { v: L, where: sm, want: [[ICON, 'margin-left', L], [ICON, 'margin-right', L]] },
  '--button-sm-icon-box-size': { v: L, where: sm, want: [[ICON, 'width', L], [ICON, 'height', L]] },
  '--button-sm-icon-glyph-size': { v: '7px', where: sm, want: [[SVG, 'width', '7px'], [SVG, 'height', '7px']] },
  '--button-font-weight': { v: '900', where: every, want: [[BTN, 'font-weight', '900']] },
  '--button-line-height': { v: L, where: every, want: [[BTN, 'line-height', L]] },
  '--button-focus-offset': { v: L, where: (c) => c.focus, want: [[BTN, 'outline-offset', L]] },
  '--button-disabled-opacity': { v: '0.5', where: (c) => c.disabled, want: [[BTN, 'opacity', '0.5']] },
};
const OLD = Object.keys(EXPECT).slice(0, 12);
const NAMES = Object.entries(EXPECT).map(([name, e]) => ({ name, value: e.v }));
const has = (d, [el, prop, v]) => d.some((line) => line.startsWith(el) && line.slice(line.indexOf(' ') + 1) === `${prop}=${v}`);
const propsOf = (d) => [...new Set(d.map((l) => `${l.slice(0, l.indexOf('>') + 1)} ${l.slice(l.indexOf(' ') + 1, l.indexOf('='))}`))];

let bad = 0;
const say = (ok, text, lines = [], cap = 12) => { console.log(`${ok ? 'pass' : 'FAIL'}  ${text}`); for (const l of lines.slice(0, cap)) console.log(`        ${l}`); if (lines.length > cap) console.log(`        and ${lines.length - cap} more`); if (!ok) bad++; };
const load = async (page, tree, f) => { await page.emulateMedia({ colorScheme: f.scheme ?? 'light' }); await page.goto(`${origin}/frame?tree=${tree}&frame=${f.key}`); await page.waitForFunction(() => window.ready, null, { timeout: 30000 }); };
/** Tab through the host; at each stop call `at(info)`. */
const walk = async (page, at, withSnap = false) => {
  await page.evaluate(() => window.focusBefore());
  // A Tab past the last stop leaves the document; Firefox may keep activeElement on that last stop, so the same element twice in a row is the end too.
  let last = -1;
  for (let n = 0; n < 200; n++) { await page.keyboard.press('Tab'); const r = await page.evaluate((w) => window.focused(w), withSnap); if (!r || r.k === last) return n; last = r.k; await at(r, n); }
  return -1;
};
const sameBox = (k, x, y) => x === y || (k.includes(' box.') && Math.abs(Number(x) - Number(y)) < 0.02);
const diffFlat = (a, b) => { const out = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!sameBox(k, a[k], b[k])) out.push(`${k}: ${a[k]} -> ${b[k]}`); return out; };

for (const name of ENGINES) {
  let browser;
  try { browser = await pw[name].launch(); } catch (e) { console.log(`skip  ${name}: ${String(e.message).split('\n')[0]}`); bad++; continue; }
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  if (PARTS.includes('A')) {
    const cells = [...cross, ...extras, ...known];
    for (const f of FRAMES) {
      const got = {};
      for (const tree of ORDER) {
        await load(page, tree, f);
        await page.evaluate((c) => window.setup(c), cells.map((c) => c.html));
        got[tree] = { rest: await page.evaluate(() => window.baseline()), stops: [] };
        await walk(page, (r) => { got[tree].stops.push(r); }, true);
      }
      const lines = [], knownLines = [];
      got.base.rest.forEach((a, i) => { for (const d of diffFlat(a, got.head.rest[i])) (cells[i].key.startsWith('KNOWN') ? knownLines : lines).push(`${cells[i].key} · ${d}`); });
      if (got.base.stops.length !== got.head.stops.length) { lines.push(`${got.base.stops.length} tab stops in the base, ${got.head.stops.length} in the work tree`); const seq = (t) => got[t].stops.map((r) => `${r.i}:${r.tag}${r.part ? '/' + r.part : ''}`).join(' '); lines.push(`base: ${seq('base')}`); lines.push(`work tree: ${seq('head')}`); }
      let fv = 0;
      got.base.stops.forEach((a, n) => { const b = got.head.stops[n]; if (!b) return; if (a.i !== b.i || a.tag !== b.tag) lines.push(`stop ${n}: ${a.tag} in cell ${a.i} vs ${b.tag} in cell ${b.i}`); if (a.fv && b.fv) fv++; for (const d of diffFlat(a.snap, b.snap)) (cells[a.i].key.startsWith('KNOWN') ? knownLines : lines).push(`focused ${cells[a.i].key} · ${d}`); });
      say(!lines.length, `A ${name} ${f.key}: nothing overridden, ${cells.length - known.length} cells at rest and ${got.base.stops.length} tab stops (${fv} :focus-visible in both), ${lines.length} differences from ${BASE_REV}`, lines);
      if (f.key === 'F14' || f.key === 'bare') { console.log(`note  A ${name} ${f.key}: ${knownLines.length} differences in the ${known.length} cells the plan changes on purpose`); for (const l of knownLines.filter((x) => !x.startsWith('focused') && /(<ui-icon>#\d+ (width|height|margin-left)|<svg>#\d+ (width|height)):/.test(x))) console.log(`        ${l}`); }
    }
  }

  if (PARTS.includes('B')) {
    for (const f of FRAMES.filter((x) => x.key === 'F14' || x.key === 'bare')) {
      await load(page, 'head', f);
      await page.evaluate((c) => window.setup(c), cross.map((c) => c.html));
      const modes = ['inline', 'wrap', 'root', 'tag'];
      const rest = await page.evaluate(([n, m]) => window.deltas(n, m, null), [NAMES, modes]);
      const focus = new Map();
      let notFv = 0;
      await walk(page, async (r) => { if (!r.fv) notFv++; focus.set(r.i, await page.evaluate(([n, m, i]) => window.deltas(n, m, i), [NAMES, modes, r.i])); });
      const lines = [], summary = [];
      if (rest.moved.length) lines.push(`cells did not return to rest: ${rest.moved.join(', ')}`);
      if (notFv) lines.push(`${notFv} tab stops were not :focus-visible`);
      const enabled = cross.filter((c) => !c.disabled).length;
      if (focus.size !== enabled) lines.push(`${focus.size} cells took focus, ${enabled} are enabled`);
      for (const [pname, e] of Object.entries(EXPECT)) {
        let applied = 0;
        const seen = new Set();
        for (const mode of modes) {
          const checkCell = (cell, d, label) => {
            const should = e.where(cell);
            if (!should && d.length) lines.push(`${pname} (${mode}) leaks into ${label}: ${d.slice(0, 4).join(' | ')}`);
            if (should) { applied++; for (const w of e.want) if (!has(d, w)) lines.push(`${pname} (${mode}) on ${label}: ${w[0]} ${w[1]} is not ${w[2]}${d.length ? '' : ' (nothing changed)'}`); for (const p of propsOf(d)) seen.add(p); }
          };
          cross.forEach((cell, i) => checkCell({ ...cell, focus: false }, rest.out[pname]?.[mode]?.[i] ?? [], cell.key));
          for (const [i, r] of focus) checkCell({ ...cross[i], focus: true }, r.out[pname]?.[mode]?.[i] ?? [], `${cross[i].key}+focus`);
        }
        const direct = new Set(e.want.map((w) => `${w[0]} ${w[1]}`));
        const side = [...seen].filter((p) => !direct.has(p) && !/ box\./.test(p));
        summary.push(`${pname}: applies in ${applied / modes.length} of ${cross.length + focus.size} cells; beside ${[...direct].join(', ')} it moved ${side.length} other longhands${side.length ? `: ${side.slice(0, 14).join(', ')}${side.length > 14 ? ', …' : ''}` : ''}`);
      }
      say(!lines.length, `B ${name} ${f.key}: each of the ${NAMES.length} names, set inline, on a wrapper, on :root and by a tag rule, changes exactly the cells its manifest entry names (${cross.length} at rest, ${focus.size} focused)`, lines, 40);
      if (name === ENGINES[0] && f.key === 'F14') for (const s of summary) console.log(`        ${s}`);
    }
  }

  if (PARTS.includes('C')) {
    const f = FRAMES.find((x) => x.key === 'F14');
    const cells = [...cross, ...extras.filter((c) => /^join|^input|^icon only|^text only/.test(c.key))];
    const names = NAMES.filter((n) => OLD.includes(n.name));
    const got = {};
    for (const tree of ['base', 'head']) {
      await load(page, tree, f);
      await page.evaluate((c) => window.setup(c), cells.map((c) => c.html));
      got[tree] = { rest: await page.evaluate(([n, m]) => window.deltas(n, m, null), [names, ['inline', 'tag', 'wrap']]), focus: new Map() };
      await walk(page, async (r) => { if (r.tag === 'ui-button') got[tree].focus.set(r.i, await page.evaluate(([n, m, i]) => window.deltas(n, m, i), [names, ['inline', 'tag', 'wrap'], r.i])); });
    }
    console.log(`note  C ${name} F14: the 12 old names, where ${BASE_REV} and the work tree differ (cells at rest; then focused)`);
    for (const { name: pname } of names) for (const mode of ['inline', 'tag', 'wrap']) {
      const differ = [], sample = [];
      const cmp = (a, b, label) => {
        // The two trees' changes, key by key; a box may differ by float noise (Firefox), so it is compared as a number.
        const kv = (list) => new Map(list.map((x) => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]));
        const A = kv(a), Bm = kv(b);
        const onlyA = a.filter((x) => { const k = x.slice(0, x.indexOf('=')); return !Bm.has(k) || !sameBox(k, A.get(k), Bm.get(k)); });
        const onlyB = b.filter((x) => { const k = x.slice(0, x.indexOf('=')); return !A.has(k) || !sameBox(k, A.get(k), Bm.get(k)); }); if (onlyA.length || onlyB.length) { differ.push(label); if (sample.length < 2 || process.env.MATRIX_ALL) sample.push(`${label}: base only [${(process.env.MATRIX_ALL ? onlyA : propsOf(onlyA).filter((p) => !/ box\./.test(p))).slice(0, 6).join(', ')}] work tree only [${(process.env.MATRIX_ALL ? onlyB : propsOf(onlyB).filter((p) => !/ box\./.test(p))).slice(0, 6).join(', ')}]`); } };
      cells.forEach((cell, i) => cmp(got.base.rest.out[pname]?.[mode]?.[i] ?? [], got.head.rest.out[pname]?.[mode]?.[i] ?? [], cell.key));
      for (const [i, r] of got.base.focus) cmp(r.out[pname]?.[mode]?.[i] ?? [], got.head.focus.get(i)?.out[pname]?.[mode]?.[i] ?? [], `${cells[i].key}+focus`);
      console.log(`      ${pname} (${mode}): ${differ.length ? `${differ.length} cells differ: ${differ.join('; ')}` : 'same in every cell'}`);
      for (const s of sample) console.log(`          ${s}`);
    }
  }
  if (PARTS.includes('D')) {
    // Sentences, one by one, at F14 with the tokens. Each line prints what was measured; `want` is what the sentence says.
    const f = FRAMES.find((x) => x.key === 'F14');
    const cells = [
      '<ui-join><ui-button>A</ui-button><ui-button>B</ui-button><ui-button>C</ui-button></ui-join>',                              // 0
      '<ui-join><ui-button>Only</ui-button></ui-join>',                                                                           // 1
      '<ui-join><ui-button size="sm">A</ui-button><ui-button size="sm">B</ui-button><ui-button size="sm">C</ui-button></ui-join>', // 2
      `<ui-button size="sm">${ic()}Label</ui-button>`,                                                                            // 3
      `<form><fieldset disabled><ui-button>Off</ui-button></fieldset></form>`,                                                    // 4
      `<ui-button size="sm">${ic(' size="lg"')}Label</ui-button>`,                                                                // 5
      `<ui-button size="sm">${ic(' size="sm"')}Label</ui-button>`,                                                                // 6
      `<ui-input aria-label="Search"><span data-part="text"></span><ui-button size="sm" aria-label="Go">${ic()}</ui-button></ui-input>`, // 7
      `<ui-button>${ic()}Label</ui-button>`,                                                                                      // 8
    ];
    const measure = async (tree) => {
      await load(page, tree, f);
      await page.evaluate((c) => window.setup(c), cells);
      return page.evaluate(() => {
        const host = document.getElementById('host');
        const cell = (i) => host.children[i];
        const cs = (el, p) => getComputedStyle(el).getPropertyValue(p).trim();
        const radii = (el) => ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => cs(el, `border-${c}-radius`)).join(' ');
        const withProp = (els, n, v, read) => { els.forEach((e) => e.style.setProperty(n, v)); const r = read(); els.forEach((e) => e.style.removeProperty(n)); return r; };
        const out = {};
        const j = [...cell(0).querySelectorAll('ui-button')], one = cell(1).querySelector('ui-button'), js = [...cell(2).querySelectorAll('ui-button')];
        out.joinMdRest = [...j, one].map(radii); out.joinMdSet = withProp([...j, one], '--button-radius', '37px', () => [...j, one].map(radii));
        out.joinSmRest = js.map(radii); out.joinSmSet = withProp(js, '--button-sm-radius', '37px', () => js.map(radii)); out.joinSmOld = withProp(js, '--button-radius', '37px', () => js.map(radii));
        const sm = cell(3).querySelector('ui-button'), icon = sm.querySelector('ui-icon'), svg = icon.querySelector('svg');
        const iconState = () => [cs(icon, 'width'), cs(icon, 'margin-left'), cs(svg, 'width')].join(' / ');
        out.partRest = iconState();
        out.partSetOnIcon = ['--button-sm-icon-box-size', '--button-sm-icon-margin', '--button-sm-icon-glyph-size'].map((n) => withProp([icon], n, n.endsWith('glyph-size') ? '7px' : '37px', iconState));
        out.partSetOnButton = ['--button-sm-icon-box-size', '--button-sm-icon-margin', '--button-sm-icon-glyph-size'].map((n) => withProp([sm], n, n.endsWith('glyph-size') ? '7px' : '37px', iconState));
        const off = cell(4).querySelector('ui-button');
        out.fieldset = [off.matches(':state(disabled)'), cs(off, 'opacity'), withProp([cell(4)], '--button-disabled-opacity', '0.5', () => cs(off, 'opacity'))];
        const facts = (i) => { const ic = cell(i).querySelector('ui-icon'), g = ic.querySelector('svg'); const probe = document.createElement('span'); ic.append(probe); const len = (v) => { probe.style.cssText = `display:block;position:absolute;width:${v}`; return getComputedStyle(probe).width; }; const r = { box: cs(ic, 'width'), boxProperty: len('var(--icon-box-size)'), glyph: cs(g, 'width'), glyphProperty: len('var(--icon-glyph-size)') }; probe.remove(); return r; };
        out.iconInSm = facts(3); out.iconLgInSm = facts(5); out.iconSmInSm = facts(6); out.iconInMd = facts(8);
        out.glyphNameOnSized = [5, 6].map((i) => { const b = cell(i).querySelector('ui-button'); return withProp([b], '--button-sm-icon-glyph-size', '7px', () => cs(b.querySelector('svg'), 'width')); });
        const inner = cell(7).querySelector('ui-button');
        out.nested = [cs(inner, 'background-color'), withProp([cell(7)], '--button-bg', 'rgb(1, 2, 3)', () => cs(inner, 'background-color')), cs(inner, '--button-bg') === '' ? 'empty' : cs(inner, '--button-bg')];
        return out;
      });
    };
    const h = await measure('head'), b = await measure('base');
    const all = (list, v) => list.every((x) => x === v);
    say(JSON.stringify(h.joinMdRest) === JSON.stringify(h.joinMdSet), `D ${name}: --button-radius on an md button in a ui-join has no effect at any corner (three in a row, and one alone)`, [`at rest ${h.joinMdRest.join(' | ')}`, `set     ${h.joinMdSet.join(' | ')}`]);
    say(all(h.joinSmSet, '37px 37px 37px 37px') && JSON.stringify(h.joinSmOld) === JSON.stringify(h.joinSmRest), `D ${name}: a small button in a ui-join reads --button-sm-radius at every corner, and not --button-radius`, [`at rest ${h.joinSmRest.join(' | ')}`, `--button-sm-radius ${h.joinSmSet.join(' | ')}`, `--button-radius ${h.joinSmOld.join(' | ')}`, `(${BASE_REV}: --button-radius ${b.joinSmOld.join(' | ')})`]);
    say(all(h.partSetOnIcon, h.partRest) && !h.partSetOnButton.includes(h.partRest), `D ${name}: a part only inherits: the three sm icon names set on the ui-icon change nothing, set on the button they do (box / margin / glyph)`, [`at rest ${h.partRest}`, `on the icon ${h.partSetOnIcon.join(' | ')}`, `on the button ${h.partSetOnButton.join(' | ')}`]);
    say(h.fieldset[0] === true && h.fieldset[2] === '0.5', `D ${name}: a button disabled by its fieldset takes --button-disabled-opacity from an ancestor`, [JSON.stringify(h.fieldset)]);
    say(all(h.glyphNameOnSized, '7px'), `D ${name}: --button-sm-icon-glyph-size sizes the glyph of an icon with size="lg" and size="sm" too`, [JSON.stringify(h.glyphNameOnSized)]);
    say(h.nested[1] === 'rgb(1, 2, 3)' && h.nested[2] === 'empty', `D ${name}: --button-bg on an ancestor reaches a small button inside a ui-input there; the public name reads empty when no page sets it`, [JSON.stringify(h.nested), `(${BASE_REV}: ${JSON.stringify(b.nested)})`]);
    const fact = (k) => `${k}: work tree box ${h[k].box} (--icon-box-size ${h[k].boxProperty}), glyph ${h[k].glyph} (--icon-glyph-size ${h[k].glyphProperty}); ${BASE_REV} box ${b[k].box} (${b[k].boxProperty}), glyph ${b[k].glyph} (${b[k].glyphProperty})`;
    const iconTrue = ['iconInSm', 'iconLgInSm', 'iconSmInSm', 'iconInMd'].every((k) => h[k].box === h[k].boxProperty && h[k].glyph === h[k].glyphProperty);
    say(iconTrue, `D ${name}: icon.manifest.ts, "--icon-box-size: The side of the box", "--icon-glyph-size: The side of the glyph", for an icon in a button, nothing overridden`, ['iconInMd', 'iconInSm', 'iconSmInSm', 'iconLgInSm'].map(fact));
  }
  if (errors.length) say(false, `${name}: ${errors.length} page errors, first: ${errors[0]}`);
  await browser.close();
}
server.close();
rmSync(scratch, { recursive: true, force: true });
console.log(`${bad ? 'FAIL' : 'pass'}  matrix: ${bad} lines failed`);
process.exit(bad ? 1 : 0);
