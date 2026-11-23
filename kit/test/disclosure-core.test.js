// Tests of disclosure (kit/core/disclosure.js). Lane L5, core-disclosure, of docs/loops/parity/plan.md.
import { disclosure } from '../core/disclosure.js';
import { signal, settled } from '../core/signals.js';
import { press as pressKeys } from '../components/shared.js';
import { eq, test, mount, drive, mid, press } from './harness.js';

const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const attrs = (el) => [el.getAttribute('aria-expanded'), el.getAttribute('aria-controls')];

await test('disclosure: aria-expanded is "false", then "true" and "false" again as open() changes, and is gone after cleanup', async () => {
  await mount('<div><button id="t">More</button><div id="p">Panel</div></div>');
  const open = signal(false), t = $('t');
  t.setAttribute('aria-expanded', 'true'); // a stale author value: the kit's state replaces it
  const stop = disclosure(t, { target: $('p'), open: () => open.value, toggle: () => {} });
  eq(t.getAttribute('aria-expanded'), 'false', 'at mount, over a stale "true"');
  open.value = true;
  await settled();
  eq(t.getAttribute('aria-expanded'), 'true', 'after open() became true');
  open.value = false;
  await settled();
  eq(t.getAttribute('aria-expanded'), 'false', 'after open() became false');
  stop();
  open.value = true;
  await settled();
  eq(t.hasAttribute('aria-expanded'), false, 'removed by cleanup, and no longer followed');
  stop();
});

await test('disclosure: with a popover target and no signal, aria-expanded follows the target\'s toggle event', async () => {
  await mount('<div><button id="t">More</button><div id="p" popover="manual">Panel</div></div>');
  const t = $('t'), p = $('p');
  const stop = disclosure(t, { target: p, open: () => p.matches(':popover-open'), toggle: () => p.togglePopover() });
  eq(t.getAttribute('aria-expanded'), 'false', 'closed');
  try {
    await drive([{ click: mid(t) }]);
    await new Promise((r) => setTimeout(r)); await settled();
    eq([p.matches(':popover-open'), t.getAttribute('aria-expanded')], [true, 'true'], 'open after a click');
    await drive([{ click: mid(t) }]);
    await new Promise((r) => setTimeout(r)); await settled();
    eq([p.matches(':popover-open'), t.getAttribute('aria-expanded')], [false, 'false'], 'closed after a second click');
  } finally { stop(); if (p.matches(':popover-open')) p.hidePopover(); }
});

await test('disclosure: aria-controls names the target, which gets an id when it has none; cleanup removes both', async () => {
  await mount('<div><button id="t">More</button><div data-x="p">Panel</div></div>');
  const t = $('t'), p = /** @type {HTMLElement} */ (document.querySelector('[data-x="p"]'));
  const stop = disclosure(t, { target: p, open: () => false, toggle: () => {} });
  eq([/^ui-disclosure-\d+$/.test(p.id), t.getAttribute('aria-controls') === p.id], [true, true], 'a made id, and aria-controls naming it');
  stop();
  eq([p.hasAttribute('id'), t.hasAttribute('aria-controls')], [false, false], 'both removed by cleanup');
});

await test('disclosure: the target\'s own id is used and kept; an aria-controls the author wrote is never written over or removed', async () => {
  await mount('<div><button id="t">A</button><div id="mine">Panel</div><button id="u" aria-controls="elsewhere">B</button><div id="q">Other</div></div>');
  const a = disclosure($('t'), { target: $('mine'), open: () => false, toggle: () => {} });
  const b = disclosure($('u'), { target: $('q'), open: () => true, toggle: () => {} });
  eq([attrs($('t')), attrs($('u'))], [['false', 'mine'], ['true', 'elsewhere']], 'the target\'s id, and the author\'s aria-controls');
  a(); b();
  eq([$('mine').id, $('u').getAttribute('aria-controls'), $('t').hasAttribute('aria-controls')], ['mine', 'elsewhere', false], 'after cleanup');
});

await test('disclosure: a trusted click, Enter and Space on a native button each call toggle once, with the click event', async () => {
  await mount('<div><button id="t">More</button><div id="p">Panel</div></div>');
  const calls = [], t = $('t');
  const stop = disclosure(t, { target: $('p'), open: () => false, toggle: (e) => calls.push(e.type) });
  try {
    await drive([{ click: mid(t) }]);
    eq(calls, ['click'], 'after a click');
    t.focus();
    await press('Enter');
    eq(calls, ['click', 'click'], 'after Enter');
    await press(' ');
    eq(calls, ['click', 'click', 'click'], 'after Space');
  } finally { stop(); }
});

await test('disclosure: on a role="button" span, Enter and Space call toggle through press (shared.js), as a click does', async () => {
  await mount('<div><span id="t" role="button" tabindex="0">More</span><div id="p">Panel</div></div>');
  const calls = [], t = $('t');
  const off = pressKeys(t);
  const stop = disclosure(t, { target: $('p'), open: () => false, toggle: (e) => calls.push(e.type) });
  try {
    t.focus();
    await press('Enter');
    await press(' ');
    await drive([{ click: mid(t) }]);
    eq(calls, ['click', 'click', 'click'], 'Enter, Space, then a click');
  } finally { stop(); off(); }
});

await test('disclosure: while disabled() is true, a click, Enter and Space call nothing; once it is false, a click calls toggle', async () => {
  await mount('<div><span id="t" role="button" tabindex="0">More</span><div id="p">Panel</div></div>');
  let disabled = true;
  const calls = [], t = $('t');
  const off = pressKeys(t, { disabled: () => disabled });
  const stop = disclosure(t, { target: $('p'), open: () => false, toggle: (e) => calls.push(e.type), disabled: () => disabled });
  try {
    await drive([{ click: mid(t) }]);
    t.focus();
    await press('Enter');
    await press(' ');
    eq(calls, [], 'disabled: nothing');
    disabled = false;
    await drive([{ click: mid(t) }]);
    eq(calls, ['click'], 'enabled: one call');
  } finally { stop(); off(); }
});
