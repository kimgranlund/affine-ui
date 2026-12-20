// @ts-check
/**
 * <ui-calendar value="2026-11-23" min="2026-11-01" max="2027-03-31" week-start="1" aria-label="Departure"></ui-calendar>
 * The WAI-ARIA date grid: one month of days, the keys of the APG's date picker dialog, a value that is an ISO date. It creates everything it
 * draws: a previous and a next month control (spans with role button), a title (the month and year, aria-live polite) and a grid, each
 * created with ensurePart and marked data-created (the rows and cells inside the grid are marked data-part only: a created part of a created part). The grid (role grid, named by the title, or by the element's aria-label when it has one)
 * holds a row of seven column headers and six rows of seven cells, 42 spans that are made once and written again at each month.
 * A day of another month (the month before, or after, filling the first and last weeks) shows its number, dimmed in the faint text
 * role (calendar.css), with aria-hidden: it is never read, focused, chosen or a tab stop, and a press on it does nothing; the keys reach
 * that day in its own month. Each cell is `--control-height` square (calendar.css).
 *
 * Props. value: an ISO date, yyyy-mm-dd, or '' (a property and the attribute; a write fires nothing). min, max: ISO dates, '' for none (a
 * day outside them is aria-disabled, and no key, click or action chooses it). week-start: the first column's weekday (its own attribute, else the page's locale, locale.js, else 1), 0 Sunday to 6
 * Saturday, default 1 (Monday); anything else reads as 1. disabled. A text that is not a real date (2026-02-30, 2026-2-3, x) is no
 * selection: nothing is selected, and the month shown is today's. A value outside min and max is kept; it shows chosen and disabled only when its month is the one shown (the grid stays inside the limits).
 * Names and numerals come from Intl in the language of the nearest [lang] above, else the document's, else the browser's; a tag Intl does
 * not know reads as the browser's. The calendar is always the Gregorian one (calendar: 'gregory'), whatever the language's own: the grid is Gregorian, so a title or a label in
 * another calendar would name another day. The numbering system is the language's. The two controls are named by the phrases previousMonth and nextMonth (English unless the page's locale table for the nearest lang says otherwise; an author's own aria-label on a control is kept).
 *
 * Focus. One tab stop in the grid: the day that holds `focus` (the selected day, else today, else the first day of the month; clamped into
 * min and max); the two month controls are tab stops of their own, so Tab visits three. focus() puts focus on that day, and a click
 * or a key on a day moves it. Not core gridNav (../../core/roving.js): it moves by index inside a row, and the first and last week of
 * a month are short, so Down from the 1st would land on another weekday; here every move is by date. Keys, on a day:
 *   Right, Left   the next and previous day, mirrored where the row's computed direction is rtl; across weeks and months.
 *   Down, Up      the same weekday of the next and previous week.
 *   Home, End     the first and last day of the week (the week begins at week-start).
 *   Page Down, Page Up   the same day of the next and previous month (the 31st of January goes to the last day of February);
 *                 with Shift the next and previous year (the 29th of February goes to the 28th).
 *   Enter, Space  choose the day: value changes. Disabled, or outside min and max, nothing.
 * A move that would land outside min and max, or outside 0001-01-01 to 9999-12-31, stops at the nearest allowed day. The month changes with the focus, and focus stays on a day
 * of the grid: the cells are not replaced, the one that now holds the date is focused in the same task. The month controls move the
 * view a month with the focus on the same day of it, and focus stays on the control. They are disabled when no allowed day lies in that
 * month. Under direction rtl the previous control is on the right.
 *
 * Range. With `range` the value is a first and a last day, yyyy-mm-dd/yyyy-mm-dd (an ISO 8601 interval), the first not after the last. The first day chosen starts it and proposes nothing;
 * the second, before it or after it or the same day, ends it and proposes the pair in order. Between the two the days from the start to the day under the mouse, else the day with focus, are
 * marked (data-range), and only the start is aria-selected; Escape, a written value or reveal() drops the start. A value that is one date shows as that one day.
 *
 * Change path. Choosing a day is `proposeChange('value', iso, { reason: 'item-press', event })`: beforechange, then input and change, key
 * `value`. The same day is no change. setValue(text) and clear() are the actions (reason `imperative`): setValue takes an ISO date inside
 * min and max and returns false for any other text. A property write, a form reset (the element is no form control) fire nothing.
 * States: disabled. Marks on the cells (for the stylesheet): aria-selected, aria-disabled, data-today, data-range (start, middle or end; none on a range of one day).
 */
import { UIElement } from '../../core/element.js';
import { signal, untracked } from '../../core/signals.js';
import { langOf } from '../../core/locale.js';
import { press } from '../shared.js';

/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

// A date is its day number: whole days since 1970-01-01 in the proleptic Gregorian calendar, with no time zone and no Date.
/** @param {number} y @param {number} m 1 to 12 @param {number} d */
const toDays = (y, m, d) => {
  y -= m <= 2 ? 1 : 0;
  const era = Math.floor(y / 400), yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
};
/** @param {number} n @returns {[number, number, number]} year, month 1 to 12, day */
const fromDays = (n) => {
  const z = n + 719468, era = Math.floor(z / 146097), doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153), d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp < 10 ? mp + 3 : mp - 9;
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, d];
};
/** The day number of an ISO date, or null when the text is not a real date from 0001-01-01 to 9999-12-31. @param {string} text @returns {number | null} */
export const parseISO = (text) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 1) return null;
  const n = toDays(y, mo, d), back = fromDays(n);
  return back[0] === y && back[1] === mo && back[2] === d ? n : null;
};
/** The two day numbers of an ISO interval, yyyy-mm-dd/yyyy-mm-dd, in the order written, or null when either is no real date. @param {string} text @returns {[number, number] | null} */
export const parsePair = (text) => {
  const [a, b, more] = text.split('/'), from = parseISO(a), to = b === undefined || more !== undefined ? null : parseISO(b);
  return from === null || to === null ? null : [from, to];
};
/** The first and last day the element knows: 0001-01-01 and 9999-12-31, the range parseISO reads and the four-digit year of an ISO date holds. */
const FIRST = toDays(1, 1, 1), LAST = toDays(9999, 12, 31);
/** @param {number} n */
export const isoOf = (n) => { const [y, m, d] = fromDays(n); return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
/** @param {number} y @param {number} m 1 to 12 */
const monthLength = (y, m) => (m === 2 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31);
/** Months from a day, keeping its day of the month as far as the month has it. @param {number} n @param {number} by */
const addMonths = (n, by) => {
  const [y, m, d] = fromDays(n), t = y * 12 + (m - 1) + by, ny = Math.floor(t / 12), nm = (t % 12 + 12) % 12 + 1;
  return toDays(ny, nm, Math.min(d, monthLength(ny, nm)));
};
/** The weekday of a day, 0 Sunday to 6 Saturday. @param {number} n */
const weekday = (n) => (((n + 4) % 7) + 7) % 7;
/** The date as a Date at midnight UTC, for Intl with timeZone UTC. @param {number} n */
const utc = (n) => new Date(n * 86400000);
let serial = 0;
/** The formatters of a language, built once: a paint of the month reads them seven times over. @type {Map<string, { number: Intl.NumberFormat, month: Intl.DateTimeFormat, narrow: Intl.DateTimeFormat, long: Intl.DateTimeFormat, full: Intl.DateTimeFormat }>} */
const formats = new Map();
/** @param {string | undefined} lang The page's language, or none: the browser's. */
const formatsOf = (lang) => {
  let f = formats.get(lang ?? '');
  if (!f) {
    const fmt = (/** @type {Intl.DateTimeFormatOptions} */ o) => new Intl.DateTimeFormat(lang, { ...o, calendar: 'gregory', timeZone: 'UTC' });
    formats.set(lang ?? '', (f = {
      number: new Intl.NumberFormat(lang, { useGrouping: false }),
      month: fmt({ month: 'long', year: 'numeric' }),
      narrow: fmt({ weekday: 'narrow' }),
      long: fmt({ weekday: 'long' }),
      full: fmt({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    }));
  }
  return f;
};

/** Phosphor caret-right, bold weight (MIT licence), on a 256 grid: the path of caret-right-bold.svg in @phosphor-icons/core 2.1.1, as ../menu-item/menu-item.js has it. */
const CARET_RIGHT = 'M184.49,136.49l-80,80a12,12,0,0,1-17-17L159,128,87.51,56.49a12,12,0,1,1,17-17l80,80A12,12,0,0,1,184.49,136.49Z';

export class UICalendar extends UIElement {
  static props = {
    value: String,
    min: String,
    max: String,
    weekStart: { type: Number, default: 1, attribute: 'week-start' },
    disabled: Boolean,
    range: Boolean,
  };
  static parts = {
    prev: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { role: 'button' } },
    title: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-live': 'polite' } },
    next: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'button' } },
    grid: { tag: 'div', at: /** @type {const} */ ('end'), attrs: { role: 'grid' } },
  };
  /** The words of the two month controls (locale.js): the page's table for the nearest lang, else this English. */
  static phrases = { previousMonth: 'Previous month', nextMonth: 'Next month' };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'calendar', key: 'value', state: Object.freeze(['min', 'max', 'weekStart', 'disabled', 'range']), actions: Object.freeze(['setValue', 'clear']) });

  /** The day that holds the tab stop and where the keys start, as a day number; always inside the month shown. */
  #focus = signal(/** @type {number | null} */ (null));
  /** The month shown: its first day, as a day number. */
  #view = signal(/** @type {number | null} */ (null));
  /** With `range`, the day that starts the range being chosen, until the second day ends it. */
  #from = signal(/** @type {number | null} */ (null));
  /** The day under the mouse while a range is being chosen: its end, as far as the person has pointed. */
  #over = signal(/** @type {number | null} */ (null));
  /** The 42 day cells, row by row, and the 7 column headers. @type {HTMLElement[]} */
  #cells = [];
  /** @type {HTMLElement[]} */
  #heads = [];
  /** The day number each cell shows now (null for a cell of another month). @type {(number | null)[]} */
  #days = [];

  /** Whether the element has its own week-start attribute: it then wins over the page's locale (locale.js). */
  #own = signal(false);
  /** @param {string} attribute @param {string | null} before @param {string | null} text */
  attributeChangedCallback(attribute, before, text) {
    if (attribute === 'week-start') this.#own.value = text !== null;
    super.attributeChangedCallback(attribute, before, text);
  }

  /** The week-start, as 0 to 6: the element's own attribute, else the locale's, else 1; anything else reads as 1. */
  get #start() {
    const w = this.#own.value ? /** @type {any} */ (this).weekStart : this.locale.value.weekStart;
    return Number.isInteger(w) && w >= 0 && w <= 6 ? w : 1;
  }
  /** The smallest allowed day number: min, but never before 0001-01-01. */
  get #lo() { const n = parseISO(/** @type {any} */ (this).min); return n === null ? FIRST : Math.max(n, FIRST); }
  /** The largest allowed day number: max, but never after 9999-12-31. */
  get #hi() { const n = parseISO(/** @type {any} */ (this).max); return n === null ? LAST : Math.min(n, LAST); }

  /** Whether a day may be chosen: inside min and max. @param {number} n */
  #allowed(n) { return n >= this.#lo && n <= this.#hi; }
  /** @param {number} n */
  #clamp(n) { const lo = this.#lo, hi = this.#hi; if (n > hi) n = hi; if (n < lo) n = lo; return n; }

  /** The first day shown, today when nothing is selected. @returns {number} */
  #fallback() {
    const t = new Date();
    return this.#clamp(toDays(t.getFullYear(), t.getMonth() + 1, t.getDate()));
  }

  /** The chosen days, first and last: one day twice without `range`, or where the value is one date; null when the value is none, or a pair out of order. @returns {[number, number] | null} */
  #span() {
    const self = /** @type {any} */ (this), pair = self.range ? parsePair(self.value) : null, one = parseISO(self.value);
    return pair ? (pair[0] <= pair[1] ? pair : null) : one === null ? null : [one, one];
  }

  /** Where Intl reads names from. */
  #lang() {
    const l = langOf(this);
    try { if (l) { Intl.getCanonicalLocales(l); return l; } } catch { /* an unknown tag reads as the browser's */ }
    return undefined;
  }

  /** What the kit last wrote as each control's name, so an author's own name, or a later one, is never overwritten. @type {Record<string, string>} */
  #named = {};

  /** @param {number} n The cell of a day in the month shown, or null. */
  #cellOf(n) { const i = this.#days.indexOf(n); return i < 0 ? null : this.#cells[i]; }

  /** Whether a day cell holds a real day of the month shown. @param {number} i */
  #real(i) { return this.#days[i] !== null && this.#days[i] !== undefined; }

  /** Writes the title, the headers and the 42 cells from the month shown, the value and the limits. Idempotent: it writes only what differs. */
  #paint() {
    const grid = this.ensurePart('grid'), title = this.ensurePart('title');
    const view = this.#view.value, focus = this.#focus.value;
    if (!grid || !title || view === null) return;
    const lang = this.#lang(), start = this.#start, off = this.disabled;
    // The day that holds focus now: cells are reused, so when the first column moves the cell keeps focus and the date does not; focus follows the date.
    const heldAt = this.#cells.indexOf(/** @type {HTMLElement} */ (document.activeElement)), held = heldAt < 0 ? null : this.#days[heldAt] ?? null;
    const [y, m] = fromDays(view);
    const { number, month: monthFormat, narrow, long, full } = formatsOf(lang);
    const text = monthFormat.format(utc(view));
    if (title.textContent !== text) title.textContent = text;
    // 1970-01-04 was a Sunday: day 3.
    for (let c = 0; c < 7; c++) {
      const d = utc(3 + ((start + c) % 7));
      const head = this.#heads[c];
      const label = narrow.format(d);
      if (head.textContent !== label) head.textContent = label;
      put(head, 'aria-label', long.format(d));
    }
    const lead = (weekday(view) - start + 7) % 7, length = monthLength(y, m);
    const [py, pm] = fromDays(view - 1), before = monthLength(py, pm);
    // The chosen span; while a range is being chosen, the days from its start to the one pointed at, of which only the start is selected.
    const from = this.#from.value, to = this.#over.value ?? focus ?? from;
    const span = from === null ? this.#span() : /** @type {[number, number]} */ ([Math.min(from, /** @type {number} */ (to)), Math.max(from, /** @type {number} */ (to))]);
    const today = (() => { const t = new Date(); return toDays(t.getFullYear(), t.getMonth() + 1, t.getDate()); })();
    this.#days = [];
    for (let i = 0; i < 42; i++) {
      const cell = this.#cells[i], day = i - lead + 1, real = day >= 1 && day <= length;
      const n = real ? view + day - 1 : null;
      this.#days[i] = n;
      // A day of the month before or after shows its number, dimmed by the stylesheet, and is nothing else: no name, no date, no stop.
      const shown = number.format(real ? day : day < 1 ? before + day : day - length);
      if (cell.textContent !== shown) cell.textContent = shown;
      put(cell, 'aria-hidden', real ? null : 'true');
      put(cell, 'aria-label', real ? full.format(utc(/** @type {number} */ (n))) : null);
      const inside = n !== null && span !== null && n >= span[0] && n <= span[1];
      put(cell, 'aria-selected', real ? String(from === null ? inside : n === from) : null);
      put(cell, 'data-range', !inside || span[0] === span[1] ? null : n === span[0] ? 'start' : n === span[1] ? 'end' : 'middle');
      put(cell, 'aria-disabled', real && (off || !this.#allowed(/** @type {number} */ (n))) ? 'true' : null);
      put(cell, 'data-today', real && n === today ? '' : null);
      put(cell, 'data-date', real ? isoOf(/** @type {number} */ (n)) : null);
      // Every day of the month may be focused by script; the tab stop is the day that holds focus, and only while enabled. A day of
      // another month has no tabindex, so a press does not focus it.
      const stop = real && n === focus && !off;
      put(cell, 'tabindex', stop ? '0' : real ? '-1' : null);
    }
    if (held !== null) { const to = this.#cellOf(held); if (to && to !== this.#cells[heldAt]) to.focus({ preventScroll: true }); }
    // The month controls: none while disabled, or when the month they lead to holds no allowed day.
    const lo = this.#lo, hi = this.#hi;
    const nextFirst = addMonths(view, 1) - (fromDays(addMonths(view, 1))[2] - 1);
    const noPrev = off || view <= lo, noNext = off || nextFirst > hi;
    for (const [name, no] of /** @type {const} */ ([['prev', noPrev], ['next', noNext]])) {
      const el = this.ensurePart(name);
      if (!el) continue;
      put(el, 'aria-disabled', no ? 'true' : null);
      if (el.dataset.tabindex === undefined) el.dataset.tabindex = el.hasAttribute('tabindex') ? 'author' : 'kit';
      if (el.dataset.tabindex === 'kit') el.tabIndex = no ? -1 : 0;
    }
  }

  /** Shows the month of a day with the focus on it, and paints now: focus may move to its cell in the same task. @param {number} n */
  #show(n) {
    n = this.#clamp(n);
    const [y, m] = fromDays(n);
    untracked(() => { this.#view.value = toDays(y, m, 1); this.#focus.value = n; });
    this.#paint();
  }

  /** The day the grid starts on: the selection, else today, clamped. */
  #home() {
    return this.#clamp(this.#span()?.[0] ?? this.#fallback());
  }

  /** Puts focus on the tab stop's day. @param {FocusOptions} [options] */
  focus(options) {
    if (this.disabled) return;
    this.#paint();
    const n = this.#focus.peek();
    const cell = n === null ? null : this.#cellOf(n);
    if (cell) cell.focus(options);
  }

  /** Brings the grid back to the value's month (else today's, clamped) with the tab stop on that day, wherever the person had moved it. A date picker calls it each time it opens. */
  reveal() { untracked(() => { this.#drop(); this.#show(this.#home()); }); }

  /** Forgets the start of a range being chosen. */
  #drop() { this.#from.value = null; this.#over.value = null; }

  /** @param {number} n @param {Event} [event] */
  #choose(n, event) {
    if (this.disabled || !this.#allowed(n)) return false;
    if (!(/** @type {any} */ (this).range)) return this.proposeChange('value', isoOf(n), { reason: 'item-press', event });
    const from = this.#from.peek();
    if (from === null) { this.#over.value = null; this.#from.value = n; return false; }
    this.#drop();
    return this.proposeChange('value', `${isoOf(Math.min(from, n))}/${isoOf(Math.max(from, n))}`, { reason: 'item-press', event });
  }

  /** An action: chooses an ISO date, or with `range` two with a slash between, the first not after the last; reason `imperative`. @param {string} text @returns {boolean} True if the value changed. */
  setValue(text) {
    text = String(text ?? '');
    if (/** @type {any} */ (this).range) {
      const pair = parsePair(text);
      if (!pair || pair[0] > pair[1] || this.disabled || !pair.every((d) => this.#allowed(d))) return false;
      return this.proposeChange('value', text, { reason: 'imperative' });
    }
    const n = parseISO(text);
    if (n === null || this.disabled || !this.#allowed(n)) return false;
    return this.proposeChange('value', isoOf(n), { reason: 'imperative' });
  }

  /** An action: empties the value, reason `imperative`. @returns {boolean} */
  clear() { return this.disabled ? false : this.proposeChange('value', '', { reason: 'imperative' }); }

  connected() {
    const self = /** @type {any} */ (this);
    const prev = /** @type {HTMLElement} */ (this.ensurePart('prev')), title = /** @type {HTMLElement} */ (this.ensurePart('title'));
    const next = /** @type {HTMLElement} */ (this.ensurePart('next')), grid = /** @type {HTMLElement} */ (this.ensurePart('grid'));
    // The glyph is the caret that points right; the previous control turns it round (calendar.css).
    for (const el of [prev, next]) if (!el.firstChild) el.innerHTML = `<svg viewBox="0 0 256 256" aria-hidden="true"><path d="${CARET_RIGHT}"></path></svg>`;
    if (!title.id) title.id = `ui-calendar-title-${++serial}`;
    if (!grid.hasAttribute('aria-label') && !grid.hasAttribute('aria-labelledby')) grid.setAttribute('aria-labelledby', title.id);

    // The rows are made once: a column header row, then six rows of seven days. An author's own grid children are left alone.
    if (!grid.querySelector(':scope > [data-part="row"]')) {
      const row = (/** @type {string} */ role, /** @type {string} */ cell, /** @type {HTMLElement[]} */ into) => {
        const r = document.createElement('div');
        r.setAttribute('role', 'row'); r.setAttribute('data-part', 'row');
        for (let c = 0; c < 7; c++) {
          const el = document.createElement('span');
          el.setAttribute('role', role); el.setAttribute('data-part', cell);
          into.push(el); r.append(el);
        }
        grid.append(r);
      };
      row('columnheader', 'weekday', this.#heads);
      for (let w = 0; w < 6; w++) row('gridcell', 'day', this.#cells);
    } else {
      this.#heads = /** @type {HTMLElement[]} */ ([...grid.querySelectorAll('[data-part="weekday"]')]);
      this.#cells = /** @type {HTMLElement[]} */ ([...grid.querySelectorAll('[data-part="day"]')]);
    }

    // The controls' names: the page's phrases, written over the kit's own last write only; an author's name is kept.
    for (const [name, el, key] of /** @type {const} */ ([['prev', prev, 'previousMonth'], ['next', next, 'nextMonth']])) {
      this.effect(() => {
        if (!el.hasAttribute('data-created')) return; // an author's own part is named by its content
        const text = this.phrase(key);
        const now = el.getAttribute('aria-label');
        if (now === null || now === this.#named[name]) { el.setAttribute('aria-label', text); this.#named[name] = text; }
      });
    }
    // The month shown and the focus follow the value: a new value, written by anyone, brings the grid to its month.
    this.effect(() => {
      void [self.min, self.max]; // a new limit clamps the day that holds focus
      void [self.value, self.range];
      // The end of a range just chosen keeps the focus and its month: the grid does not jump back to the start.
      untracked(() => { const span = this.#span(), focus = this.#focus.peek(); this.#drop(); this.#show(span && span[1] === focus ? focus : this.#home()); });
    });
    this.effect(() => put(grid, 'aria-multiselectable', self.range ? 'true' : null));
    // Everything drawn: the limits, the week start, the disabled state and the value, each re-paints.
    this.effect(() => { void [self.value, self.min, self.max, self.weekStart, this.#own.value, this.locale.value.weekStart, self.disabled, this.#view.value, this.#focus.value, this.#from.value, this.#over.value]; untracked(() => this.#paint()); });
    this.effect(() => { this.state('disabled', self.disabled); });

    // A press on a day chooses it; a press on a month control moves the view. The focus a press gives moves the tab stop.
    this.listen(grid, 'focusin', (/** @type {FocusEvent} */ event) => {
      const i = this.#cells.indexOf(/** @type {HTMLElement} */ (event.target));
      if (i < 0 || !this.#real(i) || !this.#allowed(/** @type {number} */ (this.#days[i]))) return;
      untracked(() => { this.#focus.value = /** @type {number} */ (this.#days[i]); });
    });
    this.listen(grid, 'click', (/** @type {MouseEvent} */ event) => {
      const i = this.#cells.indexOf(/** @type {HTMLElement} */ (event.target));
      if (i < 0 || !this.#real(i) || this.disabled) return;
      this.#choose(/** @type {number} */ (this.#days[i]), event);
    });
    // The range being chosen follows the mouse; a key gives it back to the day with focus.
    this.listen(grid, 'pointermove', (/** @type {PointerEvent} */ event) => {
      if (this.#from.peek() === null || event.pointerType !== 'mouse' || (event.movementX === 0 && event.movementY === 0)) return;
      const n = this.#days[this.#cells.indexOf(/** @type {HTMLElement} */ (event.target))] ?? null;
      if (n !== null && this.#allowed(n)) this.#over.value = n;
    });
    this.listen(grid, 'pointerleave', () => { this.#over.value = null; });
    /** @param {number} by */
    const step = (by) => {
      const view = this.#view.peek(), focus = this.#focus.peek();
      if (this.disabled || view === null || focus === null) return;
      const to = addMonths(focus, by);
      const lo = this.#lo, hi = this.#hi;
      const [ty, tm] = fromDays(to), first = toDays(ty, tm, 1), last = first + monthLength(ty, tm) - 1;
      if (last < lo || first > hi) return;
      this.#show(to);
    };
    this.use(() => press(prev, { disabled: () => this.disabled || prev.getAttribute('aria-disabled') === 'true' }));
    this.use(() => press(next, { disabled: () => this.disabled || next.getAttribute('aria-disabled') === 'true' }));
    this.listen(prev, 'click', () => { if (prev.getAttribute('aria-disabled') !== 'true') step(-1); });
    this.listen(next, 'click', () => { if (next.getAttribute('aria-disabled') !== 'true') step(1); });

    // The date keys, from the day that holds focus.
    this.listen(grid, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || this.disabled) return;
      const i = this.#cells.indexOf(/** @type {HTMLElement} */ (event.target));
      if (i < 0 || !this.#real(i)) return;
      const n = /** @type {number} */ (this.#days[i]), k = event.key;
      if (k === 'Escape' && this.#from.peek() !== null) { event.preventDefault(); this.#drop(); return; }
      if ((k === 'Enter' || k === ' ') && !event.shiftKey) {
        event.preventDefault();
        this.#choose(n, event);
        return;
      }
      const flip = getComputedStyle(/** @type {HTMLElement} */ (/** @type {HTMLElement} */ (event.target).parentElement)).direction === 'rtl' ? -1 : 1;
      const shift = event.shiftKey;
      /** @type {number | null} */
      let to = null;
      if (shift && k !== 'PageDown' && k !== 'PageUp') return;
      if (k === 'ArrowRight') to = n + flip;
      else if (k === 'ArrowLeft') to = n - flip;
      else if (k === 'ArrowDown') to = n + 7;
      else if (k === 'ArrowUp') to = n - 7;
      else if (k === 'Home') to = n - ((weekday(n) - this.#start + 7) % 7);
      else if (k === 'End') to = n + 6 - ((weekday(n) - this.#start + 7) % 7);
      else if (k === 'PageDown') to = addMonths(n, shift ? 12 : 1);
      else if (k === 'PageUp') to = addMonths(n, shift ? -12 : -1);
      else return;
      event.preventDefault();
      to = this.#clamp(to);
      this.#over.value = null;
      if (to === n) return;
      this.#show(to);
      this.#cellOf(to)?.focus();
    });
  }
}
