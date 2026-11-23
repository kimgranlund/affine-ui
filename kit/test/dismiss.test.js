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
