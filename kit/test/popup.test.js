import { place, anchored } from '../components/shared.js';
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
