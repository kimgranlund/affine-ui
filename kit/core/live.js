// @ts-check
/**
 * live.js: announce, the kit's live regions: a message a screen reader speaks and the screen does not show. It imports nothing.
 *
 *   await announce('Saved');                                   // polite: spoken when the reader is idle
 *   await announce('Connection lost', { politeness: 'assertive' });
 *
 * announce(message, { politeness = 'polite' } = {}) → Promise<void>
 *   - Rejects with a TypeError when politeness is neither 'polite' nor 'assertive'. The message is String(message).
 *   - Regions: one per politeness per document, made on first use: a <div data-kit-live="polite|assertive"
 *     aria-live="polite|assertive" aria-atomic="true">. The kit makes no other; it never removes one. tokens/reset.css
 *     draws it visually hidden (`[data-kit-live]`, a 1px clipped box): a page without reset.css shows it.
 *   - Where: the region sits at the end of the topmost open modal <dialog> (the innermost modal that holds focus, else the last
 *     modal in document order), or else at the end of body, because outside an open modal dialog everything is inert and
 *     a reader hears nothing. It is placed at each call, and again at the `close` of the dialog it was put in, so it
 *     moves back out (or into the next modal still open) when that dialog closes. Each move empties it first, so a
 *     moved region repeats nothing.
 *   - Writing: at the call the region is emptied and placed; one task later it is placed again and its text set to
 *     the message, and the promise resolves. So a region made by this call is in the tree before its text arrives, and
 *     a message equal to the last one is still a change, and is announced again. A later call replaces the text of an
 *     earlier one that has not been spoken: to keep both, await the first.
 *   - It holds the regions only through their document; no timer outlives a call, no observer, no frame.
 */

/** @typedef {'polite' | 'assertive'} Politeness */

/** @type {WeakMap<Document, Map<Politeness, HTMLElement>>} */
const regions = new WeakMap();
/** @type {WeakSet<HTMLDialogElement>} */
const watched = new WeakSet();

/** @param {Document} doc @returns {HTMLElement} the topmost open modal dialog, or body */
const host = (doc) => {
  const modals = /** @type {HTMLDialogElement[]} */ ([...doc.querySelectorAll('dialog')].filter((d) => d.matches(':modal')));
  const focused = doc.activeElement;
  return modals.findLast((d) => !!focused && d.contains(focused)) ?? modals.at(-1) ?? doc.body;
};

/** @param {Document} doc */
const placeAll = (doc) => { for (const region of regions.get(doc)?.values() ?? []) place(region); };

/** @param {HTMLElement} region */
const place = (region) => {
  const doc = region.ownerDocument, to = host(doc);
  if (region.parentNode !== to) { region.textContent = ''; to.append(region); }
  if (to instanceof HTMLDialogElement && !watched.has(to)) {
    watched.add(to);
    to.addEventListener('close', () => { watched.delete(to); placeAll(doc); }, { once: true });
  }
};

/**
 * @param {unknown} message
 * @param {{ politeness?: Politeness }} [options]
 * @returns {Promise<void>}
 */
export async function announce(message, { politeness = 'polite' } = {}) {
  if (politeness !== 'polite' && politeness !== 'assertive') throw new TypeError(`announce: politeness must be 'polite' or 'assertive', not ${String(politeness)}`);
  const doc = document;
  let map = regions.get(doc);
  if (!map) regions.set(doc, map = new Map());
  let region = map.get(politeness);
  if (!region) {
    region = doc.createElement('div');
    region.dataset.kitLive = politeness;
    region.setAttribute('aria-live', politeness);
    region.setAttribute('aria-atomic', 'true');
    map.set(politeness, region);
  }
  region.textContent = '';
  place(region);
  await new Promise((resolve) => setTimeout(resolve));
  place(region);
  region.textContent = String(message);
}
