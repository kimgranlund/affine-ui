// Tests of the dialog pattern (kit/patterns/dialog) and openDialog (kit/core/dialog.js). Lane L2, dialog-recipe, of docs/loops/layers/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { openDialog } from '../core/dialog.js';
import '../components/hover-card/hover-card.define.js';
import { settled } from '../core/signals.js';
import { stage, eq, test, mount, drive, mid, listOf, press, selectKit, until, task, color } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/dialog/dialog.css', import.meta.url).href });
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
  await test(`pattern dialog at ${f}px: padding --dialog-padding from the outer edge, radius --dialog-radius, children --surface-padding apart, the description under the heading, actions --row-gap apart, heading --text-title / --line-title / 600`, async () => {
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
  await mount('<div class="scope" style="font-size:14px"><button id="opener">Open</button><dialog class="dialog" role="alertdialog" id="d" aria-labelledby="h" aria-describedby="s"><h2 data-part="heading" id="h">Delete the file?</h2><p data-part="description" id="s">It cannot be undone.</p>'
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

// D42: a card spaces its children by a margin (important, as a gap was immune), so a dialog or a popover written inside one must take none: it is placed by itself.
await test('pattern dialog: opened modal from inside a ui-card, after another child, it sits where one opened outside sits', async () => {
  const inner = '<h2 data-part="heading">Delete?</h2><p data-part="description">It cannot be undone.</p><form method="dialog" data-part="actions"><ui-button type="submit" value="ok">OK</ui-button></form>';
  await mount(`<div class="scope" style="font-size:14px"><ui-card heading="Card"><p data-part="description">Text.</p><ui-button>Open</ui-button><dialog class="dialog" id="in" aria-label="In">${inner}</dialog><ui-hover-card id="hc">Card</ui-hover-card></ui-card><dialog class="dialog" id="out" aria-label="Out">${inner}</dialog><ui-hover-card id="hc2">Card</ui-hover-card></div>`);
  const place = (id) => { $(id).showModal(); const r = $(id).getBoundingClientRect(), m = getComputedStyle($(id)).marginTop; $(id).close(); return [Math.round(r.top * 64) / 64, Math.round(r.left * 64) / 64, m]; };
  eq(place('in'), place('out'), 'the same place and margin inside a card as outside one');
  eq(getComputedStyle($('hc')).marginTop, getComputedStyle($('hc2')).marginTop, 'a popover inside a card takes no gap: its margin is its own');
});

// L-012: the four surfaces space their children by a margin on a drawn child after a drawn one. What is not drawn in the column (style, template,
// script, link, meta, a hidden element, the kit's live region) and what places itself (a popover, a dialog) neither takes nor gives that margin,
// at the start, between the heading and the description, or before the actions: each drawn child sits where it sits without them.
await test('the card, dialog, drawer and empty patterns: an element not drawn in the column (style, template, script, link, meta, hidden, the live region, a popover, a dialog) neither takes nor gives the gap', async () => {
  for (const id of ['drawer', 'empty']) {
    if (document.querySelector(`link[href$="/patterns/${id}/${id}.css"]`)) continue;
    await new Promise((resolve, reject) => {
      const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`../patterns/${id}/${id}.css`, import.meta.url).href });
      link.addEventListener('load', resolve, { once: true });
      link.addEventListener('error', () => reject(new Error(`${id}.css did not load`)), { once: true });
      document.head.append(link);
    });
  }
  const undrawn = '<style>.l012-none { color: inherit }</style><template><p>t</p></template><script type="application/json">{}</script><link rel="x-none" href="#"><meta itemprop="x" content="y"><datalist><option value="x"></option></datalist><div hidden>h</div><div data-kit-live="polite">live</div><div popover>pop</div><dialog>d</dialog>';
  const kids = (u) => `${u}<h2 data-part="heading">Head</h2>${u}<p data-part="description">Desc</p>${u}<p>Body</p>${u}<div data-part="actions"><ui-button>OK</ui-button></div>${u}`;
  const hosts = (u) => `<ui-card>${kids(u)}</ui-card><div class="empty">${kids(u)}</div><dialog class="dialog" open>${kids(u)}</dialog><dialog class="drawer" open>${kids(u)}</dialog>`;
  const read = () => [...stage.querySelectorAll('ui-card, div.empty, dialog.dialog, dialog.drawer')].map((h) => {
    const top = h.getBoundingClientRect().top;
    const drawn = [...h.children].filter((c) => c.matches('[data-part], p'));
    return [h.localName + '.' + h.className, Math.round(h.getBoundingClientRect().height * 64) / 64, ...drawn.map((c) => Math.round((c.getBoundingClientRect().top - top) * 64) / 64)];
  });
  await mount(`<div class="scope" style="font-size:14px">${hosts('')}</div>`);
  const plain = read();
  await mount(`<div class="scope" style="font-size:14px">${hosts(undrawn)}</div>`);
  eq(read(), plain, 'each drawn child at the same offset, each surface as tall, with undrawn elements at the start, around the heading and the description, and at the end');
});

// L-014, L-017: a description takes no gap exactly when its nearest drawn sibling before it, skipping undrawn elements, is a drawn heading: an earlier
// heading, drawn or hidden, or another description does not count. A description after a drawn body, or after another description, takes the gap.
await test('the card, dialog, drawer and empty patterns: a description right under its heading takes no gap, also after an earlier heading; one after a body takes it', async () => {
  const H = (a = '') => `<h2 data-part="heading"${a}>Head</h2>`, D = (c = 'd', a = '') => `<p data-part="description" class="${c}"${a}>Desc</p>`, P = '<p class="b">Body</p>';
  const cases = [ // name, children, [[class of a description, 0 or 'gap']]
    ['H P H D', `${H()}${P}${H()}${D()}`, [['d', 0]]],
    ['[H hidden] H D', `${H(' hidden')}${H()}${D()}`, [['d', 0]]],
    ['[H hidden] P H D', `${H(' hidden')}${P}${H()}${D()}`, [['d', 0]]],
    ['H D', `${H()}${D()}`, [['d', 0]]],
    ['H P D', `${H()}${P}${D()}`, [['d', 'gap']]],
    ['H P [H hidden] D', `${H()}${P}${H(' hidden')}${D()}`, [['d', 'gap']]],
    ['D alone', D(), [['d', 0]]],
    ['P D', `${P}${D()}`, [['d', 'gap']]],
    ['H template D', `${H()}<template><p>t</p></template>${D()}`, [['d', 0]]],
    ['H template [popover] D', `${H()}<template><p>t</p></template><div popover>pop</div>${D()}`, [['d', 0]]],
    ['[H hidden] D', `${H(' hidden')}${D()}`, [['d', 0]]],
    ['P [H hidden] D', `${P}${H(' hidden')}${D()}`, [['d', 'gap']]],
    ['H D D2', `${H()}${D()}${D('d2')}`, [['d', 0], ['d2', 'gap']]],
    ['H P D H D2', `${H()}${P}${D()}${H()}${D('d2')}`, [['d', 'gap'], ['d2', 0]]],
    ['H P D H [D2 hidden]', `${H()}${P}${D()}${H()}${D('d2', ' hidden')}`, [['d', 'gap']]],
    ['H datalist D', `${H()}<datalist><option value="x"></option></datalist>${D()}`, [['d', 0]]],
    ['H [popover] D', `${H()}<div popover>pop</div>${D()}`, [['d', 0]]],
    ['H template [popover] datalist D, one description: any run', `${H()}<template><p>t</p></template><div popover>pop</div><datalist></datalist>${D()}`, [['d', 0]]],
    ['H template [popover] datalist D [D2 hidden], one drawn description: any run', `${H()}<template><p>t</p></template><div popover>pop</div><datalist></datalist>${D()}${D('d2', ' hidden')}`, [['d', 0]]],
    ['H template [popover] datalist D P D2, the stated limit', `${H()}<template><p>t</p></template><div popover>pop</div><datalist></datalist>${D()}${P}${D('d2')}`, [['d', 'gap'], ['d2', 'gap']]],
  ];
  const hosts = (k) => `<ui-card>${k}</ui-card><div class="empty">${k}</div><dialog class="dialog" open>${k}</dialog><dialog class="drawer" open>${k}</dialog>`;
  const got = [], want = [];
  for (const [name, kids, targets] of cases) {
    await mount(`<div class="scope" style="font-size:14px">${hosts(kids)}${hosts(`${H()}${P}`)}</div>`);
    const all = [...stage.querySelectorAll(':scope > .scope > :is(ui-card, div.empty, dialog.dialog, dialog.drawer)')];
    all.slice(0, 4).forEach((h, i) => {
      const gap = getComputedStyle(all[i + 4].querySelector('.b')).marginTop; // a body right after a heading: the surface's gap
      for (const [c, expect] of targets) {
        got.push(`${h.localName}.${h.className} ${name}, ${c}: ${getComputedStyle(h.querySelector(`:scope > .${c}`)).marginTop}`);
        want.push(`${h.localName}.${h.className} ${name}, ${c}: ${expect === 0 ? '0px' : gap}`);
      }
    });
  }
  eq(got, want, 'the description\'s margin: none right under the nearest drawn heading, the gap after a drawn body or another description');
  eq(want.some((l) => !/: 0px$/.test(l)), true, 'the gap cases expect a gap that is not 0');
});

// L-022: with two drawn descriptions the any-run selector does not apply, so these hold the selectors that skip one and two undrawn elements. The dialog,
// drawer and empty patterns only: ui-card's contract refuses a second description (the validator's part-twice), and with one the any-run selector covers it.
await test('the dialog, drawer and empty patterns: with two descriptions, one right under its heading across one or two undrawn elements takes no gap', async () => {
  const H = '<h2 data-part="heading">Head</h2>', D = (c) => `<p data-part="description" class="${c}">Desc</p>`, P = '<p class="b">Body</p>', T = '<template><p>t</p></template>', O = '<div popover>pop</div>';
  const cases = [ // name, children, [[class of a description, its margin]]
    ['H template D P D2', `${H}${T}${D('d')}${P}${D('d2')}`, [['d', '0px'], ['d2', '20px']]],
    ['H template [popover] D P D2', `${H}${T}${O}${D('d')}${P}${D('d2')}`, [['d', '0px'], ['d2', '20px']]],
    ['H P D H template D2', `${H}${P}${D('d')}${H}${T}${D('d2')}`, [['d', '20px'], ['d2', '0px']]],
  ];
  const got = [], want = [];
  for (const [name, kids, targets] of cases) {
    await mount(`<div class="scope" style="font-size:14px"><div class="empty">${kids}</div><dialog class="dialog" open>${kids}</dialog><dialog class="drawer" open>${kids}</dialog></div>`);
    for (const h of stage.querySelectorAll(':scope > .scope > :is(div.empty, dialog.dialog, dialog.drawer)')) {
      for (const [c, margin] of targets) {
        got.push(`${h.localName}.${h.className} ${name}, ${c}: ${getComputedStyle(h.querySelector(`:scope > .${c}`)).marginTop}`);
        want.push(`${h.localName}.${h.className} ${name}, ${c}: ${margin}`);
      }
    }
  }
  eq(got, want, 'at 14px: no gap right under the nearest drawn heading across one or two undrawn elements, the 20px gap after a body');
});

// L-014: a hidden heading or actions row is not drawn in any of the four surfaces, though each sets its display.
await test('the card, dialog, drawer and empty patterns: a hidden heading or actions row is not displayed', async () => {
  const k = '<h2 data-part="heading" hidden>Head</h2><p>Body</p><div data-part="actions" hidden><ui-button>OK</ui-button></div>';
  await mount(`<div class="scope" style="font-size:14px"><ui-card>${k}</ui-card><div class="empty">${k}</div><dialog class="dialog" open>${k}</dialog><dialog class="drawer" open>${k}</dialog></div>`);
  eq([...stage.querySelectorAll('[data-part="heading"], [data-part="actions"]')].map((e) => `${e.parentElement.localName}.${e.parentElement.className} ${e.dataset.part}: ${getComputedStyle(e).display}`),
    ['ui-card', 'div.empty', 'dialog.dialog', 'dialog.drawer'].flatMap((s) => [`${s.replace(/^ui-card$/, 'ui-card.')} heading: none`, `${s.replace(/^ui-card$/, 'ui-card.')} actions: none`]), 'each hidden part is display: none');
});
