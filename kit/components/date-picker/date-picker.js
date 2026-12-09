// @ts-check
/**
 * <ui-date-picker name="when" aria-label="Departure" placeholder="yyyy-mm-dd" min="2026-01-01"></ui-date-picker>
 * A text box that takes a date typed as ISO text, yyyy-mm-dd, and a calendar that opens under it to choose one. Grown from UITextElement
 * (read text-field/text-field.js for the value, the editing, the events and the validity): the element is the form control and the box; its created
 * text part is typed into and carries role combobox, aria-haspopup="dialog", aria-expanded and aria-controls. The calendar is a
 * <ui-calendar data-part="calendar" data-created> the element creates (or the author's own, marked data-part="calendar"), a manual popover
 * anchored under the box (anchorPopup, ../../core/popup.js). The page defines both tags: calendar.define.js beside date-picker.define.js.
 *
 * The value is the text, as in ui-input: free text, submitted under `name`. It is a valid date when it is a real ISO date inside min and max;
 * anything else typed is kept and is invalid (badInput for text that is no date, rangeUnderflow and rangeOverflow outside the limits),
 * and shows nothing chosen in the calendar. The calendar always shows the text: this element writes the calendar's value, min, max and week-start
 * as attributes, never as properties (the calendar may be defined later), and never reads the calendar back.
 * With mode="time" the clock follows the nearest lang (D87): a locale on the 12-hour clock (en, ko, hi) shows and takes h:mm and its day period
 * (9:30 PM; 오후 9:30), and takes ISO hh:mm too; any other shows and takes hh:mm. The value is ISO hh:mm on the 24-hour clock in every locale,
 * through UITextElement's seam (textFor, valueFor): the property, the form value, the beforechange detail and the agent read 21:30, a page's or an
 * agent's 21:30 (or 9:30 PM) shows as 9:30 PM, and text that reads as no time is the value as it is (badInput). min and max are ISO hh:mm.
 * Datetime keeps its 24-hour text, yyyy-mm-ddThh:mm.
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
 * Disabled or readonly, it never opens: no key, press or open = true opens it, and one open when it becomes readonly closes.
 * Tab from the text with the calendar open goes into it: its two month controls and its day are three Tab stops before the next field.
 * `open` is a property and a state, not a change key: writing it opens or closes; it fires no event. The calendar follows the browser's live
 * :popover-open, never event.newState. The calendar leaves the tab order while closed (display: none).
 * No trigger button: the kit has no calendar glyph yet (icon/marks.js), so a press in the box, or Down, opens it.
 */
import { UITextElement } from '../text-field/text-field.js';
import { signal, untracked } from '../../core/signals.js';
import { anchorPopup, showPopup } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';
import { parseISO } from '../calendar/calendar.js';
import { localeAt } from '../../core/locale.js';

/** `HH:mm` on the 24-hour clock as minutes since midnight, else null. @param {string} text @returns {number | null} */
const parseTime = (text) => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text); return m ? +m[1] * 60 + +m[2] : null; };
/** Minutes since midnight as ISO `HH:mm`. @param {number} t */
const iso = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

/**
 * The clock of a locale (D87, L-089): `twelve` where its hour cycle is h11 or h12, with its two day periods, whether the period comes first
 * (ko: 오후 9:30) and the literal between the hour and the minute. Read from Intl.DateTimeFormat with an hour in the format, since resolvedOptions()
 * names no hourCycle without one. @typedef {{ twelve: boolean, cycle: string, am: string, pm: string, first: boolean, sep: string }} Clock
 */
/** @type {Map<string, Clock>} */
const clocks = new Map();
/** @param {string} lang @param {string} [cycle] @returns {Clock} */
const clockFor = (lang, cycle = 'locale') => {
  const key = `${lang}|${cycle}`;
  let clock = clocks.get(key);
  if (clock) return clock;
  // The provider's hourCycle (locale.js) when it is h12 or h23; "locale" is the language's own.
  const options = /** @type {Intl.DateTimeFormatOptions} */ ({ hour: 'numeric', minute: '2-digit', timeZone: 'UTC', numberingSystem: 'latn', ...(cycle === 'h12' || cycle === 'h23' ? { hourCycle: cycle } : {}) });
  let format;
  // A malformed lang (en_US) throws: the page's default locale then, as for no lang at all.
  try { format = new Intl.DateTimeFormat(lang || undefined, options); } catch { format = new Intl.DateTimeFormat(undefined, options); }
  const resolved = format.resolvedOptions().hourCycle ?? 'h23';
  const pm = format.formatToParts(Date.UTC(2026, 0, 1, 21, 5)), am = format.formatToParts(Date.UTC(2026, 0, 1, 9, 5));
  const at = (/** @type {Intl.DateTimeFormatPart[]} */ parts, /** @type {string} */ type) => parts.findIndex((p) => p.type === type);
  const hour = at(pm, 'hour'), period = at(pm, 'dayPeriod');
  const sep = (pm[hour + 1]?.type === 'literal' ? pm[hour + 1].value.trim() : '') || ':';
  const twelve = (resolved === 'h11' || resolved === 'h12') && period >= 0;
  clock = { twelve, cycle: resolved, am: twelve ? am[at(am, 'dayPeriod')]?.value ?? 'AM' : 'AM', pm: twelve ? pm[period].value : 'PM', first: twelve && period < hour, sep };
  clocks.set(key, clock);
  return clock;
};
/** A period's text for matching: lower case, with no dots or spaces (p.m., PM and pm are one). @param {string} text */
const norm = (text) => text.toLowerCase().replace(/[.\s]/gu, '');
/** Escapes a literal for a RegExp. @param {string} text */
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A time as a person types it in a clock: minutes since midnight and where its hour, minute and period sit in the text ([start, end]), else null.
 * Every clock takes ISO `HH:mm`; a twelve-hour clock also takes its own form, h:mm (or hh:mm) and a period before or after (its own words,
 * or am and pm, any case, dots and spaces ignored; a or p alone too), the hour 1 to 12 (0 to 11 on h11).
 * @param {string} text @param {Clock} clock
 * @returns {{ t: number, hour: number[], minute: number[], period: number[] | null } | null}
 */
const readTime = (text, clock) => {
  const m = new RegExp(`^\\s*(\\D*?)\\s*(\\d{1,2})(?::|${esc(clock.sep)})(\\d{2})\\s*(\\D*?)\\s*$`, 'du').exec(text);
  if (!m || !m.indices) return null;
  const [, before, hh, mm, after] = m, ix = /** @type {number[][]} */ (/** @type {unknown} */ (m.indices));
  const h = +hh, min = +mm;
  if (min > 59) return null;
  const spans = { hour: ix[2], minute: ix[3] };
  if (!before && !after) {
    const t = parseTime(`${hh}:${mm}`);
    return text === `${hh}:${mm}` && t !== null ? { t, ...spans, period: null } : null;
  }
  if (!clock.twelve || (before && after)) return null;
  const word = norm(before || after), period = before ? ix[1] : ix[4];
  const isAm = word === norm(clock.am) || word === 'am' || word === 'a', isPm = word === norm(clock.pm) || word === 'pm' || word === 'p';
  if (isAm === isPm) return null;
  const h11 = clock.cycle === 'h11';
  if (h11 ? h > 11 : h < 1 || h > 12) return null;
  return { t: ((h11 ? h : h % 12) + (isPm ? 12 : 0)) * 60 + min, ...spans, period };
};
/** Minutes since midnight in a clock's own form: h:mm and its period on a twelve-hour clock (a plain space between), else ISO HH:mm. @param {number} t @param {Clock} clock */
const writeTime = (t, clock) => {
  if (!clock.twelve) return iso(t);
  const h = Math.floor(t / 60), shown = clock.cycle === 'h11' ? h % 12 : h % 12 || 12, period = h < 12 ? clock.am : clock.pm;
  const time = `${shown}${clock.sep}${String(t % 60).padStart(2, '0')}`;
  return clock.first ? `${period} ${time}` : `${time} ${period}`;
};
/** The form a clock takes, for a message: "h:mm AM or PM" (in its own words and order), else "hh:mm". @param {Clock} clock */
const formOf = (clock, ampm) => (clock.twelve ? (clock.first ? `${ampm} h${clock.sep}mm` : `h${clock.sep}mm ${ampm}`) : 'hh:mm');

/** The date and the time of a value in a mode: each a number or null (null also when the mode has no such part); `ok` is false when the text is not that mode's form. A time alone is read in the clock. @param {string} mode @param {string} text @param {Clock} clock */
const split = (mode, text, clock) => {
  if (mode === 'time') { const t = readTime(text, clock)?.t ?? null; return { ok: t !== null, date: null, time: t }; }
  if (mode === 'datetime') {
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(text);
    const d = m ? parseISO(m[1]) : null, t = m ? parseTime(m[2]) : null;
    return { ok: d !== null && t !== null, date: d, time: t };
  }
  const d = parseISO(text);
  return { ok: d !== null, date: d, time: null };
};
/** The yyyy-mm-dd at the start of a text, for the calendar: the text itself in date mode (the calendar reads what is no date as nothing), its date part in datetime mode, null otherwise. @param {string} mode @param {string} text */
const dateOf = (mode, text) => (mode === 'time' ? null : mode === 'date' ? text || null : (/^\d{4}-\d{2}-\d{2}(?=T|$)/.exec(text)?.[0] ?? null));

let serial = 0;
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

export class UIDatePicker extends UITextElement {
  static props = {
    min: String,
    max: String,
    weekStart: { type: Number, default: 1, attribute: 'week-start' },
    mode: { type: String, values: ['date', 'datetime', 'time'], default: 'date' },
  };
  /** The popup's name (locale.js). */
  static phrases = {
    chooseDate: 'Choose date', amOrPm: '{am} or {pm}',
    timeBad: 'Please enter a time as {form}.', dateTimeBad: 'Please enter a date and time as {form}.', dateBad: 'Please enter a date as {form}.',
    timeUnder: 'Please choose {time} or a later time.', timeOver: 'Please choose {time} or an earlier time.',
    dateUnder: 'Please choose {date} or a later date.', dateOver: 'Please choose {date} or an earlier date.',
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

  /** Whether the calendar is showing. Writing it opens (not while disabled or readonly) or closes; it fires no event. */
  get open() { return this.#open.value; }
  set open(value) { if (!value) this.#open.value = false; else if (this.#canOpen) this.#open.value = true; }
  /** Editable, and has a calendar to show: a time-only picker never opens. */
  get #canOpen() { return this.editable && /** @type {any} */ (this).mode !== 'time'; }
  /** The clock of the nearest lang (the element's own, an ancestor's, the root's): twelve-hour where that locale uses it (D87). */
  get #clock() {
    let locale;
    try { locale = this.locale.value; } catch { locale = localeAt(this); } // not connected yet: a one-time read
    return clockFor(this.closest('[lang]')?.getAttribute('lang') ?? '', locale.hourCycle);
  }

  /** Whether the element has its own week-start attribute: only then does it pass one to its calendar (else the calendar reads the locale's). */
  #own = signal(false);
  /** @param {string} attribute @param {string | null} before @param {string | null} text */
  attributeChangedCallback(attribute, before, text) {
    if (attribute === 'week-start') this.#own.value = text !== null;
    super.attributeChangedCallback(attribute, before, text);
  }

  /** The seam of UITextElement (text-field.js): in mode time a value in ISO HH:mm shows in the locale's clock (21:30 is 9:30 PM in en); anything else shows as it is. @param {string} value */
  textFor(value) {
    if (/** @type {any} */ (this).mode !== 'time') return value;
    const t = parseTime(value);
    return t === null ? value : writeTime(t, this.#clock);
  }

  /** The seam: in mode time a text that reads as a time in the locale's clock (or ISO) gives ISO HH:mm; other text is the value as it is (and invalid). @param {string} text */
  valueFor(text) {
    if (/** @type {any} */ (this).mode !== 'time') return text;
    const read = readTime(text, this.#clock);
    return read ? iso(read.t) : text;
  }

  /** A value written in the locale's form (el.value = '9:30 PM', or a value attribute) is kept as ISO; so is one written before mode time was read. @param {string} name @param {unknown} value @param {unknown} before */
  changed(name, value, before) {
    const self = /** @type {any} */ (this);
    if ((name === 'value' || name === 'mode') && typeof self.value === 'string') {
      const iso = this.valueFor(self.value);
      if (iso !== self.value) { self.value = iso; if (name === 'value') return; }
    }
    super.changed(name, value, before);
  }

  /** An action: as UITextElement's, the value read through the seam first, so an agent's 9:30 PM is 21:30. @param {string | number} value */
  setValue(value) { return super.setValue(this.valueFor(String(value ?? ''))); }

  problem() {
    const found = super.problem();
    if (found) return found;
    const self = /** @type {any} */ (this), value = self.value;
    if (value === '') return null;
    const anchor = this.querySelector(':scope > [data-part="text"]') ?? undefined;
    const mode = self.mode, clock = this.#clock, parts = split(mode, value, clock);
    if (!parts.ok) return { flags: { badInput: true }, message: mode === 'time' ? this.phrase('timeBad', { form: formOf(clock, this.phrase('amOrPm', { am: clock.am, pm: clock.pm })) }) : mode === 'datetime' ? this.phrase('dateTimeBad', { form: 'yyyy-mm-ddThh:mm' }) : this.phrase('dateBad', { form: 'yyyy-mm-dd' }), anchor };
    if (mode === 'time') {
      const lo = parseTime(self.min), hi = parseTime(self.max);
      if (lo !== null && parts.time < lo) return { flags: { rangeUnderflow: true }, message: this.phrase('timeUnder', { time: writeTime(lo, clock) }), anchor };
      if (hi !== null && parts.time > hi) return { flags: { rangeOverflow: true }, message: this.phrase('timeOver', { time: writeTime(hi, clock) }), anchor };
      return null;
    }
    const n = parts.date, lo = parseISO(dateOf(mode, self.min) ?? ''), hi = parseISO(dateOf(mode, self.max) ?? '');
    if (lo !== null && n < lo) return { flags: { rangeUnderflow: true }, message: this.phrase('dateUnder', { date: self.min }), anchor };
    if (hi !== null && n > hi) return { flags: { rangeOverflow: true }, message: this.phrase('dateOver', { date: self.max }), anchor };
    return null;
  }

  disconnectedCallback() { this.#open.value = false; super.disconnectedCallback(); }

  /** The record follows the live state: a calendar hidden by the page or the browser is closed here too. */
  #live() { if (this.#open.peek() && !this.calendar.matches(':popover-open')) this.#open.value = false; }

  /** Opens the calendar, and moves focus into it when `into`. @param {boolean} into */
  #show(into) {
    if (!this.#canOpen) return;
    this.#live();
    if (this.#open.peek()) { if (into) this.#focusCalendar(); return; }
    this.#into = into;
    this.#open.value = true;
  }

  /**
   * Time only: Up and Down move the part of the time the caret is in (the nearest, between them) by one, as a time input does: the hour wraps
   * inside its clock (1 to 12 inside its period on a twelve-hour clock, so 11 AM goes to 12 AM; 0 to 23 else), the minute inside 0 to 59, and the
   * period, a part of its own, turns AM to PM and back. The text is then written in the clock's own form (21:30 typed in en becomes 9:31 PM), the caret
   * in the same part; an empty or invalid text becomes midnight (12:00 AM, or 00:00). @param {number} by @param {Event} event
   */
  #step(by, event) {
    if (!this.editable) return;
    const clock = this.#clock, part = this.textPart, read = readTime(part.textContent ?? '', clock);
    // The caret as a character offset: an anchor on the part itself (focus() puts it there, after the text node) counts in child nodes.
    const sel = getSelection(), node0 = sel?.anchorNode, length = part.textContent?.length ?? 0;
    const at = !sel || !node0 || !part.contains(node0) ? 0 : node0 === part ? (sel.anchorOffset >= part.childNodes.length ? length : 0) : sel.anchorOffset;
    /** @param {NonNullable<typeof read>} r */
    const nearest = (r) => {
      const far = (/** @type {number[]} */ [s, e]) => (at < s ? s - at : at > e ? at - e : 0);
      return /** @type {const} */ (['hour', 'minute', 'period']).filter((k) => r[k]).reduce((best, k) => (far(/** @type {number[]} */ (r[k])) < far(/** @type {number[]} */ (r[best])) ? k : best));
    };
    const which = read ? nearest(read) : 'hour';
    let t = 0;
    if (read) {
      const h = Math.floor(read.t / 60), m = read.t % 60;
      if (which === 'period') t = (read.t + 720) % 1440;
      else if (which === 'minute') t = h * 60 + (m + by + 60) % 60;
      else if (clock.twelve) { const half = h >= 12 ? 12 : 0; t = (half + (h - half + by + 12) % 12) * 60 + m; }
      else t = ((h + by + 24) % 24) * 60 + m;
    }
    // The value is ISO; the text the base then shows for it is the clock's (textFor).
    const next = iso(t), shown = writeTime(t, clock);
    this.proposeText(next, { reason: 'input-change', event, touch: true, announce: 'commit', input: { inputType: 'insertReplacementText', data: shown } });
    // The caret stays in the part it was in, as far into it as it was.
    const node = part.firstChild, now = readTime(part.textContent ?? '', clock);
    if (!node || !sel || !now) return;
    const was = read?.[which] ?? [0, 0], span = /** @type {number[]} */ (now[which] ?? now.hour);
    sel.collapse(node, Math.min(span[0] + Math.max(at - was[0], 0), span[1]));
  }

  #focusCalendar() { /** @type {any} */ (this.calendar).focus?.(); }

  /** Chooses a day: the calendar closes, focus returns to the text, then the date is proposed as the text (not when readonly). @param {string} iso @param {Event} [event] */
  #choose(iso, event) {
    if (this.isDisabled) return;
    this.#open.value = false;
    this.textPart.focus();
    if (event?.type === 'keydown' && (/** @type {KeyboardEvent} */ (event).key === 'Enter' || /** @type {KeyboardEvent} */ (event).key === ' ')) this.#held = /** @type {KeyboardEvent} */ (event).key;
    if (!this.editable) return;
    // A date and time picker keeps the time already typed (else 00:00): choosing a day changes the date only.
    if (/** @type {any} */ (this).mode === 'datetime') {
      const had = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})$/.exec(/** @type {any} */ (this).value);
      iso = `${iso}T${had && parseTime(had[1]) !== null ? had[1] : '00:00'}`;
    }
    this.proposeText(iso, { reason: 'item-press', event, touch: true, announce: 'commit', input: { inputType: 'insertReplacementText', data: iso } });
  }

  connected() {
    const self = /** @type {any} */ (this);
    const part = this.textPart, cal = this.calendar;
    if (!cal.id) cal.id = `ui-date-picker-calendar-${++serial}`;
    put(cal, 'popover', 'manual');
    if (!cal.hasAttribute('role')) cal.setAttribute('role', 'dialog');
    // The popup's name: the page's phrase, written over the kit's own last write only; an author's name is kept.
    if (!cal.hasAttribute('aria-labelledby')) {
      let wrote = /** @type {string | null} */ (null);
      this.effect(() => {
        const text = this.phrase('chooseDate'), now = cal.getAttribute('aria-label');
        if (now === null || now === wrote) { cal.setAttribute('aria-label', text); wrote = text; }
      });
    }

    // The calendar shows what the text says, its limits and its week start: attributes only.
    this.effect(() => {
      put(cal, 'value', dateOf(self.mode, self.value));
      put(cal, 'min', dateOf(self.mode, self.min));
      put(cal, 'max', dateOf(self.mode, self.max));
      put(cal, 'week-start', this.#own.value ? String(self.weekStart) : null);
      put(cal, 'disabled', this.isDisabled || !this.editable ? '' : null);
    });
    // Time only: a plain text box, with no calendar to name or open.
    this.effect(() => {
      const time = self.mode === 'time';
      put(part, 'role', time ? 'textbox' : 'combobox');
      put(part, 'aria-haspopup', time ? null : 'dialog');
      put(part, 'aria-controls', time ? null : cal.id);
      put(part, 'aria-expanded', time ? null : String(this.#open.value));
    });
    this.effect(() => { this.state('open', this.#open.value); });
    this.effect(() => { if (this.#open.value && !(this.editable && self.mode !== 'time')) this.#open.value = false; });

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
    // A live change of the clock (the provider's hourCycle) shows the time in the new form at once, unless the person is typing in it (focusout then does).
    this.effect(() => {
      void this.locale.value.hourCycle;
      untracked(() => {
        if (self.mode !== 'time' || self.value === '' || document.activeElement === part) return;
        const shown = this.textFor(self.value);
        if (part.textContent !== shown && part.childNodes.length <= 1) part.textContent = shown;
      });
    });
    // Time: a time typed in another form it takes (21:30 in en) is shown in the locale's own once focus leaves; the value is the same, so nothing fires.
    this.listen(part, 'focusout', () => {
      if (self.mode !== 'time') return;
      const text = part.textContent ?? '', shown = this.textFor(self.value);
      if (text !== shown && this.valueFor(text) === self.value && part.childNodes.length <= 1) part.textContent = shown;
    });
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
      if (self.mode === 'time' && (key === 'ArrowUp' || key === 'ArrowDown')) { event.preventDefault(); this.#step(key === 'ArrowUp' ? 1 : -1, event); return; }
      if (key === 'ArrowDown') { event.preventDefault(); this.#show(true); }
    });
  }
}
