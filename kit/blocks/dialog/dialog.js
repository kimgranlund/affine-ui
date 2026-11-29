// @ts-check
/**
 * dialog.js: BlockDialog, the class of <block-dialog>. Importing it registers nothing; dialog.define.js does.
 *
 *   <block-dialog>
 *     <ui-button data-part="trigger">Share</ui-button>                                     any element; a click opens the dialog
 *     <dialog data-part="dialog" class="dialog" aria-labelledby="share-h">                 the dialog pattern, a direct child
 *       <div data-part="head"><h2 data-part="heading" id="share-h">Share this page</h2><p data-part="description">…</p></div>
 *       <p>…</p>
 *       <form method="dialog" data-part="actions"><ui-button type="submit" value="done">Done</ui-button></form>
 *       <ui-button data-part="close" variant="quiet" aria-label="Close"><ui-icon name="x"></ui-icon></ui-button>   optional
 *     </dialog>
 *   </block-dialog>
 *
 * A2UI's Modal: the person sees the trigger; a press on it opens the dialog over the page, modal (openDialog, kit/core/dialog.js), and the
 * stylesheet centres it, or below a width lays it along the bottom edge as a sheet. It closes by Escape and a click on its backdrop (the
 * browser's and openDialog's), a submit of a form method="dialog" inside it, the close part, or close().
 *   open()      opens the dialog. A click on the trigger calls it (preventDefault, so a trigger inside a form submits nothing); a trigger
 *               that is disabled (the disabled attribute or aria-disabled="true") opens nothing. @returns false when there is no dialog.
 *   close()     closes it; returnValue ''.
 *   opened      whether the dialog is open.
 * Focus goes back to what had focus when it opened, or to the trigger that was clicked (WebKit focuses no button on a click), when focus is
 * then in the dialog, nowhere, or on an ancestor of it.
 * The trigger gets aria-haspopup="dialog" unless it has one. State `open` while the dialog is open, by any path, the author's open attribute
 * included. A held Enter that opens or closes it (the close part, an action of a form method="dialog") does nothing more until its keyup: every Enter keydown in the document is cancelled, so the
 * control focus lands on is not pressed by the repeats.
 * Parts are found when they are used, never kept, so the trigger and the dialog may arrive after connect.
 */
import { UIElement } from '../../core/element.js';
import { openDialog } from '../../core/dialog.js';

/** @param {Element} el whether a trigger or close part refuses a press */
const refuses = (el) => el.matches('[disabled], [aria-disabled="true"]');

export class BlockDialog extends UIElement {
  /** Whether it was opened by open() and not closed since. */
  #opened = false;
  /** @type {HTMLElement | null} What had focus, or was pressed, when it opened. */
  #opener = null;
  /** An Enter is down: the keydown came and its keyup has not. */
  #enterDown = false;
  /** An Enter opened or closed it and has not been released: its repeats are cancelled. */
  #enterHeld = false;
  /** Focus was last inside the dialog: a close moves it to the body in some engines before the block sees the close. */
  #inside = false;

  get #dialog() { return /** @type {HTMLDialogElement | null} */ (this.querySelector(':scope > dialog')); }
  get #trigger() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="trigger"]')); }

  /** Whether the dialog is open. */
  get opened() { return !!this.#dialog?.open; }

  /** Opens the dialog, modal. @returns {boolean} False when there is no dialog or it could not open. */
  open() {
    const dialog = this.#dialog;
    if (!dialog) return false;
    if (dialog.open) return true;
    const active = this.ownerDocument.activeElement;
    this.#opener ??= active instanceof HTMLElement && active !== this.ownerDocument.body ? active : null;
    openDialog(dialog).catch(() => {});
    if (!dialog.open) { this.#opener = null; return false; }
    if (this.#enterDown) this.#enterHeld = true;
    this.#opened = true;
    this.#sync();
    return true;
  }

  /** Closes the dialog. */
  close() {
    const dialog = this.#dialog;
    if (!dialog) return;
    if (this.#enterDown) this.#enterHeld = true;
    if (dialog.open) dialog.close('');
    this.#finish();
  }

  /** It closed, by close() or the browser: focus goes back to the opener when it is in the dialog, nowhere, or on an ancestor of the opener. */
  #finish() {
    const dialog = this.#dialog, doc = this.ownerDocument, now = doc.activeElement;
    // An Enter on an action of a form method="dialog" closed it: its repeats must not press the trigger focus goes back to.
    if (this.#enterDown && !dialog?.open) this.#enterHeld = true;
    if (!this.#opened) {
      // Opened by the author's open attribute, not by open(): nothing was remembered, but focus must not stay in a closed dialog.
      const lost = !now || now === doc.body, was = this.#inside;
      this.#inside = false;
      if (dialog && !dialog.open && (now ? dialog.contains(now) || (lost && was) : was)) { const trigger = this.#trigger; if (trigger) trigger.focus(); else /** @type {HTMLElement | null} */ (now)?.blur(); }
      this.#sync();
      return;
    }
    this.#opened = false;
    const opener = this.#opener;
    this.#opener = null;
    if (opener?.isConnected && !dialog?.contains(opener) && (!now || now === doc.body || !!dialog?.contains(now) || now.contains(opener))) opener.focus();
    this.#sync();
  }

  /** The state follows the dialog; the trigger announces a dialog. */
  #sync() {
    this.state('open', this.opened);
    const trigger = this.#trigger;
    if (trigger && this.#dialog && !trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'dialog');
  }

  connected() {
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const dialog = this.#dialog;
      const close = target.closest('[data-part="close"]');
      if (close && dialog && close.parentElement === dialog) {
        if (refuses(close)) return;
        event.preventDefault();
        this.close();
        return;
      }
      const trigger = target.closest('[data-part="trigger"]');
      if (trigger && trigger.parentElement === this) {
        // Cancelled first, so a disabled native button in a form submits nothing either.
        event.preventDefault();
        if (refuses(trigger) || dialog?.open) return;
        this.#opener = /** @type {HTMLElement} */ (trigger);
        this.open();
      }
    }, { capture: true });

    const doc = this.ownerDocument;
    this.listen(this, 'focusin', (/** @type {FocusEvent} */ event) => { this.#inside = !!this.#dialog?.contains(/** @type {Node} */ (event.target)); });
    // Enter: its down and up are seen first (the document's capture), so open() and close() know an Enter caused them, and the repeats after are cancelled.
    this.listen(doc, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.key !== 'Enter') return;
      if (this.#enterHeld) { event.preventDefault(); event.stopPropagation(); return; }
      this.#enterDown = true;
    }, { capture: true });
    this.listen(doc, 'keyup', (/** @type {KeyboardEvent} */ event) => { if (event.key === 'Enter') { this.#enterDown = false; this.#enterHeld = false; } }, { capture: true });
    this.listen(doc.defaultView ?? window, 'blur', () => { this.#enterDown = false; this.#enterHeld = false; });

    // The browser closed it (Escape, a backdrop click through openDialog, a form method=dialog): the close event does not bubble.
    this.listen(this, 'close', (/** @type {Event} */ event) => { if (event.target === this.#dialog && !this.#dialog?.open) this.#finish(); }, { capture: true });

    this.#sync();
    this.use(() => {
      const observer = new MutationObserver(() => this.#sync());
      observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
      return () => observer.disconnect();
    });
  }

  disconnected() {
    this.#enterDown = false;
    this.#enterHeld = false;
    this.#opened = false;
    this.#opener = null;
  }
}
