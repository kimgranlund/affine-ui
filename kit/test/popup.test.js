import { place, anchored } from '../components/shared.js';
import '../components/button/button.define.js';
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
import { stepWidth } from '../core/popup.js';
import { lengths } from '../core/fit.js';
import { eq, test, mount, px, drive, data, mid, press } from './harness.js';

// ---- popup: place and anchored (shared.js). A popover with test CSS; the kit's source holds no length. ----
document.head.append(Object.assign(document.createElement('style'), { textContent: `
  .pp-a { position: fixed; top: 50px; left: 40px; width: 120px; height: 30px; margin: 0; padding: 0; border: 0; }
  .pp-p { position: fixed; inset: auto; inset-inline-start: var(--popup-x); top: var(--popup-y); margin: 0; margin-block-start: 7px; padding: 0; border: 0;
    width: max-content; min-width: var(--popup-width); max-height: min(var(--pp-cap, 100px), var(--popup-space)); overflow: auto; }
  .pp-p > div { height: var(--pp-content, 160px); width: var(--pp-wide, 50px); }
  .pp-s { position: fixed; top: 20px; left: 20px; width: 300px; height: 200px; overflow: auto; }
  .pp-s > div { height: 1000px; position: relative; }
  .pp-s .pp-a { position: absolute; top: 50px; left: 40px; }` }));

const popupBox = async (markup = '') => {
  const el = await mount(`<div>${markup}<button class="pp-a">Anchor</button><div class="pp-p" popover="manual"><div></div></div></div>`);
  const a = el.querySelector('.pp-a'), p = el.querySelector('.pp-p');
  p.showPopover();
  return { el, a, p, place: () => place(p, a), view: document.documentElement, rect: () => p.getBoundingClientRect() };
};

await test('popup: under its anchor, above it at the bottom of the viewport, the gap its margin gives, space capped by the viewport', async () => {
  const { el, a, p, place: put, view, rect } = await popupBox();
  eq([p.hasAttribute('data-side'), p.style.getPropertyValue('--popup-x')], [false, ''], 'nothing before place');
  put();
  const ab = a.getBoundingClientRect();
  eq([p.dataset.side, rect().top, rect().left, rect().height, rect().width], ['below', ab.bottom + 7, ab.left, 100, ab.width], 'below: the gap is the margin, the cap is max-height, the width is the anchor\'s');
  eq([p.style.getPropertyValue('--popup-width'), p.style.getPropertyValue('--popup-space')], [ab.width + 'px', view.clientHeight - ab.bottom - 7 + 'px'], 'width and space written');
  p.style.setProperty('--pp-wide', '200px'); put();
  eq(rect().width, 200, 'wider than the anchor: the width is the anchor\'s at least');
  // The flip: the same popup, the anchor low in the viewport.
  a.style.top = (view.clientHeight - 40) + 'px'; put();
  const low = a.getBoundingClientRect();
  eq([p.dataset.side, rect().bottom, rect().height, p.style.getPropertyValue('--popup-space')], ['above', low.top - 7, 100, low.top - 7 + 'px'], 'above: its bottom is the anchor\'s top less the margin');
  // Room on both sides, but the popup's own cap is larger than either: the space on the side it opens caps it.
  p.style.setProperty('--pp-cap', '5000px'); p.style.setProperty('--pp-content', '3000px');
  a.style.top = '50px'; put();
  const high = a.getBoundingClientRect();
  eq([p.dataset.side, rect().top, rect().bottom, rect().height], ['below', high.bottom + 7, view.clientHeight, view.clientHeight - high.bottom - 7], 'tall popup below: capped by the viewport');
  a.style.top = Math.round(view.clientHeight * 0.75) + 'px'; put();
  const mid = a.getBoundingClientRect();
  eq([p.dataset.side, rect().top, rect().bottom], ['above', 0, mid.top - 7], 'tall popup above when there is more room above, capped by that room');
  // x: the start edge, held inside the viewport.
  p.style.setProperty('--pp-cap', '100px'); p.style.setProperty('--pp-content', '160px'); p.style.setProperty('--pp-wide', '200px');
  a.style.top = '50px'; a.style.left = (view.clientWidth - 30) + 'px'; put();
  eq(rect().right, view.clientWidth, 'held inside the viewport at the end');
  a.style.left = '-30px'; put();
  eq(rect().left, 0, 'held inside the viewport at the start');
  a.style.left = '40px'; put();
  eq(rect().left, 40, 'inside: at the anchor\'s start edge');
  // Right-to-left text: the start edge is the right edge.
  el.setAttribute('dir', 'rtl');
  a.style.left = 'auto'; a.style.right = '40px'; put();
  eq([rect().right, rect().width], [a.getBoundingClientRect().right, 200], 'right-to-left: the popup ends where the anchor ends');
});

await test('popup: follows scroll and resize; a trusted press outside closes it, one on the anchor or the popup does not', async () => {
  const { el, p, rect } = await popupBox();
  // A scrolled container holds the anchor; the popup is in the top layer and still follows.
  const box = el.appendChild(document.createElement('div'));
  box.className = 'pp-s';
  box.innerHTML = '<div><button class="pp-a">In a container</button></div>';
  const inner = box.querySelector('.pp-a');
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const gap = () => rect().top - inner.getBoundingClientRect().bottom;
  let closed = 0;
  place(p, inner);
  const stop = anchored(p, { anchor: inner, close: () => closed++ });
  eq([box.scrollTop, gap()], [0, 7], 'placed under the container\'s anchor');
  const before = rect().top;
  box.scrollTop = 30;
  await frames();
  eq([box.scrollTop, before - rect().top, gap()], [30, 30, 7], 'a scroll in the container moves the popup with the anchor');
  // Resize: the anchor moves, the window says so.
  const x = rect().left;
  inner.parentElement.style.marginLeft = '25px';
  await frames();
  eq(rect().left, x, 'the anchor moved, no event yet: the popup stays');
  window.dispatchEvent(new Event('resize'));
  eq(rect().left, x + 25, 'a resize places it again');
  // Trusted presses.
  const centre = (r) => [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)];
  await drive([{ click: centre(inner.getBoundingClientRect()) }]);
  eq(closed, 0, 'a press on the anchor does not close');
  await drive([{ click: centre(rect()) }]);
  eq(closed, 0, 'a press on the popup does not close');
  await drive([{ click: [3, 3] }]);
  eq(closed, 1, 'a press outside closes');
  // Stopped: nothing listens any more.
  stop();
  const top = rect().top;
  box.scrollTop = 0;
  await frames();
  window.dispatchEvent(new Event('resize'));
  eq(rect().top, top, 'stopped: a scroll and a resize no longer move the popup');
  await drive([{ click: [3, 3] }]);
  eq(closed, 1, 'stopped: an outside press no longer closes');
});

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
