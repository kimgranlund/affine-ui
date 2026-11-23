// @ts-check
/**
 * dialog.js: openDialog, the script of the dialog recipe (kit/recipes/dialog). It imports nothing.
 *
 *   const answer = await openDialog(document.querySelector('dialog.dialog'));            // modal
 *   const answer = await openDialog(el, { modal: false });                               // show(), not showModal()
 *
 * openDialog(dialog, { modal = true } = {}) → Promise<string>
 *   - Rejects with a TypeError when `dialog` is not an HTMLDialogElement (of any window).
 *   - When the dialog is closed: sets its returnValue to '' and calls showModal(), or show() with modal false. A
 *     dialog that is not in a document rejects with the browser's InvalidStateError.
 *   - When it is already open: opens nothing, and resolves at the same close as the call that opened it.
 *   - Resolves to dialog.returnValue at the next `close` event: the value of the submitter of a
 *     <form method="dialog"> inside it, the string given to close(), or '' on Escape.
 *   - After that close, when focus is inside the dialog or nowhere (on body), it puts focus back on the element
 *     that had it when openDialog was called, if that element is still in the document and not inside the dialog.
 *   - It adds no close on a backdrop click and sets no `closedby`. A dialog removed while open fires no `close`
 *     and stays `open` (Chromium, Firefox and WebKit alike), so the promise waits until it is put back (now not
 *     modal) and closed.
 */

/** @param {unknown} el @returns {el is HTMLDialogElement} */
const isDialog = (el) => Object.prototype.toString.call(el) === '[object HTMLDialogElement]';

/**
 * @param {HTMLDialogElement} dialog
 * @param {{ modal?: boolean }} [options]
 * @returns {Promise<string>}
 */
export async function openDialog(dialog, { modal = true } = {}) {
  if (!isDialog(dialog)) throw new TypeError('openDialog: the first argument must be a <dialog> element');
  const doc = dialog.ownerDocument;
  const opener = doc.activeElement;
  /** @type {() => void} */
  let stop = () => {};
  const closed = new Promise((resolve) => {
    const done = () => resolve(dialog.returnValue);
    dialog.addEventListener('close', done, { once: true });
    stop = () => dialog.removeEventListener('close', done);
  });
  if (!dialog.open) {
    dialog.returnValue = '';
    try { modal ? dialog.showModal() : dialog.show(); } catch (error) { stop(); throw error; }
  }
  const value = await closed;
  const now = doc.activeElement;
  const back = opener && opener !== doc.body && opener.isConnected && !dialog.contains(opener) && 'focus' in opener;
  if (back && (!now || now === doc.body || dialog.contains(now))) /** @type {HTMLElement} */ (opener).focus();
  return value;
}
