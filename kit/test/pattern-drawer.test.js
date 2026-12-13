// Tests of the drawer pattern (kit/patterns/drawer) opened by openDialog (kit/core/dialog.js). Lane L9, recipes-rest, of docs/loops/parity/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { openDialog } from '../core/dialog.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, drive, mid, press, task } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/drawer/drawer.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('drawer.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, { scheme = 'light', wrap = '', body = '<div id="b" style="width:900px;height:20px"></div>' } = {}) => `<div class="scope" style="font-size:${f}px;color-scheme:${scheme};${wrap}"><button id="opener">Open</button>`
  + `<dialog class="drawer" id="d" aria-labelledby="h"><div data-part="head"><h2 data-part="heading" id="h">Filters</h2><p data-part="description" id="s">Narrow the list.</p></div>${body}`
  + '<form method="dialog" data-part="actions"><ui-button type="submit" value="cancel" id="no">Cancel</ui-button><ui-button type="submit" variant="primary" value="ok" id="ok">Apply</ui-button></form></dialog></div>';
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const colorIn = (at, value) => { const i = document.createElement('i'); i.style.color = value; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const within = (p, what = 'openDialog') => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what} did not settle in 2 s`)), 2000))]);
const view = () => document.documentElement;

for (const f of [10, 14, 22]) {
  await test(`pattern drawer at ${f}px: on the inline-end edge, the full height, as wide as its content plus --levels-dialog-padding each side, children --levels-surface-padding apart, square, border on the inline-start edge`, async () => {
    await mount(markup(f));
    const d = $('d'), scope = d.parentElement, done = openDialog(d);
    await settled();
    try {
      const box = d.getBoundingClientRect(), r = (id) => $(id).getBoundingClientRect(), st = getComputedStyle(d), dp = token(scope, '--levels-dialog-padding'), bw = token(scope, '--control-border');
      near(box.right, view().clientWidth, 'flush with the inline-end edge');
      near(box.top, 0, 'top');
      near(box.height, view().clientHeight, 'full height');
      eq(900 + 2 * dp < view().clientWidth - token(scope, '--page-margin'), true, 'the viewport is wide enough that the cap does not bite');
      near(box.width, 900 + 2 * dp, 'width is its widest content (900px) plus --levels-dialog-padding each side');
      near(r('h').left - box.left, dp, 'heading from the inline-start outer edge');
      near(r('h').top - box.top, dp, 'heading from the top outer edge');
      near(r('s').top, r('h').bottom, 'description right under the heading');
      near(r('b').top - r('s').bottom, token(scope, '--levels-surface-padding'), 'description block to body');
      near(r('ok').top - r('b').bottom, token(scope, '--levels-surface-padding'), 'body to actions');
      near(r('ok').left - r('no').right, token(scope, '--control-row-gap'), 'actions gap');
      eq([st.borderLeftWidth, st.borderRightWidth, st.borderTopWidth, st.borderBottomWidth], [`${bw}px`, '0px', '0px', '0px'], 'border on the start edge only');
      eq(st.borderTopLeftRadius, '0px', 'square');
    } finally { d.close(); await within(done); }
  });
}

await test('pattern drawer: content wider than the viewport stops --page-margin short of the other edge', async () => {
  await mount(markup(14, { body: '<div id="b" style="width:5000px;height:20px"></div>' }));
  const d = $('d'), done = openDialog(d);
  await settled();
  try {
    const box = d.getBoundingClientRect();
    near(box.width, view().clientWidth - token(d.parentElement, '--page-margin'), 'width');
    near(box.right, view().clientWidth, 'right');
    eq(getComputedStyle(d).overflow, 'auto', 'overflow');
  } finally { d.close(); await within(done); }
});

await test('pattern drawer: over-2, edge, ink and muted in both colour schemes', async () => {
  const seen = [];
  for (const scheme of ['light', 'dark']) {
    await mount(markup(14, { scheme }));
    const d = $('d'), scope = d.parentElement, done = openDialog(d);
    await settled();
    try {
      const st = getComputedStyle(d);
      eq([st.backgroundColor, st.borderLeftColor, st.color, getComputedStyle($('s')).color], [colorIn(scope, 'var(--color-over-2)'), colorIn(scope, 'var(--color-edge)'), colorIn(scope, 'var(--color-ink)'), colorIn(scope, 'var(--color-muted)')], `${scheme}: over-2, edge, ink, muted`);
      seen.push(st.backgroundColor + st.color);
    } finally { d.close(); await within(done); }
  }
  eq(seen[0] !== seen[1], true, 'light and dark differ');
});

await test('pattern drawer: a public property set on an ancestor reaches it', async () => {
  await mount(markup(14, { wrap: '--pattern-drawer-bg: rgb(1, 2, 3); --pattern-drawer-gap: 30px; --pattern-drawer-border-color: rgb(4, 5, 6); --pattern-drawer-description-fg: rgb(7, 8, 9); --pattern-drawer-heading-font-weight: 300' }));
  const d = $('d'), done = openDialog(d);
  await settled();
  try {
    const st = getComputedStyle(d);
    near($('b').getBoundingClientRect().top - $('s').getBoundingClientRect().bottom, 30, 'gap');
    eq([st.backgroundColor, st.borderLeftColor, getComputedStyle($('s')).color, getComputedStyle($('h')).fontWeight], ['rgb(1, 2, 3)', 'rgb(4, 5, 6)', 'rgb(7, 8, 9)', '300'], 'set properties');
  } finally { d.close(); await within(done); }
});

await test('pattern drawer: openDialog opens it modal, a trusted click on its value button resolves it and closes, Escape resolves "", and focus goes back to the opener', async () => {
  await mount(markup(14));
  const d = $('d'), opener = $('opener');
  opener.focus();
  const done = openDialog(d);
  await settled();
  eq([d.open, d.matches(':modal'), d.contains(document.activeElement)], [true, true, true], 'open, modal, focus inside');
  await drive([{ click: mid($('ok')) }]);
  eq(await within(done), 'ok', 'the click resolves its value');
  eq([d.open, document.activeElement === opener], [false, true], 'closed, focus back');
  const again = openDialog(d);
  await settled();
  await task();
  eq(d.open, true, 'opens again');
  await press('Escape');
  eq(await within(again), '', 'Escape resolves ""');
  eq(d.open, false, 'closed');
});

await test('pattern drawer: a click on the backdrop beside it closes it as Escape does (\'\', focus back on the opener); a press inside released outside does not', async () => {
  await mount(markup(14, { body: '<p id="b">Narrow it.</p>' }));
  const d = $('d'), opener = document.querySelector('button');
  opener.focus();
  const p = openDialog(d);
  await settled();
  eq(d.matches(':modal'), true, 'open, modal');
  const b = d.getBoundingClientRect(), out = [Math.round(b.left / 2), Math.round(b.top + b.height / 2)], inn = [Math.round(b.left + b.width / 2), Math.round($('b').getBoundingClientRect().top + 2)];
  await drive([{ down: inn }, { move: out }, { up: out }]);
  await task();
  eq(d.open, true, 'pressed inside, released beside it: open');
  await drive([{ down: out }, { up: out }]);
  eq([await within(p), d.open, document.activeElement === opener], ['', false, true], 'a click beside it: closed, \'\', focus on the opener');
});
