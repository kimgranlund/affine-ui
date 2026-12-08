// @ts-check
/**
 * modal.js: behindModal, whether an open modal dialog blocks an element. It imports nothing, keeps no observer and
 * no listener, and reads the document when it is called.
 *
 * behindModal(el) → boolean
 *   - True when an open modal <dialog> that does not hold `el` blocks the document; false with no open modal.
 *   - The blocking dialog is the innermost open modal that holds document.activeElement (inert content cannot hold
 *     focus, so focus is inside the top modal). With focus in no open modal (on the body), every open modal that does
 *     not hold `el` counts: the safe side, where Escape goes to the dialog and an agent does not act.
 */

/** @param {Element} el @returns {boolean} */
export function behindModal(el) {
  const doc = el.ownerDocument;
  const modals = /** @type {HTMLDialogElement[]} */ ([...doc.querySelectorAll('dialog:modal')]);
  if (!modals.length) return false;
  const focus = doc.activeElement;
  const holding = focus ? modals.filter((d) => d.contains(focus)) : [];
  if (!holding.length) return modals.some((d) => !d.contains(el));
  // The innermost holder is the one no other holder sits inside.
  const top = holding.find((d) => !holding.some((o) => o !== d && d.contains(o))) ?? holding[0];
  return !top.contains(el);
}
