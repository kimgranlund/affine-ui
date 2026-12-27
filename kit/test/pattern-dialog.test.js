// Tests of the dialog pattern (kit/patterns/dialog) and openDialog (kit/core/dialog.js). Lane L2, dialog-recipe, of docs/loops/layers/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { openDialog } from '../core/dialog.js';
import { lockPage } from '../core/page-lock.js';
import '../components/hover-card/hover-card.define.js';
import { settled } from '../core/signals.js';
import { stage, eq, test, mount, soon, drive, mid, listOf, press, selectKit, until, task, color, near, token } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/dialog/dialog.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('dialog.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, body = '<p id="b">The file and its history go.</p>') => `<div class="scope" style="font-size:${f}px"><button id="opener">Open</button>`
  + `<dialog class="dialog" id="d" aria-labelledby="h"><div data-part="head"><h2 data-part="heading" id="h">Delete the file?</h2><p data-part="description" id="s">It cannot be undone.</p></div>${body}`
  + '<form method="dialog" data-part="actions"><ui-button type="submit" value="cancel" id="no">Cancel</ui-button><ui-button type="submit" variant="primary" value="ok" id="ok">Delete</ui-button></form></dialog></div>';
const $ = (id) => document.getElementById(id);
/** Whether a promise has settled after a task, and to what. */
/** A promise's value, or a throw after 2 s: a broken helper fails its test instead of hanging the suite. */
const within = (p, what = 'openDialog') => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what} did not settle in 2 s`)), 2000))]);
const state = async (p) => { let out = 'pending'; p.then((v) => { out = ['resolved', v]; }, (e) => { out = ['rejected', e?.name ?? String(e)]; }); await task(); await task(); return out; };

for (const f of [10, 14, 22]) {
  await test(`pattern dialog at ${f}px: padding --levels-dialog-padding from the outer edge, radius --radius-dialog, children --levels-surface-padding apart, the description under the heading, actions --control-row-gap apart, heading --type-title / --type-line-title / 600`, async () => {
    await mount(markup(f));
    const d = $('d'), scope = d.parentElement;
    const done = openDialog(d);
    await settled();
    try {
      const r = (id) => $(id).getBoundingClientRect(), box = d.getBoundingClientRect(), st = getComputedStyle(d), hs = getComputedStyle($('h'));
      near(r('h').left - box.left, token(scope, '--levels-dialog-padding'), 'heading from the left outer edge');
      near(r('h').top - box.top, token(scope, '--levels-dialog-padding'), 'heading from the top outer edge');
      near(box.bottom - r('ok').bottom, token(scope, '--levels-dialog-padding'), 'actions from the bottom outer edge');
      near(parseFloat(st.borderTopLeftRadius), token(scope, '--radius-dialog'), 'radius');
      near(parseFloat(st.borderTopWidth), token(scope, '--control-border'), 'border width');
      near(r('s').top, r('h').bottom, 'description right under the heading');
      near(r('b').top - r('s').bottom, token(scope, '--levels-surface-padding'), 'heading block to body');
      near(r('ok').top - r('b').bottom, token(scope, '--levels-surface-padding'), 'body to actions');
      near(r('ok').left - r('no').right, token(scope, '--control-row-gap'), 'actions gap');
      near(parseFloat(hs.fontSize), token(scope, '--type-title'), 'heading size');
      near(parseFloat(hs.lineHeight), token(scope, '--type-line-title'), 'heading line height');
      eq(hs.fontWeight, '600', 'heading weight');
      eq([st.backgroundColor, st.borderTopColor, st.color, getComputedStyle($('s')).color], [color('var(--color-over-2)'), color('var(--color-edge)'), color('var(--color-ink)'), color('var(--color-muted)')], 'over-2, edge, ink, muted');
    } finally { d.close(); await within(done); }
  });
}

await test('pattern dialog: a modal stays --page-margin inside each edge of the viewport, and scrolls what does not fit', async () => {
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

await test('pattern dialog, the alert dialog: autofocus on the safe action puts focus there on open, even when the destructive one comes first; Escape resolves ""', async () => {
  // The destructive action is first, so without autofocus showModal would focus it: the test fails if the pattern's autofocus does not take.
  await mount('<div class="scope" style="font-size:14px"><button id="opener">Open</button><dialog class="dialog" role="alertdialog" id="d" aria-labelledby="h" aria-describedby="s"><div data-part="head"><h2 data-part="heading" id="h">Delete the file?</h2><p data-part="description" id="s">It cannot be undone.</p></div>'
    + '<form method="dialog" data-part="actions"><ui-button type="submit" variant="primary" value="ok" id="ok">Delete</ui-button><ui-button type="submit" value="cancel" id="no" autofocus>Cancel</ui-button></form></dialog></div>');
  const d = $('d');
  $('opener').focus();
  eq(document.activeElement.id, 'opener', 'first: focus on the opener');
  const done = openDialog(d);
  await settled();
  eq([d.matches(':modal'), d.getAttribute('role'), document.activeElement.id], [true, 'alertdialog', 'no'], 'a modal alertdialog, focus on Cancel, not on Delete');
  await press('Escape');
  eq(await state(done), ['resolved', ''], 'Escape closes it with no answer, as any modal pattern dialog');
});

await test('pattern dialog, the alert dialog of the manifest\'s own example: the safe action (Cancel) has the focus on open, the destructive one (Delete) does not', async () => {
  // The manifest's markup itself is mounted (read from the .ts source the server serves), so moving autofocus there turns this red. Its `open` is dropped: openDialog opens it.
  const src = await (await fetch(new URL('../patterns/dialog/dialog.manifest.ts', import.meta.url))).text();
  const found = /title: "Alert dialog", markup: ("(?:[^"\\]|\\.)*")/.exec(src);
  eq(Boolean(found), true, 'the alert dialog example is in the manifest');
  const markup = JSON.parse(found[1]).replace('role="alertdialog" open ', 'role="alertdialog" ');
  eq(markup.includes(' open'), false, 'first: the example is closed for the test');
  await mount(`<div class="scope" style="font-size:14px"><button id="opener">Open</button>${markup}</div>`);
  const d = stage.querySelector('dialog'), by = (v) => d.querySelector(`ui-button[value="${v}"]`);
  const done = openDialog(d);
  await settled();
  eq([d.matches(':modal'), d.getAttribute('role'), document.activeElement === by('cancel'), document.activeElement === by('ok')], [true, 'alertdialog', true, false], 'a modal alertdialog with focus on Cancel, not on Delete');
  await press('Escape');
  eq(await state(done), ['resolved', ''], 'Escape closes it with no answer');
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

await test('openDialog: { modal: false } opens with show(); a div rejects with TypeError, a modal dialog out of the document with InvalidStateError', async () => {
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

await test('openDialog: a close followed by openDialog in one task resolves the first call with its value and leaves the second pending; a page close listener that reopens does not change the first', async () => {
  await mount(markup(14));
  const d = $('d'), p1 = openDialog(d);
  await settled();
  d.close('first');
  const p2 = openDialog(d);
  eq(await within(p1), 'first', 'the first call'); // the close event is a task of its own
  eq([await state(p2), d.open, d.matches(':modal')], ['pending', true, true], 'second pending, open');
  d.close('second');
  eq(await within(p2), 'second', 'the second gets the next close');
  let again;
  d.addEventListener('close', () => { again ??= openDialog(d); }, { once: true });
  const p3 = openDialog(d);
  await settled();
  d.close('one');
  eq(await within(p3), 'one', 'a reopening listener');
  eq([await state(again), d.open], ['pending', true], 'its call pending, open');
  d.close('two');
  eq(await within(again), 'two', 'and its call gets the next');
});

await test('openDialog: a dialog of an iframe (another window) opens and resolves', async () => {
  await mount(markup(14));
  const frame = document.createElement('iframe');
  frame.srcdoc = '<!doctype html><dialog id="x"></dialog>';
  await new Promise((r) => { frame.addEventListener('load', r, { once: true }); $('d').parentElement.append(frame); });
  const x = frame.contentDocument.getElementById('x');
  eq(x instanceof HTMLDialogElement, false, 'not this window\'s class');
  const p = openDialog(x);
  eq([await state(p), x.open], ['pending', true], 'open, pending');
  x.close('f');
  eq(await within(p), 'f', 'resolves');
});

await test('openDialog: a failed open leaves no close listener on the dialog', async () => {
  await mount(markup(14));
  const d = document.createElement('dialog'), log = [];
  const add = d.addEventListener.bind(d), remove = d.removeEventListener.bind(d);
  d.addEventListener = (t, ...r) => { if (t === 'close') log.push('+'); return add(t, ...r); };
  d.removeEventListener = (t, ...r) => { if (t === 'close') log.push('-'); return remove(t, ...r); };
  eq(await state(openDialog(d)), ['rejected', 'InvalidStateError'], 'rejects');
  eq(log.filter((x) => x === '+').length, log.filter((x) => x === '-').length, `close listeners added and removed equally (${log.join('')})`);
});

await test('pattern dialog: hidden on the root is not displayed even when open', async () => {
  await mount(markup(14));
  const d = $('d');
  d.setAttribute('open', ''); d.hidden = true;
  eq(getComputedStyle(d).display, 'none', 'display');
});

await test('pattern dialog: a ui-select inside the open modal shows its list above the dialog and a pick sets its value; Escape with the list open closes the list only, a second closes the dialog', async () => {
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

// The drawer's and the empty's stylesheets, for the tests of the four surfaces below (the card's is linked by kit/test/index.html).
for (const id of ['drawer', 'empty']) {
  if (document.querySelector(`link[href$="/patterns/${id}/${id}.css"]`)) continue;
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`../patterns/${id}/${id}.css`, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${id}.css did not load`)), { once: true });
    document.head.append(link);
  });
}
/** The four surfaces, each holding `k`; the card's attributes in `card`. */
const SURFACES = (k, card = '') => `<ui-card${card}>${k}</ui-card><div class="empty">${k}</div><dialog class="dialog" open>${k}</dialog><dialog class="drawer" open>${k}</dialog>`;
const hostsIn = () => [...stage.querySelectorAll(':scope > .scope > :is(ui-card, div.empty, dialog.dialog, dialog.drawer)')];
const nameOf = (h) => `${h.localName}.${h.className}`;
const q64 = (v) => Math.round(v * 64) / 64;

// D42: a dialog or a popover written inside a card takes no gap: it is placed by itself.
await test('pattern dialog: opened modal from inside a ui-card, after another child, it sits where one opened outside sits', async () => {
  const inner = '<div data-part="head"><h2 data-part="heading">Delete?</h2><p data-part="description">It cannot be undone.</p></div><form method="dialog" data-part="actions"><ui-button type="submit" value="ok">OK</ui-button></form>';
  await mount(`<div class="scope" style="font-size:14px"><ui-card heading="Card"><div data-part="head"><p data-part="description">Text.</p></div><ui-button>Open</ui-button><dialog class="dialog" id="in" aria-label="In">${inner}</dialog><ui-hover-card id="hc">Card</ui-hover-card></ui-card><dialog class="dialog" id="out" aria-label="Out">${inner}</dialog><ui-hover-card id="hc2">Card</ui-hover-card></div>`);
  const place = (id) => { $(id).showModal(); const r = $(id).getBoundingClientRect(), m = getComputedStyle($(id)).marginTop; $(id).close(); return [q64(r.top), q64(r.left), m]; };
  eq(place('in'), place('out'), 'the same place and margin inside a card as outside one');
  eq(getComputedStyle($('hc')).marginTop, getComputedStyle($('hc2')).marginTop, 'a popover inside a card takes no gap: its margin is its own');
});

// D51 (L-035): each of the four surfaces is a column with one gap. The heading and its description sit in the head part, with none between them.
// Every pair of drawn children is one gap apart, also bare text and the children of a display: contents wrapper, which a sibling margin could not reach;
// a hidden child leaves no doubled gap. Bare text and the wrapper's children are read against the same surface with each written as an element. The surface
// zeroes its direct children's block margins only: CSS cannot see the wrapper, so its children here have none of their own (a p there keeps the browser's).
for (const f of [10, 14, 22]) {
  await test(`the card, dialog, drawer and empty patterns at ${f}px: every drawn child one gap from the next, bare text and a display: contents wrapper's children included; none between the heading and its description in the head`, async () => {
    const head = (h = '<h2 data-part="heading" class="h">Head</h2>') => `<div data-part="head" class="hd">${h}<p data-part="description" class="d">Desc</p></div>`;
    const tail = '<p hidden>gone</p><div data-part="actions" class="a"><ui-button>OK</ui-button></div>';
    const written = `${head()}<p class="b">Body</p><div class="t">Bare text</div><div class="c1">One</div><span class="c2">Two</span>${tail}`;
    const loose = `${head()}<p class="b">Body</p>Bare text<div style="display:contents"><div class="c1">One</div><span class="c2">Two</span></div>${tail}`;
    const created = `${head('')}<p class="b">Body</p>Bare text<div style="display:contents"><div class="c1">One</div><span class="c2">Two</span></div>${tail}`;
    const parts = ['.hd', '.b', '.c1', '.c2', '.a'];
    const read = (h) => { const top = h.getBoundingClientRect().top; return [nameOf(h), q64(h.getBoundingClientRect().height), ...parts.map((s) => q64(h.querySelector(s).getBoundingClientRect().top - top))]; };
    await mount(`<div class="scope" style="font-size:${f}px">${SURFACES(written)}</div>`);
    const gap = token(stage.firstElementChild, '--levels-surface-padding'), got = [], want = [];
    const ref = hostsIn().map((h) => {
      const r = (s) => h.querySelector(s).getBoundingClientRect(), order = ['.hd', '.b', '.t', '.c1', '.c2', '.a'];
      order.slice(1).forEach((s, i) => { got.push(`${nameOf(h)} ${order[i]} to ${s}: ${q64(r(s).top - r(order[i]).bottom)}`); want.push(`${nameOf(h)} ${order[i]} to ${s}: ${q64(gap)}`); });
      got.push(`${nameOf(h)} heading to description: ${q64(r('.d').top - r('.h').bottom)}`); want.push(`${nameOf(h)} heading to description: 0`);
      return read(h);
    });
    eq(got, want, `every drawn child one gap (${gap}px) from the next, written as elements; the description right under the heading`);
    await mount(`<div class="scope" style="font-size:${f}px">${SURFACES(loose)}</div>`);
    eq(hostsIn().map(read), ref, 'bare text and a display: contents wrapper\'s children sit where the same written as elements sit');
    await mount(`<div class="scope" style="font-size:${f}px"><ui-card heading="Head">${created}</ui-card></div>`);
    const card = hostsIn()[0], h = card.querySelector('[data-part="head"] > [data-part="heading"]');
    eq([h?.localName, h?.hasAttribute('data-created'), card.firstElementChild === card.querySelector('.hd'), h === card.querySelector('.hd').firstElementChild], ['strong', true, true, true], 'the card creates its heading first in the author\'s head');
    near(card.querySelector('.d').getBoundingClientRect().top, h.getBoundingClientRect().bottom, 'the created heading: the description right under it');
    near(card.querySelector('.b').getBoundingClientRect().top - card.querySelector('.hd').getBoundingClientRect().bottom, gap, 'the created heading: head to body one gap');
  });
}

// A head that draws nothing (its heading hidden and no description, or a card whose heading is cleared) takes no gap: the next child sits where it sits with no head.
await test('the card, dialog, drawer and empty patterns: a head that draws nothing leaves no doubled gap; a card with a heading creates its head and hides it when the heading is cleared', async () => {
  const rest = '<p class="b">Body</p><div data-part="actions" class="a"><ui-button>OK</ui-button></div>';
  const read = () => hostsIn().map((h) => { const top = h.getBoundingClientRect().top; return [nameOf(h), q64(h.getBoundingClientRect().height), q64(h.querySelector('.b').getBoundingClientRect().top - top), q64(h.querySelector('.a').getBoundingClientRect().top - top)]; });
  await mount(`<div class="scope" style="font-size:14px">${SURFACES(rest)}</div>`);
  const plain = read();
  await mount(`<div class="scope" style="font-size:14px">${SURFACES(`<div data-part="head"><h2 data-part="heading" hidden>Head</h2></div>${rest}`)}</div>`);
  eq(read(), plain, 'a head whose only child is a hidden heading: no gap of its own');
  await mount(`<div class="scope" style="font-size:14px"><ui-card heading="Head">${rest}</ui-card></div>`);
  const card = hostsIn()[0], made = card.firstElementChild;
  eq([made.getAttribute('data-part'), made.hasAttribute('data-created'), made.firstElementChild?.getAttribute('data-part'), made.firstElementChild?.textContent], ['head', true, 'heading', 'Head'], 'the card creates a head, first, holding its heading');
  card.heading = '';
  await card.settled;
  eq([made.isConnected, getComputedStyle(made).display, getComputedStyle(made.firstElementChild).display], [true, 'none', 'none'], 'a cleared heading hides the created head and its heading');
  const top = card.getBoundingClientRect().top;
  eq([q64(card.getBoundingClientRect().height), q64(card.querySelector('.b').getBoundingClientRect().top - top), q64(card.querySelector('.a').getBoundingClientRect().top - top)], plain[0].slice(1), 'and the card is laid out as one with no head');
});

// L-012, on the wrapper: what is not drawn in the column (style, template, script, link, meta, datalist, hidden, the live region) and what places itself
// (a popover, a dialog) neither takes nor gives the gap, at the start, inside the head, between the head and the body, and at the end.
await test('the card, dialog, drawer and empty patterns: an element not drawn in the column (style, template, script, link, meta, hidden, the live region, a popover, a dialog) neither takes nor gives the gap', async () => {
  const undrawn = '<style>.l012-none { color: inherit }</style><template><p>t</p></template><script type="application/json">{}</script><link rel="x-none" href="#"><meta itemprop="x" content="y"><datalist><option value="x"></option></datalist><div hidden>h</div><div data-kit-live="polite">live</div><div popover>pop</div><dialog>d</dialog>';
  const kids = (u) => `${u}<div data-part="head">${u}<h2 data-part="heading">Head</h2>${u}<p data-part="description">Desc</p>${u}</div>${u}<p>Body</p>${u}<div data-part="actions"><ui-button>OK</ui-button></div>${u}`;
  const read = () => hostsIn().map((h) => {
    const top = h.getBoundingClientRect().top;
    const drawn = [...h.querySelectorAll(':scope > :is([data-part], p), :scope > [data-part="head"] > [data-part]')];
    return [nameOf(h), q64(h.getBoundingClientRect().height), ...drawn.map((c) => q64(c.getBoundingClientRect().top - top))];
  });
  await mount(`<div class="scope" style="font-size:14px">${SURFACES(kids(''))}</div>`);
  const plain = read();
  await mount(`<div class="scope" style="font-size:14px">${SURFACES(kids(undrawn))}</div>`);
  eq(read(), plain, 'each drawn child at the same offset, each surface as tall, with undrawn elements at the start, in the head, around the body and at the end');
});

// L-014, on the wrapper: a hidden head, heading or actions row is not drawn in any of the four surfaces, though each sets its display.
await test('the card, dialog, drawer and empty patterns: a hidden head, heading or actions row is not displayed', async () => {
  const k = '<div data-part="head" hidden><h2 data-part="heading">Head</h2></div><div data-part="head"><h2 data-part="heading" hidden>Head</h2><p data-part="description">D</p></div><p>Body</p><div data-part="actions" hidden><ui-button>OK</ui-button></div>';
  await mount(`<div class="scope" style="font-size:14px">${SURFACES(k)}</div>`);
  eq(hostsIn().flatMap((h) => [...h.querySelectorAll('[hidden]')].map((e) => `${nameOf(h)} ${e.dataset.part}: ${getComputedStyle(e).display}`)),
    hostsIn().flatMap((h) => [`${nameOf(h)} head: none`, `${nameOf(h)} heading: none`, `${nameOf(h)} actions: none`]), 'each hidden part is display: none');
});

await test('openDialog: a click on the backdrop closes a modal dialog as Escape does (a cancel first, the promise resolves to \'\', focus back on the opener); a drag that starts or ends inside, a click on its padding, a cancelled cancel and a non-modal dialog do not close', async () => {
  await mount(markup(14));
  const d = $('d'), opener = $('opener');
  const outside = () => { const b = d.getBoundingClientRect(); return [Math.round(b.left / 2), Math.round(b.top / 2)]; };
  const inside = () => { const b = $('s').getBoundingClientRect(); return [Math.round(b.left + 4), Math.round(b.top + b.height / 2)]; };
  const padding = () => { const b = d.getBoundingClientRect(); return [Math.round(b.left + 3), Math.round(b.top + 3)]; };
  const open = async () => { opener.focus(); const p = openDialog(d); await settled(); eq(d.matches(':modal'), true, 'open, modal'); return { p }; };
  let cancels = 0;
  d.addEventListener('cancel', () => { cancels++; });
  let { p } = await open();
  await drive([{ down: inside() }, { move: outside() }, { up: outside() }]);
  await task();
  eq(d.open, true, 'pressed inside, released on the backdrop: open');
  await drive([{ down: outside() }, { move: inside() }, { up: inside() }]);
  await task();
  eq(d.open, true, 'pressed on the backdrop, released inside: open');
  await drive([{ down: padding() }, { up: padding() }]);
  await task();
  eq(d.open, true, 'a click on its own padding, inside the box: open');
  const keep = (e) => e.preventDefault();
  d.addEventListener('cancel', keep);
  await drive([{ down: outside() }, { up: outside() }]);
  await task();
  eq([d.open, cancels], [true, 1], 'a cancel listener that prevents it: a cancel, and still open');
  d.removeEventListener('cancel', keep);
  await drive([{ down: outside() }, { up: outside() }]);
  eq([await within(p), d.open, cancels, document.activeElement === opener], ['', false, 2, true], 'a click on the backdrop: a cancel, closed, \'\' as on Escape, focus on the opener');
  p = openDialog(d, { modal: false });
  await settled();
  await drive([{ down: [2, 2] }, { up: [2, 2] }]);
  await task();
  eq([d.open, d.matches(':modal')], [true, false], 'not modal: a click outside it leaves it open');
  d.close();
  await within(p);
});

await test('openDialog: after a mouse click opens it, the first control shows no focus ring in any engine; after Enter or Space on the opener, it does', async () => {
  await mount(markup(14));
  const d = $('d'), opener = $('opener'), first = $('no');
  let p = null;
  opener.addEventListener('click', () => { p = openDialog(d); });
  for (const how of ['click', 'Enter', 'Space']) {
    if (how === 'click') await drive([{ click: mid(opener) }]);
    else { opener.focus(); await press(how); }
    await settled();
    await task();
    const ring = getComputedStyle(first).outlineStyle !== 'none' && first.matches(':focus-visible');
    eq([d.open, document.activeElement === first, ring], [true, true, how !== 'click'], `${how}: open, focus on the first control, ${how === 'click' ? 'no ring' : 'its ring'}`);
    d.close();
    await within(p);
  }
});

await test('openDialog: with a ui-select list open inside, the first click on the backdrop closes the list only, as the first Escape does; the next closes the dialog', async () => {
  await mount(markup(14, `${selectKit('sel', 'Size', [['s', 'Small'], ['l', 'Large']])}`));
  const d = $('d'), sel = $('sel');
  $('opener').focus();
  const p = openDialog(d);
  await settled();
  sel.open = true;
  await settled();
  eq([d.open, listOf(sel).matches(':popover-open')], [true, true], 'the dialog and the list open');
  const b = d.getBoundingClientRect(), out = [Math.round(b.left / 2), Math.round(b.top / 2)];
  await drive([{ down: out }, { up: out }]);
  await task();
  await settled();
  eq([d.open, listOf(sel).matches(':popover-open')], [true, false], 'the first click: the list closed, the dialog open');
  await drive([{ down: out }, { up: out }]);
  eq([await within(p), d.open], ['', false], 'the next click: the dialog closed');
});

await test('openDialog: a click that opens a dialog whose first control is a required, empty ui-input leaves the text focused and untouched: no blur, no user-invalid, no change', async () => {
  await mount(markup(14, '<ui-input id="name" name="name" aria-label="Name" required></ui-input>'));
  const d = $('d'), opener = $('opener'), input = $('name');
  d.querySelector('[data-part="head"]').setAttribute('hidden', '');
  input.setAttribute('autofocus', '');
  const log = [];
  for (const type of ['blur', 'focusout', 'change']) input.addEventListener(type, () => log.push(type), true);
  let p = null;
  opener.addEventListener('click', () => { p = openDialog(d); });
  await drive([{ click: mid(opener) }]);
  await settled();
  await task();
  const text = input.querySelector('[data-part="text"]');
  eq([d.open, document.activeElement === text, log, input.matches(':state(user-invalid)')], [true, true, [], false], 'open, the text focused, no blur, no change, not user-invalid');
  d.close();
  await within(p);
});

// The page behind an open modal does not scroll (Kim, 2026-12-27: close the gaps to Radix; core/page-lock.js). Each kind of page is a document of its own, in a frame, since html and body are what is locked.
// The suite's engines draw bars over the page; a bar that takes room is drawn by ::-webkit-scrollbar, which WebKit gives its width (Chromium is started with every bar hidden, Firefox has no such bar).
const TALL = '<div style="height:3000px">x</div>', PAGES = {
  plain: ['', TALL],
  'html and body 100% tall, the body with an overflow': ['html,body{height:100%} body{overflow-x:hidden}', TALL],
  'an overflow on html and body': ['html,body{height:100%;overflow-x:hidden}', TALL],
  'the root scrolls, by a rule of its own': ['html{overflow-y:scroll} html,body{height:100%}', TALL],
  'the body scrolls by itself': ['html{overflow:hidden} html,body{height:100%} body{overflow:auto}', TALL],
  'a box of the page scrolls': ['html,body{height:100%;overflow:hidden} #box{height:100%;overflow:auto}', TALL],
  'too short to scroll': ['', '<p>s</p>'],
};
// These four pass in every engine without the lock too (measured 2026-12-27): a wheel on the backdrop reaches no body and no box that scrolls by itself (with an overflow on both, the
// body is what scrolls), and a page too short has nowhere to go. They show that the lock does no harm to such a page, not that it holds it.
const NO_HARM = new Set(['an overflow on html and body', 'the body scrolls by itself', 'a box of the page scrolls', 'too short to scroll']);
const framed = async (css, body, dialogs = '<dialog class="dialog" id="d" aria-label="D" style="width:200px"><button>ok</button></dialog>') => {
  const links = ['dialog', 'drawer'].map((k) => `<link rel="stylesheet" href="${new URL(`../patterns/${k}/${k}.css`, import.meta.url).href}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { title: 'A page', style: 'position:fixed;top:0;left:0;width:600px;height:400px;border:0;z-index:9;background:white' });
  const loaded = new Promise((r) => { f.addEventListener('load', r, { once: true }); });
  f.srcdoc = `<!doctype html>${links}<style>body{margin:0}${css}</style><div id="box">${body}<i id="fixed" style="position:fixed;right:0;top:0;width:20px;height:20px"></i><div id="flow"></div></div>${dialogs}`;
  document.body.append(f); await loaded; await soon();
  const doc = f.contentDocument, by = (id) => doc.getElementById(id), root = doc.documentElement;
  return { f, doc, by, root, scroll: () => { f.contentWindow.scrollTo(0, 300); doc.body.scrollTop = 300; by('box').scrollTop = 300; },
    at: () => [Math.round(f.contentWindow.scrollY + by('box').scrollTop + (doc.scrollingElement === doc.body ? 0 : doc.body.scrollTop)), by('flow').getBoundingClientRect().right, by('fixed').getBoundingClientRect().right],
    styles: () => [root.getAttribute('style'), doc.body.getAttribute('style')], shut: (el) => el.ownerDocument.defaultView.getComputedStyle(el).overflowY === 'hidden' };
};
for (const [what, [css, body]] of Object.entries(PAGES)) for (const bar of [false, true]) await test(`openDialog, a page: ${what}${bar ? ', a scrollbar that takes room' : ''}: ${NO_HARM.has(what) ? 'the lock does it no harm (it holds without one too): ' : ''}behind the modal it keeps its place and does not move sideways, at the open, after a wheel on the backdrop and at the close, and it is given back as it was`, async () => {
  const p = await framed(css + (bar ? '::-webkit-scrollbar{width:15px;background:silver}' : ''), body);
  try {
    // A fixed element beside such a bar moves by its width: the engine keeps no gutter for it (page-lock.js says so), so its place is not read there.
    p.scroll(); await soon(); const read = () => p.at().slice(0, bar ? 2 : 3), before = read(); eq(before[0], what === 'too short to scroll' ? 0 : 300, 'scrolled');
    const d = p.by('d'), done = openDialog(d); await soon();
    eq([d.matches(':modal'), read()], [true, before], 'at the open');
    await drive([{ move: [40, 40] }, { wheel: [0, 200] }]); await until(() => read()[0] !== before[0], 300);
    eq(read(), before, 'after a wheel on the backdrop');
    d.close(); await within(done); await soon();
    eq([read(), p.styles()], [before, [null, null]], 'at the close');
    // Again and again: WebKit counts a wheel soon after the last as the same gesture, still the backdrop's.
    if (before[0]) { for (let n = 0; n < 12 && read()[0] <= before[0]; n++) { await drive([{ move: [40 + n, 40] }, { wheel: [0, 100] }]); await until(() => read()[0] > before[0], 150); } eq(read()[0] > before[0], true, 'closed, the wheel scrolls it'); }
  } finally { p.f.remove(); }
});
await test('openDialog: the lock holds against an unlayered page rule and an inline overflow of the page\'s own, through nested modals closed in either order, and ends when the last leaves the document; a style the page wrote meanwhile stays', async () => {
  const p = await framed('html{overflow-y:scroll}', TALL, '<dialog class="dialog" id="a" aria-label="A">A</dialog><dialog class="drawer" id="b" aria-label="B">B</dialog>'), { by, root } = p;
  try {
    root.setAttribute('style', 'overflow:  auto ; color: red'); const was = p.styles(), a = by('a'), b = by('b'); p.scroll();
    const now = () => [p.shut(root), p.at()[0]], free = () => [...now(), p.styles()];
    for (const [first, last, order] of [[a, b, 'the lower first'], [b, a, 'the upper first']]) {
      openDialog(a); openDialog(b); eq(now(), [true, 300], `${order}: both open`);
      first.close(); await soon(); eq(now(), [true, 300], `${order}: one closed`);
      last.close(); await soon(); eq(free(), [false, 300, was], `${order}: both closed, the inline style to the letter`);
    }
    openDialog(a); eq(now(), [true, 300], 'open'); a.remove(); await soon(); eq(free(), [false, 300, was], 'removed while open'); p.doc.body.append(a); a.close(); await soon();
    openDialog(a); a.close(); openDialog(a); await soon(); eq(now(), [true, 300], 'closed and opened again in one task'); root.style.color = 'blue'; a.close(); await soon();
    eq([...now(), root.style.overflow, root.style.color], [false, 300, 'auto', 'blue'], 'the page\'s own overflow back, and what it wrote meanwhile');
    root.removeAttribute('style'); openDialog(b, { modal: false }); await soon(); eq(p.shut(root), false, 'not modal: no lock'); b.close(); await soon();
    b.showModal(); await soon(); eq(p.shut(root), false, 'the page\'s own showModal(): no lock by itself'); lockPage(b); eq(p.shut(root), true, 'lockPage() after it'); b.close(); await soon(); eq(free(), [false, 300, [null, null]], 'and its end');
  } finally { p.f.remove(); }
});
for (const kind of ['dialog', 'drawer']) await test(`pattern ${kind}: shown not modal, a wheel over its box scrolls the page`, async () => {
  const p = await framed('', TALL, `<dialog class="${kind}" id="d" aria-label="D" style="width:200px;height:200px">Beside the page</dialog>`);
  try {
    const d = p.by('d'); openDialog(d, { modal: false }); d.style.cssText += 'position:fixed;inset:100px auto auto 100px;margin:0'; p.scroll(); await soon();
    eq([d.open, d.matches(':modal'), p.at()[0], p.doc.elementFromPoint(200, 200) === d], [true, false, 300, true], 'open, not modal, over the page');
    for (let n = 0; n < 8 && p.at()[0] <= 300; n++) { await drive([{ move: [200 + n, 200] }, { wheel: [0, 100] }]); await until(() => p.at()[0] > 300, 200); }
    eq(p.at()[0] > 300, true, 'the page scrolled'); d.close(); await soon();
  } finally { p.f.remove(); }
});
for (const kind of ['dialog', 'drawer']) await test(`pattern ${kind}: its own content scrolls while the page behind it is locked, and the box and its backdrop contain a scroll`, async () => {
  await mount(`<div class="scope"><dialog class="${kind}" id="d" aria-label="Long"><div id="in" tabindex="0" style="height:120px;overflow:auto"><div style="height:900px">Long</div></div></dialog></div>`);
  const d = $('d'), done = openDialog(d); await settled();
  try {
    $('in').focus(); for (let n = 0; n < 5 && !$('in').scrollTop; n++) { await press('End'); await until(() => $('in').scrollTop > 0, 400); } eq($('in').scrollTop > 0, true, 'scrolled');
    eq([undefined, '::backdrop'].map((x) => { const s = getComputedStyle(d, x); return [s.overscrollBehaviorY, s.overflowY]; }), [['contain', 'auto'], ['contain', 'hidden']], 'the box, the backdrop');
  } finally { d.close(); await within(done); }
});
