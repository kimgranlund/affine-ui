// @ts-check
/**
 * dialog.js: openDialog, the script of the dialog pattern (kit/patterns/dialog). It imports change.js and page-lock.js.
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
 *   - A backdrop click closes a modal dialog as Escape does: a press and its release both on the dialog element and
 *     outside its border box (the backdrop), so a drag that starts in a field and ends outside does not close it. It
 *     fires a cancelable `cancel` first, as Escape does: a listener that cancels it keeps the dialog open. A press made
 *     while a popup inside the dialog is open (`:popover-open`) closes that popup only, as the first Escape does. The
 *     returnValue is left as it is ('' unless something set it), so the promise resolves as on Escape. A click whose `detail` is 2 or more
 *     (the second click of a double click, whose first opened the dialog over its opener) does not close it. While open
 *     non-modal (show()), nothing listens. It sets no `closedby`.
 *   - The page behind a modal does not scroll, and keeps its place, until the last modal closes or leaves the document (page-lock.js). A page that calls
 *     showModal() itself calls lockPage(dialog) after it.
 *   - The focus ring: when the last input before the open was a pointer press (a pointerdown since the last keydown,
 *     in this window), the control the dialog focuses is focused again with `focusVisible: false` if it matches
 *     `:focus-visible`, so no ring shows after a click in any engine (WebKit rings it otherwise). After a key, and
 *     with no input yet, the browser's own focus stays as it is. A text-entry control (contenteditable, input, textarea, select) rings on any focus, by design, and is not touched.
 *   - A dialog removed while open fires no `close` and stays `open` (Chromium, Firefox and WebKit alike), so the
 *     promise waits until it is put back (now not modal) and closed.
 */
import { lastInputType } from './change.js';
import { lockPage } from './page-lock.js';

/** Whether the last input in this window was a pointer press (a trusted pointerdown since the last trusted keydown): change.js reads both. */
const afterPress = () => { const type = lastInputType(); return type === 'mouse' || type === 'touch' || type === 'pen'; };

/** @param {HTMLDialogElement} dialog @param {MouseEvent} event whether the event is on the backdrop: on the dialog itself, outside its border box */
const onBackdrop = (dialog, event) => {
  if (event.target !== dialog) return false;
  const b = dialog.getBoundingClientRect();
  return event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom;
};

/** While a modal session is open: a backdrop click closes it as Escape does. @param {HTMLDialogElement} dialog @returns {() => void} */
function backdrop(dialog) {
  const off = new AbortController(), on = { signal: off.signal };
  let down = false;
  // In the window's capture phase, before any layer (core/dismiss.js listens on the document) closes a popup on this press: a popup open
  // inside at the press means the press is that popup's dismissal, not the dialog's.
  (dialog.ownerDocument.defaultView ?? window).addEventListener('pointerdown', (event) => { down = onBackdrop(dialog, event) && !dialog.querySelector(':popover-open'); }, { ...on, capture: true });
  dialog.addEventListener('click', (event) => {
    const was = down;
    down = false;
    // The second click of a double click (detail 2 or more) is the end of the gesture that opened it, when the opener sat under the backdrop.
    if (!was || event.detail > 1 || !onBackdrop(dialog, event) || !dialog.open || !dialog.matches(':modal')) return;
    if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
  }, on);
  return () => off.abort();
}

/** After a pointer press opened it, the focused control shows no ring. @param {HTMLDialogElement} dialog */
function unring(dialog) {
  if (!afterPress()) return;
  const now = /** @type {HTMLElement | null} */ (dialog.ownerDocument.activeElement);
  // A text-entry control rings on any focus, in every engine, by design: it is left alone (a blur would also mark a required one user-invalid).
  if (!now || now === dialog || !dialog.contains(now) || now.isContentEditable || now.matches('input, textarea, select') || !now.matches(':focus-visible')) return;
  now.blur();
  now.focus(/** @type {FocusOptions} */ ({ preventScroll: true, focusVisible: false }));
}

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
  let unlisten = () => {};
  const closed = new Promise((resolve) => {
    const done = () => {
      if (waiter.value === undefined && dialog.open) return; // the close event of an earlier session, reopened since
      stop();
      resolve(waiter.value ?? dialog.returnValue);
    };
    dialog.addEventListener('close', done);
    stop = () => { dialog.removeEventListener('close', done); waiters.delete(waiter); unlisten(); };
  });
  waiters.add(waiter);
  if (!dialog.open) {
    for (const w of waiters) if (w !== waiter) w.value ??= dialog.returnValue; // their close event may still be queued
    dialog.returnValue = '';
    try { modal ? dialog.showModal() : dialog.show(); } catch (error) { stop(); throw error; }
    if (dialog.matches(':modal')) { lockPage(dialog); unlisten = backdrop(dialog); unring(dialog); }
  }
  const value = await closed;
  const now = doc.activeElement;
  const back = opener && opener !== doc.body && opener.isConnected && !dialog.contains(opener) && 'focus' in opener;
  if (back && (!now || now === doc.body || dialog.contains(now))) /** @type {HTMLElement} */ (opener).focus();
  return value;
}
