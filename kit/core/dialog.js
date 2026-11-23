// @ts-check
/**
 * dialog.js: openDialog, the script of the dialog pattern (kit/patterns/dialog). It imports nothing.
 *
 *   const answer = await openDialog(document.querySelector('dialog.dialog'));            // modal
 *   const answer = await openDialog(el, { modal: false });                               // show(), not showModal()
 *
 * openDialog(dialog, { modal = true } = {}) → Promise<string>
 *   - Rejects with a TypeError when `dialog` is not an HTMLDialogElement (of any window).
 *   - When the dialog is closed: sets its returnValue to '' and calls showModal(), or show() with modal false. A
 *     dialog that is not in a document rejects with the browser's InvalidStateError when modal; with modal false,
 *     show() opens it and the promise waits for its close.
 *   - When it is already open: opens nothing, and resolves at the same close as the call that opened it.
 *   - Closing and calling again in one task is safe: the first call resolves to what the dialog was closed with
 *     (also when a page's own `close` listener reopens it through openDialog), and the new call waits for the next close.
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

/** @type {WeakMap<HTMLDialogElement, Set<{ value?: string }>>} */
const pending = new WeakMap();
/** @param {HTMLDialogElement} dialog */
const waitersOf = (dialog) => { let set = pending.get(dialog); if (!set) pending.set(dialog, set = new Set()); return set; };

/**
 * @param {HTMLDialogElement} dialog
 * @param {{ modal?: boolean }} [options]
 * @returns {Promise<string>}
 */
export async function openDialog(dialog, { modal = true } = {}) {
  if (!isDialog(dialog)) throw new TypeError('openDialog: the first argument must be a <dialog> element');
  const doc = dialog.ownerDocument;
  const opener = doc.activeElement;
  /** @type {{ value?: string }} */
  const waiter = {};
  const waiters = waitersOf(dialog);
  /** @type {() => void} */
  let stop = () => {};
  const closed = new Promise((resolve) => {
    const done = () => {
      if (waiter.value === undefined && dialog.open) return; // the close event of an earlier session, reopened since
      stop();
      resolve(waiter.value ?? dialog.returnValue);
    };
    dialog.addEventListener('close', done);
    stop = () => { dialog.removeEventListener('close', done); waiters.delete(waiter); };
  });
  waiters.add(waiter);
  if (!dialog.open) {
    for (const w of waiters) if (w !== waiter) w.value ??= dialog.returnValue; // their close event may still be queued
    dialog.returnValue = '';
    try { modal ? dialog.showModal() : dialog.show(); } catch (error) { stop(); throw error; }
  }
  const value = await closed;
  const now = doc.activeElement;
  const back = opener && opener !== doc.body && opener.isConnected && !dialog.contains(opener) && 'focus' in opener;
  if (back && (!now || now === doc.body || dialog.contains(now))) /** @type {HTMLElement} */ (opener).focus();
  return value;
}
