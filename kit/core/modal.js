// @ts-check
/**
 * modal.js: topModal, which open modal dialog is on top, behindModal, whether an open modal dialog blocks an element, and
 * onModalOpen, which tells when one opens. It imports nothing; the first two keep no observer and no listener, and read the
 * document when they are called.
 *
 * topModal(doc) → HTMLDialogElement | null
 *   - The open modal <dialog> on top of the document's stack, or null with none. The browser does not say which was opened last, so:
 *     the innermost open modal that holds document.activeElement (inert content cannot hold focus, so focus is inside the top
 *     modal), else the last open modal in document order. Never the first with `querySelector`, which is the bottom of two
 *     stacked dialogs.
 *
 * behindModal(el) → boolean
 *   - True when an open modal <dialog> that does not hold `el` blocks the document; false with no open modal.
 *   - The blocking dialog is topModal's holder of focus. With focus in no open modal (on the body), every open modal that does
 *     not hold `el` counts: the safe side, where Escape goes to the dialog and an agent does not act.
 *
 * onModalOpen(doc, fn) → stop()
 *   - Calls `fn` after a <dialog> of the document opens as a modal, at the end of the script that opened it, however it opened:
 *     a page's own showModal() too, and in a window whose focus events do not arrive. One MutationObserver on the document's
 *     `open` attributes, until `stop()`: keep it only while something on the page must move over a new modal.
 */

/** @param {Document} doc @returns {HTMLDialogElement[]} */
const open = (doc) => /** @type {HTMLDialogElement[]} */ ([...doc.querySelectorAll('dialog:modal')]);

/** @param {HTMLDialogElement[]} modals @param {Document} doc The innermost modal that holds focus: the last in document order, because holders are nested. */
const holder = (modals, doc) => { const focus = doc.activeElement; return focus ? modals.findLast((d) => d.contains(focus)) ?? null : null; };

/** @param {Document} doc @returns {HTMLDialogElement | null} */
export function topModal(doc) {
  const modals = open(doc);
  return holder(modals, doc) ?? modals.at(-1) ?? null;
}

/** @param {Element} el @returns {boolean} */
export function behindModal(el) {
  const doc = el.ownerDocument;
  const modals = open(doc);
  if (!modals.length) return false;
  const top = holder(modals, doc);
  if (!top) return modals.some((d) => !d.contains(el));
  return !top.contains(el);
}

/** @param {Document} doc @param {() => void} fn @returns {() => void} */
export function onModalOpen(doc, fn) {
  const seen = new MutationObserver((records) => { if (records.some((r) => /** @type {Element} */ (r.target).matches('dialog:modal'))) fn(); });
  seen.observe(doc, { attributes: true, attributeFilter: ['open'], subtree: true });
  return () => seen.disconnect();
}
