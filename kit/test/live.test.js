// Tests of announce (kit/core/live.js) and the [data-kit-live] rule of tokens/reset.css. Lane L7, core-live, of docs/loops/parity/plan.md.
// The text is read from the DOM here in every engine; Chromium's accessibility tree is read by the lane's probe (docs/loops/core-live/result.md).
import { announce } from '../core/live.js';
import { openDialog } from '../core/dialog.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, press, task, until, wait } from './harness.js';

const regionsOf = (p) => [...document.querySelectorAll(`[data-kit-live="${p}"]`)];
const within = (p, ms = 2000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`did not settle in ${ms} ms`)), ms))]);

await test('announce: the text is in one polite region, made on first use, an aria-live="polite" aria-atomic="true" box of 1px or less, at the end of body', async () => {
  await mount('<p>Page</p>');
  await announce('Saved').settled;
  const [region, ...more] = regionsOf('polite');
  eq([!!region, more.length], [true, 0], 'one polite region');
  const box = region.getBoundingClientRect();
  eq([region.textContent, region.getAttribute('aria-live'), region.getAttribute('aria-atomic'), region.parentElement === document.body, box.width <= 1, box.height <= 1],
    ['Saved', 'polite', 'true', true, true, true], 'text, attributes, place, size');
  await announce('Saved again').settled;
  eq([regionsOf('polite').length, regionsOf('polite')[0] === region, region.textContent], [1, true, 'Saved again'], 'the same region holds the next message');
});

await test('announce: a repeated message is written again: the region is emptied, then the same text is added a second time', async () => {
  await mount('<p>Page</p>');
  await announce('Copied').settled;
  const region = regionsOf('polite')[0], seen = [];
  const watch = new MutationObserver((records) => { for (const r of records) for (const n of r.addedNodes) seen.push(n.textContent); });
  watch.observe(region, { childList: true, characterData: true, subtree: true });
  await announce('Copied').settled;
  await task();
  watch.disconnect();
  eq([seen, region.textContent], [['Copied'], 'Copied'], 'one fresh text node with the repeated message');
});

await test('announce: assertive has its own region, aria-live="assertive"; another politeness rejects with a TypeError', async () => {
  await mount('<p>Page</p>');
  await announce('Lost', { politeness: 'assertive' }).settled;
  const [region] = regionsOf('assertive');
  eq([region?.getAttribute('aria-live'), region?.textContent, regionsOf('polite')[0] !== region], ['assertive', 'Lost', true], 'the assertive region');
  let error = null;
  try { await announce('x', { politeness: /** @type {any} */ ('off') }).settled; } catch (e) { error = e; }
  eq(error?.name, 'TypeError', 'a third politeness');
});

await test('announce: with a modal dialog open, the region is inside it and holds the text; it moves back to body, empty, when the dialog closes', async () => {
  await mount('<div><button id="opener">Open</button><dialog id="d"><button id="in">Close</button></dialog></div>');
  const d = /** @type {HTMLDialogElement} */ (document.getElementById('d'));
  await announce('Before').settled;
  const region = regionsOf('polite')[0];
  eq(region.parentElement === document.body, true, 'in body before the dialog opens');
  const done = openDialog(d);
  await settled();
  try {
    await announce('In the dialog').settled;
    eq([d.matches(':modal'), region.parentElement === d, region.textContent, regionsOf('polite').length], [true, true, 'In the dialog', 1], 'inside the open modal, with the text');
    await press('Escape');
    await within(done);
    await task();
    eq([region.parentElement === document.body, region.textContent], [true, ''], 'back in body, emptied, after the close');
  } finally { if (d.open) d.close(); }
});

await test('announce: with two modal dialogs open, the region goes into the one that holds focus, and to the other when that one closes', async () => {
  await mount('<div><dialog id="d1"><button>One</button><dialog id="d2"><button id="b2">Two</button></dialog></dialog></div>');
  const d1 = /** @type {HTMLDialogElement} */ (document.getElementById('d1')), d2 = /** @type {HTMLDialogElement} */ (document.getElementById('d2'));
  const one = openDialog(d1);
  await settled();
  const two = openDialog(d2);
  await settled();
  try {
    await announce('Top').settled;
    const region = regionsOf('polite')[0];
    eq(region.parentElement === d2, true, 'in the inner, focused modal');
    d2.close();
    await within(two);
    await task();
    eq(region.parentElement === d1, true, 'in the outer modal once the inner closes');
    d1.close();
    await within(one);
    await task();
    eq(region.parentElement === document.body, true, 'in body once both close');
  } finally { if (d2.open) d2.close(); if (d1.open) d1.close(); }
});

await test('announce: a message written just before a modal dialog opens is written again inside it, once; one a second old is not, nor one stopped', async () => {
  await mount('<div><dialog id="d"><p>Working</p></dialog></div>');
  const d = /** @type {HTMLDialogElement} */ (document.getElementById('d'));
  const added = [], watch = new MutationObserver((rs) => { for (const r of rs) for (const n of r.addedNodes) if (n.nodeType === 3) added.push(n.textContent); });
  try {
    await announce('Saved').settled;
    const region = regionsOf('polite')[0];
    watch.observe(region, { childList: true });
    d.showModal();
    await until(() => region.parentElement === d && region.textContent === 'Saved', 1000);
    await task();
    eq(added, ['Saved'], 'written once more, as a change inside the dialog');
    d.close();
    await until(() => region.parentElement === document.body, 1000);
    await task();
    eq(region.textContent, '', 'not repeated when the dialog closes');
    const gone = announce('Stopped');
    await gone.settled;
    gone.stop();
    d.showModal();
    await task(); await task();
    // stop() empties the region, so its text alone cannot tell an ended wait from one still running: a wait still running moves the region into the dialog that opened.
    eq([region.textContent, region.parentElement === document.body], ['', true], 'a stopped message is not written again: its wait for a modal ended, so the region stays where it was');
    d.close();
    await announce('Old').settled;
    await wait(1100);
    d.showModal();
    await task(); await task();
    eq(region.parentElement === d && region.textContent === 'Old', false, 'a message a second old is not repeated');
  } finally { watch.disconnect(); if (d.open) d.close(); }
});
