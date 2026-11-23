// @ts-check
/**
 * command.js: BlockCommand, the class of <block-command>. Importing it registers nothing; command.define.js does.
 *
 *   <block-command>
 *     <ui-button data-part="trigger">Commands</ui-button>                                   optional: any element; a click opens the palette
 *     <dialog data-part="dialog" class="dialog" aria-label="Commands">
 *       <ui-combobox aria-label="Command" placeholder="Type a command">
 *         <div data-part="list">
 *           <div role="group" aria-label="File"><ui-option value="new">New file</ui-option>…</div>
 *           <ui-option value="quit">Quit</ui-option>
 *         </div>
 *       </ui-combobox>
 *     </dialog>
 *   </block-command>
 *
 * A command palette: a modal dialog (the dialog pattern, opened by openDialog) holding a ui-combobox whose list is the commands. The author
 * writes the commands as ui-option elements, alone or in div[role=group][aria-label] groups; the combobox filters them (an option is shown
 * when its text or value starts with the text) and owns every key of the list. The block adds the palette around it:
 *   open()      opens the dialog, empties the text, focuses the combobox and opens its list on every command. A click on the trigger
 *               calls it (preventDefault, so a trigger inside a form submits nothing). Focus goes back to what opened it when it closes.
 *   close()     closes it.
 *   `command`   a plain event on the block (bubbles, not cancelable), detail { value, label, option }, fired after the palette has closed
 *               and focus is back: Enter on the active command, or a click on one, whatever the text typed (a command whose value is the
 *               text runs too). The block hears the press and the Enter itself, in capture, and the combobox makes no choice: it is
 *               not made, so the text stays what was typed and nothing is submitted under its name; the dialog is emptied at the next open().
 *               detail.option is the element pressed or active, so two commands with one value are told apart.
 * A press on the dialog itself (its backdrop or padding) keeps the focus in the text. Enter with no command active does nothing and never submits a form around the block. A held Enter runs one command and, until its keyup,
 * every Enter keydown in the document is cancelled, so the trigger it returns focus to is not pressed again.
 * Escape: an open list takes it first (core/dismiss.js, in the combobox); with the list closed the block closes the dialog (the combobox's
 * own clearing of the text is not reached), so list, then dialog, in a modal dialog around the block too.
 * Groups: one with no command shown gets data-empty, which the stylesheet hides; its aria-label is drawn as its heading.
 * Parts are found when they are used, never kept, so commands, groups, the dialog and the trigger may arrive after connect, in any define order.
 * State `open` while the dialog is open, by open(), the trigger, or the author's own `open` attribute on it.
 */
import { UIElement } from '../../core/element.js';
import { openDialog } from '../../core/dialog.js';

/** A command's value: the option's own (its value attribute, else its text). @param {Element} option */
const valueOf = (option) => String(/** @type {any} */ (option).value);
/** @param {Element} option */
const labelOf = (option) => (option.textContent ?? '').replace(/\s+/g, ' ').trim();

export class BlockCommand extends UIElement {
  /** Whether it is open: the dialog has been opened by open() and not closed since. */
  #opened = false;
  /** @type {HTMLElement | null} What had focus, or was pressed, when it opened. */
  #opener = null;
  /** An Enter ran a command and has not been released. */
  #enterHeld = false;

  get #dialog() { return /** @type {HTMLDialogElement | null} */ (this.querySelector(':scope > dialog')); }
  get #combobox() { return /** @type {HTMLElement | null} */ (this.#dialog?.querySelector('ui-combobox') ?? null); }
  get #text() { return /** @type {HTMLElement | null} */ (this.#combobox?.querySelector(':scope > [data-part="text"]') ?? null); }
  get #trigger() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="trigger"]')); }

  /** Whether the palette is open. */
  get opened() { return !!this.#dialog?.open; }

  /** Opens the palette. @returns {boolean} False when there is no dialog or it could not open. */
  open() {
    const dialog = this.#dialog;
    if (!dialog) return false;
    if (dialog.open) return true;
    const active = this.ownerDocument.activeElement;
    this.#opener ??= active instanceof HTMLElement && active !== this.ownerDocument.body ? active : null;
    const combobox = /** @type {any} */ (this.#combobox);
    if (combobox && 'value' in combobox) combobox.value = '';
    openDialog(dialog).catch(() => {});
    if (!dialog.open) { this.#opener = null; return false; }
    this.#opened = true;
    this.state('open', true);
    combobox?.focus();
    if (combobox && 'open' in combobox) combobox.open = true;
    return true;
  }

  /** Closes the palette. */
  close() {
    const dialog = this.#dialog;
    if (!dialog) return;
    if (dialog.open) dialog.close();
    this.#finish();
  }

  /** Whether a command cannot run: it is disabled, or the combobox is. @param {Element} option */
  #refuses(option) { return option.matches('[disabled]') || !!(/** @type {any} */ (this.#combobox))?.isDisabled; }

  /** Runs a command: the palette closes, focus goes back, then `command` fires. @param {Element} option @param {boolean} byEnter */
  #run(option, byEnter) {
    if (byEnter) this.#enterHeld = true;
    this.close();
    this.dispatchEvent(new CustomEvent('command', { detail: { value: valueOf(option), label: labelOf(option), option }, bubbles: true }));
  }

  /** The palette is closed, by close(), a command, or the browser: focus goes back to the opener when it is in the dialog, nowhere, or on an ancestor of the opener (WebKit puts it on an outer dialog). */
  #finish() {
    if (!this.#opened) return;
    this.#opened = false;
    this.state('open', false);
    const opener = this.#opener, dialog = this.#dialog, doc = this.ownerDocument, now = doc.activeElement;
    this.#opener = null;
    if (opener?.isConnected && !dialog?.contains(opener) && (!now || now === doc.body || !!dialog?.contains(now) || now.contains(opener))) opener.focus();
  }

  /** Groups with no command shown are marked empty (CSS hides them); the trigger announces a dialog. */
  #sync() {
    for (const group of this.querySelectorAll('[role="group"]')) {
      const empty = [...group.querySelectorAll('ui-option')].every((o) => o.closest('[hidden]'));
      if (group.hasAttribute('data-empty') !== empty) group.toggleAttribute('data-empty', empty);
    }
    this.state('open', this.opened);
    const trigger = this.#trigger;
    if (trigger && this.#dialog && !trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'dialog');
  }

  connected() {
    // A press on a command, or Enter on the active one, is the block's own: it is heard here, in capture (a press goes no further, an Enter is prevented, which the combobox honours), so the combobox
    // never makes the choice (its text stays what was typed, and a value equal to the text, which proposes no change, still runs). The option is the
    // element pressed or named by aria-activedescendant, so two commands with one value are told apart.
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const trigger = target.closest('[data-part="trigger"]');
      if (trigger) {
        if (trigger.parentElement !== this || trigger.matches('[disabled], [aria-disabled="true"]')) return;
        event.preventDefault();
        this.#opener = /** @type {HTMLElement} */ (trigger);
        this.open();
        return;
      }
      const option = target.closest('ui-option');
      if (!option || !this.#combobox?.contains(option) || this.#refuses(option)) return;
      event.stopPropagation();
      this.#run(option, false);
    }, { capture: true });

    // A press on the dialog itself (its backdrop, its padding) keeps the focus where it is: the text, so typing is not lost.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const dialog = this.#dialog;
      if (dialog?.open && event.target instanceof Node && dialog.contains(event.target) && !this.#combobox?.contains(event.target)) event.preventDefault();
    }, { capture: true });

    // Keys, before the combobox's own (capture): Enter never submits and never repeats a command; Escape closes the dialog once the list is shut.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const dialog = this.#dialog;
      if (!dialog?.open || !(event.target instanceof Node) || !dialog.contains(event.target) || event.isComposing || event.defaultPrevented) return;
      if (event.key === 'Enter') {
        const text = this.#text;
        if (event.target !== text || event.altKey || event.ctrlKey || event.metaKey) return;
        const id = text?.getAttribute('aria-expanded') === 'true' ? text.getAttribute('aria-activedescendant') : null;
        const option = id ? this.ownerDocument.getElementById(id) : null;
        event.preventDefault();
        if (!option || this.#refuses(option)) return;
        this.#run(option, true);
      } else if (event.key === 'Escape') {
        // Reached only when no layer took it: the list is shut.
        event.preventDefault();
        this.close();
      }
    }, { capture: true });

    // After a command by Enter, until its keyup, no Enter keydown does anything: focus is on the trigger by now, and a repeat would press it.
    const doc = this.ownerDocument;
    this.listen(doc, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (this.#enterHeld && event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); }
    }, { capture: true });
    this.listen(doc, 'keyup', (/** @type {KeyboardEvent} */ event) => { if (event.key === 'Enter') this.#enterHeld = false; }, { capture: true });
    this.listen(doc.defaultView ?? window, 'blur', () => { this.#enterHeld = false; });

    // The browser closed it (Escape's close request, a form method=dialog): the close event does not bubble.
    this.listen(this, 'close', () => { if (this.#dialog?.open) return; const combobox = /** @type {any} */ (this.#combobox); if (combobox && 'open' in combobox) combobox.open = false; this.#finish(); }, { capture: true });

    this.#sync();
    this.use(() => {
      const observer = new MutationObserver(() => this.#sync());
      observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] });
      return () => observer.disconnect();
    });
  }

  disconnected() {
    this.#enterHeld = false;
    this.#opened = false;
    this.#opener = null;
  }
}
