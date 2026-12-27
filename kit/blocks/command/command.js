// @ts-check
/**
 * command.js: BlockCommand, the class of <block-command>. Importing it registers nothing; command.define.js does.
 *
 *   <block-command shortcut="Mod+K">                                                         shortcut: optional, opens it from anywhere on the page
 *     <ui-button data-part="trigger">Commands</ui-button>                                   optional: any element; a click opens the palette
 *     <dialog data-part="dialog" class="dialog" aria-label="Commands">
 *       <ui-combobox aria-label="Command" placeholder="Search">
 *         <ui-icon name="magnifying-glass"></ui-icon>                                         optional: a leading icon
 *         <div data-part="list">
 *           <div role="group" aria-label="File" data-filter="files"><ui-option value="new"><ui-icon name="file"></ui-icon><span data-part="label">New file</span><span data-part="end"><kbd class="kbd">Ctrl</kbd> <kbd class="kbd">N</kbd></span></ui-option>…</div>
 *           <ui-option value="quit">Quit</ui-option>
 *         </div>
 *       </ui-combobox>
 *       <ui-button data-part="close" variant="quiet" aria-label="Close"><ui-icon name="x"></ui-icon></ui-button>   optional
 *       <ui-toggle-group data-part="filters" aria-label="Show" value="all"><ui-button value="all">All</ui-button>…</ui-toggle-group>   optional
 *       <p data-part="empty">No commands</p>                                                optional: created, "No results", when missing
 *       <div data-part="footer"><span><kbd class="kbd">Esc</kbd> Close</span>…</div>       optional: key hints
 *     </dialog>
 *   </block-command>
 *
 * A command palette: a modal dialog (the dialog pattern, opened by openDialog) holding a ui-combobox whose list is the commands. The author
 * writes the commands as ui-option elements, alone or in div[role=group][aria-label] groups; the combobox filters them (an option is shown
 * when its label or value contains the text, anywhere) and owns every key of the list. Typing makes the first match active, so typing then Enter runs
 * it. The block sets the combobox's `embedded` property, so the list is no popup: the stylesheet lays the field across the top, the
 * filters under it, the list flush in the dialog and the footer at the bottom; a pointer moving over a command makes it active. The block adds:
 *   open()      opens the dialog, empties the text, focuses the combobox and opens its list on every command. A click on the trigger
 *               calls it (preventDefault, so a trigger inside a form submits nothing). Focus goes back to what opened it when it closes.
 *   close()     closes it.
 *   `command`   a plain event on the block (bubbles, not cancelable), detail { value, label, option }, fired after the palette has closed
 *               and focus is back: Enter on the active command, or a click on one, whatever the text typed (a command whose value is the
 *               text runs too). The block hears the press and the Enter itself, in capture, and the combobox makes no choice: it is
 *               not made, so the text stays what was typed and nothing is submitted under its name; the dialog is emptied at the next open().
 *               detail.option is the element pressed or active, so two commands with one value are told apart.
 * A press on the dialog's padding keeps the focus in the text. A click on its backdrop closes the palette (core/dialog.js), or, with the
 * list open, closes the list first. Enter with no command active does nothing and never submits a form around the block. A held Enter runs one command and, until its keyup,
 * every Enter keydown in the document is cancelled, so the trigger it returns focus to is not pressed again.
 * Escape, the palette's own rule: with text typed it clears the text and lists every command again, none active (a held Escape clears once: its
 * repeats do nothing until it is released); with the text empty it closes the palette, the list open or not. The combobox's list takes the key
 * first (core/dismiss.js) and closes; the block hears it after on its text, though prevented, and reopens the list on the cleared text. An Escape
 * another layer took on another control in the dialog is left alone. A modal dialog around the block stays open.
 * Readonly (the combobox's readonly): it never opens its list, and no command runs, by Enter or a press. Escape closes the palette.
 * Groups: one with no command shown gets data-empty, which the stylesheet hides; its aria-label is drawn as its heading.
 * Filters: the filters part's value names a group by its data-filter. With a value other than '' or "all", every group in the list with a
 *   data-filter that differs gets `hidden` (the block takes off only what it wrote); a group with no data-filter and a command outside a group
 *   stay. Left and Right on the text while it is empty move the filter to the previous or next enabled button, wrapping, mirrored under rtl
 *   (the press changes the toggle group's value, which fires no event of its own); a press on a button changes it too.
 * Close: a click on the close part, a direct child of the dialog, closes the palette as Escape on empty text does.
 * Tab (the user's order, 2026-11-27): the search field, the filters (the toggle group's one stop), the results list (the combobox's embedded list,
 *   focused; its keys are the combobox's), the close part, then the field again; Shift+Tab goes back. A stop that is not there, hidden, or (the
 *   list) not drawn is passed by. Enter on the focused list runs its active command, as on the field; Escape there clears the text and focus
 *   goes back to the field, or with no text closes the palette. A press on a filter button focuses it; a press anywhere else in the dialog
 *   keeps the focus where it is.
 * Empty: while the palette is open and no command is shown, the block has :state(empty) and the stylesheet shows the empty part in the list's
 *   place; with none written, the block creates a p marked data-part="empty" saying "No results" in the dialog the first time it is open.
 * Shortcut: the `shortcut` prop, as "Mod+K" (Mod is Meta on a Mac, Control elsewhere; also Ctrl, Alt, Shift, Meta, joined by +, then the key):
 *   a keydown anywhere in the document that matches it exactly and that nothing before the document's bubble prevented opens the palette and is
 *   prevented. A repeat, or a key during a composition, does nothing.
 * Parts are found when they are used, never kept, so commands, groups, the dialog and the trigger may arrive after connect, in any define order.
 * State `open` while the dialog is open, by open(), the trigger, or the author's own `open` attribute on it; a dialog first seen open shows its list.
 */
import { UIElement } from '../../core/element.js';
import { openDialog } from '../../core/dialog.js';
import { optionLabel } from '../../components/option/context.js';

/** A command's value: the option's own (its value attribute, else its text). @param {Element} option */
const valueOf = (option) => String(/** @type {any} */ (option).value);
/** @param {Element} option */
const labelOf = (option) => optionLabel(option);
/** Whether a button of the filters may take the filter. @param {Element} button */
const takes = (button) => !button.closest('[hidden]') && !button.matches('[disabled]');
/** A button's value: its own (the value attribute, else its text). @param {Element} button */
const buttonValue = (button) => { const own = /** @type {any} */ (button).value; return typeof own === 'string' ? own : button.getAttribute('value') ?? (button.textContent ?? '').trim(); };
const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
/** Whether a keydown is the shortcut, as "Mod+K": every modifier named is held and no other. @param {KeyboardEvent} event @param {string} shortcut */
const isShortcut = (event, shortcut) => {
  const parts = shortcut.split('+').map((p) => p.trim()).filter(Boolean);
  const key = parts.pop()?.toLowerCase();
  if (!key) return false;
  const want = { ctrl: false, meta: false, alt: false, shift: false };
  for (const p of parts.map((x) => x.toLowerCase())) {
    if (p === 'mod') want[MAC ? 'meta' : 'ctrl'] = true;
    else if (p === 'ctrl' || p === 'control') want.ctrl = true;
    else if (p === 'meta' || p === 'cmd') want.meta = true;
    else if (p === 'alt' || p === 'option') want.alt = true;
    else if (p === 'shift') want.shift = true;
    else return false;
  }
  return event.key.toLowerCase() === key && event.ctrlKey === want.ctrl && event.metaKey === want.meta && event.altKey === want.alt && event.shiftKey === want.shift;
};

export class BlockCommand extends UIElement {
  static props = { shortcut: String };
  /** The empty line's words (locale.js): the page's table for the nearest lang, else this English. */
  static phrases = { noResults: 'No results' };
  static parts = { empty: { tag: 'p', at: /** @type {const} */ ('end'), in: 'dialog' } };

  /** The dialog was seen open: a dialog the author wrote open shows its list once. */
  #seen = false;
  /** The groups this block hid for the filter: only these are shown again. @type {WeakSet<Element>} */
  #filtered = new WeakSet();
  /** Whether it is open: the dialog has been opened by open() and not closed since. */
  #opened = false;
  /** @type {HTMLElement | null} What had focus, or was pressed, when it opened. */
  #opener = null;
  /** An Enter ran a command and has not been released. */
  #enterHeld = false;
  /** An Escape cleared the text and has not been released: its repeats do nothing. */
  #escapeHeld = false;

  get #dialog() { return /** @type {HTMLDialogElement | null} */ (this.querySelector(':scope > dialog')); }
  get #combobox() { return /** @type {HTMLElement | null} */ (this.#dialog?.querySelector('ui-combobox') ?? null); }
  get #text() { return /** @type {HTMLElement | null} */ (this.#combobox?.querySelector(':scope > [data-part="text"]') ?? null); }
  get #trigger() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="trigger"]')); }
  get #filters() { return /** @type {HTMLElement | null} */ (this.#dialog?.querySelector(':scope > [data-part="filters"]') ?? null); }
  get #list() { return /** @type {HTMLElement | null} */ (this.#combobox?.querySelector(':scope > [data-part="list"]') ?? null); }

  /** The filter: the filters part's value, '' with none. */
  #filterValue() {
    const filters = /** @type {any} */ (this.#filters);
    if (!filters || filters.hidden) return '';
    return typeof filters.value === 'string' ? filters.value : filters.getAttribute('value') ?? '';
  }

  /** The Tab stops, in order: the text, the filters' button that takes Tab, the drawn list, the close part. Each is [the element that holds focus, what to focus]. */
  #stops() {
    const dialog = this.#dialog, text = this.#text, filters = this.#filters, list = this.#list, out = [];
    if (!dialog) return out;
    if (text) out.push([text, () => /** @type {any} */ (this.#combobox)?.focus()]);
    if (filters && !filters.hidden) {
      const buttons = [...filters.querySelectorAll('ui-button')].filter(takes);
      const stop = buttons.find((b) => b.getAttribute('tabindex') === '0') ?? buttons[0];
      if (stop) out.push([filters, () => /** @type {HTMLElement} */ (stop).focus()]);
    }
    if (list && getComputedStyle(list).display !== 'none') out.push([list, () => list.focus()]);
    const close = /** @type {HTMLElement | null} */ (dialog.querySelector(':scope > [data-part="close"]'));
    if (close && !close.hidden && !close.matches('[disabled]')) out.push([close, () => close.focus()]);
    return out;
  }

  /** Hides the groups the filter leaves out and shows again those it hid; with a change and the palette open, the list opens on what is left. */
  #filter() {
    const list = this.#list;
    if (!list) return;
    const value = this.#filterValue(), all = value === '' || value === 'all';
    let changed = false;
    for (const group of list.querySelectorAll('[role="group"][data-filter]')) {
      const out = !all && group.getAttribute('data-filter') !== value;
      if (out && !group.hasAttribute('hidden')) { this.#filtered.add(group); group.setAttribute('hidden', ''); changed = true; }
      else if (!out && this.#filtered.has(group)) { this.#filtered.delete(group); group.removeAttribute('hidden'); changed = true; }
    }
    const combobox = /** @type {any} */ (this.#combobox);
    if (changed && this.#dialog?.open && combobox && 'open' in combobox) queueMicrotask(() => { if (this.#dialog?.open) combobox.open = true; });
  }

  /** Left or Right on empty text: the filter moves to the previous or next enabled button, wrapping. @param {boolean} forward */
  #step(forward) {
    const filters = /** @type {any} */ (this.#filters);
    if (!filters || filters.hidden) return false;
    const buttons = [...filters.querySelectorAll('ui-button')].filter(takes);
    if (!buttons.length) return false;
    const now = this.#filterValue(), at = buttons.findIndex((b) => buttonValue(b) === now);
    const next = buttons[at < 0 ? (forward ? 0 : buttons.length - 1) : (at + (forward ? 1 : buttons.length - 1)) % buttons.length];
    if ('value' in filters) filters.value = buttonValue(next); else filters.setAttribute('value', buttonValue(next));
    this.#filter();
    return true;
  }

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
    this.#sync();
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

  /** Whether a command cannot run: it is disabled, or the combobox is disabled or readonly. @param {Element} option */
  #refuses(option) { const c = /** @type {any} */ (this.#combobox); return option.matches('[disabled]') || !c || !!c.isDisabled || !!c.readonly; }

  /** Escape with text: the text is emptied and the list opens on every command, none active, once the combobox has closed the old one. */
  async #clear() {
    const combobox = /** @type {any} */ (this.#combobox), dialog = this.#dialog;
    if (!combobox) return;
    combobox.open = false;
    combobox.value = '';
    await combobox.settled;
    if (dialog?.open && combobox.isConnected) combobox.open = true;
  }

  /** Runs a command: the palette closes, focus goes back, then `command` fires. @param {Element} option @param {boolean} byEnter */
  #run(option, byEnter) {
    if (byEnter) this.#enterHeld = true;
    this.close();
    this.dispatchEvent(new CustomEvent('command', { detail: { value: valueOf(option), label: labelOf(option), option }, bubbles: true }));
  }

  /** The palette is closed, by close(), a command, or the browser: focus goes back to the opener when it is in the dialog, nowhere, or on an ancestor of the opener (WebKit puts it on an outer dialog). */
  #finish() {
    if (!this.#opened) {
      // Opened by the author's open attribute, not by open(): nothing was remembered, but focus must not stay in a closed dialog (Firefox and WebKit keep it there).
      const dialog = this.#dialog, now = this.ownerDocument.activeElement;
      if (dialog && now && dialog.contains(now)) { const trigger = this.#trigger; if (trigger) trigger.focus(); else /** @type {HTMLElement} */ (now).blur(); }
      this.#sync();
      return;
    }
    this.#opened = false;
    this.state('open', false);
    const opener = this.#opener, dialog = this.#dialog, doc = this.ownerDocument, now = doc.activeElement;
    this.#opener = null;
    if (opener?.isConnected && !dialog?.contains(opener) && (!now || now === doc.body || !!dialog?.contains(now) || now.contains(opener))) opener.focus();
  }

  /** @type {string | null} The last text the block wrote in the empty part it made. */
  #said = null;
  /** The line the block made says the phrase, over its own last write only: text an author or agent put there is kept. @param {Element | null | undefined} empty */
  #sayEmpty(empty) {
    if (!empty?.hasAttribute('data-created')) return;
    const text = this.phrase('noResults');
    if (empty.textContent && empty.textContent !== this.#said) return;
    if (empty.textContent !== text) empty.textContent = text;
    this.#said = text;
  }
  /** The combobox is embedded; the filter holds; groups with no command shown are marked empty (CSS hides them); the block is empty while open
   *  with no command shown, with an empty part to say so; the trigger announces a dialog. */
  #sync() {
    const combobox = /** @type {any} */ (this.#combobox);
    // The combobox is embedded: a property, set once it is defined (one set before would hide its accessor).
    if (combobox) {
      if (combobox.matches(':defined')) { if (!combobox.embedded) combobox.embedded = true; }
      else customElements.whenDefined(combobox.localName).then(() => { if (this.isConnected) this.#sync(); });
    }
    this.#filter();
    for (const group of this.querySelectorAll('[role="group"]')) {
      const empty = [...group.querySelectorAll('ui-option')].every((o) => o.closest('[hidden]'));
      if (group.hasAttribute('data-empty') !== empty) group.toggleAttribute('data-empty', empty);
    }
    const dialog = this.#dialog, list = this.#list;
    if (!dialog?.open) this.#seen = false;
    else if (!this.#seen && combobox?.matches(':defined')) {
      this.#seen = true;
      queueMicrotask(() => { if (dialog.open && combobox.isConnected && !combobox.open) combobox.open = true; });
    }
    const none = !!dialog?.open && !!list && ![...list.querySelectorAll('ui-option')].some((o) => !o.closest('[hidden]'));
    if (dialog?.open) {
      const empty = this.ensurePart('empty');
      this.#sayEmpty(empty);
    }
    this.state('empty', none);
    this.state('open', this.opened);
    this.state('caret-focus', this.opened && !combobox?.readonly);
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
      const close = target.closest('[data-part="close"]');
      if (close && close.parentElement === this.#dialog) {
        if (close.matches('[disabled], [aria-disabled="true"]')) return;
        event.preventDefault();
        this.close();
        return;
      }
      // A press on a filter button gives it focus, in every engine (WebKit focuses no button on a click).
      const chip = /** @type {HTMLElement | null} */ (target.closest('ui-button'));
      if (chip && this.#filters?.contains(chip) && !chip.matches('[disabled]')) chip.focus();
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

    // A press on the dialog itself (its padding, or its backdrop before the click closes it) keeps the focus where it is: the text, so typing is not lost.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const dialog = this.#dialog;
      if (dialog?.open && event.target instanceof Node && dialog.contains(event.target) && !this.#combobox?.contains(event.target) && !this.#filters?.contains(event.target)) event.preventDefault();
    }, { capture: true });

    // Keys, before the combobox's own (capture): Enter never submits and never repeats a command; Escape clears the text, then closes the dialog.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const dialog = this.#dialog;
      if (!dialog?.open || !(event.target instanceof Node) || !dialog.contains(event.target) || event.isComposing) return;
      // Tab moves between the palette's stops, in the user's order, wrapping; a control of the author's that is none of them keeps the browser's Tab.
      if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.defaultPrevented) {
        const stops = this.#stops(), at = stops.findIndex(([el]) => el.contains(/** @type {Node} */ (event.target)));
        if (at < 0) return;
        event.preventDefault();
        stops[(at + (event.shiftKey ? stops.length - 1 : 1)) % stops.length][1]();
        return;
      }
      // Escape on the text is heard even when prevented: the combobox's open list (a layer of core/dismiss.js) took it first and closed, and
      // prevented it. On anything else in the dialog a prevented Escape was another layer's (an author's popup), and the palette leaves it.
      if (event.key === 'Escape') {
        if (event.defaultPrevented && event.target !== this.#text) return;
        event.preventDefault();
        const combobox = /** @type {any} */ (this.#combobox);
        // A repeat of the Escape that cleared: the combobox's list took it and closed; it opens again on every command.
        if (this.#escapeHeld) { if (combobox && combobox.value === '' && combobox.editable) combobox.open = true; return; }
        if (combobox && combobox.value !== '' && combobox.editable) { this.#escapeHeld = true; this.#clear(); if (event.target === this.#list) combobox.focus(); return; }
        this.close();
        return;
      }
      if (event.defaultPrevented) return;
      // Left and Right on the empty text move the filter; Right is forward unless the text runs right to left.
      if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && event.target === this.#text && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        const combobox = /** @type {any} */ (this.#combobox);
        if (!combobox || combobox.value !== '') return;
        const rtl = /** @type {Element} */ (event.target).matches(':dir(rtl)');
        if (this.#step((event.key === 'ArrowRight') !== rtl)) event.preventDefault();
        return;
      }
      if (event.key === 'Enter') {
        const text = this.#text, list = this.#list;
        if ((event.target !== text && event.target !== list) || event.altKey || event.ctrlKey || event.metaKey) return;
        const id = text?.getAttribute('aria-expanded') !== 'true' ? null : event.target === list ? list?.getAttribute('aria-activedescendant') : text.getAttribute('aria-activedescendant');
        const option = id ? this.ownerDocument.getElementById(id) : null;
        event.preventDefault();
        if (!option || this.#refuses(option)) return;
        this.#run(option, true);
      }
    }, { capture: true });


    // A press on a filter button: the toggle group fires input and change, and the filter follows.
    this.listen(this, 'change', (/** @type {Event} */ event) => { if (event.target === this.#filters) this.#filter(); });

    // After a command by Enter, until its keyup, no Enter keydown does anything: focus is on the trigger by now, and a repeat would press it.
    const doc = this.ownerDocument;
    // The shortcut: a keydown in the document, after every handler before the document's bubble, that is exactly it.
    this.listen(doc, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const shortcut = /** @type {any} */ (this).shortcut;
      if (!shortcut || event.defaultPrevented || event.repeat || event.isComposing || !isShortcut(event, shortcut)) return;
      event.preventDefault();
      this.open();
    });
    this.listen(doc, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (this.#enterHeld && event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); }
    }, { capture: true });
    this.listen(doc, 'keyup', (/** @type {KeyboardEvent} */ event) => { if (event.key === 'Enter') this.#enterHeld = false; if (event.key === 'Escape') this.#escapeHeld = false; }, { capture: true });
    this.listen(doc.defaultView ?? window, 'blur', () => { this.#enterHeld = false; this.#escapeHeld = false; });

    // The browser closed it (Escape's close request, a form method=dialog): the close event does not bubble.
    this.listen(this, 'close', () => { if (this.#dialog?.open) return; const combobox = /** @type {any} */ (this.#combobox); if (combobox && 'open' in combobox) combobox.open = false; this.#finish(); }, { capture: true });

    this.effect(() => { this.phrase('noResults'); this.#sayEmpty(this.#dialog?.querySelector(':scope > [data-part="empty"]')); });
    this.#sync();
    this.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'value', 'aria-pressed', 'data-filter', 'readonly'] }, () => { this.#sync(); });
    // The connection's end: what a press and an opening left is dropped.
    this.effect(() => () => {
      this.#enterHeld = false;
      this.#escapeHeld = false;
      this.#opened = false;
      this.#opener = null;
    });
  }
}
