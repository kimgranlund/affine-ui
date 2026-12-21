// @ts-check
/**
 * specimens.js: fitSpecimens, the script of the specimens pattern (kit/patterns/specimens). It imports nothing.
 *
 *   const { stop, settled } = fitSpecimens({}, { root: document.querySelector('main') });   // every div.specimens in it, now and as they change
 *   stop();
 *
 * fitSpecimens(options = {}, { root = document } = {}) → { stop, settled }  (D180)
 *   `options` is empty for now. `settled` resolves after the first fit; `stop()` is safe twice and settles a fit not yet made.
 *   Measures each `div.specimens` under `root` (or `root` itself) and writes three marks on its figures, which specimens.css reads:
 *     data-whole      the exhibit (the figure's child that is not its caption) is wider than the figure's content box at the span the figure has
 *                     (three or four columns), itself or in an element inside it that clips what it holds (not a box of a pixel, a scroll-snap scroller or an ellipsis): the figure takes the whole line and the next figure starts a row after it. A rule, not a list:
 *                     whatever is wider than its span moves to a row of its own. An exhibit still wider than the whole line is left as it is;
 *                     it overflows visibly, and the part's body (the sheet's) scrolls.
 *     data-joined     another figure shares its row after it. The figures touch (the grid has no gap), so a row draws one rule, from the first
 *                     figure's start to the last figure's end, with no mark's help; the mark is kept for a page that reads it.
 *     data-first-row  the figure is in the first row: that row draws no rule, the one above it (a part's, a lede's) is there.
 *   Every mark is cleared and measured again at each change, so a mark never depends on an earlier one: figures are as wide as their span
 *   whatever the others do (specimens.css), so one pass decides all of them. It measures when the elements inside have settled, when the
 *   box or an exhibit changes size (a text size, a window, a font), and when a figure is added or removed. The first call returns at once;
 *   the first measure comes a frame later. A hidden figure is left out. `data-wide`, written by an author, is the author's: it is never cleared.
 *   Nothing here reads the network or a timer; it returns a function that stops its observers.
 */

const FIGURE = ':scope > [data-part="specimen"]';
const MARKS = ['data-whole', 'data-joined', 'data-first-row'];

/** The exhibit of a figure: its first child that is not the caption. @param {Element} figure */
const exhibitOf = (figure) => [...figure.children].find((c) => !c.matches('figcaption, [data-part="caption"]')) ?? null;

/** Whether an exhibit is wider than the room it has, by more than a pixel (two or more as `scrollWidth` reports it): it overflows, or something inside it that scrolls or clips (a tab list, a calendar's grid) holds more than it shows. @param {Element} exhibit */
// Less than a pixel over is rounding, not overflow: WebKit rounds a fractional table's scrollWidth up (303 against a clientWidth of 302), which
// stacked the table pattern's specimens there and nowhere else (L-073).
const SLACK = 1;
const overflows = (exhibit) => exhibit.scrollWidth > exhibit.clientWidth + SLACK
  || [...exhibit.querySelectorAll('*')].some((e) => {
    if (e.scrollWidth <= e.clientWidth + SLACK || e.clientWidth <= 2) return false; // fits, or a box of a pixel: a label hidden from the eye
    const cs = getComputedStyle(e);
    return cs.overflowX !== 'visible' && cs.scrollSnapType === 'none' && cs.textOverflow !== 'ellipsis'; // a scroller that is the component's work (a carousel's slides) and a text it cuts with an ellipsis are not clipping
  });

/** @param {HTMLElement} box a div.specimens */
function measure(box) {
  const figures = /** @type {HTMLElement[]} */ ([...box.querySelectorAll(FIGURE)]);
  for (const f of figures) for (const m of MARKS) f.removeAttribute(m);
  const shown = figures.filter((f) => f.getClientRects().length > 0);
  // One pass: each figure's width is its span's, whatever its neighbours are, so the overflow of each is read before any mark is written.
  const over = shown.filter((f) => { const e = exhibitOf(f); return !f.hasAttribute('data-wide') && !!e && overflows(e); });
  for (const f of over) f.setAttribute('data-whole', '');
  // The rows, by where the figures are now.
  /** @type {HTMLElement[][]} */
  const rows = [];
  for (const f of shown) {
    const top = f.getBoundingClientRect().top;
    const row = rows.at(-1);
    if (row && Math.abs(row[0].getBoundingClientRect().top - top) < 1) row.push(f); else rows.push([f]);
  }
  rows.forEach((row, i) => row.forEach((f, j) => { if (j < row.length - 1) f.setAttribute('data-joined', ''); if (i === 0) f.setAttribute('data-first-row', ''); }));
}

/** @param {ParentNode} root @param {(box: HTMLElement) => void} each */
const boxesIn = (root, each) => {
  const list = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('div.specimens')]);
  if (root instanceof HTMLElement && root.matches('div.specimens')) list.unshift(root);
  list.forEach(each);
};

/** @param {{}} [options] @param {{ root?: ParentNode }} [scope] @returns {{ stop: () => void, settled: Promise<void> }} */
export function fitSpecimens(options = {}, { root = document } = {}) {
  let frame = 0, stopped = false;
  /** @type {() => void} */ let first = () => {};
  const settled = new Promise((resolve) => { first = () => resolve(undefined); });
  const watched = new Set();
  const ro = new ResizeObserver(() => schedule());
  const mo = new MutationObserver(() => schedule());
  const watch = () => boxesIn(root, (box) => {
    if (!watched.has(box)) { watched.add(box); ro.observe(box); mo.observe(box, { childList: true }); }
    for (const f of box.querySelectorAll(FIGURE)) { const e = exhibitOf(f); if (e && !watched.has(e)) { watched.add(e); ro.observe(e); } }
  });
  async function run() {
    frame = 0;
    if (stopped) return;
    watch();
    const all = /** @type {Element[]} */ ([]);
    boxesIn(root, (box) => all.push(...box.querySelectorAll('*')));
    await Promise.all(all.map((e) => /** @type {any} */ (e).settled));
    if (stopped) return;
    boxesIn(root, measure);
    first();
  }
  function schedule() { if (!frame && !stopped) frame = requestAnimationFrame(() => { run(); }); }
  schedule();
  /** @type {Document} */ (/** @type {any} */ (root).ownerDocument ?? root).fonts?.ready.then(schedule);
  const stop = () => { stopped = true; ro.disconnect(); mo.disconnect(); if (frame) cancelAnimationFrame(frame); first(); };
  return { stop, settled };
}
