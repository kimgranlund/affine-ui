import { defineComponent } from '../../manifest.ts';

/** The lines of a11y.keys: each is the `says` of keymap rows, which npm run check drives in three engines. */
const KEYS = [
  "Right and Left move to the next and previous day, across weeks and months",
  "Down and Up move to the same weekday of the next and previous week",
  "Home and End move to the first and last day of the week",
  "Page Down and Page Up move to the same day of the next and previous month; with Shift, of the next and previous year",
  "Enter and Space choose the focused day",
  "With range, the first Enter or Space starts the range and the second ends it; Escape between the two drops the start",
];

// 2026-11-01 is a Sunday, so with the week starting on Monday the first week holds six cells of October's tail: a ragged month.
const cal = (extra = '', value = '2026-11-18') => `<ui-calendar aria-label="Departure" value="${value}"${extra}></ui-calendar>`;
const day = (iso: string) => `[data-date="${iso}"]`;
const row = (says: string, keys: string[], focus: string, from = '2026-11-18', extra: Record<string, unknown> = {}, markup = cal()) =>
  ({ says, markup, start: day(from), keys, expect: { focus: day(focus), ...extra } });

/** <ui-calendar>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "calendar",
  tag: "ui-calendar",
  class: "UICalendar",
  base: "UIElement",
  file: "calendar.js",
  css: "calendar.css",
  kinds: ["control"],
  summary: "One month of days as a grid, with previous and next month controls: the APG date grid. The value is an ISO date, yyyy-mm-dd; with range, a first and a last one with a slash between.",
  use: "Choosing a day, or with range a first and a last day, from a month on the page itself, or inside a date picker's popup.",
  avoid: [
    { when: "The date is one value of a form", instead: "ui-date-picker", why: "A calendar holds no form value, so nothing is submitted, and the person cannot type the date." },
  ],
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", note: "The chosen day, an ISO date yyyy-mm-dd, or empty. A property and the attribute; a write fires no event. A text that is not a real date is no selection.", purpose: "state" },
    { name: "min", type: "string", default: "", note: "The first day that may be chosen, an ISO date; empty for none.", purpose: "config" },
    { name: "max", type: "string", default: "", note: "The last day that may be chosen, an ISO date; empty for none.", purpose: "config" },
    { name: "weekStart", type: "number", default: 1, attribute: "week-start", note: "The weekday of the first column, 0 Sunday to 6 Saturday. Its own attribute first, else the page's locale (ui-locale week-start, provideLocale), else 1; an own attribute that is no weekday reads as 1, Monday. A day that has focus keeps it when the first column moves.", purpose: "config" },
    { name: "disabled", type: "boolean", default: false, note: "Nothing can be chosen or moved: the days and the month controls leave the tab order.", purpose: "state" },
    { name: "range", type: "boolean", default: false, note: "Two days are chosen, the first and the last: the value is yyyy-mm-dd/yyyy-mm-dd, the first not after the last.", purpose: "config" },
  ],
  children: [
    { part: "prev", by: "element", what: "The previous month control: a span with role button; a created control is named by the phrase previousMonth / nextMonth; an author's own prev or next is never named by the kit: its content or its own aria-label names it. Created first.", accepts: [] },
    { part: "title", by: "element", what: "The month and year, in the document's language, aria-live polite; it names the grid.", accepts: [] },
    { part: "next", by: "element", what: "The next month control: a span with role button; a created control is named by the phrase previousMonth / nextMonth; an author's own prev or next is never named by the kit: its content or its own aria-label names it.", accepts: [] },
    { part: "grid", by: "element", what: "The date grid: role grid, a row of seven weekday headers and six rows of seven day cells. The first and last weeks are filled with the days of the months before and after, dimmed, with aria-hidden.", accepts: [] },
    { part: "row", by: "element", what: "A role row inside the grid: one of weekday headers, then six of days.", accepts: [] },
    { part: "weekday", by: "element", what: "A column header of the grid: the narrow weekday name, with the long name as aria-label.", accepts: [] },
    { part: "day", by: "element", what: "A gridcell: a day of the month shown (its number, with the full date as aria-label), or a day of the month before or after: its number in the faint text role, aria-hidden and with no tabindex.", accepts: [] },
  ],
  effects: [
    { on: "*", does: "Writes aria-selected on the chosen day, aria-disabled on a day outside min and max, data-today on today, an aria-label with the full date, and a tabindex: 0 on the day that holds focus, -1 on every other" },
  ],
  events: [
    { name: "beforechange", when: "Before a new value, before the input that announces it. `detail: { key, value, previous, reason, source, event }`, key `value`; reason `item-press` (a click, Enter or Space on a day) or `imperative` (`setValue()`, `clear()`). Cancel it to refuse. Never for a property write, a key that only moves focus, or a month control.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "A day was chosen, or setValue() or clear() changed the value." },
    { name: "change", when: "As input: a calendar has no edit to commit later." },
  ],
  states: [
    { name: "disabled", means: "Nothing can be chosen or moved to; it is dimmed.", reach: "the disabled attribute" },
  ],
  provides: [],
  consumes: ["LocaleContext"],
  phrases: [
    { key: "previousMonth", default: "Previous month" },
    { key: "nextMonth", default: "Next month" },
  ],
  tokens: ["--control-border", "--control-height", "--radius-control", "--control-disabled-opacity", "--control-icon-sm"],
  colors: ["--color-accent", "--color-edge", "--color-faint", "--color-hover", "--color-ink", "--color-muted", "--color-on-accent", "--color-press", "--color-strong", "--color-track"],
  properties: [
    { name: "--calendar-cell-size", default: "var(--control-height, 2.375em)", note: "A day's width and height, a weekday header's, and each month control's." },
    { name: "--calendar-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--calendar-border-width", default: "var(--control-border, 1px)", note: "The day's transparent border, which today's draws in colour." },
    { name: "--calendar-fg", default: "var(--color-ink, black)" },
    { name: "--calendar-muted-fg", default: "var(--color-muted, dimgray)", note: "The weekday names and the month controls: the muted text role." },
    { name: "--calendar-title-fg", default: "var(--color-strong, black)", note: "The month title: the strong text role." },
    { name: "--calendar-outside-fg", default: "var(--color-faint, darkgray)", note: "The days of the months before and after, which fill the first and last weeks: the faint text role, dimmer than the weekday names, which are muted." },
    { name: "--calendar-today-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--calendar-hover-bg", default: "var(--color-hover, gainsboro)", note: "A month control's or a day's ground under the pointer, where a pointer can hover; not the chosen day, a day of another month or anything disabled." },
    { name: "--calendar-press-bg", default: "var(--color-press, silver)", note: "The same while a pointer holds it (`:active`)." },
    { name: "--calendar-selected-bg", default: "var(--color-accent, cornflowerblue)", note: "The chosen day's ground." },
    { name: "--calendar-selected-fg", default: "var(--color-on-accent, black)" },
    { name: "--calendar-range-bg", default: "var(--color-track, gainsboro)", note: "With range, the days between its ends; also, while it is being chosen, the end pointed at." },
    { name: "--calendar-range-fg", default: "var(--color-ink, black)" },
    { name: "--calendar-title-font-weight", default: "600" },
    { name: "--calendar-glyph-size", default: "var(--control-icon-sm, 1em)", note: "The month controls' caret." },
    { name: "--calendar-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--calendar-focus-offset", default: "0px", note: "On the element's own edge by default; a negative value draws it inside, where a clipping ancestor or a neighbour cannot cover it." },
    { name: "--calendar-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)", note: "A disabled calendar, a day outside min and max, a disabled month control." },
  ],
  a11y: {
    role: "grid (on the created grid part, named by the month title; rows take row, days gridcell, headers columnheader)",
    name: "The month and year name the grid by themselves; the page need give none.",
    keys: KEYS,
    apgPattern: { name: "Date Picker Dialog", url: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/" },
    tabStops: 3,
    keymap: [
      row(KEYS[0], ["ArrowRight"], "2026-11-19"),
      row(KEYS[0], ["ArrowLeft"], "2026-11-17"),
      row(KEYS[0], ["ArrowRight"], "2026-12-01", "2026-11-30", {}, cal('', '2026-11-30')),
      row(KEYS[1], ["ArrowDown"], "2026-11-25"),
      row(KEYS[1], ["ArrowUp"], "2026-11-11"),
      row(KEYS[1], ["ArrowDown"], "2026-12-07", "2026-11-30", {}, cal('', '2026-11-30')),
      row(KEYS[1], ["ArrowUp"], "2026-10-26", "2026-11-02", {}, cal('', '2026-11-02')),
      row(KEYS[2], ["Home"], "2026-11-16"),
      row(KEYS[2], ["End"], "2026-11-22"),
      row(KEYS[2], ["Home"], "2026-11-15", "2026-11-18", {}, cal(' week-start="0"')),
      row(KEYS[3], ["PageDown"], "2026-12-18"),
      row(KEYS[3], ["PageUp"], "2026-10-18"),
      row(KEYS[3], ["PageDown"], "2026-02-28", "2026-01-31", {}, cal('', '2026-01-31')),
      row(KEYS[3], ["Shift+PageDown"], "2027-11-18"),
      row(KEYS[3], ["Shift+PageUp"], "2025-11-18"),
      row(KEYS[4], ["Enter"], "2026-11-19", "2026-11-19", { changes: 1, attrs: { [day("2026-11-19")]: { "aria-selected": "true" } } }),
      row(KEYS[4], ["Space"], "2026-11-19", "2026-11-19", { changes: 1, attrs: { [day("2026-11-19")]: { "aria-selected": "true" } } }),
      row(KEYS[5], ["Enter", "ArrowRight", "ArrowRight", "Enter"], "2026-11-20", "2026-11-18", { changes: 1, attrs: { [day("2026-11-19")]: { "aria-selected": "true", "data-range": "middle" } } }, cal(' range', '2026-11-18/2026-11-18')),
      row(KEYS[5], ["Enter", "ArrowRight", "Escape"], "2026-11-19", "2026-11-18", { changes: 0, attrs: { [day("2026-11-20")]: { "aria-selected": "true", "data-range": "end" } } }, cal(' range', '2026-11-18/2026-11-20')),
      row(KEYS[0], ["ArrowRight"], "2026-11-20", "2026-11-19", { changes: 0 }, cal(' max="2026-11-20"')),
    ],
  },
  example: cal(),
  examples: [
    { title: "Limited to a range, weeks starting on Sunday", markup: cal(' min="2026-11-10" max="2026-12-20" week-start="0"') },
    { title: "A first and a last day (range)", markup: cal(' range', '2026-11-10/2026-11-19') },
    { title: "In another language", markup: `<div lang="de">${cal()}</div>` },
  ],
  rules: [],
  counterExamples: [
    { title: "A week start that is a name", markup: "<ui-calendar week-start=\"monday\"></ui-calendar>", breaks: "number-value", fix: "<ui-calendar week-start=\"1\"></ui-calendar>" },
  ],
  behaviour: [
    "The grid has one tab stop, the day that holds focus: the chosen day, else today, else the nearest allowed day. The two month controls are stops of their own, so Tab visits three. A standalone calendar is entered by Tab at its previous-month control; focus() lands on the day. Picked, not confirmed: the plan said gridNav, which moves by index in a row and so lands on the wrong weekday in the short first and last week of a month; every move here is by date, and the tab stop is written by the element.",
    "A day of the month before or after fills the first and last weeks, its number in the faint text role, shown dimmed: it is aria-hidden, has no tabindex and no hover, a press on it does nothing, and it is never focused, chosen or a tab stop; the keys reach that day in its own month, as before. A move that would land outside min and max, or outside 0001-01-01 to 9999-12-31, stops at the nearest allowed day. Moving across a month changes the month shown and focus stays in the grid, on the cell that now holds the date; the month controls move the view with focus where it was (on the control), and the day that holds the tab stop is the same day of that month, or its last. A control is disabled (aria-disabled, off the tab order) when no allowed day lies in the month it leads to.",
    "Enter or Space on a day, or a click, chooses it: beforechange (reason item-press), then input and change. A day outside min and max, or any day while disabled, chooses nothing, by key, click or setValue(). Choosing the chosen day is no change. A held Enter chooses once.",
    "With range the first day chosen starts the range and proposes nothing; the second ends it, before the first or after it, and proposes both in order; the same day twice is a range of one day. Until then the days from the start to the one under the mouse, else the one with focus, are on the range's ground and only the start is aria-selected; the next choice, Escape, a written value or reveal() ends that. The grid is aria-multiselectable, and every day of the range is aria-selected. Days outside min and max can be neither end. A value of one date shows as that day, a pair out of order as none. Picked, not confirmed: a reversed choice is put in order, since both days were pointed at.",
    "A value written by a script that is a real date outside min and max is kept; it shows chosen and disabled only when its month is the one shown (the grid stays inside the limits); a text that is not a real date (2026-02-30, 2026-2-3) selects nothing. Writing value, min or max brings the grid to the month of the value, else of today, clamped into the limits.",
    "Day numbers, weekday names and the month title come from Intl in the language of the nearest lang attribute, else the document's, always in the Gregorian calendar (the grid is Gregorian; a Persian or Buddhist title would name another day); the numerals are the language's. The weekday headers show the narrow name and carry the long one as aria-label. A created control is named by the phrase previousMonth / nextMonth (English, or the page's table for that language: provideLocale or ui-locale), and a table change renames it live; an author's own prev or next is never named by the kit: its content or its own aria-label names it.",
    "Under direction rtl Right and Left are mirrored, the previous control is on the right and the carets turn round.",
    "`reveal()` brings the grid back to the value's month (else today's, clamped), with the tab stop on that day; a date picker calls it each time it opens. It is no form control: it has no name and takes no part in a form. Inside a date picker (../date-picker/) the picker listens for this element's beforechange and proposes its own text.",
    "A copy of an upgraded element (cloneNode(true), or its markup parsed again) keeps the words it was copied with and no longer follows the locale, since the memory that they are the kit's is not copied: make a new element instead.",
    "Under forced colours the chosen day has a 2px line above and below, a range's chosen ends a box of the border width (--calendar-border-width, 1px) with those lines, a range's middle days lines of the border width above and below, of the other days only today has a border all round, and a day of another month is drawn at the disabled opacity.",
  ],
  decisions: {
    "behaviour.A day of the month before": ["D69: calendar-other-month, the user, 2026-11-24: \"Show them dimmed\"", "L-043: not selectable is a pick"],
    "properties.--calendar-muted-fg": ["D113"],
    "properties.--calendar-title-fg": ["D113"],
    "properties.--calendar-focus-offset": ["D66"],
    "behaviour.A copy of": ["D131"],
  },
});
