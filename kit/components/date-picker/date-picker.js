// @ts-check
/**
 * <ui-date-picker name="when" aria-label="Departure" placeholder="yyyy-mm-dd" min="2026-01-01"></ui-date-picker>
 * A text box that takes a date typed as ISO text, yyyy-mm-dd, and a calendar that opens under it to choose one. Grown from UITextElement
 * (read text/text.js for the value, the editing, the events and the validity): the element is the form control and the box; its created
 * text part is typed into and carries role combobox, aria-haspopup="dialog", aria-expanded and aria-controls. The calendar is a
 * <ui-calendar data-part="calendar" data-created> the element creates (or the author's own, marked data-part="calendar"), a manual popover
 * anchored under the box (anchorPopup, ../../core/popup.js). The page defines both tags: calendar.define.js beside date-picker.define.js.
 *
 * The value is the text, as in ui-input: free text, submitted under `name`. It is a valid date when it is a real ISO date inside min and max;
 * anything else typed is kept and is invalid (badInput for text that is no date, rangeUnderflow and rangeOverflow outside the limits),
 * and shows nothing chosen in the calendar. The calendar always shows the text: this element writes the calendar's value, min, max and week-start
 * as attributes, never as properties (the calendar may be defined later), and never reads the calendar back.
 *
 * Its value changes through the change path (UIElement.proposeChange, ../../core/element.js), key `value`:
 *   typing, paste, drop, composition, setValue(), clear()   as in ui-input (reason `input-change` or `imperative`).
 *   choosing a day     a click on it, or Enter or Space while it has focus: the calendar closes and focus returns to the text, then beforechange
 *                      with reason `item-press` and the event, then input and change. The calendar's own beforechange is refused and does not leave the
 *                      calendar (this element listens to it), so one change is heard, from this element. A refusal leaves the text.
 * Keys, on the text part:
 *   Down, Alt+Down     open the calendar and move focus to its day (the text's date, else today, clamped to min and max). Each open shows that date (calendar.reveal()),
 *                      not the month the person last moved to.
 *   Alt+Up             close it.
 *   Escape             closes an open calendar (dismissable, ../../core/dismiss.js, taken before any layer outside, and an open modal dialog stays open),
 *                      focus goes to the text. Closed, it does nothing here, so a dialog around the picker takes it.
 *   Enter              as in ui-input (commit, submit), after closing an open calendar; except right after a day was chosen with the key held: the repeats choose and submit nothing.
 *   Space              types a space, except right after a day was chosen with the key held: the repeats type nothing.
 * Keys inside the calendar are the calendar's (the date grid); Escape and Alt+Up close it and return to the text. A press in the box opens the calendar and leaves the focus
 * in the text; Down then moves into it. A press outside, or focus leaving the box and the calendar, closes it and moves nothing.
 * Disabled, it never opens. Readonly, the calendar opens disabled: focus stays in the text, its keys and a press on a day do nothing, and Escape, Alt+Up or a press outside closes it.
 * Tab from the text with the calendar open goes into it: its two month controls and its day are three Tab stops before the next field.
 * `open` is a property and a state, not a change key: writing it opens or closes; it fires no event. The calendar follows the browser's live
 * :popover-open, never event.newState. The calendar leaves the tab order while closed (display: none).
 * No trigger button: the kit has no calendar glyph yet (icon/marks.js), so a press in the box, or Down, opens it.
 */
import { UITextElement } from '../text/text.js';
import { signal, untracked } from '../../core/signals.js';
import { anchorPopup, showPopup } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';
import { parseISO } from '../calendar/calendar.js';

let serial = 0;
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

export class UIDatePicker extends UITextElement {
  static props = {
    min: String,
    max: String,
    weekStart: { type: Number, default: 1, attribute: 'week-start' },
  };
  static parts = { text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'combobox', 'aria-haspopup': 'dialog' } } };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); setValue and clear are UITextElement's. `open` is state. */
  static agent = Object.freeze({ component: 'date-picker', key: 'value', state: Object.freeze(['open', 'min', 'max', 'placeholder', 'required']), actions: Object.freeze(['setValue', 'clear']) });

  #open = signal(false);
  /** Set by the keys that open the calendar: focus moves into it once it shows. */
  #into = false;
  /** The key (Enter or a space) that chose a day and has not been released: its repeats are swallowed (they would commit and submit, or type spaces, in the text). */
  #held = '';

  /** The calendar: the author's marked part, else the one this element creates. @returns {HTMLElement} */
  get calendar() {
    let cal = /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="calendar"]'));
    if (!cal) {
      cal = /** @type {HTMLElement} */ (document.createElement('ui-calendar'));
      cal.setAttribute('data-part', 'calendar');
      cal.setAttribute('data-created', '');
      this.append(cal);
    }
    return cal;
  }

  /** Whether the calendar is showing. Writing it opens (not while disabled) or closes; it fires no event. */
  get open() { return this.#open.value; }
  set open(value) { if (!value) this.#open.value = false; else if (!this.isDisabled) this.#open.value = true; }

  problem() {
    const found = super.problem();
    if (found) return found;
    const self = /** @type {any} */ (this), value = self.value;
    if (value === '') return null;
    const anchor = this.querySelector(':scope > [data-part="text"]') ?? undefined;
    const n = parseISO(value);
    if (n === null) return { flags: { badInput: true }, message: 'Please enter a date as yyyy-mm-dd.', anchor };
    const lo = parseISO(self.min), hi = parseISO(self.max);
    if (lo !== null && n < lo) return { flags: { rangeUnderflow: true }, message: `Please choose ${self.min} or a later date.`, anchor };
    if (hi !== null && n > hi) return { flags: { rangeOverflow: true }, message: `Please choose ${self.max} or an earlier date.`, anchor };
    return null;
  }

  disconnectedCallback() { this.#open.value = false; super.disconnectedCallback(); }

  /** The record follows the live state: a calendar hidden by the page or the browser is closed here too. */
  #live() { if (this.#open.peek() && !this.calendar.matches(':popover-open')) this.#open.value = false; }

  /** Opens the calendar, and moves focus into it when `into`. @param {boolean} into */
  #show(into) {
    if (this.isDisabled) return;
    this.#live();
    if (this.#open.peek()) { if (into) this.#focusCalendar(); return; }
    this.#into = into;
    this.#open.value = true;
  }

  #focusCalendar() { /** @type {any} */ (this.calendar).focus?.(); }

  /** Chooses a day: the calendar closes, focus returns to the text, then the date is proposed as the text (not when readonly). @param {string} iso @param {Event} [event] */
  #choose(iso, event) {
    if (this.isDisabled) return;
    this.#open.value = false;
    this.textPart.focus();
    if (event?.type === 'keydown' && (/** @type {KeyboardEvent} */ (event).key === 'Enter' || /** @type {KeyboardEvent} */ (event).key === ' ')) this.#held = /** @type {KeyboardEvent} */ (event).key;
    if (!this.editable) return;
    this.proposeText(iso, { reason: 'item-press', event, touch: true, announce: 'commit', input: { inputType: 'insertReplacementText', data: iso } });
  }

  connected() {
    const self = /** @type {any} */ (this);
    const part = this.textPart, cal = this.calendar;
    if (!cal.id) cal.id = `ui-date-picker-calendar-${++serial}`;
    put(cal, 'popover', 'manual');
    if (!cal.hasAttribute('role')) cal.setAttribute('role', 'dialog');
    if (!cal.hasAttribute('aria-label') && !cal.hasAttribute('aria-labelledby')) cal.setAttribute('aria-label', 'Choose date');

    // The calendar shows what the text says, its limits and its week start: attributes only.
    this.effect(() => {
      put(cal, 'value', self.value || null);
      put(cal, 'min', self.min || null);
      put(cal, 'max', self.max || null);
      put(cal, 'week-start', self.weekStart === 1 ? null : String(self.weekStart));
      put(cal, 'disabled', this.isDisabled || !this.editable ? '' : null);
    });
    this.effect(() => { put(part, 'aria-controls', cal.id); put(part, 'aria-expanded', String(this.#open.value)); this.state('open', this.#open.value); });
    this.effect(() => { if (this.#open.value && this.isDisabled) this.#open.value = false; });

    // A day chosen in the calendar is refused there and proposed here: one change, heard from this element.
    this.listen(cal, 'beforechange', (/** @type {CustomEvent} */ event) => {
      if (event.target !== cal) return;
      event.stopPropagation();
      event.preventDefault();
      this.#choose(event.detail.value, event.detail.event);
    });

    // Open: the calendar in the top layer, anchored under the box, and one layer of the document's stack (Escape, a press outside, focus leaving).
    this.effect(() => {
      if (!this.#open.value) return;
      return untracked(() => {
        const release = anchorPopup(cal, this);
        const into = this.#into;
        this.#into = false;
        this.hold(showPopup(cal).catch(() => {}));
        if (!cal.matches(':popover-open')) { release(); this.#open.value = false; return; }
        // Each open shows the text's date, else today, wherever the person last moved the grid.
        /** @type {any} */ (cal).reveal?.();
        // showPopover() has run: the calendar is drawn now, so focus moves at once, not at the toggle (a key typed straight after the open must reach the days).
        if (into) this.#focusCalendar();
        const undismiss = dismissable(cal, {
          anchor: this,
          onDismiss: (/** @type {string} */ reason) => { this.#open.value = false; if (reason === 'escape') part.focus(); },
        });
        return () => {
          undismiss();
          if (cal.matches(':popover-open')) cal.hidePopover();
          release();
        };
      });
    });
    this.listen(this, 'toggle', (/** @type {Event} */ event) => { if (event.target === cal) this.#live(); }, { capture: true });

    // A press in the box focuses the text and opens the calendar; a press in the calendar is its own.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      if (event.button !== 0 || this.isDisabled) return;
      const target = /** @type {Node} */ (event.target);
      // Readonly, a press on a day (a span that takes focus) must not take it from the text.
      if (cal.contains(target)) { if (!this.editable) event.preventDefault(); return; }
      if (target !== part) { event.preventDefault(); this.focus(); }
    });
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      if (this.isDisabled || cal.contains(/** @type {Node} */ (event.target))) return;
      this.#show(false);
    });

    // Alt+Up closes from inside the calendar too (the calendar's own keys leave Alt alone).
    this.listen(cal, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.altKey && event.key === 'ArrowUp' && this.#open.peek()) { event.preventDefault(); this.#open.value = false; part.focus(); }
    });
    this.listen(this, 'keyup', (/** @type {KeyboardEvent} */ event) => { if (event.key === this.#held) this.#held = ''; });
    this.listen(part, 'blur', () => { this.#held = ''; });
    this.listen(part, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || this.isDisabled || event.isComposing || event.keyCode === 229) return;
      if (event.ctrlKey || event.metaKey) return;
      this.#live();
      const open = this.#open.peek(), key = event.key;
      if ((key === 'Enter' || key === ' ') && this.#held === key) { event.preventDefault(); return; }
      // Enter commits and submits from the text: the calendar is closed first, so a form is not left behind with it open.
      if (key === 'Enter' && open && !event.altKey) this.#open.value = false;
      if (event.altKey) {
        if (key === 'ArrowDown') { event.preventDefault(); this.#show(true); }
        else if (key === 'ArrowUp' && open) { event.preventDefault(); this.#open.value = false; }
        return;
      }
      if (key === 'ArrowDown') { event.preventDefault(); this.#show(true); }
    });
  }
}
