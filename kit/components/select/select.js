// @ts-check
/**
 * <ui-select name="region" placeholder="Choose a region">
 *   <ui-icon name="globe"></ui-icon>
 *   <div data-part="list"><ui-option value="eu">Europe</ui-option><ui-option value="us">United States</ui-option></div>
 * </ui-select>
 * The element is the select: form-associated, role combobox, with its own tab stop. It creates a value part (the
 * chosen option's text, or the placeholder, muted) and a chevron part after what the author wrote. The author writes
 * the list part with the options in it and nothing is moved or copied: the element gives the list role listbox, an id
 * and popover="manual", shows it under the box while open, and puts it away again.
 *
 * Options may be in groups, <div role="group"><div data-part="label">Europe</div><ui-option>…</ui-option></div>, as in ui-listbox: the label names its group (groupNamer, ../option/context.js) and is no option.
 *
 * `value` is a property only, never written to the DOM: the value of one chosen option, or '' when none is chosen. The chosen option
 * changes only at these moments. When the select first has options (at connect, or when they arrive for a select that had none; options
 * added in one task are settled together): the first option whose value is the value attribute (`defaultValue`), else none with a
 * placeholder, else the first enabled option. A pick: the first enabled option with the picked one's value (a later twin of a disabled one is chosen, never it). A write: the first option with that value, else none with a
 * placeholder, else the first enabled option. A form reset (made at once), or a change of the value attribute's text (it takes effect at once, so a write or pick after it in the same task wins; the
 * same text again is no change): as for the first options, against the list as it is then for a reset or a select out of the document, else when the observer delivers (at the next microtask checkpoint: list changes made in the same task after the attribute are seen with it); the form's value follows the attribute at once. While the document is being parsed the first options wait until parsing is done, the value read
 * live against the options so far, and the next four sentences hold only from then. The chosen option leaving the list (or its own value changing): none with a placeholder, else the first enabled option
 * as the list is then; but one that leaves while an option with its value arrives in the same observer delivery (a list rebuilt with fresh elements) hands
 * the choice to it, and one whose value is its text (no value attribute) keeps the choice when relabelled. At no other moment: an option added, or enabled or disabled, changes nothing
 * (except that when no option could be chosen and there is no placeholder, the first option that can be is chosen), and an option that appears later with
 * the value of the attribute or of an earlier write does not take the value over. With no options, a written value or the attribute is
 * the value, kept for the options to meet.
 * Its value changes through the change path (UIElement.proposeChange, ../../core/element.js), key `value`:
 *   a pick (click, Enter, Space, Alt+Up, Tab, or a release over an option)   beforechange with reason `item-press` and the event,
 *                                    then the write, the list closing, input and change; a refusal leaves the value and closes the list too;
 *   setValue(value or label)         an action: reason `imperative`, no event; the list stays as it is. It returns true if the value changed,
 *                                    false if it was disabled, named no enabled option, was no change or was refused.
 * setOpen(open) and close() are actions on the list: `open` is state, not a change key, so they fire no beforechange; the descriptor lists them. A property write, a form
 * reset, the settling of the choice and an option leaving fire nothing. `items()` lists the options for an agent.
 * Open: a mouse press on the box toggles the list (a touch or pen tap opens it on release: a scroll that starts on
 * the box does not), Enter or Space on the closed box opens it, Escape closes it, a press outside closes it, a click on an
 * enabled option picks it, and so does releasing the mouse over one after the press that opened the list. `open` is a
 * property too, and always says whether the list is showing: the list's own beforetoggle and toggle events, a move of the
 * select and a list part that goes or is replaced close it. The list is named for the box (anchorPopup, ../../core/popup.js: its minimum width), placed by script (side.js, D194: the room above and below measured, kept while it is open) and
 * is one layer of the document's stack while open (dismissable, ../../core/dismiss.js: Escape, a press outside, focus leaving); both stop when it closes or the element leaves. A box that scrolls out of
 * view in a scrolling ancestor closes it (an IntersectionObserver, not a fourth listener).
 * The active option (the one aria-activedescendant names, shown as :state(active)) is held in a signal that the
 * SelectContext hands to every option: the pointer and the keys set it, and it starts on the chosen option when the list opens.
 * Keys (the select-only combobox of the WAI-ARIA practices). Closed: Down, Enter, Space and Alt+Down open on the chosen
 * option, Up and Home on the first, End on the last, a printable key on the first match. Open: Up and Down move one option,
 * Page Up and Page Down ten, Home and End to the ends, none wrap and all skip disabled options; Enter, Space and Alt+Up
 * pick and close; Tab picks, closes and lets focus go on; Escape closes. Moving changes no value, only a pick does.
 * Typeahead: typed characters build a string that is cleared 500 ms after the last key (or on blur, disable and
 * disconnect: the timer is stopped each time); the same character again steps through the options that start with it.
 * `multiple` (a boolean prop and attribute): several options, the listbox multi-selectable. The choice is `values`, a frozen array in option order, each once, kept as ui-listbox keeps it: by value (a value no option has is kept and not read;
 * every enabled option with a chosen value is marked, a disabled one only when no enabled option has its value, and that one stands for it in the box and the list),
 * from the value attribute's one value until something is chosen; `value` is its first, or ''. Nothing is chosen for the person: with no placeholder too it starts empty. A pick (click, Enter, Space, a release) toggles the option, key `values`,
 * reason `item-press`, and the list stays open; Alt+Up and Tab close it and toggle nothing. The box shows the chosen options' texts with a comma between, cut with an ellipsis. The form gets one entry per value; required means none chosen.
 * setValues(list), an action (reason `imperative`), chooses the options a list of values or labels names; setValue(text) the one it names alone.
 * Focus leaving the select closes the list. The list scrolls itself, never the page, to show the active option.
 */
import { UIFormElement } from '../../core/form.js';
import { signal, untracked } from '../../core/signals.js';
import { tabStop } from '../shared.js';
import { anchorPopup, showPopup, stepWidth, relayToggle } from '../../core/popup.js';
import { sidePopup } from './side.js';
import { dismissable } from '../../core/dismiss.js';
import { disabledOf } from '../../core/roving.js';
import { CARET_UP_DOWN } from '../icon/marks.js';
import { reveal } from '../../core/fit.js';
import { SelectContext, groupNamer, labelOver, markGroups, optionLabel } from '../option/context.js';

/** What a ui-option reads from the select it sits in: SelectContext and its SelectApi live in ../option/context.js, shared with ui-listbox. */
export { SelectContext };

let serial = 0;
/** @type {readonly string[]} */
const NONE = Object.freeze([]);
/** @param {readonly string[]} a @param {readonly string[]} b */
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
/** How long a typeahead string lives after its last key, in ms. */
const TYPEAHEAD = 500;
/** How many options Page Up and Page Down move. */
const PAGE = 10;
/** The choice of none made for want of an enabled option, with no placeholder: it gives way to the first option that can be chosen. */
const WANT = /** @type {any} */ (Object.freeze({ option: null, value: '', text: false }));
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

export class UISelect extends UIFormElement {
  static role = 'combobox';
  static props = {
    value: { type: String, attribute: false },
    defaultValue: { type: String, attribute: 'value' },
    placeholder: String,
    multiple: Boolean,
    flush: Boolean,
    open: { type: Boolean, attribute: false },
  };
  static resets = [];
  static phrases = { selectItem: 'Please select an item in the list.' };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). With `multiple` the change key is `values`, listed under state. setOpen and close change `open`, which is state, not a change key. */
  static agent = Object.freeze({ component: 'select', key: 'value', state: Object.freeze(['open', 'placeholder', 'required', 'values', 'multiple']), actions: Object.freeze(['setValue', 'setValues', 'setOpen', 'close']), items: 'items' });
  static parts = {
    value: { tag: 'span', at: /** @type {const} */ ('end') },
    chevron: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-hidden': 'true' } },
  };

  /** @type {import('../../core/signals.js').Signal<string | null>} A value written while there were no options, waiting for the first ones; null otherwise. */
  #written = signal(/** @type {string | null} */ (null));
  /**
   * The chosen option, the value it had when it was chosen and whether that value was its text (it had no value attribute). undefined until
   * the select first has options, null when none is chosen with a placeholder, WANT when none could be chosen without one.
   * @type {import('../../core/signals.js').Signal<{ option: HTMLElement, value: string, text: boolean } | null | undefined>}
   */
  #choice = signal(/** @type {{ option: HTMLElement, value: string, text: boolean } | null | undefined} */ (undefined));
  /** With `multiple`: the values written, or undefined to follow the value attribute. @type {import('../../core/signals.js').Signal<readonly string[] | undefined>} */
  #many = signal(/** @type {readonly string[] | undefined} */ (undefined));
  #open = signal(false);
  /** @type {import('../../core/signals.js').Signal<HTMLElement | null>} */
  #active = signal(/** @type {HTMLElement | null} */ (null));
  /** Bumped when an option is added, removed, relabelled, disabled or given a value. */
  #tick = signal(0);
  /** The Escape keydown that dismissable closed the list with, until this element's own handler has ended it. @type {Event | null} */
  #escaped = null;
  /** Whether the select has been connected once: before that its value reads live. */
  #seen = false;
  #typed = '';
  #timer = 0;
  /** The list this select has showing, null while it shows none. @type {HTMLElement | null} */
  #shown = null;
  /** The pointer's last position seen over an option, so that a list scrolling under a still pointer is not a move. */
  #px = NaN;
  #py = NaN;
  /** Whether the mouse press now down is the one that opened the list: its release over an option picks it. */
  #press = false;
  /** Whether the last press on the select began on the box, not in its list (a key clears it): what ends inside the box's rectangle then picks no row (D186). */
  #boxDown = false;
  /** The pointer id of a touch or pen press on the box that has not ended or been cancelled; -1 for none. */
  #tap = -1;
  /** The last click that reached the select, heard in capture: an option's click has no event of its own to pass to the pick. @type {Event | undefined} */
  #click;
  /** The lists this select has named, so that a name the author wrote is never overwritten. */
  #named = new WeakSet();

  /** The author's list part. @returns {HTMLElement | null} */
  get list() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="list"]')); }
  /** The options, in order. Reactive: it reads what changes them. @returns {HTMLElement[]} */
  get options() { this.#tick.value; return [...this.list?.querySelectorAll('ui-option') ?? []].map((o) => /** @type {HTMLElement} */ (o)); }

  /** @param {HTMLElement} option An option that is not upgraded yet is read as an upgraded one reads itself: its value attribute, else its text. */
  #valueOf(option) { const own = /** @type {any} */ (option).value; return own !== undefined ? own : option.getAttribute('value') ?? this.#labelOf(option); }
  /** @param {HTMLElement} option */
  #off(option) { return disabledOf(option); }
  /** @param {HTMLElement} option */
  #labelOf(option) { return optionLabel(option); }

  /** @param {HTMLElement[]} options @param {string} value The first option with this value, or null. */
  #byValue(options, value) { return options.find((o) => this.#valueOf(o) === value) ?? null; }
  /** With `multiple`, the option a chosen value stands for: the first enabled one with it, else the first (a value the attribute or a write named that only a disabled option has). @param {HTMLElement[]} options @param {string} value */
  #standing(options, value) { return options.find((o) => this.#valueOf(o) === value && !this.#off(o)) ?? this.#byValue(options, value); }
  /** What nothing names: none with a placeholder, else the first enabled option, else none. @param {HTMLElement[]} options */
  #fallback(options) { return this.placeholder ? null : options.find((o) => !this.#off(o)) ?? null; }
  /** A choice of `option`; of none, null with a placeholder, else WANT (there was no enabled option). @param {HTMLElement | null} option */
  #wrap(option) { return option ? { option, value: this.#valueOf(option), text: !option.hasAttribute('value') } : this.placeholder ? null : WANT; }

  /**
   * The chosen option now, from the choice as it stands: while the select has not had options, as it is first chosen (a value written
   * before them, else the value attribute, else the fallback); once chosen, the same option until it leaves the list or its own value
   * changes, and then the fallback as the list is now. An option whose value is its text keeps the choice when it is relabelled, with
   * its new text as the value; a choice of none for want of an enabled option is the first enabled one once there is one. It changes nothing; #settle keeps it.
   * @param {HTMLElement[]} options Not empty. @param {{ option: HTMLElement, value: string, text: boolean } | null | undefined} choice
   */
  #resolve(options, choice) {
    if (choice === undefined) {
      const wanted = this.#written.peek() ?? (this.hasAttribute('value') ? this.defaultValue : null);
      return this.#wrap((wanted === null ? null : this.#byValue(options, wanted)) ?? this.#fallback(options));
    }
    if (choice === null) return null;
    if (choice === WANT) { const first = this.#fallback(options); return first ? this.#wrap(first) : choice; }
    if (!options.includes(choice.option)) return this.#wrap(this.#fallback(options));
    if (this.#valueOf(choice.option) === choice.value) return choice;
    return choice.text && !choice.option.hasAttribute('value') ? this.#wrap(choice.option) : this.#wrap(this.#fallback(options));
  }

  get #multiple() { return !!this.multiple; }

  /** The values of the chosen options, in option order, each once: with `multiple` any number, else the one chosen option's, or none. Reactive. Writing it fires no event. @returns {readonly string[]} */
  get values() {
    if (!this.#multiple) { const one = this.selected; return one ? Object.freeze([this.#valueOf(one)]) : NONE; }
    const kept = this.#many.value ?? (this.hasAttribute('value') ? [this.defaultValue] : NONE);
    return kept.length ? this.#ordered(kept) : NONE;
  }
  set values(list) {
    const next = [...(list ?? [])].map(String);
    if (!this.#multiple) { this.value = next[0] ?? ''; return; }
    // The stored list is kept when its contents are equal, so a signal bound to this property settles.
    const now = this.#many.peek();
    if (!now || !same(now, next)) this.#many.value = Object.freeze(next);
    this.publish();
  }

  /** Those of a list of values that an option has, in option order, each once. @param {readonly string[]} list @returns {readonly string[]} */
  #ordered(list) { return Object.freeze(this.options.map((o) => this.#valueOf(o)).filter((v, i, all) => all.indexOf(v) === i && list.includes(v))); }

  /** With `multiple`: proposes a new choice, key `values`. @param {readonly string[]} list @param {import('../../core/change.js').ChangeReason} reason @param {Event} [event] */
  #propose(list, reason, event) {
    if (this.isDisabled) return false;
    const next = this.#ordered(list);
    if (same(next, this.values)) return false;
    return this.proposeChange('values', next, { reason, event, write: (v) => { this.values = v; } });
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

  problem() {
    if (!this.#multiple) return super.problem();
    return this.required && !this.values.length ? { flags: { valueMissing: true }, message: this.phrase('selectItem') } : null;
  }

  /** The value as a string (with `multiple`, the first of the values). Reactive. With options, it is the value of the chosen option, or '' when none is chosen. */
  get value() {
    if (this.#multiple) return this.values[0] ?? '';
    const options = this.options, choice = this.#choice.value;
    if (!options.length) return this.#written.value ?? (this.hasAttribute('value') ? this.defaultValue : '');
    return this.#resolve(options, choice)?.value ?? '';
  }
  set value(value) {
    const text = value == null ? '' : String(value);
    if (this.#multiple) { this.values = [text]; return; }
    untracked(() => {
      const options = this.options;
      if (!options.length) { this.#written.value = text; this.#choice.value = undefined; }
      else {
        this.#written.value = null;
        // The same option with the same value is kept, not wrapped anew: a fresh object each write notified the effects that read the choice, and a bound value no option has looped.
        this.#keep(this.#wrap(this.#byValue(options, text) ?? this.#fallback(options)));
      }
    });
    this.publish();
  }

  /** Makes `next` the choice, unless it is the same option with the same value. @param {{ option: HTMLElement, value: string, text: boolean } | null} next */
  #keep(next) {
    // The same option with the same value is kept, not wrapped anew: a fresh object each write notified the effects that read the choice, and a bound value no option has looped.
    const now = this.#choice.peek();
    if (!(now && next && now.option === next.option && now.value === next.value)) this.#choice.value = next;
  }

  /**
   * Keeps the choice in line with the options: the first time there are options it is made, and when its option has left the list
   * or its own value changed it is made again. Nothing else moves it. With no options it waits for the first ones.
   * A chosen option that leaves while an option with its value arrives in the same delivery of the observer (a list rebuilt with fresh
   * elements) hands the choice to that option.
   * @param {Set<Element>} [added] The options this delivery added.
   */
  #settle(added) {
    untracked(() => {
      const options = this.options;
      if (!options.length) { this.#choice.value = undefined; return; }
      // While the document is still being parsed the select's markup may not be complete (the parser runs microtasks between elements): the
      // choice stays open, and the value is read live against the options so far. It is made when parsing is done.
      if (document.readyState === 'loading') return;
      const choice = this.#choice.peek();
      let now = this.#resolve(options, choice);
      if (added?.size && choice?.option && !options.includes(choice.option)) {
        const again = options.find((o) => added.has(o) && this.#valueOf(o) === choice.value);
        if (again) now = this.#wrap(again);
      }
      if (choice === undefined || now !== choice) { this.#choice.value = now; this.#written.value = null; }
    });
  }

  /**
   * A change of the value attribute's text (not setting it to the text it has) takes effect at once: the choice is open again, so a write
   * or pick made after it in the same task wins. In the document, the choice is made when the observer below delivers (the next microtask
   * checkpoint) and until then the value reads live, so list changes made synchronously after the attribute are seen with it, and
   * whatever order the two were written in. Out of the document (after it was connected once) it is made at once; before the first connect it reads live.
   * @param {string} attribute @param {string | null} before @param {string | null} text
   */
  attributeChangedCallback(attribute, before, text) {
    super.attributeChangedCallback(attribute, before, text);
    if (attribute !== 'value' || before === text) return;
    this.#many.value = undefined;
    this.#written.value = null;
    this.#choice.value = undefined;
    // The observer below is stopped while the select is out of the document: one that has been connected makes the choice now.
    if (this.#seen && !this.isConnected) this.#settle();
    // The form's value follows at once, so that it agrees with `value` in this task (the publish inside super ran before the choice was opened).
    if (this.#seen || this.isConnected) this.publish();
  }

  /** What `value` reads after it is written `text`: the first option with it, else the fallback; with no options, what was written. @param {string} text */
  #resolved(text) {
    const options = this.options;
    if (!options.length) return text;
    const option = this.#byValue(options, text) ?? this.#fallback(options);
    return option ? this.#valueOf(option) : '';
  }

  /** The option a value or a label names (a value first, a label ignoring case after), or null. @param {string} text */
  #find(text) {
    const options = this.options, want = String(text).trim().toLowerCase();
    return this.#byValue(options, String(text)) ?? options.find((o) => this.#labelOf(o).toLowerCase() === want) ?? null;
  }

  /** The option the value names (with `multiple`, the first chosen one), or null. Reactive. @returns {HTMLElement | null} */
  get selected() {
    if (this.#multiple) { const first = this.values[0]; return first === undefined ? null : this.#standing(this.options, first); }
    const options = this.options, choice = this.#choice.value; return options.length ? this.#resolve(options, choice)?.option ?? null : null;
  }

  /** Whether the list is open. Setting it does nothing while disabled or with no list. */
  get open() { return this.#open.value; }
  set open(open) { this.#open.value = !!open && !this.isDisabled && !!this.list; }

  /** @param {string | File | FormData | null} state */
  restore(state) {
    if (typeof state === 'string') this.value = state;
    else if (this.#multiple) this.values = state instanceof FormData ? /** @type {string[]} */ (state.getAll(this.name).filter((v) => typeof v === 'string')) : NONE;
  }

  formResetCallback() {
    this.#many.value = undefined;
    this.#written.value = null;
    this.#choice.value = undefined;
    this.#settle();
    super.formResetCallback();
  }

  /** @param {HTMLElement} option @param {Event} [event] The press or key that picked it. */
  #pick(option, event) {
    if (this.isDisabled || this.#off(option)) return;
    // A list that lies over its box (placed there by a page's own rule) must not take a press that began on the box and ends over it: a release, a click or a tap, a mouse, a touch or a pen, and a slip of any size within the box. Keys carry no point, and nor does a
    // script's option.click(): its point is (0, 0), which the option is not under, so it picks.
    if (event && this.#boxDown && 'clientX' in event && this.#over(/** @type {MouseEvent} */ (event)) && this.#covers(/** @type {MouseEvent} */ (event), option)) return;
    const text = this.#valueOf(option);
    // Toggled into or out of the values; the list stays open.
    if (this.#multiple) { const now = this.values; this.#propose(now.includes(text) ? now.filter((v) => v !== text) : [...now, text], 'item-press', event); return; }
    // Of options with one value the first is chosen, the first enabled one: a pick never chooses a disabled twin.
    const target = this.options.find((o) => this.#valueOf(o) === text && !this.#off(o)) ?? option;
    const choose = () => { untracked(() => { this.#written.value = null; this.#keep(this.#wrap(target)); }); this.publish(); };
    const next = this.#resolved(text);
    // The value it would have is the one it has: the pick still makes the choice (as it always did), and nothing is proposed.
    if (next === this.value) { choose(); this.#open.value = false; return; }
    // The list closes inside the write, before input and change, as it always did, so their listeners may open it again. When the write
    // did not run (a refusal, or a beforechange listener that wrote a value itself) the list closes here and the value stays.
    let wrote = false;
    this.proposeChange('value', next, { reason: 'item-press', event, write: (value) => { wrote = true; if (value === text) choose(); else this.value = value; this.#open.value = false; } });
    if (!wrote) this.#open.value = false;
  }

  /** @param {MouseEvent} event @returns {boolean} Whether its point is inside the box's rectangle. */
  #over(event) {
    const r = this.getBoundingClientRect();
    return event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
  }

  /** @param {MouseEvent} event @param {HTMLElement} option @returns {boolean} Whether the option is what lies under the event's point: the list over the box there, not a click that only carries (0, 0). */
  #covers(event, option) {
    const at = /** @type {Document | ShadowRoot} */ (this.getRootNode()).elementFromPoint?.(event.clientX, event.clientY);
    return !!at && option.contains(at);
  }

  /** The click now being dispatched on this select, if any: an option's own click listener has no event to pass. @returns {Event | undefined} */
  #clicking() { const event = this.#click; return event && event.eventPhase !== Event.NONE ? event : undefined; }

  /** An action: proposes the value of the option a value or a label names, reason `imperative`. @param {string} text @returns {boolean} True if the value changed. */
  setValue(text) {
    if (this.isDisabled) return false;
    const option = this.#find(text);
    if (!option || this.#off(option)) return false;
    if (this.#multiple) return this.#propose([this.#valueOf(option)], 'imperative');
    return this.proposeChange('value', this.#resolved(this.#valueOf(option)), { reason: 'imperative' });
  }

  /** An action, with `multiple`: chooses the options a list of values or labels names, reason `imperative`; disabled and unknown ones are left out. Without `multiple`, or naming nothing it can choose while the list is not empty, false.
   *  @param {string[]} list @returns {boolean} True if the values changed. */
  setValues(list) {
    if (!this.#multiple || this.isDisabled) return false;
    const found = [...(list ?? [])].map((t) => this.#find(String(t))).filter((o) => o && !this.#off(o)).map((o) => this.#valueOf(/** @type {HTMLElement} */ (o)));
    return !found.length && list?.length ? false : this.#propose(found, 'imperative');
  }

  /** An action: opens or closes the list. @param {boolean} open @returns {boolean} True if it changed. */
  setOpen(open) { const was = this.#open.peek(); this.open = open; return this.#open.peek() !== was; }

  /** An action: closes the list. @returns {boolean} True if it changed. */
  close() { return this.setOpen(false); }

  /** What an agent may choose among. @returns {{ value: string, label: string, disabled?: boolean }[]} */
  items() { return this.options.map((o) => ({ value: this.#valueOf(o), label: this.#labelOf(o), ...(this.#off(o) && { disabled: true }) })); }

  /** A select that leaves the document has its typeahead timer stopped (it is closed already: see disconnectedCallback). */
  disconnected() { this.#forget(); }

  /** A move within one task is a disconnect and a connect with no disposal in between, and the browser hides a popover that is removed: close at once. */
  disconnectedCallback() { this.#open.value = false; super.disconnectedCallback(); }

  /** Element.moveBefore() moves it with no disconnect: the list may have been hidden, or the box may be somewhere else. */
  connectedMoveCallback() {
    if (!this.#open.peek()) return;
    const list = this.list;
    if (!(list && list === this.#shown && list.matches(':popover-open'))) this.#open.value = false;
  }

  /** Hides the list now, not at the next effect run: a Tab that is about to move focus must not find it. */
  #hide() { const list = this.list; if (list?.matches(':popover-open')) list.hidePopover(); }

  /** Names the list from the select's own name: its aria-labelledby, else its aria-label, else its first label. A name the author wrote on the list stays. */
  #nameList() {
    const list = this.list;
    if (!list) return;
    if ((list.hasAttribute('aria-label') || list.hasAttribute('aria-labelledby')) && !this.#named.has(list)) return;
    let by = this.getAttribute('aria-labelledby')?.trim() || null;
    const text = by ? null : this.getAttribute('aria-label')?.trim() || null;
    if (!by && !text) {
      const label = /** @type {HTMLElement | undefined} */ (this.labels?.[0]);
      if (label) { if (!label.id) label.id = `ui-select-label-${++serial}`; by = label.id; }
    }
    put(list, 'aria-labelledby', by);
    put(list, 'aria-label', text);
    this.#named.add(list);
  }

  /** Clears the typeahead string and stops its timer. */
  #forget() { if (this.#timer) clearTimeout(this.#timer); this.#timer = 0; this.#typed = ''; }

  /** The options a key may land on. @returns {HTMLElement[]} */
  #enabled() { return this.options.filter((o) => !this.#off(o)); }

  /** Opens the list with `option` active (undefined: the chosen one, null: none). @param {HTMLElement | null | undefined} option */
  #openAt(option) {
    const start = option === undefined ? this.selected : option;
    this.#active.value = start && !this.#off(start) ? start : null;
    this.open = true;
    if (!this.#open.peek()) this.#active.value = null;
  }

  /** Picks the active option, or just closes when there is none. @param {Event} [event] The key that did it. */
  #finish(event) {
    const active = this.#active.peek();
    if (active) this.#pick(active, event); else this.#open.value = false;
  }

  /** Scrolls the list, and only the list, by the least that shows `option` with the list's padding kept clear, and the label over it first (labelOver, ../option/context.js). @param {HTMLElement} option */
  #reveal(option) {
    const list = this.list, how = /** @type {const} */ ({ axis: 'y', clear: 'padding' });
    if (!list) return;
    const label = labelOver(option);
    if (label) reveal(label, { box: list, ...how });
    reveal(option, { box: list, ...how });
  }

  /** Makes `option` the active one and shows it. @param {HTMLElement | undefined} option */
  #moveTo(option) {
    if (!option) return;
    this.#active.value = option;
    this.#reveal(option);
  }

  /** One printable key: the string grows, and the first enabled option that starts with it is the target. @param {string} char */
  #type(char) {
    if (this.#timer) clearTimeout(this.#timer);
    this.#typed += char.toLowerCase();
    this.#timer = setTimeout(() => this.#forget(), TYPEAHEAD);
    const typed = this.#typed, enabled = this.#enabled();
    const starts = (/** @type {HTMLElement} */ o, /** @type {string} */ text) => this.#labelOf(o).toLowerCase().startsWith(text);
    let target = enabled.find((o) => starts(o, typed));
    if (!target && typed.length > 1 && [...typed].every((c) => c === typed[0])) {
      // The same character again: the next option that starts with it, after the one the list is on, round to the first.
      const same = enabled.filter((o) => starts(o, typed[0]));
      const here = enabled.indexOf(/** @type {HTMLElement} */ (this.#open.peek() ? this.#active.peek() : this.selected));
      target = same.find((o) => enabled.indexOf(o) > here) ?? same[0];
    }
    if (!target) return;
    if (this.#open.peek()) this.#moveTo(target); else this.#openAt(target);
  }

  connected() {
    this.#seen = true;
    this.use(() => relayToggle(this, () => this.list));
    const valuePart = /** @type {HTMLElement} */ (this.ensurePart('value'));
    const chevron = /** @type {HTMLElement} */ (this.ensurePart('chevron'));
    if (!chevron.firstChild) chevron.innerHTML = `<svg viewBox="0 0 256 256"><path d="${CARET_UP_DOWN}"></path></svg>`;
    this.#settle();
    // Parsing done: a select whose options were still arriving makes its choice now.
    if (document.readyState === 'loading') {
      // `settled` waits for the end of parsing as well: the hold ends when the listener has made the choice.
      const parsed = Promise.withResolvers();
      this.hold(parsed.promise);
      this.listen(document, 'readystatechange', () => { this.#settle(); parsed.resolve(undefined); });
    }

    const selected = this.computed(() => this.selected), values = this.computed(() => this.values);
    this.provide(SelectContext, {
      // With `multiple`, by value, as ui-listbox marks: every enabled option with a chosen value, and a disabled one only when no enabled option has it, so a pick never marks a disabled twin.
      isSelected: (option) => (this.#multiple ? values.value.includes(this.#valueOf(option)) && (!this.#off(option) || this.#standing(this.options, this.#valueOf(option)) === option) : selected.value === option),
      active: this.#active,
      disabled: this.computed(() => this.isDisabled),
      pick: (option) => this.#pick(option, this.#clicking()),
      // A pointer that has not moved is not a move: a list that scrolls under a still pointer sends one to the row that arrives under it.
      // `still` is the pointer event's own word that nothing moved (a mouse with no movement): what the browser sends for a list that
      // scrolled under a pointer parked where it was before the list opened, which no position seen over an option can tell.
      activate: (option, x, y, still) => {
        const moved = !still && (x !== this.#px || y !== this.#py);
        this.#px = x;
        this.#py = y;
        if (moved && !this.isDisabled && !this.#off(option) && this.#active.peek() !== option) this.#active.value = option;
      },
    });

    this.effect(() => tabStop(this, this.isDisabled));
    this.effect(() => {
      const chosen = this.selected, options = this.options;
      // With `multiple`, the texts of the chosen options with a comma between.
      const text = !chosen ? this.placeholder : this.#multiple ? this.values.map((v) => this.#labelOf(/** @type {HTMLElement} */ (this.#standing(options, v)))).join(', ') : this.#labelOf(chosen);
      if (valuePart.textContent !== text) valuePart.textContent = text;
      this.state('placeholder', !chosen);
      // The chosen text is the combobox's value; the placeholder is not a value and is not announced as one.
      // While the list is open its own selected option is read as the value, so the box's copy is hidden then (else Chromium reads it twice).
      put(valuePart, 'aria-hidden', chosen && !this.#open.value ? null : 'true');
    });
    this.effect(() => { this.internals.ariaRequired = this.required ? 'true' : null; });
    this.effect(() => this.publish());

    // The list's role, id and popover, and the combobox's pointers to it.
    this.effect(() => {
      this.#tick.value;
      const list = this.list;
      if (list) {
        put(list, 'role', 'listbox');
        put(list, 'popover', 'manual');
        put(list, 'aria-multiselectable', this.#multiple ? 'true' : null);
        if (!list.id) list.id = `ui-select-list-${++serial}`;
        this.#nameList();
      }
      put(this, 'aria-haspopup', 'listbox');
      put(this, 'aria-controls', list ? list.id : null);
    });
    this.effect(() => {
      put(this, 'aria-expanded', String(this.#open.value));
      this.state('open', this.#open.value);
    });
    this.effect(() => {
      const active = this.#active.value;
      put(this, 'aria-activedescendant', this.#open.value && active?.id ? active.id : null);
    });
    // Closed while disabled, and an active option that left or became disabled is dropped.
    this.effect(() => { if (this.isDisabled) this.#open.value = false; });
    this.effect(() => {
      const active = this.#active.value, options = this.options;
      if (active && (!options.includes(active) || this.#off(active))) this.#active.value = null;
    });

    // Options come, go, change their text, value or disabled at any time. One that is defined later needs no wait of its own:
    // it is read from its attributes and text before and after (#valueOf), and an upgrade that gives it a value or disabled
    // property writes the attribute, which is a mutation seen here.
    this.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'disabled'] }, (records) => {
      const own = (/** @type {Node} */ node) => {
        for (let el = node.nodeType === 1 ? /** @type {Element | null} */ (node) : node.parentElement; el && el !== this; el = el.parentElement) {
          if (el.matches('[data-part="value"], [data-part="chevron"]')) return true;
        }
        return false;
      };
      if (!records.some((r) => !own(r.target))) return false;
      /** @type {Set<Element>} */
      const added = new Set();
      for (const r of records) for (const node of r.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.localName === 'ui-option') added.add(node);
        for (const o of node.querySelectorAll('ui-option')) added.add(o);
      }
      this.#settle(added);
    }, { count: this.#tick });
    // A group's label part names it (the listbox's, L-440).
    const nameGroups = groupNamer(this);
    nameGroups();
    this.observe(this, { childList: true, subtree: true }, nameGroups);
    // A group left with no option drawn is not drawn either, its label with it, whatever hid them: read again as the list opens, for a rule no mutation tells of.
    markGroups(this);
    this.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] },
      (records) => { if (records.some((r) => r.type === 'childList' || (r.target instanceof Element && r.target.closest('[role="group"]')))) markGroups(this); });
    // The select's own name, which the list copies: a ui-field writes aria-labelledby after the select has connected.
    this.observe(this, { attributes: true, attributeFilter: ['aria-label', 'aria-labelledby'] }, () => this.#nameList());

    // Open: the list in the top layer, placed against the box by script (side.js), and one layer of the document's stack. All of it stops when it closes or on disconnect.
    this.effect(() => {
      if (!this.#open.value) return;
      return untracked(() => {
        const list = this.list;
        if (!list) { this.#open.value = false; return; }
        // A key that opened the list has already named its active option; any other way in starts on the chosen one.
        let chosen = this.#active.peek();
        if (!chosen) { const picked = this.selected; chosen = picked && !this.#off(picked) ? picked : null; this.#active.value = chosen; }
        markGroups(this);
        const release = anchorPopup(list, this);
        this.hold(showPopup(list).catch(() => {}));
        if (!list.matches(':popover-open')) { release(); this.#open.value = false; return; }
        this.#shown = list;
        stepWidth(list);
        const unside = sidePopup(list, this, () => { this.#open.value = false; });
        if (chosen) this.#reveal(chosen);
        const undismiss = dismissable(list, { anchor: this, onDismiss: (reason, event) => { this.#open.value = false; if (reason === 'escape') this.#escaped = event; } });
        // A box scrolled out of every scrolling ancestor's clip leaves its list drawn where the box was: close it.
        // Only a box that was in view and left it: a list opened (by a script, an agent) on a box below the fold stays open, so `open` reads what was asked.
        let inView = false;
        const seen = new IntersectionObserver((entries) => {
          const now = entries.at(-1)?.isIntersecting;
          if (now) inView = true; else if (now === false && inView) this.#open.value = false;
        });
        seen.observe(this);
        return () => {
          undismiss();
          unside();
          seen.disconnect();
          this.#shown = null;
          this.#active.value = null;
          if (list.matches(':popover-open')) list.hidePopover();
          release();
        };
      });
    });
    // A list that is no longer showing, or is no longer the author's list part, ends it (its width is the open's: stepWidth measures once).
    this.effect(() => {
      this.#tick.value;
      const shown = this.#shown;
      if (!shown || !this.#open.peek()) return;
      if (!(shown === this.list && shown.matches(':popover-open'))) this.#open.value = false;
    });
    // The browser or the page hides the list (hidePopover(), a removed list part): `open` follows, so a press opens it again at once.
    const follow = (/** @type {Event} */ event) => {
      const list = this.list;
      if (event.target !== list || !list || !this.#open.peek() || list !== this.#shown) return;
      const closing = event.type === 'beforetoggle' ? /** @type {any} */ (event).newState === 'closed' : !list.matches(':popover-open');
      if (closing) this.#open.value = false;
    };
    this.listen(this, 'beforetoggle', follow, { capture: true });
    this.listen(this, 'toggle', follow, { capture: true });

    // A press on the box toggles the list; one inside the list is the options' own.
    /** @param {Event} event */
    const inList = (event) => event.target instanceof Node && !!this.list?.contains(event.target);
    this.listen(this, 'click', (event) => { this.#click = event; }, { capture: true });
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => { if (this.isDisabled) event.preventDefault(); });
    // A mouse opens it on the press, as a native select does, and a release over an option after that press picks it. A touch or a pen
    // opens it on the tap: a press that turns into a scroll ends in pointercancel and opens nothing.
    const touchLike = (/** @type {PointerEvent} */ event) => event.pointerType === 'touch' || event.pointerType === 'pen';
    this.listen(this, 'pointerdown', (/** @type {PointerEvent} */ event) => {
      this.#boxDown = !inList(event);
      this.#press = false;
      this.#tap = -1;
      if (event.button !== 0 || !event.isPrimary || inList(event)) return;
      if (touchLike(event)) { this.#tap = event.pointerId; return; }
      const was = this.#open.peek();
      this.open = !was;
      this.#press = !was && this.#open.peek();
    });
    this.listen(this, 'pointercancel', (/** @type {PointerEvent} */ event) => { if (event.pointerId === this.#tap) this.#tap = -1; });
    this.listen(this, 'pointerup', (/** @type {PointerEvent} */ event) => {
      if (touchLike(event)) {
        if (event.pointerId !== this.#tap || inList(event)) return;
        this.#tap = -1;
        this.open = !this.#open.peek();
        return;
      }
      const press = this.#press;
      this.#press = false;
      if (!press || event.button !== 0 || !(event.target instanceof Element)) return;
      const option = event.target.closest('ui-option');
      if (option && this.list?.contains(option)) this.#pick(/** @type {HTMLElement} */ (option), event);
    });
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      this.#boxDown = false;
      if (event.target !== this || this.isDisabled || event.ctrlKey || event.metaKey) return;
      const open = this.#open.peek(), key = event.key;
      if (event.altKey) {
        // Only Alt+Down (open, without moving) and Alt+Up (pick and close) are the pattern's; other Alt keys are the browser's.
        if (key === 'ArrowDown') { event.preventDefault(); if (!open) this.#openAt(undefined); }
        else if (key === 'ArrowUp' && open) { event.preventDefault(); if (this.#multiple) this.#open.value = false; else this.#finish(event); }
        return;
      }
      if (key === 'Tab') { if (open) { if (this.#multiple) this.#open.value = false; else this.#finish(event); this.#hide(); } return; }
      if (key === 'Escape') {
        // dismissable took it at the window, before this handler: the key still ends here, as it always did (the page never sees an Escape that closed the list).
        if (event === this.#escaped) { this.#escaped = null; event.stopPropagation(); return; }
        if (!open) return;
        event.preventDefault();
        event.stopPropagation();
        this.#open.value = false;
        return;
      }
      // A key held down repeats; Enter and Space act once, on the press. Arrows, Page keys and letters may repeat, as a native select's do.
      if (event.repeat && (key === 'Enter' || key === ' ')) { event.preventDefault(); return; }
      if (key === 'Enter' || (key === ' ' && !this.#typed)) {
        event.preventDefault();
        if (open) this.#finish(event); else this.#openAt(undefined);
        return;
      }
      if (key.length === 1) { event.preventDefault(); this.#type(key); return; }
      const enabled = this.#enabled(), last = enabled.length - 1, active = this.#active.peek();
      const at = active ? enabled.indexOf(active) : -1;
      /** @type {HTMLElement | undefined} */
      let to;
      if (key === 'ArrowDown') to = open ? enabled[Math.min(at + 1, last)] : undefined;
      else if (key === 'ArrowUp') to = open ? enabled[Math.max(at - 1, 0)] : enabled[0];
      else if (key === 'Home') to = enabled[0];
      else if (key === 'End') to = enabled[last];
      else if (open && key === 'PageDown') to = enabled[Math.min(Math.max(at, 0) + PAGE, last)];
      else if (open && key === 'PageUp') to = enabled[Math.max(Math.max(at, 0) - PAGE, 0)];
      else return;
      event.preventDefault();
      if (open) this.#moveTo(to);
      else this.#openAt(key === 'ArrowDown' ? undefined : to ?? null);
    });
    // Focus leaving by any route closes the list and drops the typeahead string; a press elsewhere is dismissable's.
    this.listen(this, 'focusout', (/** @type {FocusEvent} */ event) => {
      if (event.relatedTarget instanceof Node && this.contains(event.relatedTarget)) return;
      this.#open.value = false;
      this.#forget();
    });
    // A select that becomes disabled stops its typeahead timer.
    this.effect(() => { if (this.isDisabled) untracked(() => this.#forget()); });
  }
}
