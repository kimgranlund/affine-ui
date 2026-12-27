// @ts-check
/**
 * <ui-combobox name="city" aria-label="City" placeholder="Type a city">
 *   <div data-part="list"><ui-option>Amsterdam</ui-option><ui-option>Berlin</ui-option><ui-option>Bern</ui-option></div>
 * </ui-combobox>
 * The WAI-ARIA combobox with list autocomplete and manual selection, grown from UITextElement (read text-field/text-field.js for the value, the
 * editing, the events and the validity). The element is the form control and the box; its created text part is typed into and carries
 * role combobox, aria-autocomplete="list", aria-expanded, aria-controls and aria-activedescendant. The author writes the list part,
 * <div data-part="list">, holding ui-option elements at any depth; the element gives it role listbox, an id, a name (the element's own) and
 * popover="manual", names the box for it (anchorPopup, ../../core/popup.js: its minimum width), places it by script (../select/side.js, D194) and shows it while open. Nothing is moved or copied.
 * The options read it through SelectContext (../option/context.js), as they read a ui-select or a ui-listbox.
 *
 * The value is the text, as in ui-input: free text, submitted under `name`. Choosing an option writes the option's value into the text,
 * which is its text unless it has a value attribute, as a native <datalist> does; an option whose value is '' clears the text. An option is
 * :state(selected) while its value is the text. The filter: an option is shown when its text or its value contains the text anywhere, ignoring
 * case and the spaces around it; with no text every option is shown. The element writes `hidden` on the options the filter leaves out, and
 * takes off only what it wrote: an option the author hid, or one inside a hidden element in the list, stays hidden and is never active,
 * chosen by a key or listed by items(). Options may be in groups with a drawn label, as in ui-listbox (groupNamer, ../option/context.js); a group with no option shown is not drawn. While a composition runs the filter keeps the text it had at compositionstart.
 *
 * Its value changes through the change path (UIElement.proposeChange, ../../core/element.js), key `value`:
 *   typing, paste, drop, composition, setValue(), clear()   as in ui-input (reason `input-change` or `imperative`).
 *   choosing an option     a click on it, or Enter while it is active: the list closes, then beforechange with reason `item-press` and the
 *                          event, then input and change. A refusal leaves the text; the list stays closed.
 * Keys, on the text part (focus never leaves it; the active option is named by aria-activedescendant):
 *   typing                 filters, opens the list when an option is shown and closes it when none is, and makes the first shown enabled
 *                          option active (none when the text is empty), so Enter then chooses it.
 *   Down, Up               closed: open on the first, or the last, shown enabled option. Open: the next, or the previous, wrapping.
 *   Alt+Down               opens with no option active. Alt+Up closes.
 *   Enter                  open with an active option: chooses it. Open with none: only closes the list. Either way the keydown is prevented
 *                          (no commit, no submit) and its repeats are swallowed until it is released. Closed: as in ui-input.
 *   Escape                 open: closes (dismissable, ../../core/dismiss.js, so it is taken before any layer outside). Closed: nothing.
 *   Left, Right, Home, End move the caret, as in a text field, and leave no option active.
 * A press in the box opens the list; a press on the created chevron part (role button, out of the tab order, named and pointing at the list
 * as the APG example's button) opens or closes it; a press on an option chooses it and keeps the focus in the text. A press outside or focus
 * leaving closes it. Disabled or readonly, it never opens. The active option is shown (:state(active)) only while the list is open; one that leaves,
 * is hidden or becomes disabled is dropped. Each move scrolls the list, never the page, to show it.
 * `open` is a property and state, not a change key: writing it opens or closes the list (it opens only with a shown option). The list
 * follows the browser's live :popover-open: a list hidden by the page or by leaving the document is closed. items() lists the shown options.
 * An option's label is its text less an end part's (optionLabel, ../option/context.js): the filter and items() read it.
 *
 * `complete` (a boolean prop and attribute; nothing with `multiple`): while the list is open and the active option's value starts with the text, ignoring case, the rest of
 * it is drawn after the text (data-completion on the text part, read by the stylesheet), so it is never in the value, the undo stack or a copy. Typing then makes the first shown enabled option
 * that starts with the text active, before one that only contains it. Right (Left in a right-to-left box) or End with the caret at the end chooses it, as Enter does.
 *
 * `embedded` (a boolean property, no attribute; :state(embedded)): the list is not a popup. It gets no popover attribute (one this element wrote is taken off), is not anchored,
 * stepped or put in the top layer, and is drawn where the page's CSS puts it (block-command lays it out in its dialog), shown while open.
 * It is no layer of the dismiss stack: a press outside or focus leaving does not close it; Escape on the text closes it, unless a handler
 * before the element's own prevented it; Alt+Up closes it too. A pointer moving over an enabled row makes it active (the event's word that
 * nothing moved, a list scrolled under a still mouse, does not), so Enter runs what is under the pointer, as in a select.
 * A drawn embedded list also takes focus (tabindex="-1", unless the author wrote one; a layer moves focus to it, block-command by Tab). With focus
 * on it, it is a listbox with its own aria-activedescendant (the text part's is taken off): focus arriving makes the first shown enabled option
 * active when none is; Down and Up move the active option, wrapping; Home and End go to the first and the last; Enter chooses it, as on the
 * text; Escape closes the list and focus goes back to the text; a printable character (no Ctrl, Meta or Alt) sends focus to the text, caret
 * at the end, and the browser types it there.
 *
 * `multiple` (a boolean prop and attribute): the APG combobox with a multi-select listbox. The text is then only the filter; the choice is
 * `values`, a frozen array of option values in the order they were chosen, each once (a property only, never written to the DOM; a value
 * no drawn option has is kept and not read, as in ui-listbox). The list carries aria-multiselectable="true" and each chosen option reads
 * :state(selected) and aria-selected="true", on its own ground. Choosing an option (a click, or Enter while it is active) toggles its value
 * and keeps the list open, through the change path with key `values` (reason `item-press`); a toggle that went through empties the text by a
 * property write (no event), so every option shows again; the toggled option is the active one (a click makes it so, as in ui-listbox). The created chips part, before the text, holds
 * one chip per value: a span with role button, tabindex="-1", aria-label "Remove <label>" and the option's label, which a press removes
 * (reason `press`; the focus stays in the text and the list does not open). Backspace on empty text removes the last chip (reason
 * `input-change`); its repeats do not, so a held Backspace that empties the text stops there. The form gets one entry per value under `name`
 * and nothing with none; required means none chosen; a form reset and restore() put `values` back ([] and what the browser kept). With
 * `multiple` off nothing of this is written: no chips part (one made earlier is hidden) and no aria-multiselectable. :state(chosen) while `values`
 * is not empty. setValues(list), an action (reason `imperative`), chooses the options a list of values or labels names; an agent reads `values`.
 */
import { UITextElement } from '../text-field/text-field.js';
import { signal, untracked } from '../../core/signals.js';
import { anchorPopup, showPopup, stepWidth, relayToggle } from '../../core/popup.js';
import { sidePopup } from '../select/side.js';
import { dismissable } from '../../core/dismiss.js';
import { disabledOf } from '../../core/roving.js';
import { reveal } from '../../core/fit.js';
import { SelectContext, groupNamer, labelOver, markGroups, optionLabel } from '../option/context.js';
import { CARET_UP_DOWN, X } from '../icon/marks.js';

let serial = 0;
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };
/** @param {readonly string[]} a @param {readonly string[]} b */
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const NONE = Object.freeze(/** @type {string[]} */ ([]));

export class UICombobox extends UITextElement {
  static phrases = { removeChip: 'Remove {label}', selectItem: 'Please select an item in the list.' };
  static props = { embedded: { type: Boolean, attribute: false }, multiple: Boolean, complete: Boolean, flush: Boolean, open: { type: Boolean, attribute: false } };
  /** Its ends take affixes: the base marks :state(affix-start) and :state(affix-end) (../text-field/text-field.js, D85). */
  static ends = true;
  static parts = {
    text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'combobox' } },
    chevron: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'button', tabindex: '-1' } },
    chips: { tag: 'span', at: /** @type {const} */ ('end') },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); setValue and clear are UITextElement's (the text). `open` is state.
   *  With `multiple` the choice's key is `values`, listed under state, and setValues() sets it. */
  static agent = Object.freeze({ component: 'combobox', key: 'value', state: Object.freeze(['open', 'placeholder', 'required', 'values', 'multiple']), actions: Object.freeze(['setValue', 'clear', 'setValues']), items: 'items' });

  #open = signal(false);
  /** @type {import('../../core/signals.js').Signal<HTMLElement | null>} */
  #active = signal(/** @type {HTMLElement | null} */ (null));
  /** Bumped when an option is added, removed, relabelled, disabled, hidden or given a value. */
  #tick = signal(0);
  #composing = signal(false);
  /** Where the pointer last moved over an option: a move to the same point is none. */
  #px = NaN;
  #py = NaN;
  /** Focus is on an embedded list. */
  #listFocused = signal(false);
  /** The text at compositionstart: the filter keeps it until compositionend. */
  #frozen = signal('');
  /** The lists this element named: their name follows the element's; any other list keeps the author's. @type {WeakSet<Element>} */
  #named = new WeakSet();
  /** The options this element hid: only these are shown again. @type {WeakSet<Element>} */
  #mine = new WeakSet();
  /** The last click that reached the element, heard in capture: an option's click passes no event to pick. @type {Event | undefined} */
  #click;
  /** An Enter chose an option and has not been released: its repeats are swallowed (they would commit and submit on a closed list). */
  #held = false;
  /** With `multiple`: the values written, in the order chosen. @type {import('../../core/signals.js').Signal<readonly string[]>} */
  #chosen = signal(NONE);

  get #multiple() { return !!this.multiple; }

  /** With `multiple`: the chosen values, in the order chosen, each once, those a drawn option has (the filter hides none of them). Reactive.
   *  Without, []. Writing it sets the choice and fires no event. @returns {readonly string[]} */
  get values() {
    const kept = this.#chosen.value;
    if (!this.#multiple || !kept.length) return NONE;
    const list = this.list;
    if (!list) return NONE;
    const known = new Set(this.#all().filter((o) => !this.#hiddenByAuthor(o, list)).map((o) => this.#valueOf(o)));
    return Object.freeze(kept.filter((v, i) => known.has(v) && kept.indexOf(v) === i));
  }
  set values(list) {
    this.#chosen.value = Object.freeze([...(list ?? [])].map(String));
    this.publish();
  }

  /** @returns {string | File | FormData | null} */
  formValue() {
    if (!this.#multiple) return super.formValue();
    const values = this.values, name = this.name;
    if (!values.length) return null;
    const data = new FormData();
    if (name) for (const v of values) data.append(name, v);
    return data;
  }

  /** @returns {import('../../core/form.js').Problem | null} */
  problem() {
    if (!this.#multiple) return super.problem();
    const anchor = /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="text"]')) ?? undefined;
    return this.required && !this.values.length ? { flags: { valueMissing: true }, message: this.phrase('selectItem'), anchor } : null;
  }

  /** @param {string | File | FormData | null} state */
  restore(state) {
    if (this.#multiple && state instanceof FormData) { this.values = /** @type {string[]} */ (state.getAll(this.name).filter((v) => typeof v === 'string')); return; }
    if (this.#multiple && state === null) { this.values = NONE; return; }
    super.restore(state);
  }

  formResetCallback() { this.#chosen.value = NONE; super.formResetCallback(); }

  /** With `multiple`: proposes a new choice, key `values`. @param {readonly string[]} next @param {import('../../core/change.js').ChangeReason} reason @param {Event} [event] */
  #propose(next, reason, event) {
    if (!this.editable) return false;
    const frozen = Object.freeze([...next]);
    if (same(frozen, this.values)) return false;
    return this.proposeChange('values', frozen, { reason, event, write: (v) => { this.values = v; } });
  }

  /** An action, with `multiple`: chooses the options a list of values or labels names (each by value, else by label ignoring case), in the list's
   *  order; disabled, author-hidden and unknown ones are left out. Reason `imperative`. Without `multiple`, or naming nothing it can choose
   *  while the list is not empty, false. @param {string[]} list @returns {boolean} True if the values changed. */
  setValues(list) {
    if (!this.#multiple || this.isDisabled) return false;
    const box = this.list;
    const drawn = box ? this.#all().filter((o) => !this.#hiddenByAuthor(o, box) && !this.#off(o)) : [];
    const find = (/** @type {string} */ t) => drawn.find((o) => this.#valueOf(o) === String(t)) ?? drawn.find((o) => this.#labelOf(o).toLowerCase() === String(t).trim().toLowerCase());
    const found = [...(list ?? [])].map(find).filter((o) => !!o).map((o) => this.#valueOf(/** @type {HTMLElement} */ (o)));
    if (!found.length && list?.length) return false;
    return this.#propose(found.filter((v, i) => found.indexOf(v) === i), 'imperative');
  }

  /** The chips part, created before the text when there is none. @returns {HTMLElement} */
  #chipsPart() {
    const chips = /** @type {HTMLElement} */ (this.ensurePart('chips'));
    // A part this element created goes before the text, after an author's leading icon and the list; one the author wrote stays where it is.
    const part = this.textPart;
    if (chips.hasAttribute('data-created') && chips.nextElementSibling !== part) this.insertBefore(chips, part);
    return chips;
  }

  /** The author's list part, or null. @returns {HTMLElement | null} */
  get list() { this.#tick.value; return this.querySelector(':scope > [data-part="list"]'); }

  /** Whether the list is showing. Writing it opens (only with a shown option, never disabled or readonly) or closes the list; it fires no event. */
  get open() { return this.#open.value; }
  set open(value) {
    if (!value) { this.#open.value = false; return; }
    if (this.editable && this.options.length) this.#open.value = true;
  }

  /** The text the filter reads: the value, or what it was at compositionstart while a composition runs. Reactive. */
  #query() { return (this.#composing.value ? this.#frozen.value : this.value).trim().toLowerCase(); }

  /** @param {HTMLElement} option An option not upgraded yet reads its value attribute, else its text. */
  #valueOf(option) { const own = /** @type {any} */ (option).value; return own !== undefined ? own : option.getAttribute('value') ?? this.#labelOf(option); }
  /** @param {HTMLElement} option */
  #labelOf(option) { return optionLabel(option); }
  /** @param {HTMLElement} option */
  #off(option) { return disabledOf(option); }
  /** @param {HTMLElement} option @param {string} q */
  #matches(option, q) { return !q || this.#labelOf(option).toLowerCase().includes(q) || this.#valueOf(option).toLowerCase().includes(q); }
  /** Hidden by the author: the option itself (not by this element), or an element between it and the list. @param {HTMLElement} option @param {HTMLElement} list */
  #hiddenByAuthor(option, list) {
    if (option.hidden && !this.#mine.has(option)) return true;
    for (let el = option.parentElement; el && el !== list; el = el.parentElement) if (/** @type {HTMLElement} */ (el).hidden) return true;
    return false;
  }

  /** Every option in the list, drawn or not. @returns {HTMLElement[]} */
  #all() { const list = this.list; return list ? /** @type {HTMLElement[]} */ ([...list.querySelectorAll('ui-option')]) : []; }

  /** The options shown, in order: not hidden by the author and kept by the filter. Reactive. @returns {HTMLElement[]} */
  get options() {
    const list = this.list, q = this.#query();
    if (!list) return [];
    return this.#all().filter((o) => !this.#hiddenByAuthor(o, list) && this.#matches(o, q));
  }

  /** The shown options a key may land on. */
  #enabled() { return this.options.filter((o) => !this.#off(o)); }

  /** What an agent may choose among: the options shown. @returns {{ value: string, label: string, disabled?: boolean }[]} */
  items() { return this.options.map((o) => ({ value: this.#valueOf(o), label: this.#labelOf(o), ...(this.#off(o) && { disabled: true }) })); }

  /** A combobox that leaves the document is closed: the browser hides a removed popover with no toggle event. */
  disconnectedCallback() { this.#open.value = false; this.#composing.value = false; super.disconnectedCallback(); }

  /** Whether the list is drawn in the page, not as a popup. */
  get #embedded() { return !!this.embedded; }

  /** Whether the list is showing: an embedded one while open, a popup while the browser shows it. @param {HTMLElement} list */
  #showing(list) { return this.#embedded ? this.#open.peek() : list.matches(':popover-open'); }

  /** The record follows the live state: a list hidden by the page or the browser (removed, hidePopover()) is closed here too. */
  #live() { if (this.#open.peek() && !this.#embedded && !this.list?.matches(':popover-open')) this.#open.value = false; }

  /** Opens with `option` active, or none, when an option is shown; never disabled or readonly. @param {HTMLElement | null} option */
  #openAt(option) {
    if (!this.editable || !this.options.length) return;
    this.#active.value = option;
    if (this.#open.peek()) { if (option) this.#reveal(option); return; }
    this.#open.value = true;
  }

  /** Makes `option` the active one and scrolls the list to show it. @param {HTMLElement} option */
  #moveTo(option) {
    this.#active.value = option;
    this.#reveal(option);
  }

  /** Scrolls the list, and only the list, by the least that shows `option` with the list's padding kept clear, and the label over it first (labelOver, ../option/context.js). @param {HTMLElement} option */
  #reveal(option) {
    const list = this.list, how = /** @type {const} */ ({ axis: 'y', clear: 'padding' });
    if (!list || !this.#showing(list)) return;
    const label = labelOver(option);
    if (label) reveal(label, { box: list, ...how });
    reveal(option, { box: list, ...how });
  }

  /** Chooses an option: the list closes, then its value is proposed as the text (not when readonly). @param {HTMLElement} option @param {Event} [event] */
  #choose(option, event) {
    if (this.isDisabled || this.#off(option)) return;
    const v = this.#valueOf(option);
    if (this.#multiple) {
      // Toggled into or out of the values; the list stays open. A toggle that went through empties the filter, silently.
      const now = this.values;
      // The chosen option becomes the active one, as a click in ui-listbox makes it.
      this.#active.value = option;
      if (this.#propose(now.includes(v) ? now.filter((x) => x !== v) : [...now, v], 'item-press', event) && this.value !== '') this.value = '';
      return;
    }
    this.#open.value = false;
    if (!this.editable) return;
    this.proposeText(v, { reason: 'item-press', event, touch: true, announce: 'commit', input: { inputType: 'insertReplacementText', data: v } });
  }

  /** Names the list, or the chevron, from the element's own name, as the text part has it: aria-labelledby, else aria-label (the APG example names
   *  its button with the combobox's label). A name the author wrote on it stays. @param {HTMLElement} list */
  #nameList(list) {
    if (!this.#named.has(list) && (list.hasAttribute('aria-label') || list.hasAttribute('aria-labelledby'))) return;
    const part = this.textPart;
    const by = part.getAttribute('aria-labelledby') || null, text = by ? null : part.getAttribute('aria-label') || null;
    put(list, 'aria-labelledby', by);
    put(list, 'aria-label', text);
    this.#named.add(list);
  }

  /** What `complete` adds to the text: the rest of a value that starts with it, ignoring case; '' for any other. @param {HTMLElement | null} option */
  #rest(option) {
    const text = this.value;
    if (!option || !this.complete || this.#multiple || !text) return '';
    const v = this.#valueOf(option);
    return v.length > text.length && v.slice(0, text.length).toLowerCase() === text.toLowerCase() ? v.slice(text.length) : '';
  }

  /** Whether the caret is after the last character of the text, with nothing selected. */
  #caretLast() {
    const at = getSelection(), part = this.textPart;
    if (!at?.isCollapsed || !at.anchorNode || !part.contains(at.anchorNode)) return false;
    const after = document.createRange();
    after.selectNodeContents(part);
    after.setStart(at.anchorNode, at.anchorOffset);
    return after.toString() === '';
  }

  /** The text part's input event whose edit the change path refused: its text is put back, so the list does not open. @type {Event | null} */
  #refused = null;

  /** @param {string} value @param {Parameters<UITextElement['proposeText']>[1]} options */
  proposeText(value, options) {
    const done = super.proposeText(value, options);
    this.#refused = !done && options.event?.type === 'input' && value !== this.value ? options.event : null;
    return done;
  }

  /** After a user edit or a composition: the first shown enabled option is active (none with empty text), and the list is open exactly when an
   *  option is shown. A refused edit changes nothing. @param {Event} event */
  #edited(event) {
    if (event === this.#refused) { this.#refused = null; return; }
    if (!this.editable || this.#composing.peek()) return;
    const on = this.#query() ? this.#enabled() : [], first = on.find((o) => this.#rest(o)) ?? on[0] ?? null;
    this.#active.value = first;
    this.#open.value = this.options.length > 0 && this.ownerDocument.activeElement === this.textPart;
    if (first) this.#reveal(first);
  }

  connected() {
    this.use(() => relayToggle(this, () => (this.#embedded ? null : this.list)));
    const part = this.textPart;
    put(part, 'aria-autocomplete', 'list');
    const chevron = /** @type {HTMLElement} */ (this.ensurePart('chevron'));
    if (!chevron.firstChild) chevron.innerHTML = `<svg viewBox="0 0 256 256" aria-hidden="true" focusable="false"><path d="${CARET_UP_DOWN}"></path></svg>`;
    this.#nameList(chevron);
    const shown = this.computed(() => (this.#open.value && !this.isDisabled ? this.#active.value : null));
    this.provide(SelectContext, {
      isSelected: (option) => (this.#multiple ? this.values.includes(this.#valueOf(option)) : this.#valueOf(option) === this.value),
      active: shown,
      disabled: this.computed(() => this.isDisabled),
      pick: (option) => { const e = this.#click; this.#choose(option, e && e.eventPhase !== Event.NONE ? e : undefined); },
      // A popup's active option follows the keys only: a pointer moving over a row changes nothing. An embedded list's follows the pointer too.
      activate: (option, x, y, still) => {
        // As the select's: only a pointer that moved, to another point than the last it reported (a list drawn or scrolled under a still mouse is not a move).
        const moved = !still && (x !== this.#px || y !== this.#py);
        this.#px = x;
        this.#py = y;
        if (!moved || !this.#embedded || !this.#open.peek() || this.isDisabled || this.#off(option) || !this.options.includes(option)) return;
        if (this.#active.peek() !== option) this.#active.value = option;
      },
    });

    // The list's role, id, popover and name, and the text part's pointers to it.
    this.effect(() => {
      const list = this.list;
      if (list) {
        put(list, 'role', 'listbox');
        // An embedded list is no popover: the one this element wrote comes off (it upgraded before the embedded attribute was written).
        put(list, 'popover', this.#embedded ? (list.getAttribute('popover') === 'manual' ? null : list.getAttribute('popover')) : 'manual');
        if (!list.id) list.id = `ui-combobox-list-${++serial}`;
        this.#nameList(list);
        put(list, 'aria-multiselectable', this.#multiple ? 'true' : null);
      }
      put(part, 'aria-controls', list ? list.id : null);
      put(chevron, 'aria-controls', list ? list.id : null);
    });
    this.effect(() => { this.state('embedded', this.#embedded); });
    this.effect(() => { this.state('chosen', this.values.length > 0); });
    this.effect(() => { put(part, 'aria-expanded', String(this.#open.value)); put(chevron, 'aria-expanded', String(this.#open.value)); this.state('open', this.#open.value); });
    this.effect(() => { const a = shown.value, onList = this.#listFocused.value; put(part, 'aria-activedescendant', a?.id && !onList ? a.id : null); });
    // The rest of the active option, for the stylesheet to draw after the text; none while a composition runs.
    this.effect(() => { void this.#tick.value; put(part, 'data-completion', this.#composing.value ? null : this.#rest(shown.value) || null); });
    this.effect(() => () => put(part, 'data-completion', null));
    // An embedded list takes focus (by script, or by a layer's Tab): its own aria-activedescendant names the active option while it has focus.
    this.effect(() => {
      const list = this.list, embedded = this.#embedded, a = shown.value, onList = this.#listFocused.value;
      if (!list) return;
      if (embedded && !list.hasAttribute('tabindex')) list.setAttribute('tabindex', '-1');
      put(list, 'aria-activedescendant', embedded && onList && a?.id ? a.id : null);
    });

    // The filter, written as `hidden` on the options it leaves out; only what this element hid is shown again.
    this.effect(() => {
      const list = this.list, q = this.#query();
      if (!list) return;
      for (const o of this.#all()) {
        const keep = this.#matches(o, q);
        if (keep && this.#mine.has(o)) { this.#mine.delete(o); o.hidden = false; }
        else if (!keep && !o.hidden) { this.#mine.add(o); o.hidden = true; }
      }
    });
    this.effect(() => () => { for (const o of this.#all()) if (this.#mine.has(o)) { this.#mine.delete(o); o.hidden = false; } });

    // Closed while disabled or readonly, or when no option is shown; an active option that left, was hidden or became disabled is dropped.
    // An embedded list that has focus when it goes (every option hidden, or the field made read-only) would take focus to the body with it
    // (it is display: none once closed): focus goes back to the text part, which the list had it from.
    this.effect(() => {
      if (!this.#open.value || (this.editable && this.options.length)) return;
      this.#open.value = false;
      untracked(() => { const list = this.list; if (this.#embedded && list && list.contains(this.ownerDocument.activeElement)) part.focus(); });
    });
    this.effect(() => {
      const active = this.#active.value, options = this.options;
      if (active && (!options.includes(active) || this.#off(active))) this.#active.value = null;
    });

    // With `multiple`: one chip per value in the chips part, rewritten only when the values or their labels differ from what it holds.
    // Without, no chips part is made, and one made earlier is hidden.
    this.effect(() => {
      if (!this.#multiple) {
        const old = this.querySelector(':scope > [data-part="chips"]');
        if (old && !(/** @type {HTMLElement} */ (old)).hidden) /** @type {HTMLElement} */ (old).hidden = true;
        return;
      }
      const values = this.values, options = this.#all();
      const want = values.map((v) => { const o = options.find((x) => this.#valueOf(x) === v); const label = o ? this.#labelOf(o) : v; return [v, label, this.phrase('removeChip', { label })]; });
      untracked(() => {
        const chips = this.#chipsPart();
        if (chips.hidden) chips.hidden = false;
        const have = [...chips.children];
        if (have.length === want.length && have.every((c, i) => c.getAttribute('data-value') === want[i][0] && c.textContent === want[i][1] && c.getAttribute('aria-label') === want[i][2])) return;
        chips.replaceChildren(...want.map(([v, label, name]) => {
          const chip = document.createElement('span');
          chip.setAttribute('role', 'button');
          chip.setAttribute('tabindex', '-1');
          chip.setAttribute('data-value', v);
          chip.setAttribute('aria-label', name);
          const text = document.createElement('span');
          text.textContent = label;
          chip.append(text);
          chip.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 256 256" aria-hidden="true" focusable="false"><path d="${X}"></path></svg>`);
          return chip;
        }));
      });
    });
    // The form value follows the values, which options coming and going change too.
    this.effect(() => { if (this.#multiple) { void this.values; untracked(() => this.publish()); } });

    // Writes in the chips part are this element's own: they bump nothing.
    const mine = (/** @type {Node} */ node) => { const chips = this.querySelector(':scope > [data-part="chips"]'); return !!chips && chips.contains(node); };
    this.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'disabled', 'hidden', 'data-part'] },
      (records) => records.some((r) => r.target !== part && !part.contains(r.target) && !mine(r.target)), { count: this.#tick });
    // A group's label part names it (the listbox's, L-440); a group the filter empties is not drawn (combobox.css).
    const nameGroups = groupNamer(this);
    nameGroups();
    this.observe(this, { childList: true, subtree: true }, nameGroups);
    // A group left with no option drawn is not drawn either, its label with it, whatever hid them: read again as the list opens, for a rule no mutation tells of.
    markGroups(this);
    this.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] },
      (records) => { if (records.some((r) => r.type === 'childList' || (r.target instanceof Element && r.target.closest('[role="group"]')))) markGroups(this); });
    this.observe(part, { attributes: true, attributeFilter: ['aria-label', 'aria-labelledby'] }, () => { const list = this.list; if (list) this.#nameList(list); this.#nameList(chevron); });

    // Open: the list in the top layer, placed against the box by script, and one layer of the document's stack (Escape, a press outside, focus leaving).
    // Embedded: the list is drawn where it is (CSS shows it by the state open), and the element only shows the active option.
    this.effect(() => {
      if (!this.#open.value) return;
      const embedded = this.#embedded;
      return untracked(() => {
        const list = this.list;
        if (!list) { this.#open.value = false; return; }
        this.#nameList(list);
        markGroups(this);
        if (embedded) {
          const active = this.#active.peek();
          if (active) this.#reveal(active);
          return () => { this.#active.value = null; };
        }
        const release = anchorPopup(list, this);
        this.hold(showPopup(list).catch(() => {}));
        if (!list.matches(':popover-open')) { release(); this.#open.value = false; return; }
        stepWidth(list);
        const unside = sidePopup(list, this, () => { this.#open.value = false; });
        const active = this.#active.peek();
        if (active) this.#reveal(active);
        const undismiss = dismissable(list, { anchor: this, onDismiss: () => { this.#open.value = false; } });
        return () => {
          undismiss();
          unside();
          this.#active.value = null;
          if (list.matches(':popover-open')) list.hidePopover();
          release();
        };
      });
    });
    // The browser or the page hid the list: the record follows the live state, never event.newState.
    this.listen(this, 'toggle', (/** @type {Event} */ event) => { if (event.target === this.list) this.#live(); }, { capture: true });

    this.listen(this, 'click', (event) => { this.#click = event; }, { capture: true });
    // Focus on an embedded list: the first shown enabled option is active when none is.
    this.listen(this, 'focusin', (/** @type {FocusEvent} */ event) => {
      if (!this.#embedded || event.target !== this.list) return;
      this.#listFocused.value = true;
      if (!this.#open.peek()) this.#openAt(null);
      // A microtask later, and only if focus stayed: a dialog's showModal() focuses the list on its way to the text (it is the first focusable child), which is no arrival.
      const list = this.list;
      queueMicrotask(() => {
        if (this.ownerDocument.activeElement !== list || this.#active.peek()) return;
        const first = this.#enabled()[0];
        if (first) this.#moveTo(first);
      });
    });
    this.listen(this, 'focusout', (/** @type {FocusEvent} */ event) => { if (event.target === this.list) this.#listFocused.value = false; });
    // The keys of an embedded list with focus.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const list = this.list;
      if (!this.#embedded || !list || event.target !== list || event.defaultPrevented || this.isDisabled || event.isComposing) return;
      const key = event.key, on = this.#enabled(), active = this.#active.peek();
      if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        // Printable: focus goes to the text, caret at the end, before the browser's default inserts the character there.
        if (this.editable) this.focus();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
        event.preventDefault();
        if (!on.length) return;
        if (!this.#open.peek()) this.#openAt(null);
        const at = active ? on.indexOf(active) : -1;
        const next = key === 'Home' ? on[0] : key === 'End' ? on[on.length - 1] : key === 'ArrowDown' ? on[(at + 1) % on.length] : on[at <= 0 ? on.length - 1 : at - 1];
        this.#moveTo(next);
        return;
      }
      if (key === 'Enter') { event.preventDefault(); if (active && this.#open.peek()) { this.#choose(active, event); this.focus(); } return; }
      if (key === 'Escape') { event.preventDefault(); this.#open.value = false; this.focus(); }
    });

    // A press in the list keeps the focus in the text; a press elsewhere in the box focuses the text and opens the list.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      if (event.button !== 0) return;
      const target = /** @type {Node} */ (event.target);
      if (this.list?.contains(target)) { event.preventDefault(); return; }
      if (this.isDisabled) return;
      if (target !== part) { event.preventDefault(); this.focus(); }
    });
    // A press on the chevron opens or closes the list; anywhere else in the box it opens it.
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      if (this.isDisabled || this.list?.contains(/** @type {Node} */ (event.target))) return;
      // A press on a chip removes its value, and opens nothing.
      const chips = this.#multiple ? this.querySelector(':scope > [data-part="chips"]') : null;
      if (chips && chips.contains(/** @type {Node} */ (event.target))) {
        const chip = /** @type {Element} */ (event.target).closest('[data-value]');
        if (chip && chips.contains(chip)) { const v = chip.getAttribute('data-value'); this.#propose(this.values.filter((x) => x !== v), 'press', event); }
        return;
      }
      this.#live();
      if (chevron.contains(/** @type {Node} */ (event.target)) && this.#open.peek()) { this.#open.value = false; return; }
      if (!this.#open.peek()) this.#openAt(null);
    });

    // Typing: the text part's own input is the user's edits only (the base stops it from leaving the part, not from this listener).
    this.listen(part, 'input', (/** @type {Event} */ event) => this.#edited(event));
    this.listen(part, 'compositionstart', () => { this.#frozen.value = this.value; this.#composing.value = true; });
    // After the base's own compositionend, which has written what was composed.
    this.listen(part, 'compositionend', (/** @type {Event} */ event) => { this.#composing.value = false; this.#edited(event); });

    this.listen(part, 'keyup', (/** @type {KeyboardEvent} */ event) => { if (event.key === 'Enter') this.#held = false; });
    this.listen(part, 'blur', () => { this.#held = false; });
    this.listen(part, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || this.isDisabled || event.isComposing || event.keyCode === 229 || this.#composing.peek()) return;
      if (event.ctrlKey || event.metaKey) return;
      this.#live();
      const open = this.#open.peek(), key = event.key, active = this.#active.peek();
      if (key === 'Enter' && this.#held) { event.preventDefault(); return; }
      // With `multiple`, Backspace on empty text removes the last chip; a repeat does not, so a held Backspace stops at the empty text.
      if (key === 'Backspace' && this.#multiple && this.value === '' && !event.altKey && !event.shiftKey) {
        const now = this.values;
        if (now.length && this.editable) { event.preventDefault(); if (!event.repeat) this.#propose(now.slice(0, -1), 'input-change', event); }
        return;
      }
      if (event.altKey) {
        if (key === 'ArrowDown') { event.preventDefault(); if (!open) this.#openAt(null); }
        else if (key === 'ArrowUp' && open) { event.preventDefault(); this.#open.value = false; }
        return;
      }
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        const on = this.#enabled();
        if (!on.length) return;
        const down = key === 'ArrowDown';
        if (!open) { this.#openAt(down ? on[0] : on[on.length - 1]); return; }
        const at = active ? on.indexOf(active) : -1;
        this.#moveTo(down ? on[(at + 1) % on.length] : on[at <= 0 ? on.length - 1 : at - 1]);
        return;
      }
      if (key === 'Enter') {
        if (!open) return;
        // Open: Enter is the list's. It chooses the active option, or with none only closes the list: no commit, no submit, and its repeats are swallowed.
        event.preventDefault();
        this.#held = true;
        if (active) this.#choose(active, event);
        else this.#open.value = false;
        return;
      }
      // Escape: an open popup took it already (dismissable, in the capture phase). An open embedded list closes here. Closed, it is left alone: the text stays.
      if (key === 'Escape' && open && this.#embedded) { event.preventDefault(); this.#open.value = false; return; }
      // At the end of the text, a key that goes on takes the completion.
      if (open && !event.shiftKey && (key === 'End' || key === (this.matches(':dir(rtl)') ? 'ArrowLeft' : 'ArrowRight')) && this.#rest(active) && this.#caretLast()) {
        event.preventDefault();
        this.#choose(/** @type {HTMLElement} */ (active), event);
        return;
      }
      if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End') this.#active.value = null;
    });
  }
}
