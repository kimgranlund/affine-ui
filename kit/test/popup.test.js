import '../components/button/button.define.js';
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
import { stepWidth } from '../core/popup.js';
import { lengths } from '../core/fit.js';
import { test, mount } from './harness.js';

// ---- stepWidth under zoom: the max-content width is in the popup's own CSS pixels, so a zoom on an ancestor changes none of it. ----
await test('popup: stepWidth gives the same --popup-content under a zoom 1.5 ancestor as in an unzoomed twin (a popover; a ui-select and a ui-menu in Chromium and WebKit)', async () => {
  const body = (id) => `<div id="${id}" class="scope" style="font-size:14px;padding:40px">`
    + `<div class="pp-sw" popover="manual" style="margin:0;padding:3px;border:0"><div style="width:123px;height:10px"></div></div>`
    + `<ui-select aria-label="s" style="width:4em"><div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Bravo and Charlie together</ui-option></div></ui-select>`
    + `<ui-button id="${id}t">Edit</ui-button><ui-menu for="${id}t"><ui-menu-item>Cut</ui-menu-item><ui-menu-item>Paste and match the style</ui-menu-item></ui-menu>`
    + `<span class="pp-sel" style="position:absolute;white-space:nowrap">Bravo and Charlie together</span><span class="pp-menu" style="position:absolute;white-space:nowrap">Paste and match the style</span></div>`;
  const el = await mount(`<div><div style="zoom:1.5">${body('z')}</div>${body('u')}</div>`);
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const read = async (root) => {
    const pop = root.querySelector('.pp-sw');
    pop.showPopover();
    const direct = stepWidth(pop);
    pop.hidePopover();
    const s = root.querySelector('ui-select'), m = root.querySelector('ui-menu');
    const out = { direct };
    for (const [name, c, ref] of [['select', s, '.pp-sel'], ['menu', m, '.pp-menu']]) {
      c.open = true; await frames(); await c.settled;
      const list = c === s ? c.querySelector('[data-part="list"]') : c;
      if (!list.matches(':popover-open')) throw new Error(`${name} did not open: its --popup-content was never measured`);
      out[name] = parseFloat(list.style.getPropertyValue('--popup-content'));
      out[name + 'Text'] = lengths(root.querySelector(ref)).width; // the same words as plain text: what the engine makes of them at this zoom
      c.open = false; await frames(); await c.settled;
    }
    return out;
  };
  const z = await read(el.querySelector('#z')), u = await read(el.querySelector('#u'));
  const bad = [];
  for (const [who, side] of [['zoomed', z], ['unzoomed', u]]) for (const k of ['direct', 'select', 'menu']) if (!Number.isFinite(side[k])) bad.push(`${k}: --popup-content is ${side[k]} (${who}), not a length`);
  if (!(Math.abs(z.direct - u.direct) <= 0.02)) bad.push(`popover: --popup-content ${z.direct} under zoom 1.5, ${u.direct} unzoomed`);
  if (!(Math.abs(z.direct - 129) <= 0.02)) bad.push(`the popover is its 123px content and 6px of padding, not ${z.direct}`);
  // A list's rows carry the engine's own text at the zoom (Firefox and WebKit shape it 6% narrower, 10px of 173) and, in Chromium, a 1px border drawn
  // at a device pixel (0.67 of a zoomed pixel): the width moves by the plain text's move, to the border's snap. Firefox lays the rows' paddings out
  // differently under zoom (the kit's old geometry gap, STATE.md "Firefox under zoom"): there it is not held.
  if (!navigator.userAgent.includes('Firefox')) for (const n of ['select', 'menu']) {
    const moved = (z[n] - u[n]) - (z[n + 'Text'] - u[n + 'Text']);
    if (!(Math.abs(moved) <= 0.7)) bad.push(`${n}: --popup-content ${z[n]} under zoom 1.5, ${u[n]} unzoomed; its text alone ${z[n + 'Text']} and ${u[n + 'Text']}: ${moved.toFixed(3)} unexplained`);
  }
  if (bad.length) throw new Error(bad.join('; '));
});
