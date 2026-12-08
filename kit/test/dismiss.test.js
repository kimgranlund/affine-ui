// Tests of dismissable (kit/core/dismiss.js). Lane L6, core-dismiss, of docs/loops/parity/plan.md.
import { dismissable } from '../core/dismiss.js';
import { openDialog } from '../core/dialog.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, drive, mid, press, task } from './harness.js';

const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
/** Mounts each [id, anchorId?] as a layer, in order; every dismissal is logged as `id:reason`. */
const layers = (specs, options = {}) => {
  const log = [], stops = [];
  for (const [id, anchor] of specs) stops.push(dismissable($(id), { anchor: anchor ? $(anchor) : undefined, onDismiss: (reason) => log.push(`${id}:${reason}`), ...(options[id] ?? {}) }));
  return { log, stop: () => stops.forEach((s) => s()) };
};
const within = (p, ms = 2000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`did not settle in ${ms} ms`)), ms))]);

// A > B > C: B is opened from a button inside A, C from a button inside B. Each layer is a box with room to press in.
const nested = '<div><button id="out">Outside</button>'
  + '<div id="a" style="padding:20px;border:1px solid"><button id="ta">A\'s button</button><button id="a2">A again</button>'
  + '<div id="b" style="padding:20px;border:1px solid"><button id="tb">B\'s button</button><button id="b2">B again</button>'
  + '<div id="c" style="padding:20px;border:1px solid"><button id="in-c">In C</button></div></div></div></div>';

await test('dismissable: Escape dismisses only the topmost of two stacked layers, and is prevented; the next Escape dismisses the other', async () => {
  await mount(nested);
  const { log, stop } = layers([['a', 'out'], ['b', 'ta']]);
  const seen = [];
  const watch = (e) => { if (e.key === 'Escape') seen.push(e.defaultPrevented); };
  document.addEventListener('keydown', watch);
  try {
    $('tb').focus();
    eq(log, [], 'nothing before a key');
    await press('Escape');
    eq([log, seen], [['b:escape'], [true]], 'the first Escape: B only, prevented');
    await press('Escape');
    eq([log, seen], [['b:escape', 'a:escape'], [true, true]], 'the second Escape: A');
    await press('Escape');
    eq([log, seen], [['b:escape', 'a:escape'], [true, true, false]], 'with no layer, Escape is left alone');
  } finally { stop(); document.removeEventListener('keydown', watch); }
});

await test('dismissable: a press inside A and outside B dismisses B and its child C, topmost first, and not A; a press outside all dismisses A', async () => {
  await mount(nested);
  const { log, stop } = layers([['a', 'out'], ['b', 'ta'], ['c', 'tb']]);
  try {
    await drive([{ click: mid($('in-c')) }]);
    eq(log, [], 'a press inside C dismisses nothing');
    await drive([{ click: mid($('a2')) }]);
    eq(log, ['c:outside', 'b:outside'], 'a press inside A only');
    await drive([{ click: [5, window.innerHeight - 5] }]);
    eq(log, ['c:outside', 'b:outside', 'a:outside'], 'a press outside all');
  } finally { stop(); }
});

await test('dismissable: a press on a layer\'s anchor keeps it; outside: false keeps a layer while its child is dismissed', async () => {
  await mount(nested);
  const { log, stop } = layers([['b', 'ta'], ['c', 'tb']], { b: { outside: false, focus: false } });
  try {
    await drive([{ click: mid($('ta')) }]);
    eq(log, ['c:outside'], 'a press on B\'s anchor: B stays, C (whose subtree it is not in) goes');
    await drive([{ click: mid($('out')) }]);
    eq(log, ['c:outside'], 'a press outside all, which in some engines also focuses it: B (outside and focus off) stays');
  } finally { stop(); }
});

await test('dismissable: focus moving to the anchor or into a child keeps a layer; focus leaving the layer, its anchor and its children dismisses it', async () => {
  await mount(nested);
  const { log, stop } = layers([['b', 'ta'], ['c', 'tb']]);
  try {
    $('tb').focus();
    $('ta').focus();
    eq(log, ['c:focus'], 'into B\'s anchor: C, whose subtree does not hold it, goes; B stays');
    $('tb').focus();
    eq(log, ['c:focus'], 'back into B');
    $('out').focus();
    eq(log, ['c:focus', 'b:focus'], 'out of everything: B');
  } finally { stop(); }
});

await test('dismissable: focus into a child layer keeps its parent', async () => {
  await mount(nested);
  const { log, stop } = layers([['b', 'ta'], ['c', 'tb']]);
  try {
    $('tb').focus();
    $('in-c').focus();
    eq(log, [], 'from C\'s anchor into C');
    $('b2').focus();
    eq(log, ['c:focus'], 'C goes when focus returns to B (not its anchor), B stays all along');
  } finally { stop(); }
});

await test('dismissable: a layer inside an open modal dialog takes Escape and the dialog stays open; the next Escape closes the dialog', async () => {
  await mount('<div><button id="opener">Open</button><dialog id="d"><button id="tb">Menu</button><div id="layer"><button id="in">Item</button></div></dialog></div>');
  const d = /** @type {HTMLDialogElement} */ ($('d'));
  const done = openDialog(d);
  await settled();
  const { log, stop } = layers([['layer', 'tb']]);
  try {
    $('in').focus();
    await press('Escape');
    await task();
    eq([log, d.open, d.matches(':modal')], [['layer:escape'], true, true], 'the first Escape: the layer, and the dialog stays open and modal');
    await press('Escape');
    eq([await within(done), d.open], ['', false], 'the second Escape closes the dialog');
  } finally { stop(); if (d.open) d.close(); }
});

await test('dismissable: cleanup takes a layer off the stack, so Escape and a press pass it by; a layer removed from the document is dropped untold', async () => {
  await mount(nested);
  const { log, stop } = layers([['a', 'out'], ['b', 'ta']]);
  const later = dismissable($('c'), { anchor: $('tb'), onDismiss: (r) => log.push(`c:${r}`) });
  try {
    later();
    await press('Escape');
    eq(log, ['b:escape'], 'C, cleaned up, is passed by: B takes Escape');
    await mount(nested);
    const fresh = layers([['a', 'out'], ['b', 'ta']]);
    $('b').remove();
    await press('Escape');
    fresh.stop();
    eq(fresh.log, ['a:escape'], 'B, removed from the document, is dropped untold: A takes Escape');
  } finally { stop(); }
});

await test('dismissable: a child layer that sits outside its parent in the DOM (opened from a button inside it) still counts as inside the parent, for a press and for focus', async () => {
  await mount('<div><button id="out">Outside</button><div id="a" style="padding:20px;border:1px solid"><button id="ta">Opens B</button></div>'
    + '<div id="b" style="padding:20px;border:1px solid"><button id="in-b">In B</button></div><button id="far">Far</button></div>');
  const { log, stop } = layers([['a', 'out'], ['b', 'ta']]);
  try {
    await drive([{ click: mid($('in-b')) }]);
    $('in-b').focus();
    eq(log, [], 'a press in B and focus in B: A stays');
    $('far').focus();
    eq(log, ['b:focus', 'a:focus'], 'focus outside both and A\'s anchor: B, then A');
  } finally { stop(); }
});

// K3 (D126): a layer behind an open modal dialog is passed over by Escape, so the dialog takes the key.
const twoModals = (lowerFirst) => {
  const low = '<dialog id="low"><button id="low-b">Low</button><div id="low-layer"><button id="low-in">Item</button></div></dialog>';
  const top = '<dialog id="top"><button id="top-b">Top</button><div id="top-layer"><button id="top-in">Item</button></div></dialog>';
  return `<div><button id="outside">Outside</button><div id="out-layer">Layer</div>${lowerFirst ? low + top : top + low}</div>`;
};
const openBoth = async () => { openDialog($('low')); await settled(); openDialog($('top')); await settled(); };

await test('dismissable: a layer outside a modal (focus and outside off) is not told Escape, and the dialog closes', async () => {
  await mount('<div><button id="opener">Open</button><div id="out-layer">Layer</div><dialog id="d"><button id="in">In</button></dialog></div>');
  const d = /** @type {HTMLDialogElement} */ ($('d'));
  const { log, stop } = layers([['out-layer', 'opener']], { 'out-layer': { focus: false, outside: false } });
  try {
    const done = openDialog(d);
    await settled();
    $('in').focus();
    await press('Escape');
    await task();
    eq([log, d.open], [[], false], 'the dialog took Escape, the layer behind it was not told');
    await within(done);
  } finally { stop(); if (d.open) d.close(); }
});

for (const lowerFirst of [true, false]) {
  const order = lowerFirst ? 'lower first in the DOM' : 'lower last in the DOM';
  await test(`dismissable: two modals (${order}), a layer in the lower one is not told Escape and the top dialog closes`, async () => {
    await mount(twoModals(lowerFirst));
    await openBoth();
    const { log, stop } = layers([['low-layer', 'low-b']], { 'low-layer': { focus: false, outside: false } });
    try {
      $('top-in').focus();
      await press('Escape');
      await task();
      eq([log, /** @type {HTMLDialogElement} */ ($('top')).open, /** @type {HTMLDialogElement} */ ($('low')).open], [[], false, true], 'the top dialog took the key');
    } finally { stop(); for (const id of ['top', 'low']) if (/** @type {HTMLDialogElement} */ ($(id)).open) /** @type {HTMLDialogElement} */ ($(id)).close(); }
  });
  await test(`dismissable: two modals (${order}), a layer in the top one takes Escape and the top dialog stays open`, async () => {
    await mount(twoModals(lowerFirst));
    await openBoth();
    const { log, stop } = layers([['top-layer', 'top-b']], { 'top-layer': { focus: false, outside: false } });
    try {
      $('top-in').focus();
      await press('Escape');
      await task();
      eq([log, /** @type {HTMLDialogElement} */ ($('top')).open], [['top-layer:escape'], true], 'the layer took the key');
    } finally { stop(); for (const id of ['top', 'low']) if (/** @type {HTMLDialogElement} */ ($(id)).open) /** @type {HTMLDialogElement} */ ($(id)).close(); }
  });
}

await test('dismissable: with focus on the body, a layer outside every modal is still passed over, and the top dialog takes Escape', async () => {
  await mount(twoModals(false));
  await openBoth();
  const { log, stop } = layers([['out-layer', 'outside']], { 'out-layer': { focus: false, outside: false } });
  try {
    /** @type {HTMLElement} */ (document.activeElement)?.blur();
    eq(document.activeElement === document.body, true, 'focus is on the body');
    await press('Escape');
    await task();
    eq([log, /** @type {HTMLDialogElement} */ ($('top')).open], [[], false], 'the top dialog took the key');
  } finally { stop(); for (const id of ['top', 'low']) if (/** @type {HTMLDialogElement} */ ($(id)).open) /** @type {HTMLDialogElement} */ ($(id)).close(); }
});

// L-253: behindModal picks the innermost modal that holds focus, not the first in the document.
await test('behindModal: with focus in a modal nested in another, an element of the outer one is behind, one of the inner is not', async () => {
  const { behindModal } = await import('../core/modal.js');
  await mount('<div><dialog id="outer"><button id="o-b">Outer</button><dialog id="inner"><button id="i-b">Inner</button></dialog></dialog></div>');
  const outer = /** @type {HTMLDialogElement} */ ($('outer')), inner = /** @type {HTMLDialogElement} */ ($('inner'));
  try {
    outer.showModal(); inner.showModal();
    await settled();
    $('i-b').focus();
    eq([outer.matches(':modal'), inner.matches(':modal'), document.activeElement === $('i-b')], [true, true, true], 'both modal, focus in the inner');
    eq([behindModal($('o-b')), behindModal($('i-b'))], [true, false], 'the outer one is behind the inner');
  } finally { if (inner.open) inner.close(); if (outer.open) outer.close(); }
});
