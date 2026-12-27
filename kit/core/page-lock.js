// @ts-check
/**
 * page-lock.js: lockPage, which holds the page still behind an open modal dialog. It imports nothing.
 *
 *   dialog.showModal(); lockPage(dialog);            // openDialog (dialog.js) does this for every modal it opens
 *
 * lockPage(dialog) → void
 *   - Does nothing unless `dialog` is open as a modal in a document. Call it right after showModal().
 *   - What scrolls is shut by an inline `overflow: hidden !important`, so no page rule undoes it: the body while the root's own overflow is visible (the
 *     viewport then takes the body's, and keeps its place), else the root, and the body too where it is a scroll box of its own. Which one is measured at
 *     the lock, because the wrong one sends the page to its top (a page with html and body 100% tall).
 *   - Where a scrollbar takes room (a classic one, not one laid over the page) the room stays: `scrollbar-gutter: stable`, or, where the browser reserves
 *     none for it (a bar drawn by ::-webkit-scrollbar in an engine with overlay bars), as much padding on the root, or on the body for its own bar. A page
 *     with no bar gets neither. An element fixed to the edge keeps its place with the gutter, not with the padding.
 *   - A box of the page's own that scrolls, inside the body, is not touched.
 *   - The page is given back when the last modal so locked is no longer one: closed, by any way and in any order, or removed from the document. It is given
 *     back exactly: the `style` attribute of each element as it was. A declaration the page wrote there meanwhile stays, and only the lock's own go.
 */

/** @typedef {{ el: HTMLElement, was: string | null, now: string | null, kept: [name: string, value: string, priority: string][] }} Held */
/** @typedef {{ dialogs: Set<HTMLDialogElement>, held: Held[], seen: MutationObserver }} Lock */

/** The lock of each document that has one. @type {WeakMap<Document, Lock>} */
const locks = new WeakMap();

/** @param {HTMLElement} el @param {Record<string, string>} styles @returns {Held} */
const hold = (el, styles) => {
  const was = el.getAttribute('style');
  /** @type {Held['kept']} */
  const kept = Object.keys(styles).map((name) => [name, el.style.getPropertyValue(name), el.style.getPropertyPriority(name)]);
  for (const [name, value] of Object.entries(styles)) el.style.setProperty(name, value, 'important');
  return { el, was, now: el.getAttribute('style'), kept };
};

/** @param {Held} held */
const giveBack = ({ el, was, now, kept }) => {
  if (el.getAttribute('style') === now) { if (was === null) el.removeAttribute('style'); else el.setAttribute('style', was); return; }
  // The page wrote its own style meanwhile: only what is still the lock's is taken back.
  for (const [name, value, priority] of kept) {
    if (el.style.getPropertyPriority(name) !== 'important') continue;
    if (value) el.style.setProperty(name, value, priority); else el.style.removeProperty(name);
  }
};

const SHUT = { 'overflow-x': 'hidden', 'overflow-y': 'hidden' };

/** @param {Document} doc @returns {Held[]} */
const shut = (doc) => {
  const root = doc.documentElement, body = doc.body, view = doc.defaultView;
  if (!body || !view) return [];
  /** @type {Held[]} */
  const held = [];
  const own = getComputedStyle(root).overflowY !== 'visible', style = getComputedStyle(body);
  // The bar's room, before anything is shut: the viewport's, and the body's where the body scrolls by itself.
  const wide = root.getBoundingClientRect().width, bar = view.innerWidth > root.clientWidth;
  const lock = (/** @type {HTMLElement} */ el) => { held.push(hold(el, SHUT)); };
  if (!own) lock(body);
  else {
    lock(root);
    if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
      const inner = body.clientWidth, taken = body.offsetWidth - inner - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth) > 0;
      lock(body);
      // For a body that scrolls by itself with a classic bar, whose room would else go to the page. No engine of the suite shows it, so no test turns red without this line:
      // Chromium and Firefox draw no bar there, and in WebKit the content keeps its width when its bar goes. Chromium with classic bars shows it: a centred box moves by half the bar.
      if (taken) keep(body, held, () => body.clientWidth - inner);
    }
  }
  // The root's box, not its clientWidth: Chromium leaves a gutter it keeps out of the one and in the other.
  if (bar) keep(root, held, () => root.getBoundingClientRect().width - wide);
  return held;
};

/** Keeps the room a bar took. @param {HTMLElement} el @param {Held[]} held @param {() => number} grown how much wider the element's inside is than before the lock */
const keep = (el, held, grown) => {
  held.push(hold(el, { 'scrollbar-gutter': 'stable' }));
  const more = grown();
  if (more > 0) held.push(hold(el, { 'padding-right': `${parseFloat(getComputedStyle(el).paddingRight) + more}px` }));
};

/** @param {HTMLDialogElement} dialog */
export function lockPage(dialog) {
  const doc = dialog.ownerDocument;
  if (!dialog.isConnected || !dialog.matches(':modal')) return;
  const was = locks.get(doc);
  if (was) { was.dialogs.add(dialog); return; }
  const dialogs = new Set([dialog]);
  const check = () => {
    for (const d of dialogs) if (!d.isConnected || d.ownerDocument !== doc || !d.matches(':modal')) dialogs.delete(d);
    if (dialogs.size) return;
    seen.disconnect();
    locks.delete(doc);
    for (const h of lock.held.reverse()) giveBack(h);
  };
  // Its `open` leaving and its removal, at the end of the script that did it: close() has no event until a later task, and a removal has none.
  const seen = new MutationObserver(check);
  seen.observe(doc, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  /** @type {Lock} */
  const lock = { dialogs, held: shut(doc), seen };
  locks.set(doc, lock);
}
