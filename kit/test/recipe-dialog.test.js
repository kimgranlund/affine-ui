// Tests of the dialog recipe (kit/recipes/dialog) and openDialog (kit/core/dialog.js). Lane L2, dialog-recipe, of docs/loops/layers/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { openDialog } from '../core/dialog.js';
import { settled } from '../core/signals.js';
import { stage, eq, test, mount, drive, mid, listOf, press, selectKit, until, task, color } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../recipes/dialog/dialog.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('dialog.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, body = '<p id="b">The file and its history go.</p>') => `<div class="scope" style="font-size:${f}px"><button id="opener">Open</button>`
  + `<dialog class="dialog" id="d" aria-labelledby="h"><h2 data-part="heading" id="h">Delete the file?</h2><p data-part="description" id="s">It cannot be undone.</p>${body}`
  + '<form method="dialog" data-part="actions"><ui-button type="submit" value="cancel" id="no">Cancel</ui-button><ui-button type="submit" variant="primary" value="ok" id="ok">Delete</ui-button></form></dialog></div>';
const $ = (id) => document.getElementById(id);
/** A token's length in px where `at` is: a probe of it as a width. */
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
/** Whether a promise has settled after a task, and to what. */
/** A promise's value, or a throw after 2 s: a broken helper fails its test instead of hanging the suite. */
const within = (p, what = 'openDialog') => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what} did not settle in 2 s`)), 2000))]);
const state = async (p) => { let out = 'pending'; p.then((v) => { out = ['resolved', v]; }, (e) => { out = ['rejected', e?.name ?? String(e)]; }); await task(); await task(); return out; };

for (const f of [10, 14, 22]) {
  await test(`recipe dialog at ${f}px: padding --dialog-padding from the outer edge, radius --dialog-radius, children --surface-padding apart, the description under the heading, actions --row-gap apart, heading --text-title / --line-title / 600`, async () => {
    await mount(markup(f));
    const d = $('d'), scope = d.parentElement;
    const done = openDialog(d);
    await settled();
    try {
      const r = (id) => $(id).getBoundingClientRect(), box = d.getBoundingClientRect(), st = getComputedStyle(d), hs = getComputedStyle($('h'));
      near(r('h').left - box.left, token(scope, '--dialog-padding'), 'heading from the left outer edge');
      near(r('h').top - box.top, token(scope, '--dialog-padding'), 'heading from the top outer edge');
      near(box.bottom - r('ok').bottom, token(scope, '--dialog-padding'), 'actions from the bottom outer edge');
      near(parseFloat(st.borderTopLeftRadius), token(scope, '--dialog-radius'), 'radius');
      near(parseFloat(st.borderTopWidth), token(scope, '--border'), 'border width');
      near(r('s').top, r('h').bottom, 'description right under the heading');
      near(r('b').top - r('s').bottom, token(scope, '--surface-padding'), 'heading block to body');
      near(r('ok').top - r('b').bottom, token(scope, '--surface-padding'), 'body to actions');
      near(r('ok').left - r('no').right, token(scope, '--row-gap'), 'actions gap');
      near(parseFloat(hs.fontSize), token(scope, '--text-title'), 'heading size');
      near(parseFloat(hs.lineHeight), token(scope, '--line-title'), 'heading line height');
      eq(hs.fontWeight, '600', 'heading weight');
      eq([st.backgroundColor, st.borderTopColor, st.color, getComputedStyle($('s')).color], [color('var(--color-bench)'), color('var(--color-edge)'), color('var(--color-ink)'), color('var(--color-muted)')], 'bench, edge, ink, muted');
    } finally { d.close(); await within(done); }
  });
}

await test('recipe dialog: a modal stays --page-margin inside each edge of the viewport, and scrolls what does not fit', async () => {
  await mount(markup(14, '<div id="b" style="width:5000px;height:5000px"></div>'));
  const d = $('d'), done = openDialog(d);
  await settled();
  try {
    const box = d.getBoundingClientRect(), m = token(d.parentElement, '--page-margin'), view = document.documentElement;
    near(box.width, view.clientWidth - 2 * m, 'width');
    near(box.height, view.clientHeight - 2 * m, 'height');
    eq(getComputedStyle(d).overflow, 'auto', 'overflow');
  } finally { d.close(); await within(done); }
});

await test('openDialog: a trusted click on ui-button value="ok" in the method="dialog" form resolves "ok" and closes the dialog', async () => {
  await mount(markup(14));
  const d = $('d'), done = openDialog(d);
  await settled();
  eq([d.open, d.matches(':modal')], [true, true], 'open and modal');
  await drive([{ click: mid($('ok')) }]);
  eq(await state(done), ['resolved', 'ok'], 'the promise');
  eq(d.open, false, 'closed');
});

await test('openDialog: Escape resolves "", even after an earlier close left a returnValue', async () => {
  await mount(markup(14));
  const d = $('d');
  d.returnValue = 'stale';
  const done = openDialog(d);
  await settled();
  eq(d.returnValue, '', 'returnValue is cleared on open');
  await press('Escape');
  eq(await state(done), ['resolved', ''], 'the promise');
  eq(d.open, false, 'closed');
});

await test('openDialog: focus is inside the dialog while it is open, and back on the opener after close', async () => {
  await mount(markup(14));
  const d = $('d'), opener = $('opener');
  opener.focus();
  const done = openDialog(d);
  await settled();
  eq(d.contains(document.activeElement), true, 'focus inside while open');
  await press('Escape');
  await within(done);
  eq(document.activeElement === opener, true, 'focus on the opener after close');
});

await test('openDialog: focus goes back to the opener also when the browser does not (a dialog shown not modal, focus on body at close)', async () => {
  // The browser puts focus back after a modal dialog, or when focus is inside the dialog at close. Here the dialog is not modal and the focused button is removed first,
  // so focus is on body at close and no engine restores it: only the helper does.
  await mount(markup(14));
  const d = $('d'), opener = $('opener');
  opener.focus();
  const done = openDialog(d, { modal: false });
  await settled();
  $('no').focus();
  $('no').remove();
  await task();
  const before = document.activeElement === document.body || document.activeElement === d ? 'body or dialog' : document.activeElement?.id;
  d.close('x');
  eq(await within(done), 'x', 'resolves to the close() string');
  eq([before, document.activeElement === opener], ['body or dialog', true], 'focus before close, then on the opener');
});

await test('openDialog: a second call while open neither throws nor opens anything, and both resolve at the one close', async () => {
  await mount(markup(14));
  const d = $('d');
  let opens = 0;
  for (const name of ['showModal', 'show']) { const own = d[name]; d[name] = function () { opens++; return own.call(this); }; }
  const first = openDialog(d);
  await settled();
  const second = openDialog(d), third = openDialog(d, { modal: false });
  eq([await state(second), await state(third), opens, d.open, d.matches(':modal')], ['pending', 'pending', 1, true, true], 'pending, one open, still modal');
  await drive([{ click: mid($('ok')) }]);
  eq([await state(first), await state(second), await state(third)], [['resolved', 'ok'], ['resolved', 'ok'], ['resolved', 'ok']], 'all three');
});

await test('openDialog: { modal: false } opens with show(); a div rejects with TypeError, a dialog out of the document with InvalidStateError', async () => {
  await mount(markup(14));
  const d = $('d'), done = openDialog(d, { modal: false });
  await settled();
  eq([d.open, d.matches(':modal')], [true, false], 'open, not modal');
  d.close('n');
  eq(await within(done), 'n', 'resolves');
  eq(await state(openDialog(document.createElement('div'))), ['rejected', 'TypeError'], 'a div');
  eq(await state(openDialog(/** @type {any} */ (null))), ['rejected', 'TypeError'], 'null');
  const fake = { open: false, returnValue: '', ownerDocument: document, showModal() { this.open = true; }, show() { this.open = true; }, addEventListener() {}, removeEventListener() {}, contains: () => false };
  eq(await state(openDialog(/** @type {any} */ (fake))), ['rejected', 'TypeError'], 'an object shaped like a dialog');
  eq(await state(openDialog(document.createElement('dialog'))), ['rejected', 'InvalidStateError'], 'a dialog out of the document');
});

await test('recipe dialog: a ui-select inside the open modal shows its list above the dialog and a pick sets its value; Escape with the list open closes the list only, a second closes the dialog', async () => {
  await mount(markup(14, selectKit('pick', 'Plan', [['a', 'Alpha'], ['b', 'Beta'], ['c', 'Gamma']])));
  const d = $('d'), box = $('pick'), done = openDialog(d);
  await settled();
  await drive([{ click: mid(box) }]);
  await until(() => listOf(box).matches(':popover-open'));
  const beta = listOf(box).querySelector('[value="b"]');
  const hit = document.elementFromPoint(...mid(beta));
  eq(hit?.closest('ui-option') === beta, true, `elementFromPoint at Beta hits it (hit ${hit?.localName})`);
  await drive([{ click: mid(beta) }]);
  await settled();
  eq([box.value, d.open], ['b', true], 'picked, dialog still open');
  // Escape order: the list is open and focus is on the box.
  await drive([{ click: mid(box) }]);
  await until(() => listOf(box).matches(':popover-open'));
  eq(document.activeElement === box, true, 'focus on the box');
  await press('Escape');
  await task();
  eq([listOf(box).matches(':popover-open'), d.open, await state(done)], [false, true, 'pending'], 'first Escape: the list closes, the dialog stays');
  await press('Escape');
  eq([d.open, await state(done)], [false, ['resolved', '']], 'second Escape: the dialog closes');
});

await test('openDialog: a dialog removed while open fires no close, and resolves once it is put back and closed', async () => {
  await mount(markup(14));
  const d = $('d'), parent = d.parentElement, done = openDialog(d);
  await settled();
  d.remove();
  await task(); await task();
  const after = [await state(done), d.open];
  parent.append(d);
  const heard = new Promise((r) => d.addEventListener('close', r, { once: true }));
  d.close('back');
  await within(heard, 'close'); // the close event is a task of its own, which Chromium may run after two timers
  eq([after, await state(done)], [['pending', true], ['resolved', 'back']], 'pending and still open while out; resolves after close');
});

stage.replaceChildren();
