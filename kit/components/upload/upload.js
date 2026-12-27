// @ts-check
/**
 * <ui-upload name="files" multiple accept=".pdf,image/*"></ui-upload>
 * A file control: a button part that opens the browser's file picker, and the element itself as a drop area for files.
 * D57 is the one named exception to D22: the element creates a hidden native <input type="file"> part (data-part="file"),
 * since a browser opens its picker only from one. A press on the button part calls click() on that input; the person sees kit parts only.
 * The input holds the chosen files (the element writes them back into it) and has no name and no `required`: the element submits
 * them itself, through its form value, and judges required itself.
 *
 * Parts, in this order: `button` (a span with role button, the one tab stop; the author's own, else created with the words
 * "Choose file" or "Choose files"), `list` (the chosen files' names, polite live text; while empty it draws `placeholder`, a hint),
 * `count` (how many files, "3 files", shown while there are two or more: the names may be cut where the row ends, the count never is),
 * `clear` (a span with role button, "Clear", shown while files are listed, a tab stop then) and `file` (the hidden input).
 * The element is a group and takes no focus: the drop area is not a tab stop of its own.
 *
 * Its value is `value`, a frozen array of File, empty when none: a property only. It changes only through the change path,
 * key `value`, reason `input-change` for files the picker returns or a drop, `press` for the clear part, `imperative` for clear().
 * The picker's and a drop's files are kept when `accept` takes them (a file name ending in a listed extension, or a MIME type
 * equal to one listed or under a listed `type/*`); without `multiple` only the first kept file is. A drop or a pick that keeps
 * none changes nothing. A property write, a form reset and a restore fire nothing.
 * Its form value: each file under `name` (a FormData), nothing while empty or unnamed. `required`: invalid while empty.
 * `pick()` opens the picker from a script, under the caller's user activation (D160).
 * Drop: while a drag that carries files is over it, it is :state(over) and accepts the drop (dragover is cancelled, a copy);
 * disabled, it still cancels dragover and drop, so the browser does not open the file in the tab, and changes nothing.
 */
import { UIFormElement } from '../../core/form.js';
import { UIElement } from '../../core/element.js';
import { press, tabStop } from '../shared.js';

/** @type {readonly File[]} The value while no file is chosen: one object, so writing an empty list twice is no change. */
const EMPTY = Object.freeze([]);

/** A list of files as the value holds it: a frozen array, EMPTY when empty. Anything that is not a File is left out. @param {unknown} list @returns {readonly File[]} */
const toFiles = (list) => {
  if (list == null || list === '' || typeof list !== 'object' || !(Symbol.iterator in list)) return EMPTY;
  const files = [.../** @type {Iterable<unknown>} */ (list)].filter((f) => f instanceof File);
  return files.length ? Object.freeze(/** @type {File[]} */ (files)) : EMPTY;
};

/**
 * Whether `accept` (the native attribute's syntax: comma-separated `.ext`, `type/*` or `type/subtype`) takes this file. Empty accepts any file.
 * @param {string} accept @param {File} file
 */
export const accepts = (accept, file) => {
  const tokens = accept.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase(), type = (file.type || '').toLowerCase();
  return tokens.some((t) => (t.startsWith('.') ? name.endsWith(t) : t.endsWith('/*') ? type.startsWith(t.slice(0, -1)) : type === t));
};

/** Whether a drag carries files. @param {DragEvent} event */
const carriesFiles = (event) => !!event.dataTransfer && [...event.dataTransfer.types].includes('Files');

export class UIUpload extends UIFormElement {
  static role = 'group';
  static phrases = { chooseFile: 'Choose file', chooseFiles: 'Choose files', clearFiles: 'Clear', fileCount: { one: '{count} file', other: '{count} files' }, fileMissing: 'Please choose a file.', filesMissing: 'Please choose one or more files.' };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js): an agent cannot give files, so its one action is clear(). */
  static agent = Object.freeze({ component: 'upload', key: 'value', state: Object.freeze(['accept', 'multiple', 'required']), actions: Object.freeze(['clear']) });
  static props = {
    value: { type: Array, default: EMPTY },
    accept: String,
    multiple: Boolean,
    placeholder: String,
  };
  static parts = {
    button: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { role: 'button' } },
    list: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-live': 'polite' } },
    count: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { hidden: '' } },
    clear: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'button', hidden: '' } },
    file: { tag: 'input', at: /** @type {const} */ ('end'), attrs: { type: 'file', hidden: '', tabindex: '-1', 'aria-hidden': 'true' } },
  };

  /** @returns {readonly File[]} */
  get value() { return this.prop('value').value; }
  /** A property write: an array or a FileList of File, or null or '' for none. It fires nothing. @param {unknown} list */
  set value(list) { this._write('value', toFiles(list)); }

  /** @returns {HTMLInputElement | null} */
  get #input() { return this.querySelector(':scope > [data-part="file"]'); }
  /** @param {string} name @returns {HTMLElement | null} */
  #part(name) { return this.querySelector(`:scope > [data-part="${name}"]`); }

  formValue() {
    const self = /** @type {any} */ (this), files = this.value;
    if (!self.name || !files.length) return null;
    const data = new FormData();
    for (const f of files) data.append(self.name, f);
    return data;
  }

  problem() {
    const self = /** @type {any} */ (this);
    if (!self.required || this.value.length) return null;
    return { flags: { valueMissing: true }, message: this.phrase(self.multiple ? 'filesMissing' : 'fileMissing'), anchor: this.#part('button') ?? undefined };
  }

  /** @param {string | File | FormData | null} state */
  restore(state) {
    const self = /** @type {any} */ (this);
    this.value = state instanceof FormData ? /** @type {File[]} */ (state.getAll(self.name)) : state instanceof File ? [state] : null;
  }

  /** An action: empties the list, reason `imperative`. @returns {boolean} False if it was disabled, already empty or refused. */
  clear() { return !this.isDisabled && this.proposeChange('value', EMPTY, { reason: 'imperative' }); }

  /**
   * Opens the browser's file picker, as a press on the button part does: it clicks the hidden input. The browser needs a user activation,
   * so call it from a click or key handler; with none the click is refused and nothing opens. Works while the element is hidden.
   * The files arrive by the usual beforechange, input and change, reason `input-change`. Not an agent action: an agent has no user activation.
   * @returns {boolean} False while disabled (nothing opens), true when the click was made.
   */
  pick() {
    const input = this.#input;
    if (this.isDisabled || !input) return false;
    input.click();
    return true;
  }

  /** Proposes the files a pick or a drop brought, as `accept` and `multiple` keep them. @param {File[]} files @param {Event} event */
  #choose(files, event) {
    const self = /** @type {any} */ (this);
    if (this.isDisabled) return false;
    let kept = files.filter((f) => accepts(self.accept, f));
    if (!self.multiple) kept = kept.slice(0, 1);
    if (!kept.length) return false;
    return this.proposeChange('value', Object.freeze(kept), { reason: 'input-change', event });
  }

  /** Writes the value into the hidden input, when it holds other files: the input holds what the element holds. */
  #hold() {
    const input = this.#input, files = this.value;
    if (!input) return;
    const now = [...(input.files ?? [])];
    if (now.length === files.length && now.every((f, i) => f === files[i])) return;
    if (!files.length) { input.value = ''; return; }
    const transfer = new DataTransfer();
    for (const f of files) transfer.items.add(f);
    input.files = transfer.files;
  }

  /** What the kit last wrote in the clear part (a field, so a reconnect remembers it). @type {string | null} */
  #clearWord = null;
  /** What the kit last wrote in the created button (a field, so a reconnect remembers it). @type {string | null} */
  #buttonWord = null;

  connected() {
    const self = /** @type {any} */ (this);
    const button = /** @type {HTMLElement} */ (this.ensurePart('button'));
    const list = /** @type {HTMLElement} */ (this.ensurePart('list'));
    const count = /** @type {HTMLElement} */ (this.ensurePart('count'));
    const clear = /** @type {HTMLElement} */ (this.ensurePart('clear'));
    const input = /** @type {HTMLInputElement} */ (this.ensurePart('file'));
    // An author's part that is a kit element (a ui-button) has its own role, keys and tab stop: the element gives those to a plain one only.
    const plain = (/** @type {HTMLElement} */ el) => !(el instanceof UIElement);
    for (const el of [button, clear]) {
      if (!plain(el)) continue;
      if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
      this.use(() => press(el, { disabled: () => this.isDisabled }));
    }
    // The created clear part's word is a phrase, rewritten only while it is still the kit's last write (a page's own text stays).
    this.effect(() => {
      if (!clear.hasAttribute('data-created')) return;
      const word = this.phrase('clearFiles');
      if (clear.textContent === '' || clear.textContent === this.#clearWord) { clear.textContent = word; this.#clearWord = word; }
    });

    // The created button's words follow `multiple` and the locale, rewritten only while they are still the kit's last write (a page's own text stays); an author's part is theirs.
    this.effect(() => {
      if (!button.hasAttribute('data-created')) return;
      const words = this.phrase(self.multiple ? 'chooseFiles' : 'chooseFile');
      if (button.textContent === '' || button.textContent === this.#buttonWord) { if (button.textContent !== words) button.textContent = words; this.#buttonWord = words; }
    });
    this.effect(() => {
      const off = this.isDisabled;
      if (plain(button)) { tabStop(button, off); const v = off ? 'true' : null; if (button.getAttribute('aria-disabled') !== v) { if (v) button.setAttribute('aria-disabled', v); else button.removeAttribute('aria-disabled'); } }
      if (plain(clear)) tabStop(clear, off);
      if (input.disabled !== off) input.disabled = off;
    });
    this.effect(() => { if (input.accept !== self.accept) input.accept = self.accept; });
    // The hint, drawn in the list part while it is empty (its CSS), so it gives way to the names and ends in an ellipsis as they do.
    this.effect(() => { if (list.getAttribute('data-placeholder') !== self.placeholder) list.setAttribute('data-placeholder', self.placeholder); });
    this.effect(() => { if (input.multiple !== !!self.multiple) input.multiple = !!self.multiple; });
    // How many, while there are two or more: the names may be cut, so the count says what the row cannot show. Plural by the locale.
    this.effect(() => {
      const n = this.value.length, words = n > 1 ? this.phrase('fileCount', { count: n }) : '';
      if (count.textContent !== words) count.textContent = words;
      if (count.hidden !== n < 2) count.hidden = n < 2;
    });
    // The names, as text; the clear part only while there is something to clear.
    this.effect(() => {
      const files = this.value;
      const text = files.map((f) => f.name).join(', ');
      if (list.textContent !== text) list.textContent = text;
      if (clear.hidden !== !files.length) clear.hidden = !files.length;
      this.state('empty', !files.length);
      this.#hold();
    });

    // The picker: a press on the button part clicks the hidden input, which opens it. Enter and Space reach here as a click (press()).
    this.listen(button, 'click', () => { this.pick(); });
    // What the picker returns. The input's own events are the element's business: no page hears them.
    for (const type of ['click', 'input', 'cancel']) this.listen(input, type, (/** @type {Event} */ e) => e.stopPropagation());
    this.listen(input, 'change', (/** @type {Event} */ e) => {
      e.stopPropagation();
      if (!this.#choose([...(input.files ?? [])], e)) this.#hold();
    });
    this.listen(clear, 'click', (/** @type {Event} */ e) => {
      if (this.isDisabled) return;
      const focused = clear.contains(document.activeElement);
      if (this.proposeChange('value', EMPTY, { reason: 'press', event: e }) && focused) button.focus();
    });

    // The drop area. A counter, not relatedTarget: a drag into a child fires its dragenter before the element's dragleave.
    let depth = 0;
    const over = (/** @type {boolean} */ on) => { if (!on) depth = 0; this.state('over', on); };
    this.listen(this, 'dragenter', (/** @type {DragEvent} */ e) => {
      if (!carriesFiles(e)) return;
      e.preventDefault();
      if (this.isDisabled) return;
      depth++;
      over(true);
    });
    this.listen(this, 'dragover', (/** @type {DragEvent} */ e) => {
      if (!carriesFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = this.isDisabled ? 'none' : 'copy';
    });
    this.listen(this, 'dragleave', (/** @type {DragEvent} */ e) => {
      if (!carriesFiles(e) || !depth) return;
      if (--depth === 0) over(false);
    });
    this.listen(this, 'drop', (/** @type {DragEvent} */ e) => {
      if (!carriesFiles(e)) return;
      e.preventDefault();
      over(false);
      this.#choose([...(e.dataTransfer?.files ?? [])], e);
    });
    this.effect(() => { if (this.isDisabled) over(false); });
    // The anchor of a required message is the button part, which exists only now.
    this.publish();
  }
}
